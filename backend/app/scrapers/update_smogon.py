"""Uso mensal dos tiers da Geração 9, publicado pela Smogon → smogon_stats (game='sv')."""

from typing import Dict, Optional

from app.scrapers.common import HttpClient, SyncError, month_argument, resolve_month, run_cli
from app.scrapers.smogon_stats import sync_tiers

# Os mesmos do seletor competitivo do site.
TIERS = ["gen9ou", "gen9ubers", "gen9uu", "gen9ru", "gen9nu", "gen9pu", "gen9lc", "gen9doublesou"]


def run_sync(month: Optional[str] = None, client: Optional[HttpClient] = None) -> Dict[str, int]:
    """Baixa, valida e grava os tiers do mês. SyncError se algum falhou, depois de tentar os outros."""
    written, errors = sync_tiers(client or HttpClient(), resolve_month(month), TIERS, "sv")
    if errors:
        raise SyncError("; ".join(errors))
    return written


if __name__ == "__main__":
    # Uso: python -m app.scrapers.update_smogon [AAAA-MM]
    run_cli("Sincronização da Smogon", lambda: run_sync(month_argument()))
