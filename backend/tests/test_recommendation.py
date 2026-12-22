import pytest

from app.services import recommendation_service, tier_model
from app.services.champions_repository import in_roster
from tests.fake_supabase import FakeSupabase, stats_row

VGC = "gen9championsvgc2026regmc"
BSS = "gen9championsbssregmc"
CHAMPIONS_ROWS = [
    stats_row("Great Tusk", "gen9ou", "2026-10", 30.0, {"Kingambit": 40.0}),
    stats_row("Kingambit", "gen9ou", "2026-10", 28.0, {"Great Tusk": 50.0}),
    stats_row("Sneasler", VGC, "2026-11", 34.0, {"Kingambit": 50.0, "Charizard-Mega-Y": 20.0}),
    stats_row("Kingambit", VGC, "2026-11", 25.0, {"Sneasler": 60.0}),
    stats_row("Charizard-Mega-Y", VGC, "2026-11", 20.0, {"Sneasler": 30.0}),
    stats_row("Heatran", VGC, "2026-11", 10.0, {"Sneasler": 10.0}),
]
CHAMPIONS_TABLES = {
    "champions_formats": [
        {"id": BSS, "regulation": "M-C", "mode": "singles", "active": True},
        {"id": VGC, "regulation": "M-C", "mode": "doubles", "active": True},
    ],
    # Heatran é banido na M-C: tem uso registrado, mas não está no roster.
    "champions_roster": [{"format_id": VGC, "pokemon": name} for name in ("Sneasler", "Kingambit", "Charizard")],
}


@pytest.fixture
def offline_pokeapi(monkeypatch):
    async def type_system(_client):
        return ["ground", "dark", "steel"]

    async def pokemon_data(names):
        return {
            name: {"types": ["Ground"], "base_stats": {}, "sprite_url": None, "pokeapi_error": None}
            for name in names
        }

    monkeypatch.setattr(recommendation_service, "initialize_type_system", type_system)
    monkeypatch.setattr(recommendation_service, "fetch_many_pokemon_data", pokemon_data)
    monkeypatch.setattr(
        recommendation_service,
        "analyze_team_damage_profile",
        lambda _data, _types: {"missing": []},
    )


def test_tier_model_only_reads_the_latest_month(fake_db):
    model = tier_model.load_tier_model(fake_db, "gen9ou")
    assert model.date == "2026-10"
    assert model.usage_map["Great Tusk"] == 32.0
    assert model.by_usage[0] == "Great Tusk"


def test_tier_model_is_cached_until_a_new_month_arrives(fake_db):
    first = tier_model.load_tier_model(fake_db, "gen9ou")
    queries = fake_db.executed

    assert tier_model.load_tier_model(fake_db, "gen9ou") is first
    # Só a consulta da data mais recente roda de novo.
    assert fake_db.executed == queries + 1

    fake_db.rows.append({**stats_row("Great Tusk", "gen9ou", "2026-11", 40.0), "name_key": "great tusk"})
    refreshed = tier_model.load_tier_model(fake_db, "gen9ou")
    assert refreshed.date == "2026-11"
    assert list(tier_model._cache) == [("gen9ou", "2026-11")]


def test_tier_model_unknown_tier(fake_db):
    with pytest.raises(ValueError):
        tier_model.load_tier_model(fake_db, "gen9zu")


def test_recommend_requires_a_token(client):
    response = client.post("/api/recommend", json={"team": ["Great Tusk"], "tier": "gen9ou"})
    assert response.status_code == 401


def test_recommend_suggests_teammates_outside_the_team(client, auth_header, offline_pokeapi):
    response = client.post(
        "/api/recommend",
        json={"team": ["Great Tusk", "Kingambit"], "tier": "gen9ou", "limit": 2},
        headers=auth_header,
    )
    assert response.status_code == 200
    body = response.json()
    suggested = [body["recommended"]["name"], *(alt["name"] for alt in body["alternatives"])]
    assert suggested
    assert not {"Great Tusk", "Kingambit"} & set(suggested)
    # O time offline é todo Ground: os outros 17 tipos ficam faltando e entram na nota de cobertura.
    assert len(body["missing_types"]) == 17
    assert "Ground" not in body["missing_types"]


def test_recommend_unknown_tier_returns_404(client, auth_header, offline_pokeapi):
    response = client.post(
        "/api/recommend",
        json={"team": ["Great Tusk"], "tier": "gen9zu"},
        headers=auth_header,
    )
    assert response.status_code == 404


def test_recommend_returns_502_when_pokeapi_types_are_unavailable(client, auth_header, offline_pokeapi, monkeypatch):
    async def no_types(_client):
        return []

    monkeypatch.setattr(recommendation_service, "initialize_type_system", no_types)
    response = client.post("/api/recommend", json={"team": ["Great Tusk"], "tier": "gen9ou"}, headers=auth_header)
    assert response.status_code == 502


@pytest.fixture
def champions(client, use_db):
    """A API com os dois jogos no banco: o OU da Smogon e a M-C do Champions."""
    use_db(FakeSupabase(CHAMPIONS_ROWS, tables=CHAMPIONS_TABLES))
    return client


@pytest.mark.parametrize("extra", [{"format": VGC}, {}])  # sem formato, o VGC ativo
def test_recommend_champions_only_suggests_the_roster(champions, auth_header, offline_pokeapi, extra):
    response = champions.post(
        "/api/recommend",
        json={"team": ["Kingambit"], "ruleset": "champions", "limit": 5, **extra},
        headers=auth_header,
    )
    assert response.status_code == 200
    body = response.json()
    names = [body["recommended"]["name"], *[row["name"] for row in body["alternatives"]]]
    assert set(names) <= {"Sneasler", "Charizard-Mega-Y"}
    assert body["recommended"]["tier"] == VGC


def test_recommend_unknown_champions_format_returns_404(champions, auth_header, offline_pokeapi):
    request = {"team": ["Kingambit"], "ruleset": "champions", "format": "gen9championsvgc2026regzz"}
    assert champions.post("/api/recommend", json=request, headers=auth_header).status_code == 404


def test_recommend_without_ruleset_stays_on_smogon(champions, auth_header, offline_pokeapi):
    response = champions.post("/api/recommend", json={"team": ["Kingambit"], "tier": "gen9ou"}, headers=auth_header)
    assert response.status_code == 200
    assert response.json()["recommended"]["name"] == "Great Tusk"


def test_in_roster_accepts_megas_of_legal_species():
    ids = {"charizard", "ninetalesalola"}
    assert in_roster("Charizard-Mega-Y", ids)
    assert in_roster("Ninetales-Alola", ids)
    assert not in_roster("Heatran", ids)
