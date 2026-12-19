from pathlib import Path
from types import SimpleNamespace

import pytest

from app.scrapers import pikalytics_weekly
from app.scrapers.pikalytics_parser import (
    PikalyticsFormatError,
    merge_tier_list,
    parse_tier_list,
    parse_tier_table,
)
from app.scrapers.update_champions import SyncError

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
    assert rows[0] == {"rank": 1, "tier_letter": "S", "usage_pct": 52.5, "brought_pct": 65.6, "win_rate_pct": 50.0,
                       "pokemon": "Rillaboom", "lead_pct": 40.6}
    assert rows[17]["pokemon"] == "Floette-Eternal"
    assert {row["tier_letter"] for row in rows} == {"S", "A", "B", "C", "D"}


def test_tier_list_refuses_mismatched_sources():
    table = parse_tier_table(TIER_HTML)
    table[1] = {**table[1], "usage_pct": 10.0}
    with pytest.raises(PikalyticsFormatError, match="Rank 1"):
        merge_tier_list(parse_tier_list(TIER_MD), table)
    with pytest.raises(PikalyticsFormatError, match="Cabeçalho"):
        parse_tier_list(TIER_MD.replace("| Bring Rate |", "| Brought |"))


class Pages:
    def __init__(self, tier_md=TIER_MD):
        self.tier_md, self.urls = tier_md, []

    def get(self, url):
        self.urls.append(url)
        if url.endswith("/ai/pokedex"):
            return DEFAULT
        if url.endswith("/ai/tier-list"):
            return self.tier_md
        if url.endswith("/tier-list"):
            return TIER_HTML
        raise AssertionError(f"URL inesperada: {url}")


class Store:
    def __init__(self):
        self.writes, self.updates = [], []

    def table(self, name):
        store = self

        class Query:
            def select(self, _columns):
                return self

            def upsert(self, rows, on_conflict, ignore_duplicates=False):
                store.writes.append((name, rows, on_conflict, ignore_duplicates))
                return self

            def update(self, values):
                store.updates.append((name, values))
                return self

            def eq(self, _column, _value):
                return self

            def execute(self):
                return SimpleNamespace(data=[
                    {"id": f"gen9champions{kind}regmc", "regulation": "M-C", "mode": mode, "start_date": "2026-11-01"}
                    for kind, mode in (("vgc2026", "doubles"), ("bss", "singles"))
                ])

        return Query()


def test_weekly_sync_writes_snapshot_without_overwriting(monkeypatch):
    store = Store()
    monkeypatch.setattr(pikalytics_weekly, "supabase", store)
    pages = Pages()
    summary = pikalytics_weekly.run_sync(client=pages)
    assert summary == {"snapshot": 56}
    written = {name: (rows, ignore) for name, rows, _conflict, ignore in store.writes}
    assert written["champions_usage_snapshots"][1] is True
    assert set(written) == {"champions_formats", "champions_usage_snapshots"}
    snapshot = written["champions_usage_snapshots"][0]
    assert {row["format_id"] for row in snapshot} == {MD}
    assert snapshot[0]["snapshot_date"] == "2026-12-18"
    assert written["champions_formats"][0]["active"] is True
    # O M-C de duplas sai de ativo; o BSS (outro modo) fica como está.
    assert store.updates == [("champions_formats", {"active": False, "end_date": "2026-12-01"})]


def test_weekly_sync_writes_nothing_when_a_page_breaks(monkeypatch):
    store = Store()
    monkeypatch.setattr(pikalytics_weekly, "supabase", store)
    with pytest.raises(SyncError, match="Reg M-D"):
        broken = TIER_MD.replace("| Format | Reg M-D |", "| Format | Reg M-C |")
        pikalytics_weekly.run_sync(client=Pages(tier_md=broken))
    assert store.writes == [] and store.updates == []
