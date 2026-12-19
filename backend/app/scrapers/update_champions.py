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
import sys
from typing import Dict, List, Optional

import requests

from app.scrapers.update_smogon import (
    UPSERT_BATCH_SIZE,
    parse_general_stats,
    parse_moveset_stats,
    previous_month,
    supabase,
)

logger = logging.getLogger(__name__)

STATS_URL = "https://www.smogon.com/stats/{month}"
# Um corte só para todos os formatos: 1500 é o corte "geral" do Smogon e mantém amostra grande mesmo nos formatos
# menores (BSS); 1630/1760 ficam restritos ao topo da ladder.
RATING = 1500
REQUEST_TIMEOUT_S = 60
# Identifica o projeto para quem publica os dados (Smogon e Pikalytics).
USER_AGENT = "Smearglepedia/1.0 (+https://smearglepediaa.netlify.app)"
MONTH = re.compile(r"^\d{4}-(0[1-9]|1[0-2])$")

# gen9championsvgc2026regmc, gen9championsbssregmc. Sem sufixo: o "bo3" fica de fora.
FORMAT_ID = re.compile(r"^gen9champions(?P<kind>vgc(?P<year>\d{4})|bss)reg(?P<reg>[a-z]{2})$")
CHAOS_FILE = re.compile(rf'href="(?P<format>gen9champions[a-z0-9]+)-{RATING}\.json"')


class SyncError(RuntimeError):
    """Falha que deve deixar a execução vermelha."""


def describe_format(format_id: str) -> Optional[dict]:
    """Linha de champions_formats para um ID do Showdown, ou None se não for VGC/BSS."""
    match = FORMAT_ID.match(format_id)
    if not match:
        return None
    regulation = f"{match['reg'][0].upper()}-{match['reg'][1].upper()}"
    if match["year"]:
        return {"id": format_id, "label": f"VGC {match['year']} Reg {regulation}", "regulation": regulation,
                "mode": "doubles"}
    return {"id": format_id, "label": f"BSS Reg {regulation}", "regulation": regulation, "mode": "singles"}


def discover_formats(index_html: str) -> List[str]:
    """IDs dos formatos do Champions no índice chaos/ do mês que têm o arquivo do corte RATING."""
    found = {match["format"] for match in CHAOS_FILE.finditer(index_html)}
    return sorted(format_id for format_id in found if describe_format(format_id))


def _get(session: requests.Session, url: str) -> requests.Response:
    response = session.get(url, timeout=REQUEST_TIMEOUT_S)
    if response.status_code != 200:
        raise SyncError(f"{url} respondeu HTTP {response.status_code}")
    return response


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


def run_sync(month: Optional[str] = None, session: Optional[requests.Session] = None) -> dict:
    """Baixa, valida e grava todos os formatos do mês. Qualquer falha levanta SyncError depois de tentar os outros
    formatos; um formato que falhou não tem as linhas antigas apagadas."""
    month = month or previous_month()
    if not MONTH.match(month):
        raise SyncError(f"Mês inválido: {month!r} (use AAAA-MM)")
    session = session or requests.Session()
    session.headers["User-Agent"] = USER_AGENT
    base = STATS_URL.format(month=month)

    format_ids = discover_formats(_get(session, f"{base}/chaos/").text)
    if not format_ids:
        raise SyncError(f"Nenhum formato do Champions em {base}/chaos/")

    errors, written = [], {}
    for format_id in format_ids:
        try:
            moveset = _get(session, f"{base}/moveset/{format_id}-{RATING}.txt").text
            general = _get(session, f"{base}/{format_id}-{RATING}.txt").text
            rows = stats_rows(format_id, month, moveset, general)
        except (SyncError, requests.RequestException) as error:
            logger.error("Champions %s: %s", format_id, error)
            errors.append(f"{format_id}: {error}")
            continue
        # Só apaga o mês depois de o arquivo novo ter sido validado: some quem saiu do uso, nada mais.
        supabase.table("smogon_stats").delete().eq("tier", format_id).eq("date_month", f"{month}-01").execute()
        for start in range(0, len(rows), UPSERT_BATCH_SIZE):
            supabase.table("smogon_stats").upsert(
                rows[start:start + UPSERT_BATCH_SIZE], on_conflict="name,tier,date_month"
            ).execute()
        written[format_id] = len(rows)
        logger.info("Champions %s: %d Pokémon gravados", format_id, len(rows))

    if not written:
        raise SyncError("; ".join(errors))
    existing = supabase.table("champions_formats").select("id, start_date, regulation, mode").execute().data or []
    known = {row["id"]: row for row in existing}
    supabase.table("champions_formats").upsert(format_rows(list(written), month, known), on_conflict="id").execute()

    if errors:
        raise SyncError("; ".join(errors))
    return {"month": month, "formats": written}


if __name__ == "__main__":
    # Uso: python -m app.scrapers.update_champions [AAAA-MM]
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    try:
        summary = run_sync(sys.argv[1] if len(sys.argv) > 1 else None)
    except SyncError as error:
        logger.error("Sincronização do Champions falhou: %s", error)
        sys.exit(1)
    logger.info("Sincronização do Champions (%s): %s", summary["month"], summary["formats"])
