"""Times recentes de torneio e win rate do Pikalytics → champions_teams e champions_win_rates.

Regras de uso: User-Agent do projeto, no máximo uma requisição por segundo, nova tentativa com espera crescente e
validação da página antes de gravar. Um formato que o Pikalytics não cobre (404) é pulado; qualquer outra falha deixa
a execução vermelha sem gravar nada daquele formato.

O win rate fica em tabela própria (champions_win_rates), não em smogon_stats: vem de outra fonte, cobre só os 50 mais
usados e é atualizado em outra etapa do workflow.
"""

import logging
import sys
import time
from typing import Dict, Optional

import requests

from app.scrapers.pikalytics_parser import (
    PikalyticsFormatError,
    parse_format_code,
    parse_teams,
    parse_updated,
    parse_win_rates,
)
from app.scrapers.update_champions import MONTH, REQUEST_TIMEOUT_S, USER_AGENT, SyncError, previous_month, supabase
from app.services.champions_repository import FORMATS_TABLE, TEAMS_TABLE, WIN_RATES_TABLE

logger = logging.getLogger(__name__)

PAGE_URL = "https://www.pikalytics.com/ai/pokedex/{format_id}"
MIN_INTERVAL_S = 1.0
RETRIES = 3


class NotCovered(Exception):
    """O Pikalytics não tem página para o formato."""


class Client:
    """Uma requisição por segundo, com nova tentativa em 429, 5xx e falha de rede."""

    def __init__(self, session: Optional[requests.Session] = None, sleep=time.sleep, clock=time.monotonic):
        self.session = session or requests.Session()
        self.session.headers["User-Agent"] = USER_AGENT
        self.sleep, self.clock, self.last = sleep, clock, None

    def get(self, url: str) -> str:
        for attempt in range(RETRIES):
            if self.last is not None:
                self.sleep(max(0.0, MIN_INTERVAL_S - (self.clock() - self.last)))
            self.last = self.clock()
            try:
                response = self.session.get(url, timeout=REQUEST_TIMEOUT_S)
            except requests.RequestException as error:
                failure = str(error)
            else:
                if response.status_code == 200:
                    return response.text
                if response.status_code == 404:
                    raise NotCovered(url)
                if response.status_code != 429 and response.status_code < 500:
                    raise SyncError(f"{url} respondeu HTTP {response.status_code}")
                failure = f"HTTP {response.status_code}"
            if attempt < RETRIES - 1:
                self.sleep(2 ** (attempt + 1))
        raise SyncError(f"{url} falhou {RETRIES} vezes ({failure})")


def format_rows(format_id: str, month: str, markdown: str) -> Dict[str, list]:
    """Linhas validadas de um formato; PikalyticsFormatError se a página não bater."""
    code = parse_format_code(markdown)
    if code and code != format_id:
        raise PikalyticsFormatError(f"A página é de '{code}', não de '{format_id}'.")
    updated = parse_updated(markdown)
    web_page = PAGE_URL.format(format_id=format_id).replace("/ai/", "/")
    teams = [{**team, "format_id": format_id, "date": updated, "placement": None, "source_url": web_page}
             for team in parse_teams(markdown)]
    rates = [{**rate, "format_id": format_id, "date_month": f"{month}-01"} for rate in parse_win_rates(markdown)]
    if not teams and not rates:
        raise PikalyticsFormatError(f"{format_id}: página sem times e sem win rate.")
    return {"teams": teams, "rates": rates}


def run_sync(month: Optional[str] = None, client: Optional[Client] = None) -> Dict[str, dict]:
    month = month or previous_month()
    if not MONTH.match(month):
        raise SyncError(f"Mês inválido: {month!r} (use AAAA-MM)")
    client = client or Client()
    format_ids = [row["id"] for row in supabase.table(FORMATS_TABLE).select("id").execute().data or []]
    if not format_ids:
        raise SyncError("champions_formats está vazia: rode update_champions antes.")

    summary, errors = {}, []
    for format_id in format_ids:
        try:
            rows = format_rows(format_id, month, client.get(PAGE_URL.format(format_id=format_id)))
        except NotCovered:
            logger.warning("Pikalytics não cobre %s; formato pulado.", format_id)
            continue
        except (SyncError, PikalyticsFormatError) as error:
            logger.error("Pikalytics %s: %s", format_id, error)
            errors.append(f"{format_id}: {error}")
            continue
        if rows["teams"]:
            supabase.table(TEAMS_TABLE).upsert(rows["teams"], on_conflict="format_id,event,player").execute()
        if rows["rates"]:
            supabase.table(WIN_RATES_TABLE).upsert(rows["rates"], on_conflict="format_id,pokemon,date_month").execute()
        summary[format_id] = {"teams": len(rows["teams"]), "win_rates": len(rows["rates"])}
        logger.info("Pikalytics %s: %s", format_id, summary[format_id])

    if errors:
        raise SyncError("; ".join(errors))
    return summary


if __name__ == "__main__":
    # Uso: python -m app.scrapers.pikalytics [AAAA-MM]
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    try:
        run_sync(sys.argv[1] if len(sys.argv) > 1 else None)
    except SyncError as error:
        logger.error("Sincronização do Pikalytics falhou: %s", error)
        sys.exit(1)
