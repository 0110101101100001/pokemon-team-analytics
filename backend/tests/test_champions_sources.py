from pathlib import Path
from types import SimpleNamespace

import pytest

from app.scrapers import pikalytics, showdown_roster
from app.scrapers.common import SyncError
from app.scrapers.pikalytics_parser import PikalyticsFormatError, parse_updated, parse_win_rates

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


class RosterStore:
    """Cliente e query em um só: lista champions_formats e anota de quais formatos o roster foi alterado."""

    def __init__(self, format_ids):
        self.data, self.changed = [{"id": format_id} for format_id in format_ids], set()

    def table(self, _name):
        return self

    def select(self, _columns):
        return self

    def upsert(self, rows, on_conflict):
        self.changed |= {row["format_id"] for row in rows}
        return self

    def delete(self):
        return self

    def eq(self, _column, format_id):
        self.changed.add(format_id)
        return self

    @property
    def not_(self):
        return self

    def in_(self, _column, _names):
        return self

    def execute(self):
        return self


class Pages:
    """Cliente HTTP com páginas prontas, por URL."""

    def __init__(self, pages):
        self.pages = pages

    def get(self, url):
        return SimpleNamespace(text=self.pages[url])


@pytest.fixture
def sync_roster(use_db, monkeypatch):
    """run_sync com um config/formats.ts em que a única regulation do VGC é a indicada."""
    def sync(store, regulation):
        sources = {"formats_data": FORMATS_DATA, "pokedex": POKEDEX, "formats": FORMATS.replace("Reg M-C", regulation)}
        monkeypatch.setattr(showdown_roster, "MIN_ROSTER", 1)
        use_db(store)
        return showdown_roster.run_sync(Pages({url: sources[key] for key, url in showdown_roster.SOURCES.items()}))
    return sync


def test_roster_of_a_retired_regulation_stays_as_it_was(sync_roster):
    store = RosterStore([VGC, VGC_MD])
    assert sync_roster(store, "Reg M-D") == {VGC_MD: 5}
    assert store.changed == {VGC_MD}


@pytest.mark.parametrize("stored, regulation, missing", [
    ([VGC, VGC_MD], "Reg M-C", VGC_MD),  # some a regulation atual
    ([BSS, VGC_MD], "Reg M-D", BSS),  # uma regulation nova de duplas não encerra a de simples
])
def test_roster_fails_without_writing_when_a_current_format_is_missing(sync_roster, stored, regulation, missing):
    store = RosterStore(stored)
    with pytest.raises(SyncError, match=f"sem regra no Showdown: {missing}$"):
        sync_roster(store, regulation)
    assert not store.changed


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
    writes = []

    class Table:
        def __init__(self, name):
            self.name = name

        def select(self, _columns):
            return self

        def upsert(self, rows, on_conflict):
            writes.append((self.name, len(rows)))
            return self

        def execute(self):
            return SimpleNamespace(data=[{"id": VGC}, {"id": BSS}])

    use_db(SimpleNamespace(table=Table))
    pages = {VGC: PAGE, BSS: "# página nova"}
    client = Pages({pikalytics.PAGE_URL.format(format_id=format_id): page for format_id, page in pages.items()})
    with pytest.raises(SyncError, match=BSS):
        pikalytics.run_sync("2026-11", client=client)
    assert writes == [("champions_win_rates", 4)]
