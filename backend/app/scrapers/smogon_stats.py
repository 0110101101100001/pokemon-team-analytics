"""Arquivos mensais de uso da Smogon → smogon_stats.

Compartilhado por update_smogon (tiers da Geração 9) e update_champions (formatos do Champions). Os números vêm dos
arquivos de moveset e de uso em texto, onde itens, golpes e habilidades têm o nome por extenso.
"""

import logging
import re
from typing import Dict, List, Tuple

from app.core.config import SMOGON_STATS_TABLE
from app.core.supabase import get_supabase
from app.scrapers.common import HttpClient, SyncError, write_rows

logger = logging.getLogger(__name__)

STATS_URL = "https://www.smogon.com/stats/{month}"
# Corte de rating de todos os arquivos: o 1500 é o "geral" da Smogon. O 0 conta as contas recém-criadas, e o 1630 e o
# 1760 deixam amostra pequena nos formatos menores.
RATING = 1500

RAW_COUNT = "Raw count:"
# Seções no formato "<nome> <pct>%" e a coluna de cada uma. Spreads tem natures com '/': Jolly:0/252/4/0/0/252.
PERCENT_SECTIONS = {
    "Abilities": "abilities",
    "Items": "items",
    "Moves": "moves",
    "Tera Types": "tera_types",
    "Teammates": "teammates",
    "Spreads": "spreads",
}
COUNTERS_SECTION = "Checks and Counters"
SECTIONS = {*PERCENT_SECTIONS, COUNTERS_SECTION}

_PERCENT = re.compile(r"(.+?)\s+([\d.]+)%")
_COUNTER = re.compile(r"(.+?)\s+([\d.]+)\s+\([\d.]+±[\d.]+\)")
_COUNTER_DETAIL = re.compile(r"\(([\d.]+)%\s+KOed\s+/\s+([\d.]+)%\s+switched out\)")


def _content_lines(text: str) -> List[str]:
    """Linhas do quadro em texto, sem as barras laterais e sem os separadores (+---+)."""
    stripped = (line.strip("|").strip() for line in text.splitlines())
    return [line for line in stripped if line.strip("-+ ")]


def parse_moveset_stats(text: str) -> List[dict]:
    """Um dicionário por Pokémon, com as colunas de smogon_stats que saem do arquivo de moveset.

    O separador do quadro aparece entre todas as subseções, então um Pokémon novo é reconhecido pela linha seguinte ao
    nome, que é sempre "Raw count".
    """
    lines = _content_lines(text)
    parsed: List[dict] = []
    section = None
    for line, following in zip(lines, [*lines[1:], ""]):
        if following.startswith(RAW_COUNT):
            parsed.append({"name": line, "raw_count": int(following[len(RAW_COUNT):]),
                           **{column: {} for column in PERCENT_SECTIONS.values()}, "checks_and_counters": []})
            section = None
        elif line in SECTIONS:
            section = line
        elif section in PERCENT_SECTIONS and (match := _PERCENT.match(line)):
            parsed[-1][PERCENT_SECTIONS[section]][match[1]] = float(match[2])
        elif section == COUNTERS_SECTION and (match := _COUNTER.match(line)):
            detail = _COUNTER_DETAIL.search(following)
            parsed[-1]["checks_and_counters"].append({
                "pokemon": match[1],
                "score": float(match[2]),
                "ko_pct": float(detail[1]) if detail else 0.0,
                "switch_pct": float(detail[2]) if detail else 0.0,
            })
    return parsed


def parse_usage(text: str) -> Dict[str, float]:
    """Uso (%) de cada Pokémon no arquivo geral: "| 1 | Great Tusk | 32.10% | ..."."""
    usage = {}
    for line in text.splitlines():
        cells = [cell.strip() for cell in line.split("|") if cell.strip()]
        if len(cells) >= 4 and cells[0].isdigit():
            usage[cells[1]] = float(cells[2].rstrip("%"))
    return usage


def stats_rows(tier: str, month: str, game: str, moveset_txt: str, usage_txt: str) -> List[dict]:
    """Linhas de smogon_stats de um tier; SyncError se um dos arquivos vier vazio ou fora do formato."""
    try:
        moveset, usage = parse_moveset_stats(moveset_txt), parse_usage(usage_txt)
    except ValueError as error:
        raise SyncError(f"arquivo da Smogon fora do formato ({error})") from error
    if not moveset or not usage:
        raise SyncError(f"arquivo da Smogon vazio ({len(moveset)} no moveset, {len(usage)} no uso)")
    return [
        {**poke, "tier": tier, "game": game, "date_month": f"{month}-01", "usage_percent": usage.get(poke["name"])}
        for poke in moveset
    ]


def sync_tiers(client: HttpClient, month: str, tiers: List[str], game: str) -> Tuple[Dict[str, int], List[str]]:
    """Troca as linhas do mês em cada tier. Devolve quantos Pokémon entraram por tier e os erros: um tier que falha
    mantém as linhas que tinha e não impede os outros."""
    sb, base = get_supabase(), STATS_URL.format(month=month)
    written, errors = {}, []
    for tier in tiers:
        try:
            moveset = client.get(f"{base}/moveset/{tier}-{RATING}.txt").text
            usage = client.get(f"{base}/{tier}-{RATING}.txt").text
            rows = stats_rows(tier, month, game, moveset, usage)
        except SyncError as error:
            logger.error("Smogon %s: %s", tier, error)
            errors.append(f"{tier}: {error}")
            continue
        # Só depois de validar o arquivo novo: some quem saiu do uso, nada mais.
        sb.table(SMOGON_STATS_TABLE).delete().eq("tier", tier).eq("date_month", f"{month}-01").execute()
        write_rows(sb, SMOGON_STATS_TABLE, rows, on_conflict="name,tier,date_month")
        written[tier] = len(rows)
        logger.info("Smogon %s: %d Pokémon gravados", tier, len(rows))
    return written, errors
