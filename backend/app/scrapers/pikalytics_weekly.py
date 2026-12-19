"""Snapshot semanal do Pikalytics para o formato padrão do Champions (o VGC vigente).

Grava em champions_usage_snapshots o tier list (rank, letra, uso, brought, win rate e lead). Times e builds vêm do
Limitless (scrapers/limitless.py). Tudo é baixado e validado antes de qualquer escrita; o snapshot de uma data nunca
é sobrescrito.

Fontes: /ai/pokedex (o código do formato padrão), /ai/tier-list (Markdown) e /tier-list (só para o lead e o nome no
padrão do Showdown, que vêm nos atributos data-* da tabela).
"""

import logging
import sys
from typing import Dict, Optional

from app.scrapers.pikalytics import Client
from app.scrapers.pikalytics_parser import (
    PikalyticsFormatError,
    merge_tier_list,
    parse_format_code,
    parse_tier_list,
    parse_tier_table,
)
from app.scrapers.update_champions import SyncError, describe_format, supabase
from app.services.champions_repository import FORMATS_TABLE, SNAPSHOTS_TABLE

logger = logging.getLogger(__name__)

BASE = "https://www.pikalytics.com"
DEFAULT_FORMAT_URL = f"{BASE}/ai/pokedex"
TIER_LIST_URL = f"{BASE}/ai/tier-list"
TIER_TABLE_URL = f"{BASE}/tier-list"
_REGULATION_ROW = "| Format | Reg {regulation} |"


def collect(client: Client) -> Dict:
    """Baixa e valida tudo o que o snapshot grava. Levanta SyncError ou PikalyticsFormatError sem escrever nada."""
    format_id = parse_format_code(client.get(DEFAULT_FORMAT_URL))
    described = describe_format(format_id or "")
    if not described:
        raise PikalyticsFormatError(f"Formato padrão do Pikalytics fora do esperado: {format_id!r}")

    tier_markdown = client.get(TIER_LIST_URL)
    if _REGULATION_ROW.format(regulation=described["regulation"]) not in tier_markdown:
        raise PikalyticsFormatError(f"O tier list não é da Reg {described['regulation']} do formato padrão.")
    tier_list = parse_tier_list(tier_markdown)
    rows = merge_tier_list(tier_list, parse_tier_table(client.get(TIER_TABLE_URL)))
    snapshot_date = tier_list["updated"]
    snapshot = [{**row, "format_id": format_id, "snapshot_date": snapshot_date, "week_label": tier_list["week_label"]}
                for row in rows]

    return {"format": described, "snapshot": snapshot}


def register_format(described: dict, snapshot_date: str) -> None:
    """Cadastra o formato padrão como ativo e desativa os outros do mesmo modo com regulation mais antiga."""
    existing = supabase.table(FORMATS_TABLE).select("id, regulation, mode, start_date").execute().data or []
    month_start = f"{snapshot_date[:7]}-01"
    start = next((row["start_date"] for row in existing if row["id"] == described["id"] and row["start_date"]), None)
    supabase.table(FORMATS_TABLE).upsert(
        {**described, "active": True, "start_date": min(start or month_start, month_start), "end_date": None},
        on_conflict="id",
    ).execute()
    for row in existing:
        if row["mode"] == described["mode"] and row["regulation"] < described["regulation"]:
            retired = {"active": False, "end_date": month_start}
            supabase.table(FORMATS_TABLE).update(retired).eq("id", row["id"]).execute()


def run_sync(client: Optional[Client] = None) -> Dict[str, int]:
    try:
        data = collect(client or Client())
    except PikalyticsFormatError as error:
        raise SyncError(str(error)) from error
    format_id = data["format"]["id"]
    register_format(data["format"], data["snapshot"][0]["snapshot_date"])
    supabase.table(SNAPSHOTS_TABLE).upsert(
        data["snapshot"], on_conflict="format_id,snapshot_date,pokemon", ignore_duplicates=True,
    ).execute()
    summary = {"snapshot": len(data["snapshot"])}
    logger.info("Pikalytics semanal %s (%s): %s", format_id, data["snapshot"][0]["snapshot_date"], summary)
    return summary


if __name__ == "__main__":
    # Uso: python -m app.scrapers.pikalytics_weekly
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    try:
        run_sync()
    except SyncError as error:
        logger.error("Snapshot semanal do Pikalytics falhou: %s", error)
        sys.exit(1)
