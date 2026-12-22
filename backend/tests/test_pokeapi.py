import asyncio

import httpx

from app.services import pokeapi_service
from app.services.pokeapi_service import NOT_FOUND_ERROR, UNAVAILABLE_ERROR, missing_team_types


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
