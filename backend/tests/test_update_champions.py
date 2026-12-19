from pathlib import Path
from types import SimpleNamespace

import pytest

from app.scrapers import update_champions
from app.services.champions_names import split_mega

FIXTURES = Path(__file__).parent / "fixtures" / "champions"
BASE = "https://www.smogon.com/stats/2026-11"
FILES = {
    f"{BASE}/chaos/": "chaos-index.html",
    f"{BASE}/moveset/gen9championsbssregmc-1500.txt": "bss-moveset.txt",
    f"{BASE}/gen9championsbssregmc-1500.txt": "bss-general.txt",
}


class Store:
    """Tabelas em memória com o pedaço do query builder que o scraper usa: upsert por chave, delete e select."""

    KEYS = {"smogon_stats": ("name", "tier", "date_month"), "champions_formats": ("id",)}

    def __init__(self):
        self.tables = {name: {} for name in self.KEYS}

    def table(self, name):
        return Query(self, name)


class Query:
    def __init__(self, store, name):
        self.store, self.name, self.filters, self.action = store, name, [], None

    def select(self, _columns):
        self.action = ("select",)
        return self

    def delete(self):
        self.action = ("delete",)
        return self

    def upsert(self, rows, on_conflict):
        assert tuple(on_conflict.split(",")) == Store.KEYS[self.name]
        self.action = ("upsert", rows)
        return self

    def eq(self, column, value):
        self.filters.append((column, value))
        return self

    def execute(self):
        table = self.store.tables[self.name]
        key_of = lambda row: tuple(row[column] for column in Store.KEYS[self.name])  # noqa: E731
        matches = [key for key, row in table.items() if all(row.get(c) == v for c, v in self.filters)]
        if self.action[0] == "delete":
            return SimpleNamespace(data=[table.pop(key) for key in matches])
        if self.action[0] == "upsert":
            for row in self.action[1]:
                table[key_of(row)] = {**table.get(key_of(row), {}), **row}
            return SimpleNamespace(data=self.action[1])
        return SimpleNamespace(data=[table[key] for key in matches])


class Session:
    def __init__(self, missing=()):
        self.headers, self.missing, self.urls = {}, set(missing), []

    def get(self, url, timeout):
        self.urls.append(url)
        if url in self.missing or url not in FILES:
            return SimpleNamespace(status_code=404, text="")
        return SimpleNamespace(status_code=200, text=(FIXTURES / FILES[url]).read_text(encoding="utf-8"))


@pytest.fixture
def store(monkeypatch):
    db = Store()
    monkeypatch.setattr(update_champions, "supabase", db)
    return db


def test_discover_formats_keeps_only_vgc_and_bss_without_bo3():
    html = (FIXTURES / "chaos-index.html").read_text(encoding="utf-8")
    assert update_champions.discover_formats(html) == ["gen9championsbssregmc", "gen9championsvgc2026regmc"]


def test_describe_format():
    assert update_champions.describe_format("gen9championsvgc2026regmc") == {
        "id": "gen9championsvgc2026regmc", "label": "VGC 2026 Reg M-C", "regulation": "M-C", "mode": "doubles",
    }
    assert update_champions.describe_format("gen9championsbssregmd")["mode"] == "singles"
    assert update_champions.describe_format("gen9championsvgc2026regmcbo3") is None
    assert update_champions.describe_format("gen9championsou") is None


def test_split_mega():
    assert split_mega("Golisopod-Mega") == ("Golisopod", True, None)
    assert split_mega("Charizard-Mega-Y") == ("Charizard", True, "Y")
    assert split_mega("Ninetales-Alola") == ("Ninetales-Alola", False, None)
    assert split_mega("Meganium") == ("Meganium", False, None)


def test_sync_writes_stats_and_formats_and_is_idempotent(store, monkeypatch):
    # Só o BSS tem fixture: o VGC falha, mas o BSS é gravado e a execução termina com erro.
    with pytest.raises(update_champions.SyncError, match="gen9championsvgc2026regmc"):
        update_champions.run_sync("2026-11", session=Session())
    first = dict(store.tables["smogon_stats"])

    with pytest.raises(update_champions.SyncError):
        update_champions.run_sync("2026-11", session=Session())
    assert store.tables["smogon_stats"] == first

    rows = sorted(store.tables["smogon_stats"].values(), key=lambda row: row["name"])
    assert [row["name"] for row in rows] == ["Golisopod-Mega", "Primarina"]
    assert {row["game"] for row in rows} == {"champions"}
    assert {row["tier"] for row in rows} == {"gen9championsbssregmc"}
    primarina = rows[1]
    assert primarina["usage_percent"] == pytest.approx(27.63739)
    assert primarina["raw_count"] == 24423
    assert primarina["moves"] and primarina["items"] and primarina["teammates"]

    formats = store.tables["champions_formats"]
    assert list(formats) == [("gen9championsbssregmc",)]
    assert formats[("gen9championsbssregmc",)] == {
        "id": "gen9championsbssregmc", "label": "BSS Reg M-C", "regulation": "M-C", "mode": "singles",
        "active": True, "start_date": "2026-11-01", "end_date": None,
    }


def test_failed_format_keeps_previous_rows(store):
    store.tables["smogon_stats"][("Old", "gen9championsbssregmc", "2026-11-01")] = {
        "name": "Old", "tier": "gen9championsbssregmc", "date_month": "2026-11-01",
    }
    session = Session(missing={f"{BASE}/moveset/gen9championsbssregmc-1500.txt"})
    with pytest.raises(update_champions.SyncError):
        update_champions.run_sync("2026-11", session=session)
    assert list(store.tables["smogon_stats"]) == [("Old", "gen9championsbssregmc", "2026-11-01")]


def test_requests_identify_the_project(store):
    session = Session()
    with pytest.raises(update_champions.SyncError):
        update_champions.run_sync("2026-11", session=session)
    assert session.headers["User-Agent"].startswith("Smearglepedia/")


def test_rejects_malformed_month(store):
    with pytest.raises(update_champions.SyncError, match="Mês inválido"):
        update_champions.run_sync("2026-13", session=Session())


def test_format_rows_marks_newest_regulation_active_per_mode():
    rows = update_champions.format_rows(
        ["gen9championsvgc2026regmc", "gen9championsvgc2026regmd", "gen9championsbssregmc"],
        "2026-12",
        {"gen9championsvgc2026regmc": {"start_date": "2026-10-01"}},
    )
    by_id = {row["id"]: row for row in rows}
    assert by_id["gen9championsvgc2026regmd"]["active"] is True
    old = by_id["gen9championsvgc2026regmc"]
    assert (old["active"], old["start_date"], old["end_date"]) == (False, "2026-10-01", "2026-12-01")
    assert by_id["gen9championsbssregmc"]["active"] is True


def test_format_rows_keeps_a_newer_known_regulation_active():
    rows = update_champions.format_rows(
        ["gen9championsvgc2026regmc"],
        "2026-11",
        {"gen9championsvgc2026regmd": {"id": "gen9championsvgc2026regmd", "regulation": "M-D", "mode": "doubles"}},
    )
    assert rows[0]["active"] is False
