"""Uso mensal do Pokémon Champions no Showdown, publicado pela Smogon → smogon_stats (game='champions') e
champions_formats.

Os formatos são descobertos no índice chaos/ do mês (nada de lista fixa): entram as regulations oficiais do jogo,
VGC (duplas) e BSS (simples), em melhor de 1. O Bo3 repete o mesmo meta e os demais formatos do Showdown (OU, UU,
National Dex, Roster Ranch Rumble...) não existem no jogo.
"""

import datetime
import re
from typing import Dict, List, Optional

from app.core.supabase import get_supabase
from app.scrapers.common import HttpClient, SyncError, month_argument, resolve_month, run_cli, write_rows
from app.scrapers.smogon_stats import RATING, STATS_URL, sync_tiers
from app.services.champions_names import describe_format
from app.services.champions_repository import FORMATS_TABLE

CHAOS_FILE = re.compile(rf'href="(?P<format>gen9champions[a-z0-9]+)-{RATING}\.json"')


def discover_formats(index_html: str) -> List[str]:
    """IDs dos formatos do Champions no índice chaos/ do mês que têm o arquivo do corte RATING."""
    found = {match["format"] for match in CHAOS_FILE.finditer(index_html)}
    return sorted(format_id for format_id in found if describe_format(format_id))


def format_rows(format_ids: List[str], month: str, known: Dict[str, dict]) -> List[dict]:
    """champions_formats do mês: em cada modo, a regulation mais recente é a ativa; as outras ficam com end_date no
    último mês com dados. start_date é o primeiro mês em que o formato apareceu. `known` (linhas já gravadas) entra na
    escolha da ativa: um formato novo cadastrado pelo Pikalytics antes de o Smogon publicar o mês dele segue ativo."""
    described = [describe_format(format_id) for format_id in format_ids]
    newest = {}
    for row in [*described, *(row for row in known.values() if row.get("mode") and row.get("regulation"))]:
        current = newest.get(row["mode"])
        if current is None or row["regulation"] > current["regulation"]:
            newest[row["mode"]] = row
    first_day = datetime.date.fromisoformat(f"{month}-01")
    rows = []
    for row in described:
        active = newest[row["mode"]]["id"] == row["id"]
        start = known.get(row["id"], {}).get("start_date") or first_day.isoformat()
        rows.append({**row, "active": active, "start_date": min(start, first_day.isoformat()),
                     "end_date": None if active else first_day.isoformat()})
    return rows


def run_sync(month: Optional[str] = None, client: Optional[HttpClient] = None) -> Dict[str, int]:
    """Baixa, valida e grava os formatos do mês. SyncError se algum falhou, depois de gravar os outros."""
    month, client = resolve_month(month), client or HttpClient()
    index = f"{STATS_URL.format(month=month)}/chaos/"
    format_ids = discover_formats(client.get(index).text)
    if not format_ids:
        raise SyncError(f"Nenhum formato do Champions em {index}")

    written, errors = sync_tiers(client, month, format_ids, "champions")
    if written:
        sb = get_supabase()
        existing = sb.table(FORMATS_TABLE).select("id, start_date, regulation, mode").execute().data or []
        known = {row["id"]: row for row in existing}
        write_rows(sb, FORMATS_TABLE, format_rows(list(written), month, known), on_conflict="id")
    if errors:
        raise SyncError("; ".join(errors))
    return written


if __name__ == "__main__":
    # Uso: python -m app.scrapers.update_champions [AAAA-MM]
    run_cli("Sincronização do Champions", lambda: run_sync(month_argument()))
