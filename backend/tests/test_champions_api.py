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


def MEMBER(species, form=None, item=None):
    return {"species": species, "form": form or species, "item": item, "ability": None, "moves": ["Protect"],
            "mega": bool(form), "nature": "Jolly"}


def build_row(form, teams, **extra):
    return {"format_id": VGC, "computed_at": "2026-12-16T09:00:00+00:00", "species": form.split("-Mega")[0],
            "form": form, "types": extra.pop("types", ["Fire"]), "mega": "-Mega" in form, "item": None,
            "ability": None, "moves": ["Protect"], "teams": teams, "species_teams": teams, "share_of_species": 100.0,
            "wins": 1, "losses": 1, "win_rate": 50.0, "win_delta": 0.0, "nature": None, "nature_share": None,
            "points": None, "partners": [], "super_effective": [], "resisted": [], "targets": 30, "tier": None,
            **extra}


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
    "champions_tournaments": [
        {"id": "t1", "format_id": VGC, "name": "Tour", "date": "2026-12-15T18:00:00Z", "players": 64,
         "url": "https://play.limitlesstcg.com/tournament/t1"},
    ],
    "champions_teams": [
        {"tournament_id": "t1", "player_id": "sela", "format_id": VGC, "player_name": "Sela", "country": "BR",
         "placing": 1, "wins": 7, "losses": 1, "ties": 0, "archetypes": ["sun", "tailwind"], "score": 5.25,
         "top_rank": 1, "source_url": "https://play.limitlesstcg.com/tournament/t1/player/sela/teamlist",
         "pokemon": [MEMBER("Charizard", "Charizard-Mega-Y", "Charizardite Y"), MEMBER("Sneasler")]},
        {"tournament_id": "t1", "player_id": "ana", "format_id": VGC, "player_name": "Ana", "country": None,
         "placing": 2, "wins": 6, "losses": 2, "ties": 0, "archetypes": ["trick_room"], "score": 4.0,
         "top_rank": 2, "source_url": "https://play.limitlesstcg.com/tournament/t1/player/ana/teamlist",
         "pokemon": [MEMBER("Kingambit"), MEMBER("Sneasler")]},
        {"tournament_id": "t1", "player_id": "zeca", "format_id": VGC, "player_name": "Zeca", "country": None,
         "placing": None, "wins": 0, "losses": 3, "ties": 0, "archetypes": [], "score": None, "top_rank": None,
         "source_url": "https://play.limitlesstcg.com/tournament/t1/player/zeca/teamlist",
         "pokemon": [MEMBER("Kingambit")]},
    ],
    "champions_team_summary": [
        {"format_id": VGC, "computed_at": "2026-12-16T09:00:00+00:00", "payload": {
            "computed_at": "2026-12-16T09:00:00+00:00", "teams": 3, "tournaments": 1, "top_size": 3,
            "archetypes": [{"key": "sun", "label": "Sol", "teams": 1, "percent": 33.3,
                            "example": {"tournament_id": "t1", "player_id": "sela"}}],
            "pairs": [{"pokemon": ["Kingambit", "Sneasler"], "teams": 1, "percent": 33.3}],
            "cores": [],
            "highlights": {"top_pokemon": {"pokemon": "Sneasler", "percent": 66.7}, "top_mega": None},
        }},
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
        build_row("Charizard-Mega-Y", 120, item="Charizardite Y"),
        build_row("Charizard", 90, item="Choice Specs"),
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


def test_roster(api):
    roster = api.get(f"/api/champions/roster?format={VGC}").json()["roster"]
    assert [row["pokemon"] for row in roster] == ["Charizard", "Kingambit", "Sneasler"]


def test_teams_are_the_ranked_ones_with_filters_combined(api):
    body = api.get(f"/api/champions/teams?format={VGC}").json()
    assert (body["source"], body["total"], body["pages"]) == ("Limitless", 2, 1)
    assert [team["player_id"] for team in body["teams"]] == ["sela", "ana"]
    assert body["teams"][0]["tournament"]["players"] == 64
    only_sneasler = api.get(f"/api/champions/teams?format={VGC}&pokemon=Sneasler").json()["teams"]
    assert len(only_sneasler) == 2
    both = api.get(f"/api/champions/teams?format={VGC}&pokemon=Sneasler&archetype=trick_room").json()["teams"]
    assert [team["player_id"] for team in both] == ["ana"]
    # A espécie base acha a Mega.
    mega = api.get(f"/api/champions/teams?format={VGC}&pokemon=Charizard").json()["teams"]
    assert [team["player_id"] for team in mega] == ["sela"]


def test_single_team_and_404(api):
    team = api.get("/api/champions/teams/t1/zeca").json()
    assert team["player_name"] == "Zeca" and team["tournament"]["name"] == "Tour"
    assert api.get("/api/champions/teams/t1/ninguem").status_code == 404


def test_teams_summary_embeds_example_teams(api):
    body = api.get(f"/api/champions/teams/summary?format={VGC}").json()
    assert body["archetypes"][0]["example"]["player_id"] == "sela"
    assert body["top_pokemon"] == {"pokemon": "Sneasler", "percent": 66.7} and body["top_mega"] is None
    assert body["pairs"][0]["percent"] == 33.3
    assert api.get(f"/api/champions/teams/summary?format={BSS}").status_code == 404


def test_builds_filter_sort_and_page(api, db):
    db.tables["champions_builds"] = [
        build_row("Charizard-Mega-Y", 120, item="Charizardite Y", tier="S", win_rate=55.0),
        build_row("Kingambit", 80, types=["Dark", "Steel"], tier="A", win_rate=60.0, moves=["Sucker Punch"]),
        *[build_row(f"Sneasler{index}", 31, types=["Fighting", "Poison"]) for index in range(60)],
    ]
    body = api.get(f"/api/champions/builds?format={VGC}").json()
    assert (body["total"], body["pages"], len(body["builds"])) == (62, 2, 50)
    assert body["builds"][0]["form"] == "Charizard-Mega-Y"
    assert api.get(f"/api/champions/builds?format={VGC}&sort=win_rate").json()["builds"][0]["form"] == "Kingambit"
    assert [b["form"] for b in api.get(f"/api/champions/builds?format={VGC}&mega=true").json()["builds"]] == [
        "Charizard-Mega-Y"]
    assert api.get(f"/api/champions/builds?format={VGC}&type=steel").json()["total"] == 1
    assert api.get(f"/api/champions/builds?format={VGC}&q=sucker").json()["builds"][0]["form"] == "Kingambit"
    assert api.get(f"/api/champions/builds?format={VGC}&tier=S").json()["total"] == 1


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
