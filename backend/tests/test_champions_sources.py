from pathlib import Path

import pytest

from app.scrapers import pikalytics, showdown_roster
from app.scrapers.common import SyncError
from app.scrapers.pikalytics_parser import PikalyticsFormatError, parse_updated, parse_win_rates
from tests.fake_http import FakePages
from tests.memory_db import MemoryDB

FIXTURES = Path(__file__).parent / "fixtures" / "champions"
VGC = "gen9championsvgc2026regmc"
VGC_MD = "gen9championsvgc2026regmd"
BSS = "gen9championsbssregmc"
PAGE = (FIXTURES / "pikalytics-vgc-regmc.md").read_text(encoding="utf-8")

# Recortes do formato real dos arquivos do Showdown.
POKEDEX = """export const Pokedex = {
\tcharizard: {
\t\tnum: 6,
\t\tname: "Charizard",
\t},
\tcharizardmegay: {
\t\tnum: 6,
\t\tname: "Charizard-Mega-Y",
\t\tbaseSpecies: "Charizard",
\t\tforme: "Mega-Y",
\t\trequiredItem: "Charizardite Y",
\t\tbattleOnly: "Charizard",
\t},
\tmeowstic: {
\t\tnum: 678,
\t\tname: "Meowstic",
\t},
\tmeowsticf: {
\t\tnum: 678,
\t\tname: "Meowstic-F",
\t\tbaseSpecies: "Meowstic",
\t\tforme: "F",
\t},
\tmeowsticfmega: {
\t\tnum: 678,
\t\tname: "Meowstic-F-Mega",
\t\tbaseSpecies: "Meowstic",
\t\tforme: "F-Mega",
\t\trequiredItem: "Meowsticite",
\t\tbattleOnly: "Meowstic-F",
\t},
\tsirfetchd: {
\t\tnum: 865,
\t\tname: "Sirfetch\\u2019d",
\t},
\theatran: {
\t\tnum: 485,
\t\tname: "Heatran",
\t},
\tmewtwo: {
\t\tnum: 150,
\t\tname: "Mewtwo",
\t\ttags: ["Restricted Legendary"],
\t},
\tbulbasaur: {
\t\tnum: 1,
\t\tname: "Bulbasaur",
\t},
};
"""
FORMATS_DATA = """export const FormatsData = {
\tcharizard: {
\t\ttier: "OU",
\t},
\tcharizardmegay: {
\t\ttier: "OU",
\t},
\tmeowstic: {
\t\ttier: "RU",
\t},
\tmeowsticfmega: {
\t\ttier: "RU",
\t},
\tsirfetchd: {
\t\ttier: "UU",
\t},
\theatran: {
\t\ttier: "OU",
\t},
\tmewtwo: {
\t\ttier: "Uber",
\t},
\tbulbasaur: {
\t\tisNonstandard: "Past",
\t\ttier: "Illegal",
\t},
};
"""
FORMATS = """export const Formats = [
\t{
\t\tname: "[Gen 9 Champions] VGC 2026 Reg M-C",
\t\tmod: 'champions',
\t\truleset: ['Flat Rules', 'VGC Timer'],
\t\tbanlist: [
\t\t\t'Heatran', 'Meowsticite',
\t\t],
\t},
\t{
\t\tname: "[Gen 9 Champions] OU",
\t\tmod: 'champions',
\t\truleset: ['Standard'],
\t},
];
"""


def test_roster_applies_mod_legality_banlist_flat_rules_and_megas(monkeypatch):
    monkeypatch.setattr(showdown_roster, "MIN_ROSTER", 1)
    rules = showdown_roster.parse_format_rules(FORMATS)
    assert rules[VGC] == {"ruleset": ["Flat Rules", "VGC Timer"], "banlist": ["Heatran", "Meowsticite"]}
    roster = showdown_roster.build_roster(
        VGC, showdown_roster.parse_entries(FORMATS_DATA), showdown_roster.parse_entries(POKEDEX), rules[VGC],
    )
    assert {row["pokemon"]: row["mega_capable"] for row in roster} == {
        "Charizard": True, "Charizard-Mega-Y": True, "Meowstic": False, "Meowstic-F": False, "Sirfetch'd": False,
    }


def test_roster_too_small_fails():
    rules = showdown_roster.parse_format_rules(FORMATS)
    with pytest.raises(SyncError, match="roster com"):
        showdown_roster.build_roster(
            VGC, showdown_roster.parse_entries(FORMATS_DATA), showdown_roster.parse_entries(POKEDEX), rules[VGC],
        )


@pytest.fixture
def sync_roster(use_db, monkeypatch):
    """run_sync com os formatos dados no banco e, no config/formats.ts, uma regulation só no VGC. O roster gravado de
    cada formato começa com um Pokémon que não é mais legal."""
    def sync(format_ids, regulation):
        db = use_db(MemoryDB({
            "champions_formats": [{"id": format_id} for format_id in format_ids],
            "champions_roster": [{"format_id": format_id, "pokemon": "Heatran"} for format_id in format_ids],
        }))
        monkeypatch.setattr(showdown_roster, "MIN_ROSTER", 1)
        sources = {"formats_data": FORMATS_DATA, "pokedex": POKEDEX, "formats": FORMATS.replace("Reg M-C", regulation)}
        client = FakePages({url: sources[key] for key, url in showdown_roster.SOURCES.items()})
        return db, lambda: showdown_roster.run_sync(client)
    return sync


def test_roster_of_a_retired_regulation_stays_as_it_was(sync_roster):
    db, run = sync_roster([VGC, VGC_MD], "Reg M-D")
    assert run() == {VGC_MD: 5}
    rosters = {}
    for row in db.tables["champions_roster"]:
        rosters.setdefault(row["format_id"], set()).add(row["pokemon"])
    assert rosters[VGC] == {"Heatran"}
    assert len(rosters[VGC_MD]) == 5 and "Heatran" not in rosters[VGC_MD]


@pytest.mark.parametrize("stored, regulation, missing", [
    ([VGC, VGC_MD], "Reg M-C", VGC_MD),  # some a regulation atual
    ([BSS, VGC_MD], "Reg M-D", BSS),  # uma regulation nova de duplas não encerra a de simples
])
def test_roster_fails_without_writing_when_a_current_format_is_missing(sync_roster, stored, regulation, missing):
    db, run = sync_roster(stored, regulation)
    with pytest.raises(SyncError, match=f"sem regra no Showdown: {missing}$"):
        run()
    assert not db.writes


def test_parse_pikalytics_page():
    assert parse_updated(PAGE) == "2026-12-02"
    rates = parse_win_rates(PAGE)
    assert rates[0] == {"pokemon": "Sneasler", "win_rate": 50.287, "wins": 65462, "losses": 64714}
    assert len(rates) == 4


def test_parser_rejects_a_changed_page():
    with pytest.raises(PikalyticsFormatError, match="Cabeçalho"):
        parse_win_rates(PAGE.replace("| Rank | Pokemon | Usage % |", "| Rank | Name | Usage % |"))
    with pytest.raises(PikalyticsFormatError, match="não encontrada"):
        parse_win_rates(PAGE.replace("## Best 50 Pokemon by Usage", "## Top Pokemon"))
    with pytest.raises(PikalyticsFormatError, match="Win rate inválido"):
        parse_win_rates(PAGE.replace("50.287%", "abc"))


def test_format_rows_refuses_a_page_of_another_format():
    with pytest.raises(PikalyticsFormatError, match="não de"):
        pikalytics.format_rows(BSS, "2026-11", PAGE)


def test_sync_writes_valid_formats_and_fails_on_broken_page(use_db):
    db = use_db(MemoryDB({"champions_formats": [{"id": VGC}, {"id": BSS}, {"id": VGC_MD}]}))
    # Sem página da M-D: o Pikalytics não cobre o formato, e isso não é erro.
    pages = {pikalytics.PAGE_URL.format(format_id=VGC): PAGE, pikalytics.PAGE_URL.format(format_id=BSS): "# nova"}
    with pytest.raises(SyncError) as error:
        pikalytics.run_sync("2026-11", client=FakePages(pages))
    assert BSS in str(error.value) and VGC_MD not in str(error.value)
    assert {row["format_id"] for row in db.tables["champions_win_rates"]} == {VGC}
    assert len(db.tables["champions_win_rates"]) == 4
