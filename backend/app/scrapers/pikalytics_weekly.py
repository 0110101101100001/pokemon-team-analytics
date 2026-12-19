"""Snapshot semanal do Pikalytics para o formato padrão do Champions (o VGC vigente).

Grava em champions_usage_snapshots o tier list (rank, letra, uso, brought, win rate e lead), em champions_builds as
três builds mais comuns de cada Pokémon do tier list e do roster do formato (quem está fora do tier list também tem
builds no Pikalytics, de menos times) e em champions_teams os top times de torneio. Tudo é baixado e
validado antes de qualquer escrita; os snapshots e as builds de uma data nunca são sobrescritos.

Fontes: /ai/pokedex (o código do formato padrão), /ai/tier-list (Markdown), /tier-list (só para o lead e o nome no
padrão do Showdown, que vêm nos atributos data-* da tabela), /ai/topteams e /ai/pokedex/<formato>/<Pokémon>. O
Pikalytics não tem lista de builds, então são uma requisição por Pokémon do tier list (no máximo uma por segundo).
"""

import logging
import re
import sys
from typing import Callable, Dict, Iterable, List, Optional
from urllib.parse import quote

from app.scrapers.pikalytics import Client, NotCovered
from app.scrapers.pikalytics_parser import (
    PikalyticsFormatError,
    merge_tier_list,
    parse_builds,
    parse_format_code,
    parse_tier_list,
    parse_tier_table,
    parse_top_teams,
)
from app.scrapers.update_champions import SyncError, describe_format, supabase
from app.services.champions_repository import BUILDS_TABLE, FORMATS_TABLE, ROSTER_TABLE, SNAPSHOTS_TABLE, TEAMS_TABLE

logger = logging.getLogger(__name__)

BASE = "https://www.pikalytics.com"
DEFAULT_FORMAT_URL = f"{BASE}/ai/pokedex"
TIER_LIST_URL = f"{BASE}/ai/tier-list"
TIER_TABLE_URL = f"{BASE}/tier-list"
TOP_TEAMS_URL = f"{BASE}/ai/topteams"
POKEMON_URL = BASE + "/ai/pokedex/{format_id}/{pokemon}"
_REGULATION_ROW = "| Format | Reg {regulation} |"
# As Megas não têm página própria de builds: as delas estão na página da espécie, com a Mega Stone.
_MEGA = re.compile(r"-Mega(?:-[XYZ])?$")


def build_species(tier_rows: List[dict], roster: Iterable[str]) -> List[str]:
    """Espécies cujas builds são baixadas: as do tier list, na ordem dele, e depois as outras do roster."""
    names = [row["pokemon"] for row in tier_rows]
    seen = set(names)
    for name in sorted(filter(None, roster)):
        if name not in seen and not _MEGA.search(name):
            seen.add(name)
            names.append(name)
    return names


def roster_species(format_id: str) -> List[str]:
    rows = supabase.table(ROSTER_TABLE).select("pokemon").eq("format_id", format_id).execute().data or []
    return [row.get("pokemon") for row in rows]


def collect(client: Client, roster_of: Callable[[str], Iterable[str]] = lambda _format_id: ()) -> Dict:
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

    top = parse_top_teams(client.get(TOP_TEAMS_URL))
    teams = [{
        "format_id": format_id, "date": top["updated"] or snapshot_date, "placement": None, "record": team["record"],
        "wins": team["wins"], "losses": team["losses"], "player": team["player"], "event": team["event"],
        "pokemon": team["pokemon"], "event_url": team["event_url"], "source_url": f"{BASE}/topteams",
    } for team in top["teams"]]

    builds: List[dict] = []
    for pokemon in build_species(rows, roster_of(format_id)):
        try:
            page = client.get(POKEMON_URL.format(format_id=format_id, pokemon=quote(pokemon)))
        except NotCovered:
            logger.warning("Pikalytics sem página de %s em %s; builds puladas.", pokemon, format_id)
            continue
        builds += [{**build, "format_id": format_id, "snapshot_date": snapshot_date, "pokemon": pokemon}
                   for build in parse_builds(page)]

    return {"format": described, "snapshot": snapshot, "teams": teams, "builds": builds}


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
        data = collect(client or Client(), roster_species)
    except PikalyticsFormatError as error:
        raise SyncError(str(error)) from error
    format_id = data["format"]["id"]
    register_format(data["format"], data["snapshot"][0]["snapshot_date"])
    supabase.table(SNAPSHOTS_TABLE).upsert(
        data["snapshot"], on_conflict="format_id,snapshot_date,pokemon", ignore_duplicates=True,
    ).execute()
    if data["builds"]:
        supabase.table(BUILDS_TABLE).upsert(
            data["builds"], on_conflict="format_id,snapshot_date,pokemon,rank", ignore_duplicates=True,
        ).execute()
    supabase.table(TEAMS_TABLE).upsert(data["teams"], on_conflict="format_id,event,player").execute()
    summary = {"snapshot": len(data["snapshot"]), "builds": len(data["builds"]), "teams": len(data["teams"])}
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
