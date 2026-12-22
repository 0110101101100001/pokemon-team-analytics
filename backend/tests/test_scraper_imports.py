"""O SUPABASE_JWT_SECRET é só da API: os scrapers rodam no GitHub Actions sem ele."""

import os
import pkgutil
import subprocess
import sys
from pathlib import Path

import pytest

from app import scrapers

BACKEND = Path(__file__).resolve().parents[1]
SCRAPERS = sorted(module.name for module in pkgutil.iter_modules(scrapers.__path__))


def import_without_jwt_secret(module: str) -> subprocess.CompletedProcess:
    # O secret vai vazio, e não ausente: se faltasse, o load_dotenv o leria do .env local e esconderia o erro.
    return subprocess.run(
        [sys.executable, "-c", f"import {module}"],
        cwd=BACKEND,
        env={**os.environ, "SUPABASE_JWT_SECRET": ""},
        capture_output=True,
        text=True,
        timeout=60,
    )


@pytest.mark.parametrize("name", SCRAPERS)
def test_scraper_imports_without_the_jwt_secret(name):
    result = import_without_jwt_secret(f"app.scrapers.{name}")
    assert result.returncode == 0, result.stderr


def test_api_refuses_to_start_without_the_jwt_secret():
    result = import_without_jwt_secret("app.main")
    assert result.returncode != 0
    assert "SUPABASE_JWT_SECRET" in result.stderr
