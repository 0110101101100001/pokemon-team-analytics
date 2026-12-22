"""O que os scrapers têm em comum: cliente HTTP, mês de referência, gravação em lotes e linha de comando."""

import datetime
import logging
import re
import sys
import time
from typing import Any, Callable, List, Optional

import requests

logger = logging.getLogger(__name__)

# Identifica o projeto para quem publica os dados.
USER_AGENT = "Smearglepedia/1.0 (+https://smearglepediaa.netlify.app)"
REQUEST_TIMEOUT_S = 60
MIN_INTERVAL_S = 1.0
ATTEMPTS = 3
# Linhas enviadas ao Supabase por requisição.
BATCH_SIZE = 200
MONTH = re.compile(r"^\d{4}-(0[1-9]|1[0-2])$")


class SyncError(RuntimeError):
    """Falha que deve deixar a execução vermelha."""


class NotFound(SyncError):
    """A fonte respondeu 404: ela não publica o que foi pedido."""


class HttpClient:
    """GET com no máximo uma requisição por segundo e 3 tentativas.

    Repete em 429, 5xx e falha de rede, com espera crescente. Qualquer outro status é erro na hora.
    """

    def __init__(self, session: Optional[requests.Session] = None, sleep=time.sleep, clock=time.monotonic):
        self.session = session or requests.Session()
        self.session.headers["User-Agent"] = USER_AGENT
        self.sleep, self.clock = sleep, clock
        self.ready_at: Optional[float] = None

    def server_wait(self, response: requests.Response) -> float:
        """Segundos que a fonte pede de espera nos headers; 0 quando não pede."""
        return 0.0

    def _wait_turn(self) -> None:
        if self.ready_at is not None and self.ready_at > self.clock():
            self.sleep(self.ready_at - self.clock())
        self.ready_at = self.clock() + MIN_INTERVAL_S

    def get(self, url: str, params: Optional[dict] = None) -> requests.Response:
        failure = ""
        for attempt in range(1, ATTEMPTS + 1):
            self._wait_turn()
            wait = 0.0
            try:
                response = self.session.get(url, params=params, timeout=REQUEST_TIMEOUT_S)
            except requests.RequestException as error:
                failure = str(error)
            else:
                wait = self.server_wait(response)
                if response.status_code == 200:
                    self.ready_at = max(self.ready_at, self.clock() + wait)
                    return response
                failure = f"HTTP {response.status_code}"
                if response.status_code == 404:
                    raise NotFound(f"{url} respondeu {failure}")
                if response.status_code != 429 and response.status_code < 500:
                    raise SyncError(f"{url} respondeu {failure}")
            self.ready_at = self.clock() + (wait or 2 ** attempt)
        raise SyncError(f"{url} falhou {ATTEMPTS} vezes ({failure})")


def previous_month(today: Optional[datetime.date] = None) -> str:
    """Mês mais recente publicado pela Smogon (AAAA-MM): o anterior ao corrente."""
    today = today or datetime.date.today()
    return (today.replace(day=1) - datetime.timedelta(days=1)).strftime("%Y-%m")


def resolve_month(month: Optional[str]) -> str:
    """O mês pedido, conferido; sem ele, o anterior ao corrente."""
    month = month or previous_month()
    if not MONTH.match(month):
        raise SyncError(f"Mês inválido: {month!r} (use AAAA-MM)")
    return month


def write_rows(sb, table: str, rows: List[dict], **upsert) -> None:
    """Grava em lotes. Com on_conflict (e as outras opções do upsert do supabase-py) é upsert; sem, insert."""
    for start in range(0, len(rows), BATCH_SIZE):
        batch = rows[start:start + BATCH_SIZE]
        query = sb.table(table)
        (query.upsert(batch, **upsert) if upsert else query.insert(batch)).execute()


def month_argument() -> Optional[str]:
    """O mês de `python -m app.scrapers.<nome> [AAAA-MM]`."""
    return sys.argv[1] if len(sys.argv) > 1 else None


def run_cli(name: str, job: Callable[[], Any]) -> None:
    """Roda o job com log no terminal. SyncError sai com código 1, para quem agendou marcar a execução como falhada."""
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    logging.getLogger("httpx").setLevel(logging.WARNING)
    try:
        summary = job()
    except SyncError as error:
        logger.error("%s falhou: %s", name, error)
        sys.exit(1)
    logger.info("%s: %s", name, summary)
