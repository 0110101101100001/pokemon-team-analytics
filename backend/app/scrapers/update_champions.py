"""Uso mensal do Pokémon Champions no Showdown, publicado pelo Smogon → smogon_stats (game='champions') e
champions_formats.

Os formatos são descobertos no índice chaos/ do mês (nada de lista fixa): entram as regulations oficiais do jogo,
VGC (duplas) e BSS (simples), em melhor de 1. O Bo3 repete o mesmo meta e os demais formatos do Showdown (OU, UU,
National Dex, Roster Ranch Rumble...) não existem no jogo. Os números vêm dos arquivos de moveset em texto, os
mesmos do update_smogon, para os nomes de itens, golpes e habilidades saírem iguais aos da Smogon.
"""

import datetime
import logging
import re
from typing import Dict, List, Optional

from app.core.config import SMOGON_STATS_TABLE
from app.core.supabase import get_supabase
from app.scrapers.common import HttpClient, SyncError, month_argument, resolve_month, run_cli, write_rows
from app.scrapers.update_smogon import STATS_URL, parse_general_stats, parse_moveset_stats
from app.services.champions_names import describe_format
from app.services.champions_repository import FORMATS_TABLE

logger = logging.getLogger(__name__)

# Um corte só para todos os formatos: 1500 é o corte "geral" do Smogon e mantém amostra grande mesmo nos formatos
# menores (BSS); 1630/1760 ficam restritos ao topo da ladder.
RATING = 1500
CHAOS_FILE = re.compile(rf'href="(?P<format>gen9champions[a-z0-9]+)-{RATING}\.json"')


def discover_formats(index_html: str) -> List[str]:
    """IDs dos formatos do Champions no índice chaos/ do mês que têm o arquivo do corte RATING."""
    found = {match["format"] for match in CHAOS_FILE.finditer(index_html)}
    return sorted(format_id for format_id in found if describe_format(format_id))


def stats_rows(format_id: str, month: str, moveset_txt: str, general_txt: str) -> List[dict]:
    """Linhas de smogon_stats de um formato; falha se o arquivo vier vazio ou sem uso."""
    moveset = parse_moveset_stats(moveset_txt)
    general = parse_general_stats(general_txt)
    if not moveset or not general:
        raise SyncError(f"{format_id}: arquivo do Smogon vazio ({len(moveset)} no moveset, {len(general)} no uso)")
    return [
        {
            "name": poke["name"],
            "tier": format_id,
            "game": "champions",
            "date_month": f"{month}-01",
            "raw_count": poke["raw_count"],
            "usage_percent": general.get(poke["name"], {}).get("usage_percentage"),
            "abilities": poke["abilities"],
            "items": poke["items"],
            "spreads": poke["spreads"],
            "moves": poke["moves"],
            "tera_types": poke["tera_types"],
            "teammates": poke["teammates"],
            "checks_and_counters": poke["checks_and_counters"],
        }
        for poke in moveset
    ]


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
    """Baixa, valida e grava todos os formatos do mês. Qualquer falha levanta SyncError depois de tentar os outros
    formatos; um formato que falhou não tem as linhas antigas apagadas."""
    month = resolve_month(month)
    sb, client = get_supabase(), client or HttpClient()
    base = STATS_URL.format(month=month)

    format_ids = discover_formats(client.get(f"{base}/chaos/").text)
    if not format_ids:
        raise SyncError(f"Nenhum formato do Champions em {base}/chaos/")

    errors, written = [], {}
    for format_id in format_ids:
        try:
            moveset = client.get(f"{base}/moveset/{format_id}-{RATING}.txt").text
            general = client.get(f"{base}/{format_id}-{RATING}.txt").text
            rows = stats_rows(format_id, month, moveset, general)
        except SyncError as error:
            logger.error("Champions %s: %s", format_id, error)
            errors.append(f"{format_id}: {error}")
            continue
        # Só apaga o mês depois de o arquivo novo ter sido validado: some quem saiu do uso, nada mais.
        sb.table(SMOGON_STATS_TABLE).delete().eq("tier", format_id).eq("date_month", f"{month}-01").execute()
        write_rows(sb, SMOGON_STATS_TABLE, rows, on_conflict="name,tier,date_month")
        written[format_id] = len(rows)
        logger.info("Champions %s: %d Pokémon gravados", format_id, len(rows))

    if not written:
        raise SyncError("; ".join(errors))
    existing = sb.table(FORMATS_TABLE).select("id, start_date, regulation, mode").execute().data or []
    known = {row["id"]: row for row in existing}
    write_rows(sb, FORMATS_TABLE, format_rows(list(written), month, known), on_conflict="id")

    if errors:
        raise SyncError("; ".join(errors))
    return written


if __name__ == "__main__":
    # Uso: python -m app.scrapers.update_champions [AAAA-MM]
    run_cli("Sincronização do Champions", lambda: run_sync(month_argument()))
