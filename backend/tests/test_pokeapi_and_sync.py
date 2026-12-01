import asyncio
from types import SimpleNamespace

import httpx

from app.scrapers import update_smogon
from app.services import pokeapi_service
from app.services.pokeapi_service import NOT_FOUND_ERROR, UNAVAILABLE_ERROR, missing_team_types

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


def fetch(handler, name):
    async def run():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            return await pokeapi_service.fetch_pokemon_data(client, name)

    return asyncio.run(run())


def test_missing_team_types_ignores_failed_members_and_keeps_official_order():
    team = {
        "Great Tusk": {"types": ["Ground", "Fighting"]},
        "Gholdengo": {"types": ["Steel", "Ghost"]},
        "Missingno": {"types": [], "pokeapi_error": NOT_FOUND_ERROR},
    }
    missing = missing_team_types(team)
    assert len(missing) == 14
    assert missing[:3] == ["Normal", "Fire", "Water"]
    assert not {"Ground", "Fighting", "Steel", "Ghost"} & set(missing)


def test_pokeapi_404_reports_the_error_and_is_cached(monkeypatch):
    monkeypatch.setattr(pokeapi_service, "_POKEAPI_POKEMON_CACHE", {})
    calls = []

    def handler(request):
        calls.append(request.url)
        return httpx.Response(404)

    assert fetch(handler, "Fakemon")["pokeapi_error"] == NOT_FOUND_ERROR
    assert fetch(handler, "Fakemon")["pokeapi_error"] == NOT_FOUND_ERROR
    assert len(calls) == 1


def test_pokeapi_outage_reports_the_error_and_is_retried(monkeypatch):
    monkeypatch.setattr(pokeapi_service, "_POKEAPI_POKEMON_CACHE", {})
    responses = iter([httpx.Response(503), httpx.Response(200, json={"types": [{"type": {"name": "ground"}}]})])

    first = fetch(lambda _request: next(responses), "Great Tusk")
    assert first["pokeapi_error"] == UNAVAILABLE_ERROR
    second = fetch(lambda _request: next(responses), "Great Tusk")
    assert second["pokeapi_error"] is None
    assert second["types"] == ["Ground"]


def test_sync_writes_tera_types(monkeypatch):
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

    def get(url, timeout):
        return SimpleNamespace(status_code=200, text=MOVESET if "/moveset/" in url else GENERAL)

    monkeypatch.setattr(update_smogon, "supabase", SimpleNamespace(table=lambda _name: Table()))
    monkeypatch.setattr(update_smogon.requests, "get", get)

    summary = update_smogon.run_sync(date="2026-10", tiers=["gen9ou"])

    assert summary["errors"] == []
    assert upserts[0]["tera_types"] == {"Steel": 40.0, "Water": 25.5}
    assert upserts[0]["usage_percent"] == 32.1
