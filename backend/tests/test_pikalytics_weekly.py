from pathlib import Path

import pytest

from app.scrapers import pikalytics_weekly
from app.scrapers.common import SyncError
from app.scrapers.pikalytics_parser import (
    PikalyticsFormatError,
    merge_tier_list,
    parse_tier_list,
    parse_tier_table,
)
from tests.fake_http import FakePages
from tests.memory_db import MemoryDB

FIXTURES = Path(__file__).parent / "fixtures" / "champions"
TIER_MD = (FIXTURES / "pikalytics-tier-list.md").read_text(encoding="utf-8")
TIER_HTML = (FIXTURES / "pikalytics-tier-table.html").read_text(encoding="utf-8")
DEFAULT = "- **Format Code**: `gen9championsvgc2026regmd`\n"
MD = "gen9championsvgc2026regmd"


def test_tier_list_merges_markdown_and_table_by_rank():
    tier_list = parse_tier_list(TIER_MD)
    assert (tier_list["updated"], tier_list["week_label"]) == ("2026-12-18", "Week 3, live")
    rows = merge_tier_list(tier_list, parse_tier_table(TIER_HTML))
    assert len(rows) == 56
    assert rows[0] == {"rank": 1, "tier_letter": "S", "usage_percent": 52.5, "brought_percent": 65.6, "win_rate": 50.0,
                       "pokemon": "Rillaboom", "lead_percent": 40.6}
    assert rows[17]["pokemon"] == "Floette-Eternal"
    assert {row["tier_letter"] for row in rows} == {"S", "A", "B", "C", "D"}


def test_tier_list_refuses_mismatched_sources():
    table = parse_tier_table(TIER_HTML)
    table[1] = {**table[1], "usage_percent": 10.0}
    with pytest.raises(PikalyticsFormatError, match="Rank 1"):
        merge_tier_list(parse_tier_list(TIER_MD), table)
    with pytest.raises(PikalyticsFormatError, match="Cabeçalho"):
        parse_tier_list(TIER_MD.replace("| Bring Rate |", "| Brought |"))


FORMATS = [
    {"id": "gen9championsvgc2026regmc", "regulation": "M-C", "mode": "doubles", "active": True,
     "start_date": "2026-11-01", "end_date": None},
    {"id": "gen9championsbssregmc", "regulation": "M-C", "mode": "singles", "active": True,
     "start_date": "2026-11-01", "end_date": None},
]


def pages(tier_md=TIER_MD):
    return FakePages({
        pikalytics_weekly.DEFAULT_FORMAT_URL: DEFAULT,
        pikalytics_weekly.TIER_LIST_URL: tier_md,
        pikalytics_weekly.TIER_TABLE_URL: TIER_HTML,
    })


@pytest.fixture
def db(use_db):
    return use_db(MemoryDB({"champions_formats": [dict(row) for row in FORMATS]}))


def test_weekly_sync_registers_the_format_and_never_overwrites_a_snapshot(db):
    summary = pikalytics_weekly.run_sync(client=pages())
    assert summary == {"format": MD, "snapshot_date": "2026-12-18", "pokemon": 56}
    snapshot = db.tables["champions_usage_snapshots"]
    assert {(row["format_id"], row["snapshot_date"]) for row in snapshot} == {(MD, "2026-12-18")}

    formats = {row["id"]: row for row in db.tables["champions_formats"]}
    assert (formats[MD]["active"], formats[MD]["start_date"]) == (True, "2026-12-01")
    # O M-C de duplas sai de ativo; o BSS (outro modo) fica como está.
    old = formats["gen9championsvgc2026regmc"]
    assert (old["active"], old["end_date"]) == (False, "2026-12-01")
    assert formats["gen9championsbssregmc"] == FORMATS[1]

    snapshot[0]["usage_percent"] = 1.0
    pikalytics_weekly.run_sync(client=pages())
    assert len(snapshot) == 56 and snapshot[0]["usage_percent"] == 1.0


def test_weekly_sync_writes_nothing_when_a_page_breaks(db):
    broken = TIER_MD.replace("| Format | Reg M-D |", "| Format | Reg M-C |")
    with pytest.raises(SyncError, match="Reg M-D"):
        pikalytics_weekly.run_sync(client=pages(tier_md=broken))
    assert not db.writes
