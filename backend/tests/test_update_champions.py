from pathlib import Path

import pytest

from app.scrapers import update_champions
from app.scrapers.common import SyncError
from app.services.champions_names import describe_format, split_mega
from tests.fake_http import FakePages
from tests.memory_db import MemoryDB

FIXTURES = Path(__file__).parent / "fixtures" / "champions"
BASE = "https://www.smogon.com/stats/2026-11"
BSS_MOVESET = f"{BASE}/moveset/gen9championsbssregmc-1500.txt"
# Só o BSS tem arquivo: o VGC do índice dá 404.
PAGES = {url: (FIXTURES / name).read_text(encoding="utf-8") for url, name in {
    f"{BASE}/chaos/": "chaos-index.html",
    BSS_MOVESET: "bss-moveset.txt",
    f"{BASE}/gen9championsbssregmc-1500.txt": "bss-general.txt",
}.items()}


@pytest.fixture
def db(use_db):
    return use_db(MemoryDB())


def test_discover_formats_keeps_only_vgc_and_bss_without_bo3():
    html = (FIXTURES / "chaos-index.html").read_text(encoding="utf-8")
    assert update_champions.discover_formats(html) == ["gen9championsbssregmc", "gen9championsvgc2026regmc"]


def test_describe_format():
    assert describe_format("gen9championsvgc2026regmc") == {
        "id": "gen9championsvgc2026regmc", "label": "VGC 2026 Reg M-C", "regulation": "M-C", "mode": "doubles",
    }
    assert describe_format("gen9championsbssregmd")["mode"] == "singles"
    assert describe_format("gen9championsvgc2026regmcbo3") is None
    assert describe_format("gen9championsou") is None


def test_split_mega():
    assert split_mega("Golisopod-Mega") == ("Golisopod", True, None)
    assert split_mega("Charizard-Mega-Y") == ("Charizard", True, "Y")
    assert split_mega("Ninetales-Alola") == ("Ninetales-Alola", False, None)
    assert split_mega("Meganium") == ("Meganium", False, None)


def test_sync_writes_stats_and_formats_and_is_idempotent(db):
    # O VGC falha, mas o BSS é gravado e a execução termina com erro.
    with pytest.raises(SyncError, match="gen9championsvgc2026regmc"):
        update_champions.run_sync("2026-11", client=FakePages(PAGES))
    first = [dict(row) for row in db.tables["smogon_stats"]]
    with pytest.raises(SyncError):
        update_champions.run_sync("2026-11", client=FakePages(PAGES))
    assert db.tables["smogon_stats"] == first

    golisopod, primarina = sorted(first, key=lambda row: row["name"])
    assert (golisopod["name"], primarina["name"]) == ("Golisopod-Mega", "Primarina")
    assert {(row["game"], row["tier"], row["date_month"]) for row in first} == {
        ("champions", "gen9championsbssregmc", "2026-11-01"),
    }
    assert primarina["usage_percent"] == pytest.approx(27.63739)
    assert primarina["raw_count"] == 24423
    assert primarina["moves"] and primarina["items"] and primarina["teammates"]

    assert db.tables["champions_formats"] == [{
        "id": "gen9championsbssregmc", "label": "BSS Reg M-C", "regulation": "M-C", "mode": "singles",
        "active": True, "start_date": "2026-11-01", "end_date": None,
    }]


def test_sync_without_any_format_leaves_the_formats_alone(db):
    pages = {url: page for url, page in PAGES.items() if url != BSS_MOVESET}
    with pytest.raises(SyncError, match="gen9championsbssregmc"):
        update_champions.run_sync("2026-11", client=FakePages(pages))
    assert not db.writes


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
