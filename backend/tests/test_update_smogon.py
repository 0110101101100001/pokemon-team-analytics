from types import SimpleNamespace

from app.scrapers import update_smogon

MOVESET = """+----------------------------------------+
| Great Tusk                             |
+----------------------------------------+
| Raw count: 100                         |
+----------------------------------------+
| Moves                                  |
| Headlong Rush 95.0%                    |
+----------------------------------------+
| Tera Types                             |
| Steel 40.0%                            |
| Water 25.5%                            |
+----------------------------------------+
"""
GENERAL = "| 1    | Great Tusk         | 32.10% | 100 |"


def test_sync_writes_tera_types(use_db):
    upserts = []

    class Table:
        def delete(self):
            return self

        def eq(self, *_args):
            return self

        def upsert(self, rows, on_conflict):
            upserts.extend(rows)
            return self

        def execute(self):
            return SimpleNamespace(data=[])

    use_db(SimpleNamespace(table=lambda _name: Table()))
    client = SimpleNamespace(get=lambda url: SimpleNamespace(text=MOVESET if "/moveset/" in url else GENERAL))

    assert update_smogon.run_sync("2026-10", tiers=["gen9ou"], client=client) == {"gen9ou": 1}
    assert upserts[0]["tera_types"] == {"Steel": 40.0, "Water": 25.5}
    assert upserts[0]["usage_percent"] == 32.1
