from datetime import date
from types import SimpleNamespace

import pytest
import requests

from app.scrapers import common
from app.scrapers.common import HttpClient, NotFound, SyncError


class Session:
    """Responde os status da lista, na ordem; uma exceção na lista é levantada."""

    def __init__(self, *answers):
        self.headers, self.answers = {}, list(answers)

    def get(self, _url, params, timeout):
        answer = self.answers.pop(0)
        if isinstance(answer, Exception):
            raise answer
        return SimpleNamespace(status_code=answer, headers={}, text="ok")


def make_client(*answers):
    waits, now = [], [0.0]

    def sleep(seconds):
        waits.append(seconds)
        now[0] += seconds

    return HttpClient(Session(*answers), sleep=sleep, clock=lambda: now[0]), waits


def test_client_identifies_the_project_and_waits_a_second_between_requests():
    client, waits = make_client(200, 200)
    assert client.get("https://x/1").text == "ok"
    assert client.get("https://x/2").text == "ok"
    assert client.session.headers["User-Agent"].startswith("Smearglepedia/")
    assert waits == [1]


@pytest.mark.parametrize("failure", [503, 429, requests.ConnectionError("sem rede")])
def test_client_retries_with_growing_waits(failure):
    client, waits = make_client(failure, failure, 200)
    assert client.get("https://x").text == "ok"
    assert waits == [2, 4]


def test_client_gives_up_after_three_attempts():
    client, _ = make_client(500, 500, 500, 200)
    with pytest.raises(SyncError, match=r"falhou 3 vezes \(HTTP 500\)"):
        client.get("https://x")


@pytest.mark.parametrize("status, error", [(404, NotFound), (403, SyncError)])
def test_client_does_not_repeat_other_errors(status, error):
    client, waits = make_client(status, 200)
    with pytest.raises(error, match=f"HTTP {status}"):
        client.get("https://x")
    assert waits == []


def test_month_defaults_to_the_previous_one_and_is_validated():
    assert common.previous_month(date(2026, 1, 2)) == "2025-12"
    assert common.resolve_month("2026-10") == "2026-10"
    assert common.resolve_month("") == common.previous_month()
    with pytest.raises(SyncError, match="Mês inválido"):
        common.resolve_month("2026-13")


def test_rows_are_written_in_batches(monkeypatch):
    calls = []

    class Table:
        def insert(self, rows):
            calls.append(("insert", len(rows), {}))
            return self

        def upsert(self, rows, **options):
            calls.append(("upsert", len(rows), options))
            return self

        def execute(self):
            return self

    monkeypatch.setattr(common, "BATCH_SIZE", 2)
    sb = SimpleNamespace(table=lambda _name: Table())
    common.write_rows(sb, "tabela", [{}, {}, {}], on_conflict="id")
    common.write_rows(sb, "tabela", [{}])
    common.write_rows(sb, "tabela", [], on_conflict="id")
    assert calls == [("upsert", 2, {"on_conflict": "id"}), ("upsert", 1, {"on_conflict": "id"}), ("insert", 1, {})]


def test_cli_turns_a_sync_error_into_exit_code_1():
    def fail():
        raise SyncError("fonte fora do ar")

    with pytest.raises(SystemExit) as stop:
        common.run_cli("Teste", fail)
    assert stop.value.code == 1
    assert common.run_cli("Teste", dict) is None
