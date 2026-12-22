import pytest

from app.scrapers import update_smogon
from app.scrapers.common import SyncError
from app.scrapers.smogon_stats import parse_moveset_stats, parse_usage, stats_rows
from tests.fake_http import FakePages
from tests.memory_db import MemoryDB

MOVESET = """+----------------------------------------+
| Great Tusk                             |
+----------------------------------------+
| Raw count: 100                         |
| Avg. weight: 0.6641290898496475        |
| Viability Ceiling: 89                  |
+----------------------------------------+
| Moves                                  |
| Headlong Rush 95.0%                    |
+----------------------------------------+
| Spreads                                |
| Jolly:0/252/4/0/0/252 40.1%            |
+----------------------------------------+
| Tera Types                             |
| Steel 40.0%                            |
| Water 25.5%                            |
+----------------------------------------+
| Checks and Counters                    |
| Zapdos 61.2 (70.10±2.22)               |
|       (10.5% KOed / 59.6% switched out)|
+----------------------------------------+
+----------------------------------------+
| Kingambit                              |
+----------------------------------------+
| Raw count: 90                          |
+----------------------------------------+
"""
USAGE = """ + ---- + ------------------ + --------- + ------ +
 | Rank | Pokemon            | Usage %   | Raw    |
 + ---- + ------------------ + --------- + ------ +
 | 1    | Great Tusk         | 32.10000% | 100    |
 | 2    | Kingambit          | 28.00000% | 90     |
"""
BASE = "https://www.smogon.com/stats/2026-10"


def pages(tiers, moveset=MOVESET):
    return {
        **{f"{BASE}/moveset/{tier}-1500.txt": moveset for tier in tiers},
        **{f"{BASE}/{tier}-1500.txt": USAGE for tier in tiers},
    }


def test_parsers_read_every_section():
    tusk, kingambit = parse_moveset_stats(MOVESET)
    assert tusk == {
        "name": "Great Tusk", "raw_count": 100, "abilities": {}, "items": {}, "teammates": {},
        "moves": {"Headlong Rush": 95.0}, "spreads": {"Jolly:0/252/4/0/0/252": 40.1},
        "tera_types": {"Steel": 40.0, "Water": 25.5},
        "checks_and_counters": [{"pokemon": "Zapdos", "score": 61.2, "ko_pct": 10.5, "switch_pct": 59.6}],
    }
    assert (kingambit["name"], kingambit["raw_count"], kingambit["moves"]) == ("Kingambit", 90, {})
    assert parse_usage(USAGE) == {"Great Tusk": 32.1, "Kingambit": 28.0}


def test_rows_carry_the_tier_the_game_and_the_month():
    tusk, _ = stats_rows("gen9ou", "2026-10", "sv", MOVESET, USAGE)
    assert (tusk["tier"], tusk["game"], tusk["date_month"]) == ("gen9ou", "sv", "2026-10-01")
    assert (tusk["name"], tusk["usage_percent"]) == ("Great Tusk", 32.1)


@pytest.mark.parametrize("moveset, message", [
    ("", "vazio"),
    (MOVESET.replace("Raw count: 90", "Raw count: muitos"), "fora do formato"),
])
def test_rows_refuse_a_broken_file(moveset, message):
    with pytest.raises(SyncError, match=message):
        stats_rows("gen9ou", "2026-10", "sv", moveset, USAGE)


def test_a_failed_tier_keeps_its_rows_and_the_others_go_on(use_db):
    stale = {"name": "Dragapult", "date_month": "2026-10-01"}
    september = {"name": "Dragapult", "tier": "gen9ou", "date_month": "2026-09-01"}
    db = use_db(MemoryDB({"smogon_stats": [
        {**stale, "tier": "gen9ou"}, {**stale, "tier": "gen9uu"}, {**stale, "tier": "gen9ru"}, september,
    ]}))
    # O UU não tem arquivo, e o RU veio vazio.
    others = [tier for tier in update_smogon.TIERS if tier not in ("gen9uu", "gen9ru")]
    client = FakePages({**pages(others), **pages(["gen9ru"], moveset="")})

    with pytest.raises(SyncError) as error:
        update_smogon.run_sync("2026-10", client=client)
    assert "gen9uu" in str(error.value) and "gen9ru" in str(error.value) and "gen9ou" not in str(error.value)

    names = {}
    for row in db.tables["smogon_stats"]:
        if row["date_month"] == "2026-10-01":
            names.setdefault(row["tier"], []).append(row["name"])
    assert names == {
        "gen9uu": ["Dragapult"], "gen9ru": ["Dragapult"], **{tier: ["Great Tusk", "Kingambit"] for tier in others},
    }
    assert september in db.tables["smogon_stats"]
