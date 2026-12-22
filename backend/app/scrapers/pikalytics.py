"""Win rate do Pikalytics → champions_win_rates.

Cada página é validada antes de gravar. Um formato que o Pikalytics não cobre (404) é pulado; qualquer outra falha
deixa a execução vermelha sem gravar nada daquele formato.

O win rate fica em tabela própria (champions_win_rates), não em smogon_stats: vem de outra fonte, cobre só os 50 mais
usados e é atualizado em outra etapa do workflow.
"""

import logging
from typing import Dict, List, Optional

from app.core.supabase import get_supabase
from app.scrapers.common import HttpClient, NotFound, SyncError, month_argument, resolve_month, run_cli, write_rows
from app.scrapers.pikalytics_parser import (
    PikalyticsFormatError,
    parse_format_code,
    parse_win_rates,
)
from app.services.champions_repository import FORMATS_TABLE, WIN_RATES_TABLE

logger = logging.getLogger(__name__)

PAGE_URL = "https://www.pikalytics.com/ai/pokedex/{format_id}"


def format_rows(format_id: str, month: str, markdown: str) -> List[dict]:
    """Linhas validadas de um formato; PikalyticsFormatError se a página não bater."""
    code = parse_format_code(markdown)
    if code and code != format_id:
        raise PikalyticsFormatError(f"A página é de '{code}', não de '{format_id}'.")
    rates = [{**rate, "format_id": format_id, "date_month": f"{month}-01"} for rate in parse_win_rates(markdown)]
    if not rates:
        raise PikalyticsFormatError(f"{format_id}: página sem win rate.")
    return rates


def run_sync(month: Optional[str] = None, client: Optional[HttpClient] = None) -> Dict[str, int]:
    month = resolve_month(month)
    sb, client = get_supabase(), client or HttpClient()
    format_ids = [row["id"] for row in sb.table(FORMATS_TABLE).select("id").execute().data or []]
    if not format_ids:
        raise SyncError("champions_formats está vazia: rode update_champions antes.")

    summary, errors = {}, []
    for format_id in format_ids:
        try:
            rows = format_rows(format_id, month, client.get(PAGE_URL.format(format_id=format_id)).text)
        except NotFound:
            logger.warning("Pikalytics não cobre %s; formato pulado.", format_id)
            continue
        except (SyncError, PikalyticsFormatError) as error:
            logger.error("Pikalytics %s: %s", format_id, error)
            errors.append(f"{format_id}: {error}")
            continue
        write_rows(sb, WIN_RATES_TABLE, rows, on_conflict="format_id,pokemon,date_month")
        summary[format_id] = len(rows)
        logger.info("Pikalytics %s: %d win rates", format_id, len(rows))

    if errors:
        raise SyncError("; ".join(errors))
    return summary


if __name__ == "__main__":
    # Uso: python -m app.scrapers.pikalytics [AAAA-MM]
    run_cli("Win rate do Pikalytics", lambda: run_sync(month_argument()))
