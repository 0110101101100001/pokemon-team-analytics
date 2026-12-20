from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

import pytest

from app.scrapers import limitless
from app.scrapers.update_champions import SyncError
from tests.champions_fixtures import showdown_data

NOW = datetime(2026, 12, 19, 12, tzinfo=timezone.utc)
FORMAT = {"id": "gen9championsvgc2026regmd", "regulation": "M-D", "mode": "doubles", "start_date": "2026-12-01",
          "active": True}
OLD_FORMAT = {"id": "gen9championsvgc2026regmc", "regulation": "M-C", "mode": "doubles", "start_date": "2026-11-01",
              "active": False}
ENDED_FORMAT = {**OLD_FORMAT, "end_date": "2026-12-01"}
SINGLES_FORMAT = {"id": "gen9championsbssregmc", "regulation": "M-C", "mode": "singles", "start_date": "2026-11-01",
                  "active": True}
ROSTER = ["Charizard", "Incineroar", "Rillaboom", "Whimsicott", "Farigiraf", "Heatran", "Torkoal", "Indeedee-F"]


def iso(days_ago: float) -> str:
    return (NOW - timedelta(days=days_ago)).isoformat()


# --- Banco em memória: o pedaço da API do supabase-py que o importador usa. ---------------------------------------

class Query:
    def __init__(self, db, name):
        self.db, self.name = db, name
        self.filters, self.action, self.payload = [], "select", None
        self.ordering, self.window, self.negate = None, None, False

    @property
    def not_(self):
        self.negate = True
        return self

    def select(self, _columns="*"):
        return self

    def eq(self, column, value):
        return self._filter(lambda row: row.get(column) == value)

    def is_(self, column, value):
        assert value == "null"
        return self._filter(lambda row: row.get(column) is None)

    def _filter(self, test):
        negate, self.negate = self.negate, False
        self.filters.append((lambda row: not test(row)) if negate else test)
        return self

    def order(self, column, desc=False):
        self.ordering = (column, desc)
        return self

    def limit(self, size):
        self.window = (0, size - 1)
        return self

    def range(self, start, end):
        self.window = (start, end)
        return self

    def upsert(self, rows, on_conflict):
        self.action, self.payload, self.keys = "upsert", rows if isinstance(rows, list) else [rows], on_conflict
        return self

    def insert(self, rows):
        self.action, self.payload = "insert", rows
        return self

    def update(self, values):
        self.action, self.payload = "update", values
        return self

    def delete(self):
        self.action = "delete"
        return self

    def execute(self):
        table = self.db.tables.setdefault(self.name, [])
        matches = [row for row in table if all(test(row) for test in self.filters)]
        if self.action == "select":
            if self.ordering:
                column, desc = self.ordering
                matches.sort(key=lambda row: row.get(column) or "", reverse=desc)
            if self.window:
                matches = matches[self.window[0]:self.window[1] + 1]
            return SimpleNamespace(data=[dict(row) for row in matches])
        if self.action == "insert":
            table.extend(dict(row) for row in self.payload)
        elif self.action == "upsert":
            keys = self.keys.split(",")
            for row in self.payload:
                existing = next((old for old in table if all(old.get(k) == row[k] for k in keys)), None)
                if existing is None:
                    table.append(dict(row))
                else:
                    existing.update(row)
        elif self.action == "update":
            for row in matches:
                row.update(self.payload)
        elif self.action == "delete":
            self.db.tables[self.name] = [row for row in table if row not in matches]
        self.db.writes.append((self.action, self.name))
        return SimpleNamespace(data=[])


class MemoryDB:
    def __init__(self, tables):
        self.tables, self.writes = tables, []

    def table(self, name):
        return Query(self, name)


def make_db(smogon_rows=(), formats=(FORMAT, OLD_FORMAT)):
    return MemoryDB({
        "champions_formats": [dict(fmt) for fmt in formats],
        "champions_roster": [{"format_id": fmt["id"], "pokemon": name} for fmt in formats for name in ROSTER],
        "champions_usage_snapshots": [
            {"format_id": FORMAT["id"], "pokemon": "Rillaboom", "tier_letter": "S", "snapshot_date": "2026-12-18"},
        ],
        "smogon_stats": list(smogon_rows),
    })


# --- Limitless falso. ---------------------------------------------------------------------------------------------

def deck(*names, item=None):
    return [{"id": name.lower(), "name": name, "item": item if index == 0 else None, "ability": None,
             "attacks": ["Tailwind" if name == "Whimsicott" else "Protect"], "nature": "Timid"}
            for index, name in enumerate(names)]


TEAM_A = deck("Charizard", "Incineroar", "Rillaboom", "Whimsicott", item="Charizardite Y")
TEAM_B = deck("Farigiraf", "Incineroar", "Heatran", "Torkoal")


def standings(count, team):
    return [{"player": f"p{index}", "name": f"Jogador {index}", "country": "BR", "placing": index + 1,
             "record": {"wins": 7 - index % 8, "losses": index % 8, "ties": 0}, "decklist": team}
            for index in range(count)]


class FakeLimitless:
    def __init__(self, tournaments, regulations=("M-A", "M-B", "M-C")):
        self.tournaments = tournaments  # id → (linha da lista, details, standings)
        self.regulations = regulations  # formatos do Champions que o /games lista
        self.calls = []

    def get(self, path, params=None):
        self.calls.append(path)
        if path == "/games":
            formats = {**{key: f"Regulation Set {key}" for key in self.regulations}, "SVI": "Regulation I"}
            return [{"id": "PTCG", "formats": {"STANDARD": "Standard"}}, {"id": "VGC", "formats": formats}]
        if path == "/tournaments":
            rows = sorted((entry[0] for entry in self.tournaments.values()), key=lambda row: row["date"], reverse=True)
            return rows if params["page"] == 1 else []
        tournament_id, kind = path.split("/")[2:4]
        listed, details, standing = self.tournaments[tournament_id]
        return details if kind == "details" else standing


def tournament(tournament_id, days_ago, team, players=32, decklists=True, fmt="CUSTOM", name="Torneio"):
    listed = {"game": "VGC", "id": tournament_id, "name": name, "date": iso(days_ago), "format": fmt,
              "players": players}
    details = {**listed, "decklists": decklists, "organizer": {"name": "Liga"},
               "phases": [{"phase": 1, "type": "SWISS", "mode": "BO3"}]}
    return tournament_id, (listed, details, standings(min(players, 20), team))


@pytest.fixture
def run(monkeypatch):
    def go(db, client):
        monkeypatch.setattr(limitless, "_db", lambda: db)
        return limitless.run_sync(client=client, data=showdown_data(), now=NOW)
    return go


# --- Testes. ------------------------------------------------------------------------------------------------------

def test_running_twice_creates_no_duplicates_and_refreshes_recent_tournaments(run):
    db = make_db()
    client = FakeLimitless(dict([tournament("old", 10, TEAM_A), tournament("recent", 1, TEAM_B)]))
    first = run(db, client)[FORMAT["id"]]
    assert (first["tournaments"], first["teams"]) == (2, 40)
    teams = len(db.tables["champions_teams"])
    builds = len(db.tables["champions_builds"])

    client.calls.clear()
    second = run(db, client)[FORMAT["id"]]
    # O torneio de 10 dias atrás já estava encerrado; o de ontem é baixado de novo, sem duplicar nada.
    assert second["tournaments"] == 1
    assert "/tournaments/old/standings" not in client.calls
    assert "/tournaments/recent/standings" in client.calls
    assert len(db.tables["champions_teams"]) == teams == 40
    assert len(db.tables["champions_tournaments"]) == 2
    assert len(db.tables["champions_builds"]) == builds
    assert len(db.tables["champions_team_summary"]) == 1
    keys = [(row["tournament_id"], row["player_id"]) for row in db.tables["champions_teams"]]
    assert len(keys) == len(set(keys))


def test_import_ranks_the_top_and_writes_summary_and_builds(run):
    db = make_db()
    run(db, FakeLimitless(dict([tournament("t1", 5, TEAM_A)])))
    ranked = sorted((row for row in db.tables["champions_teams"] if row["top_rank"]), key=lambda row: row["top_rank"])
    assert len(ranked) == 20 and ranked[0]["placing"] == 1
    assert ranked[0]["pokemon"][0]["form"] == "Charizard-Mega-Y"
    assert ranked[0]["archetypes"] == ["tailwind", "sun"]
    summary = db.tables["champions_team_summary"][0]["payload"]
    assert (summary["teams"], summary["tournaments"]) == (20, 1)
    assert summary["megas"] == [{"form": "Charizard-Mega-Y", "species": "Charizard", "teams": 20, "percent": 100.0,
                                 "share": 100.0, "win_rate": 55.7}]  # 78 V e 62 D nos 20 times
    rilla = next(row for row in db.tables["champions_builds"] if row["form"] == "Rillaboom")
    assert rilla["tier"] == "S" and rilla["teams"] == 20


def test_points_fall_back_to_the_latest_regulation_with_smogon_data(run):
    spreads = {"Timid:0/0/0/32/2/32": 60.0, "Modest:0/0/0/32/2/32": 40.0}
    db = make_db([{"tier": OLD_FORMAT["id"], "date_month": "2026-11-01", "name": "Charizard-Mega-Y",
                   "spreads": spreads}])
    run(db, FakeLimitless(dict([tournament("t1", 5, TEAM_A)])))
    zard = next(row for row in db.tables["champions_builds"] if row["form"] == "Charizard-Mega-Y")
    assert zard["points"] == {"hp": 0, "atk": 0, "def": 0, "spa": 32, "spd": 2, "spe": 32}
    assert (zard["points_format"], zard["points_month"]) == (OLD_FORMAT["id"], "2026-11")
    rilla = next(row for row in db.tables["champions_builds"] if row["form"] == "Rillaboom")
    assert rilla["points"] is None and rilla["points_format"] is None


def test_tournaments_without_lists_or_out_of_roster_are_skipped(run):
    db = make_db()
    outsider = deck("Pelipper", "Rotom-Wash", "Gengar", "Raichu")
    client = FakeLimitless(dict([
        tournament("closed", 5, TEAM_A, decklists=False),
        tournament("other", 5, outsider),
        tournament("small", 5, TEAM_A, players=12),
        tournament("sv", 5, TEAM_A, fmt="SVI"),
        tournament("regc", 5, TEAM_A, name="Copa | Reg M-C"),
    ]))
    counts = run(db, client)[FORMAT["id"]]
    assert (counts["tournaments"], counts["skipped"]) == (0, 2)
    assert "/tournaments/closed/standings" not in client.calls
    assert not any("small" in call or "/sv/" in call or "regc" in call for call in client.calls)


def test_missing_roster_stops_the_run(run):
    db = make_db()
    db.tables["champions_roster"] = []
    with pytest.raises(SyncError, match="Sem roster"):
        run(db, FakeLimitless({}))


def test_mapping_comes_from_the_limitless_games_list(run):
    db = make_db(formats=(FORMAT, OLD_FORMAT, SINGLES_FORMAT))
    run(db, FakeLimitless({}))
    mapping = {row["id"]: row.get("limitless_format_id") for row in db.tables["champions_formats"]}
    # O Limitless tem a M-C, mas ainda não tem a M-D; os formatos de simples não existem lá.
    assert mapping == {FORMAT["id"]: None, OLD_FORMAT["id"]: "M-C", SINGLES_FORMAT["id"]: None}


def test_a_format_on_limitless_only_takes_its_own_and_generic_tournaments(run):
    db = make_db(formats=({**FORMAT, "limitless_format_id": "M-D"}, OLD_FORMAT))
    client = FakeLimitless(dict([
        tournament("md", 5, TEAM_A, fmt="M-D"),
        tournament("custom", 5, TEAM_A),
        tournament("mc", 5, TEAM_A, fmt="M-C"),
    ]), regulations=("M-C", "M-D"))
    counts = run(db, client)
    assert counts[FORMAT["id"]]["tournaments"] == 2
    assert {row["id"] for row in db.tables["champions_tournaments"]} == {"md", "custom"}


def test_without_its_own_format_the_regulation_takes_the_previous_ones(run):
    db = make_db()
    run(db, FakeLimitless(dict([tournament("mc-tag", 5, TEAM_A, fmt="M-C")])))
    assert [row["id"] for row in db.tables["champions_tournaments"]] == ["mc-tag"]
    assert db.tables["champions_tournaments"][0]["format_id"] == FORMAT["id"]


def test_the_ended_format_is_imported_once_within_its_own_period(run):
    db = make_db(formats=(FORMAT, ENDED_FORMAT))
    client = FakeLimitless(dict([
        tournament("november", 29, TEAM_A, fmt="M-C"),
        tournament("december", 9, TEAM_B, fmt="M-C"),
        tournament("october", 55, TEAM_A, fmt="M-C"),
    ]))
    first = run(db, client)
    assert set(first) == {FORMAT["id"], ENDED_FORMAT["id"]}
    by_id = {row["id"]: row["format_id"] for row in db.tables["champions_tournaments"]}
    assert by_id == {"november": ENDED_FORMAT["id"], "december": FORMAT["id"]}
    summary = next(row for row in db.tables["champions_team_summary"] if row["format_id"] == ENDED_FORMAT["id"])
    # A janela de um formato encerrado termina no fim da regulation, não hoje.
    assert summary["payload"]["window_end"] == "2026-12-01T00:00:00+00:00"
    assert summary["payload"]["teams"] == 20

    client.calls.clear()
    second = run(db, client)
    # Encerrado e já importado depois do fim: o formato não entra mais.
    assert set(second) == {FORMAT["id"]}
    assert "/tournaments/november/details" not in client.calls


def test_plan_of_an_ended_format():
    ended = {**ENDED_FORMAT, "limitless_format_id": "M-C"}
    plan = limitless.format_plan(ended, [], None, NOW, {"M-C"})
    assert plan["since"] == datetime(2026, 11, 3, tzinfo=timezone.utc)
    assert plan["until"] == plan["reference"] == datetime(2026, 12, 1, tzinfo=timezone.utc)
    assert plan["accepted"] == {"M-C", "CUSTOM", ""}
    assert limitless.format_plan(ended, [], "2026-12-02T00:00:00+00:00", NOW, {"M-C"}) is not None
    assert limitless.format_plan(ended, [], "2026-12-05T00:00:00+00:00", NOW, {"M-C"}) is None
    assert limitless.format_plan(OLD_FORMAT, [], None, NOW, {"M-C"}) is None  # encerrado sem data de fim


@pytest.mark.parametrize("name, cited", [
    ("Friday Fight Night | REG M-D", False),
    ("Copa (Reg M-C) #85", True),
    ("Regional | Reg I", True),
    ("Liga Champions #20", False),
    ("REG. M-D|CROWN FIGHT", False),
])
def test_other_regulation_in_the_name(name, cited):
    assert limitless.other_regulation(name, "M-D") is cited


def test_listing_plan_skips_final_tournaments_and_refreshes_recent_ones():
    start = datetime(2026, 12, 1, tzinfo=timezone.utc)
    final = {"id": "final", "date": iso(3), "imported_at": iso(0.5)}
    live = {"id": "imported-live", "date": iso(9), "imported_at": iso(8.5)}
    # Só torneios encerrados: lista desde o último menos 3 dias.
    assert limitless.listing_plan([final], start, NOW) == (NOW - timedelta(days=6), {"final"})
    # Um torneio importado enquanto acontecia puxa a listagem para trás, até ele.
    assert limitless.listing_plan([final, live], start, NOW) == (NOW - timedelta(days=9), {"final"})
    since, known = limitless.listing_plan([], start, NOW)
    assert (since, known) == (start, set())


def test_tournament_rows_dedupes_players_and_needs_four_known_members():
    details = {"id": "t", "decklists": True, "date": iso(3), "name": "T", "players": 20}
    rows = standings(3, TEAM_A) + [standings(1, TEAM_A)[0]]
    rows.append({"player": "short", "name": "Short", "record": {}, "decklist": deck("Charizard", "Incineroar")})
    roster = {name.lower().replace("-", "") for name in ROSTER}
    tournament_row, teams = limitless.tournament_rows(details, rows, FORMAT["id"], showdown_data(), roster, iso(0))
    assert [team["player_id"] for team in teams] == ["p0", "p1", "p2"]
    assert tournament_row["imported_at"] == iso(0)
    assert teams[0]["source_url"].endswith("/tournament/t/player/p0/teamlist")


def test_tier_lookup_covers_both_spellings_of_a_mega_species():
    tier_of = limitless.tier_lookup([{"pokemon": "Floette-Eternal", "tier_letter": "B"}], showdown_data())
    assert tier_of("Floette-Eternal") == tier_of("Floette") == "B"
    assert tier_of("Heatran") is None


class Clock:
    def __init__(self):
        self.now, self.waits = 0.0, []

    def sleep(self, seconds):
        self.waits.append(round(seconds, 2))
        self.now += seconds


class Response:
    def __init__(self, status=200, remaining=40, body=None, retry_after=None):
        self.status_code = status
        self.headers = {"RateLimit": f'"50-in-5min"; r={remaining}; t=120'}
        if retry_after:
            self.headers["Retry-After"] = str(retry_after)
        self._body = body if body is not None else []

    def json(self):
        return self._body


class Session:
    def __init__(self, responses):
        self.headers, self.responses = {}, list(responses)

    def get(self, url, params=None, timeout=None):
        return self.responses.pop(0)


def test_client_waits_for_the_quota_and_paces_requests():
    clock = Clock()
    session = Session([Response(remaining=0), Response(), Response(status=429, retry_after=30), Response()])
    client = limitless.LimitlessClient(session, sleep=clock.sleep, clock=lambda: clock.now, api_key="")
    client.get("/a")
    client.get("/b")  # a cota acabou: espera os 120 s do header (+1)
    assert clock.waits[-1] == 121
    client.get("/c")  # 429 com Retry-After: espera 31 s e tenta de novo
    assert clock.waits[-1] == 31
    assert session.headers["User-Agent"].startswith("Smearglepedia/")
    assert "X-Access-Key" not in session.headers


def test_client_sends_the_key_when_configured():
    session = Session([])
    limitless.LimitlessClient(session, api_key="segredo")
    assert session.headers["X-Access-Key"] == "segredo"
