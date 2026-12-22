import os
import time

import jwt
import pytest

# app.core.config exige estas variáveis já na importação.
os.environ.setdefault("SUPABASE_URL", "http://localhost:54321")
os.environ.setdefault("SUPABASE_SERVICE_ROLE_KEY", "test-service-role")
os.environ.setdefault("SUPABASE_JWT_SECRET", "test-jwt-secret-with-at-least-32-bytes")

from fastapi.testclient import TestClient  # noqa: E402

from app import main  # noqa: E402
from app.core import rate_limit  # noqa: E402
from app.core import supabase as core_supabase  # noqa: E402
from app.routers import pokemon_stats  # noqa: E402
from app.services import tier_model  # noqa: E402
from tests.fake_supabase import FakeSupabase, stats_row  # noqa: E402

ROWS = [
    stats_row("Great Tusk", "gen9ou", "2026-09", 30.0, {"Kingambit": 40.0, "Gholdengo": 20.0}),
    stats_row("Great Tusk", "gen9ou", "2026-10", 32.0, {"Kingambit": 45.0, "Gholdengo": 25.0}),
    stats_row("Kingambit", "gen9ou", "2026-10", 28.0, {"Great Tusk": 50.0, "Dragapult": 30.0}),
    stats_row("Gholdengo", "gen9ou", "2026-10", 26.0, {"Great Tusk": 35.0, "Dragapult": 20.0}),
    stats_row("Dragapult", "gen9ou", "2026-10", 24.0, {"Kingambit": 30.0, "Gholdengo": 30.0}),
    stats_row("Pikachu", "gen9uu", "2026-10", 5.0),
]


@pytest.fixture
def use_db(monkeypatch):
    """Faz o get_supabase() devolver um banco falso."""
    def use(db):
        monkeypatch.setattr(core_supabase, "_client", db)
        return db
    return use


@pytest.fixture
def fake_db(use_db, monkeypatch):
    db = use_db(FakeSupabase(ROWS))
    monkeypatch.setitem(pokemon_stats._names_cache, "value", None)
    monkeypatch.setattr(tier_model, "_cache", {})
    rate_limit.recommend_limiter.reset()
    rate_limit.public_limiter.reset()
    return db


@pytest.fixture
def client(fake_db):
    return TestClient(main.app)


def make_token(**claims):
    payload = {"sub": "test", "exp": int(time.time()) + 60, **claims}
    payload = {key: value for key, value in payload.items() if value is not None}
    return jwt.encode(payload, os.environ["SUPABASE_JWT_SECRET"], algorithm="HS256")


def bearer(token):
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def auth_header():
    """Sessão de usuário como o Supabase Auth emite (aud e role = authenticated)."""
    return bearer(make_token(aud="authenticated", role="authenticated"))
