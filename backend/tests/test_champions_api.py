import copy

import pytest
from fastapi.testclient import TestClient

from app import main
from app.core import rate_limit
from app.routers import champions, pokemon_stats
from app.services import champions_repository as repo
from app.services import tier_model
from tests.fake_supabase import FakeSupabase, stats_row
from tests.test_recommendation import offline_pokeapi  # noqa: F401 (fixture)

VGC = "gen9championsvgc2026regmc"
BSS = "gen9championsbssregmc"


def champions_row(name, usage, teammates=None, items=None, abilities=None):
    return {
        **stats_row(name, VGC, "2026-11", usage, teammates),
        "game": "champions",
        "items": items or {},
        "abilities": abilities or {},
    }


ROWS = [
    stats_row("Great Tusk", "gen9ou", "2026-10", 30.0, {"Kingambit": 40.0}),
    stats_row("Kingambit", "gen9ou", "2026-10", 28.0, {"Great Tusk": 50.0}),
    champions_row("Sneasler", 34.0, {"Kingambit": 50.0, "Charizard-Mega-Y": 20.0},
                  {"White Herb": 50.0, "Focus Sash": 20.0}, {"Unburden": 100.0}),
    champions_row("Kingambit", 25.0, {"Sneasler": 60.0}, {"Black Glasses": 40.0}, {"Defiant": 80.0}),
    champions_row("Charizard-Mega-Y", 20.0, {"Sneasler": 30.0}, {}, {"Drought": 100.0}),
    champions_row("Heatran", 10.0, {"Sneasler": 10.0}),
]
TABLES = {
    "champions_formats": [
        {"id": BSS, "label": "BSS Reg M-C", "regulation": "M-C", "mode": "singles", "active": True,
         "start_date": "2026-11-01", "end_date": None},
        {"id": VGC, "label": "VGC 2026 Reg M-C", "regulation": "M-C", "mode": "doubles", "active": True,
         "start_date": "2026-11-01", "end_date": None},
    ],
    # Heatran é banido na M-C: tem uso registrado, mas não está no roster.
    "champions_roster": [
        {"format_id": VGC, "pokemon": "Sneasler", "mega_capable": False},
        {"format_id": VGC, "pokemon": "Kingambit", "mega_capable": False},
        {"format_id": VGC, "pokemon": "Charizard", "mega_capable": True},
    ],
    "champions_win_rates": [{"format_id": VGC, "pokemon": "Sneasler", "date_month": "2026-11-01", "win_rate": 50.3}],
    "champions_teams": [
        {"format_id": VGC, "date": "2026-12-01", "placement": 1, "record": "11-1", "player": "Sela", "event": "Tour",
         "pokemon": [{"name": "Sneasler"}, {"name": "Kingambit"}], "source_url": None},
    ],
}


@pytest.fixture
def db(monkeypatch):
    fake = FakeSupabase(ROWS, tables=copy.deepcopy(TABLES))
    monkeypatch.setattr(main, "supabase", fake)
    monkeypatch.setattr(pokemon_stats, "_supabase", fake)
    monkeypatch.setattr(tier_model, "_cache", {})
    rate_limit.recommend_limiter.reset()
    rate_limit.public_limiter.reset()
    return fake


@pytest.fixture
def api(db):
    return TestClient(main.app)


def test_formats_list_active_doubles_first(api):
    formats = api.get("/api/champions/formats").json()["formats"]
    assert [row["id"] for row in formats] == [VGC, BSS]


def test_usage_ranking_megas_cores_items_and_win_rate(api):
    body = api.get(f"/api/champions/usage?format={VGC}").json()
    assert body["date"] == "2026-11" and body["source"] == "Smogon/Showdown"
    assert [row["name"] for row in body["usage"]] == ["Sneasler", "Kingambit", "Charizard-Mega-Y", "Heatran"]
    mega = body["usage"][2]
    assert (mega["base_species"], mega["mega"]) == ("Charizard", True)
    assert body["usage"][0]["win_rate"] == 50.3
    assert body["cores"][0] == {"pokemon": ["Kingambit", "Sneasler"], "percent": pytest.approx(16.0)}
    assert body["items"][0] == {"name": "White Herb", "percent": 17.0}
    assert body["abilities"][0]["name"] == "Unburden"


def test_usage_defaults_to_active_vgc_and_404_for_unknown_format(api):
    assert api.get("/api/champions/usage").json()["format"] == VGC
    assert api.get("/api/champions/usage?format=gen9championsvgc2026regzz").status_code == 404


@pytest.fixture
def base_speeds(monkeypatch):
    async def pokemon_data(_client, name):
        speed = {"charizard-mega-y": 100, "kingambit": 50}.get(name.lower())
        return {"base_stats": {"speed": speed} if speed else {}}

    monkeypatch.setattr(champions, "fetch_pokemon_data", pokemon_data)


def test_pokemon_sheet_distribution_sets_and_speed(api, db, base_speeds):
    db.tables["champions_builds"] = [
        {"format_id": VGC, "snapshot_date": "2026-12-18", "pokemon": "Charizard", "rank": 1, "share_pct": 60.0,
         "teams": 120, "item": "Charizardite Y", "ability": "Blaze", "moves": ["Heat Wave", "Solar Beam"]},
        {"format_id": VGC, "snapshot_date": "2026-12-11", "pokemon": "Charizard", "rank": 1, "share_pct": 50.0,
         "teams": 90, "item": "Choice Specs", "ability": "Blaze", "moves": ["Heat Wave"]},
    ]
    body = api.get(f"/api/champions/pokemon/charizard-mega-y?format={VGC}").json()
    summary = (body["name"], body["base_species"], body["mega"], body["date"])
    assert summary == ("Charizard-Mega-Y", "Charizard", True, "2026-11")
    assert [build["item"] for build in body["sets"]] == ["Charizardite Y"]
    assert body["abilities"] == [{"name": "Drought", "percent": 100.0}]
    assert body["natures"] == [] and body["spreads"] == []
    assert body["speed"] == {"base": 100, "neutral": 152, "positive": 167, "scarf": 250, "tailwind": 334,
                             "trick_room": 108, "meta": []}


def test_pokemon_sheet_missing_fields_are_empty_and_404_outside_roster(api, base_speeds):
    body = api.get(f"/api/champions/pokemon/Kingambit?format={VGC}").json()
    assert body["sets"] == [] and body["items"][0]["name"] == "Black Glasses"
    assert body["speed"]["positive"] == 112
    response = api.get(f"/api/champions/pokemon/Pikachu?format={VGC}")
    assert response.status_code == 404
    assert "não está liberado" in response.json()["detail"]
    assert api.get(f"/api/champions/pokemon/Heatran?format={VGC}").status_code == 404


def test_roster_and_teams(api):
    roster = api.get(f"/api/champions/roster?format={VGC}").json()["roster"]
    assert [row["pokemon"] for row in roster] == ["Charizard", "Kingambit", "Sneasler"]
    teams = api.get(f"/api/champions/teams?format={VGC}").json()
    assert teams["teams"][0]["pokemon"][0] == {"name": "Sneasler", "item": None, "ability": None, "moves": [],
                                               "spread": None}


def test_in_roster_accepts_megas_of_legal_species():
    ids = {repo.to_id("Charizard"), repo.to_id("Ninetales-Alola")}
    assert repo.in_roster("Charizard-Mega-Y", ids)
    assert repo.in_roster("Ninetales-Alola", ids)
    assert not repo.in_roster("Heatran", ids)


def test_recommend_champions_only_suggests_the_roster(api, auth_header, offline_pokeapi):  # noqa: F811
    response = api.post(
        "/api/recommend",
        json={"team": ["Kingambit"], "ruleset": "champions", "format": VGC, "limit": 5},
        headers=auth_header,
    )
    assert response.status_code == 200
    body = response.json()
    names = [body["recommended"]["name"], *[row["name"] for row in body["alternatives"]]]
    assert "Heatran" not in names
    assert set(names) <= {"Sneasler", "Charizard-Mega-Y"}
    assert body["recommended"]["tier"] == VGC


def test_recommend_without_ruleset_stays_on_smogon(api, auth_header, offline_pokeapi):  # noqa: F811
    response = api.post("/api/recommend", json={"team": ["Kingambit"], "tier": "gen9ou"}, headers=auth_header)
    assert response.status_code == 200
    assert response.json()["recommended"]["name"] == "Great Tusk"
