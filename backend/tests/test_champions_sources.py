from pathlib import Path
from types import SimpleNamespace

import pytest

from app.scrapers import pikalytics, showdown_roster
from app.scrapers.pikalytics_parser import PikalyticsFormatError, parse_updated, parse_win_rates
from app.scrapers.update_champions import SyncError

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


def sync_roster(monkeypatch, store, regulation):
    """run_sync com um config/formats.ts em que a única regulation do VGC é a indicada."""
    sources = {"formats_data": FORMATS_DATA, "pokedex": POKEDEX, "formats": FORMATS.replace("Reg M-C", regulation)}
    texts = {url: sources[key] for key, url in showdown_roster.SOURCES.items()}
    monkeypatch.setattr(showdown_roster, "MIN_ROSTER", 1)
    monkeypatch.setattr(showdown_roster, "supabase", store)
    monkeypatch.setattr(showdown_roster, "_get", lambda _session, url: texts[url])
    return showdown_roster.run_sync()


def test_roster_of_a_retired_regulation_stays_as_it_was(monkeypatch):
    store = RosterStore([VGC, VGC_MD])
    assert sync_roster(monkeypatch, store, "Reg M-D") == {VGC_MD: 5}
    assert store.changed == {VGC_MD}


@pytest.mark.parametrize("stored, regulation, missing", [
    ([VGC, VGC_MD], "Reg M-C", VGC_MD),  # some a regulation atual
    ([BSS, VGC_MD], "Reg M-D", BSS),  # uma regulation nova de duplas não encerra a de simples
])
def test_roster_fails_without_writing_when_a_current_format_is_missing(monkeypatch, stored, regulation, missing):
    store = RosterStore(stored)
    with pytest.raises(SyncError, match=f"sem regra no Showdown: {missing}$"):
        sync_roster(monkeypatch, store, regulation)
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
        pikalytics.format_rows("gen9championsbssregmc", "2026-11", PAGE)


class FakeSession:
    def __init__(self, responses):
        self.headers, self.responses, self.calls = {}, list(responses), 0

    def get(self, url, timeout):
        self.calls += 1
        status = self.responses.pop(0)
        return SimpleNamespace(status_code=status, text=PAGE if status == 200 else "")


def make_client(responses):
    waits, now = [], [0.0]

    def sleep(seconds):
        waits.append(seconds)
        now[0] += seconds

    client = pikalytics.Client(FakeSession(responses), sleep=sleep, clock=lambda: now[0])
    return client, waits


def test_client_waits_a_second_between_requests_and_retries_with_backoff():
    client, waits = make_client([503, 429, 200, 200])
    assert client.get("https://x/1") == PAGE
    assert client.get("https://x/2") == PAGE
    assert client.session.headers["User-Agent"].startswith("Smearglepedia/")
    # Espera crescente (2 s, 4 s) entre as tentativas e nunca menos de 1 s entre requisições.
    assert [wait for wait in waits if wait >= 2] == [2, 4]
    assert all(wait <= 4 for wait in waits)


def test_client_gives_up_after_retries_and_skips_404():
    client, _ = make_client([500, 500, 500])
    with pytest.raises(SyncError, match="falhou 3 vezes"):
        client.get("https://x")
    client, _ = make_client([404])
    with pytest.raises(pikalytics.NotCovered):
        client.get("https://x")


def test_sync_writes_valid_formats_and_fails_on_broken_page(monkeypatch):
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
            return SimpleNamespace(data=[{"id": VGC}, {"id": "gen9championsbssregmc"}])

    monkeypatch.setattr(pikalytics, "supabase", SimpleNamespace(table=Table))
    pages = {VGC: PAGE, "gen9championsbssregmc": "# página nova"}

    class Pages:
        def get(self, url):
            return pages[url.rsplit("/", 1)[1]]

    with pytest.raises(SyncError, match="gen9championsbssregmc"):
        pikalytics.run_sync("2026-11", client=Pages())
    assert writes == [("champions_win_rates", 4)]
