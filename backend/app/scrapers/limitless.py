"""Times de torneio do Champions pelo Limitless → champions_tournaments, champions_teams, champions_builds e
champions_team_summary.

API: play.limitlesstcg.com/api (GET /tournaments, /tournaments/{id}/details e /standings). Sem chave são 50
requisições a cada 5 minutos: o cliente segue o header RateLimit, espera quando a cota acaba e nunca passa de uma
requisição por segundo. Com o secret LIMITLESS_API_KEY, a chave vai no header X-Access-Key.

As tabelas usam o ID do Smogon (champions_formats.id) como chave; champions_formats.limitless_format_id diz qual formato
do Limitless (GET /games) corresponde a ele, e o job preenche a coluna quando o Limitless passa a listar a regulation.
Enquanto ele não tem a regulation (a Reg M-D ainda não tem), os torneios dela vêm como CUSTOM ou com o formato de uma
regulation anterior. Um torneio entra em um formato de duplas quando o formato dele no Limitless serve (o mapeado; sem
mapeamento, qualquer regulation do Champions; CUSTOM e sem formato sempre), é do período da regulation, tem 16+
jogadores e listas públicas, não cita outra regulation no nome e quase todos os times usam só Pokémon do roster.

Entram o formato de duplas ativo e, até a primeira execução feita depois do fim dele, o último encerrado: a janela de
28 dias de um formato encerrado termina no fim da regulation.

Cada torneio é gravado assim que chega, do mais antigo ao mais novo: se a execução parar, a próxima continua dali.
Depois da importação, recalcula o top 200, os arquétipos, os pares, os núcleos e as builds da janela de 28 dias.

Uso: python -m app.scrapers.limitless [--dry-run saida.json]
"""

import argparse
import json
import logging
import os
import re
import sys
import time
from datetime import datetime, timedelta, timezone
from typing import Callable, Dict, Iterable, List, Optional, Tuple

import requests

from app.core.config import SMOGON_STATS_TABLE
from app.scrapers.update_champions import REQUEST_TIMEOUT_S, USER_AGENT, SyncError
from app.services.champions_builds import MIN_STORED, compute_builds
from app.services.champions_repository import (
    BUILDS_TABLE,
    FORMATS_TABLE,
    ROSTER_TABLE,
    SNAPSHOTS_TABLE,
    SUMMARY_TABLE,
    TEAMS_TABLE,
    TOURNAMENTS_TABLE,
)
from app.services.champions_teams import (
    MIN_PLAYERS,
    WINDOW_DAYS,
    archetypes_of,
    normalize_member,
    summarize,
    window_teams,
)
from app.services.showdown_data import ShowdownData, load_showdown_data, to_id

logger = logging.getLogger(__name__)

API = "https://play.limitlesstcg.com/api"
SITE = "https://play.limitlesstcg.com"
MIN_INTERVAL_S = 1.0
PAGE_SIZE = 100
RETRIES = 3
# Formatos de VGC do Limitless que são regulations do Champions ("M-C"); SVx e os outros são do Scarlet & Violet.
_CHAMPIONS_FORMAT = re.compile(r"^M-[A-Z]$")
# Torneios sem formato próprio: podem ser de qualquer regulation e passam pelo roster e pelo nome.
GENERIC_FORMATS = {"CUSTOM", ""}
# Parte mínima dos times de um torneio que só usa Pokémon do roster para ele contar no formato.
ROSTER_SHARE = 0.9
# Volta alguns dias antes do último torneio importado: torneios longos terminam depois de começar.
OVERLAP_DAYS = 3
# Um torneio importado menos de 2 dias depois de começar podia estar em andamento: a próxima execução baixa de novo.
REFRESH_DAYS = 2
_RATE = re.compile(r"r=(\d+);\s*t=(\d+)")
_CHAMPIONS_REG = re.compile(r"\bM\s?-?\s?([A-Z])\b")
_SV_REG = re.compile(r"\bReg(?:ulation)?\.?\s*([A-I])\b", re.IGNORECASE)


class LimitlessClient:
    """GET na API com o limite do header RateLimit ("50-in-5min"; r=restantes; t=segundos até renovar)."""

    def __init__(self, session: Optional[requests.Session] = None, sleep=time.sleep, clock=time.monotonic,
                 api_key: Optional[str] = None):
        self.session = session or requests.Session()
        self.session.headers["User-Agent"] = USER_AGENT
        key = api_key if api_key is not None else os.getenv("LIMITLESS_API_KEY")
        if key:
            self.session.headers["X-Access-Key"] = key
        self.sleep, self.clock = sleep, clock
        self.last: Optional[float] = None
        self.wait_until: Optional[float] = None

    def _pace(self) -> None:
        now = self.clock()
        if self.wait_until is not None and now < self.wait_until:
            self.sleep(self.wait_until - now)
        elif self.last is not None:
            self.sleep(max(0.0, MIN_INTERVAL_S - (now - self.last)))
        self.wait_until = None
        self.last = self.clock()

    def _read_limit(self, response) -> None:
        match = _RATE.search(response.headers.get("RateLimit", ""))
        if match and int(match[1]) == 0:
            self.wait_until = self.clock() + int(match[2]) + 1

    def get(self, path: str, params: Optional[dict] = None):
        failure = ""
        for attempt in range(RETRIES):
            self._pace()
            try:
                response = self.session.get(f"{API}{path}", params=params, timeout=REQUEST_TIMEOUT_S)
            except requests.RequestException as error:
                failure = str(error)
            else:
                self._read_limit(response)
                if response.status_code == 200:
                    return response.json()
                failure = f"HTTP {response.status_code}"
                if response.status_code == 429:
                    retry = response.headers.get("Retry-After")
                    self.wait_until = self.clock() + (int(retry) if retry and retry.isdigit() else 300) + 1
                elif response.status_code < 500:
                    raise SyncError(f"Limitless {path}: {failure}")
            if self.wait_until is None:
                self.sleep(2 ** (attempt + 1))
        raise SyncError(f"Limitless {path}: {failure} depois de {RETRIES} tentativas")


def other_regulation(name: str, regulation: str) -> bool:
    """O nome cita outra regulation ("Reg M-C" em um torneio da M-D, "Reg I" do Scarlet & Violet)."""
    letter = regulation.split("-")[-1].upper()
    cited = {found.upper() for found in _CHAMPIONS_REG.findall(name)}
    if cited and letter not in cited:
        return True
    return bool(_SV_REG.search(name)) and not cited


def candidate(tournament: dict, plan: dict) -> bool:
    """O torneio pode ser do formato do plano; o roster é conferido depois, com os times."""
    when = _date(tournament["date"])
    return (
        tournament.get("game") == "VGC"
        and (tournament.get("format") or "") in plan["accepted"]
        and (tournament.get("players") or 0) >= MIN_PLAYERS
        and when >= plan["since"]
        and (plan["until"] is None or when < plan["until"])
        and not other_regulation(tournament.get("name") or "", plan["format"]["regulation"])
    )


def _date(value: str) -> datetime:
    when = datetime.fromisoformat(value.replace("Z", "+00:00"))
    return when if when.tzinfo else when.replace(tzinfo=timezone.utc)


def _day(value: str) -> datetime:
    return _date(f"{value}T00:00:00+00:00")


def list_tournaments(client: LimitlessClient, since: datetime) -> List[dict]:
    """Torneios de VGC desde `since`, do mais novo ao mais antigo (a lista do Limitless vem nessa ordem)."""
    found, page = [], 1
    while True:
        batch = client.get("/tournaments", {"game": "VGC", "limit": PAGE_SIZE, "page": page})
        found += [tournament for tournament in batch if _date(tournament["date"]) >= since]
        if len(batch) < PAGE_SIZE or _date(batch[-1]["date"]) < since:
            return found
        page += 1


def limitless_formats(client: LimitlessClient) -> set:
    """Regulations do Champions que o Limitless tem como formato de VGC (GET /games): {"M-A", "M-B", "M-C"}."""
    games = client.get("/games") or []
    vgc = next((game for game in games if game.get("id") == "VGC"), None) or {}
    return {key for key in vgc.get("formats") or {} if _CHAMPIONS_FORMAT.match(key)}


def map_formats(formats: List[dict], on_limitless: set) -> List[dict]:
    """Preenche limitless_format_id dos formatos cuja regulation o Limitless já lista (lá o ID é o nome da regulation,
    "M-C"). Nunca apaga nem troca um mapeamento. Devolve os formatos que mudaram."""
    changed = []
    for fmt in formats:
        if not fmt.get("limitless_format_id") and fmt["regulation"] in on_limitless:
            fmt["limitless_format_id"] = fmt["regulation"]
            changed.append(fmt)
    return changed


def accepted_formats(fmt: dict, on_limitless: set) -> set:
    """Formatos do Limitless que podem trazer torneios do formato: o mapeado; sem mapeamento (o Limitless ainda não tem
    a regulation), as regulations do Champions que ele tem, porque os organizadores escolhem a mais próxima."""
    own = {fmt["limitless_format_id"]} if fmt.get("limitless_format_id") else on_limitless
    return own | GENERIC_FORMATS


def format_plan(fmt: dict, stored: List[dict], summary_at: Optional[str], now: datetime,
                on_limitless: set) -> Optional[dict]:
    """O que importar de um formato de duplas, ou None quando não há o que fazer. Um formato encerrado entra até a
    primeira execução feita REFRESH_DAYS depois do fim, quando todos os torneios dele já acabaram."""
    end = None
    if not fmt["active"]:
        if not fmt.get("end_date"):
            return None
        end = _day(fmt["end_date"])
        if summary_at and _date(summary_at) >= end + timedelta(days=REFRESH_DAYS):
            return None
    reference = min(now, end) if end else now
    start = _day(fmt["start_date"]) if fmt.get("start_date") else reference
    since, known = listing_plan(stored, start, reference)
    return {"format": fmt, "since": since, "until": end, "known": known, "reference": reference,
            "accepted": accepted_formats(fmt, on_limitless)}


def legal_share(teams: List[List[dict]], roster_ids: set) -> float:
    """Parte dos times que só usa Pokémon do roster do formato (a Mega conta pela espécie)."""
    def allowed(member: dict) -> bool:
        return to_id(member["species"]) in roster_ids or to_id(member["form"]) in roster_ids

    if not teams:
        return 0.0
    return sum(all(allowed(member) for member in team) for team in teams) / len(teams)


def tournament_rows(details: dict, standings: List[dict], format_id: str, data: ShowdownData, roster_ids: set,
                    imported_at: str) -> Optional[tuple]:
    """(linha do torneio, linhas dos times) ou None quando o torneio não serve (sem listas ou fora do roster)."""
    if not details.get("decklists"):
        return None
    tournament_id = details["id"]
    url = f"{SITE}/tournament/{tournament_id}"
    teams, seen = [], set()
    for standing in standings:
        members = [normalize_member(raw, data) for raw in standing.get("decklist") or []]
        members = [member for member in members if member]
        player = standing.get("player") or standing.get("name")
        if len(members) < 4 or not player or player in seen:
            continue
        seen.add(player)
        record = standing.get("record") or {}
        teams.append({
            "tournament_id": tournament_id,
            "player_id": player,
            "format_id": format_id,
            "player_name": standing.get("name") or player,
            "country": standing.get("country"),
            "placing": standing.get("placing") or None,
            "wins": record.get("wins") or 0,
            "losses": record.get("losses") or 0,
            "ties": record.get("ties") or 0,
            "pokemon": members,
            "archetypes": archetypes_of(members),
            "source_url": f"{url}/player/{player}/teamlist",
        })
    if not teams or legal_share([team["pokemon"] for team in teams], roster_ids) < ROSTER_SHARE:
        return None
    phases = details.get("phases") or []
    tournament = {
        "id": tournament_id,
        "format_id": format_id,
        "name": details.get("name") or "",
        "date": details["date"],
        "players": details.get("players") or len(standings),
        "mode": (phases[0].get("mode") if phases else None),
        "organizer": (details.get("organizer") or {}).get("name"),
        "url": url,
        "imported_at": imported_at,
    }
    return tournament, teams


def needs_refresh(row: dict) -> bool:
    """Importado menos de REFRESH_DAYS depois de começar: o torneio podia não ter acabado, então é baixado de novo."""
    return _date(row["imported_at"]) - _date(row["date"]) < timedelta(days=REFRESH_DAYS)


def listing_plan(stored: List[dict], start: datetime, now: datetime) -> Tuple[datetime, set]:
    """Desde quando listar e quais torneios já guardados não precisam ser baixados de novo.

    Lista a partir do último torneio guardado (menos OVERLAP_DAYS, para os que terminam depois de começar) ou do
    torneio mais antigo a atualizar, nunca antes do começo da janela de 28 dias nem do começo da regulation.
    """
    window = max(start, now - timedelta(days=WINDOW_DAYS))
    final = [row for row in stored if not needs_refresh(row)]
    stale = [row for row in stored if needs_refresh(row)]
    since = window
    if final:
        since = max(since, max(_date(row["date"]) for row in final) - timedelta(days=OVERLAP_DAYS))
    if stale:
        since = max(window, min(since, min(_date(row["date"]) for row in stale)))
    return since, {row["id"] for row in final}


def import_tournaments(client: LimitlessClient, plan: dict, listed: List[dict], data: ShowdownData, roster_ids: set,
                       save: Callable[[dict, List[dict]], None],
                       clock: Callable[[], datetime] = lambda: datetime.now(timezone.utc)) -> Dict[str, int]:
    """Baixa os torneios do formato do mais antigo ao mais novo e entrega cada um a `save` assim que chega: se a
    execução parar no meio, o que já foi baixado fica guardado e a próxima continua de onde parou."""
    fmt = plan["format"]
    counts = {"tournaments": 0, "teams": 0, "skipped": 0}
    for row in sorted((row for row in listed if candidate(row, plan)), key=lambda row: row["date"]):
        if row["id"] in plan["known"]:
            continue
        details = client.get(f"/tournaments/{row['id']}/details")
        rows = None
        if details.get("decklists"):
            standings = client.get(f"/tournaments/{row['id']}/standings")
            rows = tournament_rows(details, standings, fmt["id"], data, roster_ids, clock().isoformat())
        if not rows:
            counts["skipped"] += 1
            logger.info("Pulado (sem listas públicas ou fora do roster): %s", row.get("name"))
            continue
        save(*rows)
        counts["tournaments"] += 1
        counts["teams"] += len(rows[1])
    logger.info("Limitless %s: %s", fmt["id"], counts)
    return counts


def points_lookup(stats_rows: Iterable[dict]) -> Callable[[str, str], Optional[dict]]:
    """Pontos do spread mais usado no Smogon para a forma com a natureza dada ("Timid:2/0/0/32/0/32")."""
    keys = ("hp", "atk", "def", "spa", "spd", "spe")
    spreads = {to_id(row["name"]): row.get("spreads") or {} for row in stats_rows}

    def find(form: str, nature: str) -> Optional[dict]:
        ranked = sorted(spreads.get(to_id(form), {}).items(), key=lambda item: -item[1])
        for key, _ in ranked:
            name, _, values = key.partition(":")
            numbers = values.split("/")
            if name.lower() == nature.lower() and len(numbers) == 6 and all(n.isdigit() for n in numbers):
                return dict(zip(keys, map(int, numbers)))
        return None

    return find


def tier_lookup(snapshot_rows: Iterable[dict], data: ShowdownData) -> Callable[[str], Optional[str]]:
    """Letra do tier list pelo nome do Showdown. O Pikalytics dá o nome da forma de onde a Mega sai
    ("Floette-Eternal") e alguns jogadores listam a espécie ("Floette"): a letra vale para as duas grafias."""
    rows = list(snapshot_rows)
    tiers = {to_id(row["pokemon"]): row["tier_letter"] for row in rows}
    for row in rows:
        base = (data.species(row["pokemon"]) or {}).get("baseSpecies")
        if base:
            tiers.setdefault(to_id(base), row["tier_letter"])
    return lambda species: tiers.get(to_id(species))


def refresh_archetypes(teams: List[dict]) -> List[dict]:
    """Os times cujos arquétipos mudaram com as regras atuais: editar ARCHETYPES vale também para os já importados."""
    changed = []
    for team in teams:
        current = archetypes_of(team["pokemon"])
        if current != team["archetypes"]:
            team["archetypes"] = current
            changed.append(team)
    return changed


def recompute(teams: List[dict], tournaments: Dict[str, dict], data: ShowdownData, now: datetime,
              tier_of=lambda _s: None, points_of=lambda _f, _n: None) -> dict:
    """Resumo, score e posição no top dos times da janela, e as builds."""
    summary = summarize(teams, tournaments, now)
    rank = {
        (row["tournament_id"], row["player_id"]): (index + 1, row["score"])
        for index, row in enumerate(summary["top"])
    }
    builds = compute_builds(window_teams(teams, tournaments, now), data, tier_of=tier_of, points_of=points_of,
                            min_teams=MIN_STORED)
    return {"summary": summary, "rank": rank, "builds": builds}


def _db():
    from app.scrapers.update_champions import supabase

    return supabase


def doubles_formats(sb) -> List[dict]:
    """Formatos de duplas (o Limitless só tem torneios de VGC), o ativo primeiro e depois a regulation mais nova."""
    rows = sb.table(FORMATS_TABLE).select("*").execute().data or []
    doubles = sorted((row for row in rows if row["mode"] == "doubles"), key=lambda row: row["regulation"], reverse=True)
    if not any(row["active"] for row in doubles):
        raise SyncError("Nenhum formato de duplas ativo em champions_formats.")
    return sorted(doubles, key=lambda row: not row["active"])


def _all(query_factory, page: int = 1000) -> List[dict]:
    rows, start = [], 0
    while True:
        batch = query_factory().range(start, start + page - 1).execute().data or []
        rows += batch
        if len(batch) < page:
            return rows
        start += page


def _batches(rows: List[dict], size: int = 500):
    for index in range(0, len(rows), size):
        yield rows[index:index + size]


def points_source(sb, fmt: dict) -> Tuple[Optional[dict], List[dict]]:
    """Spreads do Smogon para os pontos das builds: o mês mais recente do formato; sem dados dele (uma regulation nova
    antes de o Smogon publicar o primeiro mês), os do VGC do Champions mais recente que tiver. Devolve a origem
    ({points_format, points_month}) e as linhas, ou (None, [])."""
    formats = sb.table(FORMATS_TABLE).select("id, regulation, mode").execute().data or []
    others = sorted((row for row in formats if row["mode"] == "doubles" and row["id"] != fmt["id"]),
                    key=lambda row: row["regulation"], reverse=True)
    for format_id in [fmt["id"], *(row["id"] for row in others)]:
        latest = sb.table(SMOGON_STATS_TABLE).select("date_month").eq("tier", format_id) \
            .order("date_month", desc=True).limit(1).execute().data or []
        if latest:
            month = latest[0]["date_month"]
            rows = _all(lambda: sb.table(SMOGON_STATS_TABLE).select("name, spreads").eq("tier", format_id)
                        .eq("date_month", month))
            return {"points_format": format_id, "points_month": month[:7]}, rows
    return None, []


def sync_format(sb, client: LimitlessClient, data: ShowdownData, plan: dict, stored: List[dict], listed: List[dict],
                now: datetime, dry_run: bool) -> Tuple[Dict[str, int], dict]:
    """Importa os torneios novos de um formato e recalcula o resumo, o top e as builds dele. Devolve as contagens e o
    resultado (o que o ensaio escreve no arquivo)."""
    fmt = plan["format"]
    roster_ids = {to_id(row["pokemon"]) for row in sb.table(ROSTER_TABLE).select("pokemon").eq("format_id", fmt["id"])
                  .execute().data or []}
    if not roster_ids:
        raise SyncError(f"Sem roster de {fmt['id']}: rode showdown_roster antes.")
    tournaments = {row["id"]: row for row in stored}
    fetched: List[dict] = []

    def save(tournament: dict, teams: List[dict]) -> None:
        tournaments[tournament["id"]] = tournament
        if dry_run:
            fetched.extend(teams)
            return
        sb.table(TOURNAMENTS_TABLE).upsert(tournament, on_conflict="id").execute()
        for batch in _batches(teams):
            sb.table(TEAMS_TABLE).upsert(batch, on_conflict="tournament_id,player_id").execute()

    counts = import_tournaments(client, plan, listed, data, roster_ids, save, clock=lambda: now)

    teams = fetched if dry_run else _all(lambda: sb.table(TEAMS_TABLE).select("*").eq("format_id", fmt["id"]))
    changed = refresh_archetypes(teams)
    snapshot = sb.table(SNAPSHOTS_TABLE).select("pokemon, tier_letter, snapshot_date").eq("format_id", fmt["id"]) \
        .order("snapshot_date", desc=True).limit(400).execute().data or []
    latest = snapshot[0]["snapshot_date"] if snapshot else None
    source, stats = points_source(sb, fmt)
    reference = plan["reference"]
    result = recompute(
        teams, tournaments, data, reference,
        tier_of=tier_lookup((row for row in snapshot if row["snapshot_date"] == latest), data),
        points_of=points_lookup(stats),
    )
    computed_at = now.isoformat()
    summary = {**result["summary"], "computed_at": computed_at,
               "window_start": (reference - timedelta(days=WINDOW_DAYS)).isoformat(),
               "window_end": reference.isoformat()}
    no_source = {"points_format": None, "points_month": None}
    builds = [
        {**build, **(source if build["points"] and source else no_source), "format_id": fmt["id"],
         "computed_at": computed_at}
        for build in result["builds"]
    ]

    if not dry_run:
        for batch in _batches(changed):
            sb.table(TEAMS_TABLE).upsert(batch, on_conflict="tournament_id,player_id").execute()
        ranked = []
        by_key = {(team["tournament_id"], team["player_id"]): team for team in teams}
        for key, (position, score) in result["rank"].items():
            ranked.append({**by_key[key], "top_rank": position, "score": score})
        sb.table(TEAMS_TABLE).update({"score": None, "top_rank": None}).eq("format_id", fmt["id"]) \
            .not_.is_("top_rank", "null").execute()
        for batch in _batches(ranked):
            sb.table(TEAMS_TABLE).upsert(batch, on_conflict="tournament_id,player_id").execute()
        sb.table(BUILDS_TABLE).delete().eq("format_id", fmt["id"]).execute()
        for batch in _batches(builds):
            sb.table(BUILDS_TABLE).insert(batch).execute()
        sb.table(SUMMARY_TABLE).upsert({"format_id": fmt["id"], "computed_at": computed_at, "payload": summary},
                                       on_conflict="format_id").execute()

    counts = {**counts, "archetypes_changed": len(changed), "builds": len(builds), "top": len(result["rank"])}
    logger.info("Limitless %s: %s", fmt["id"], counts)
    output = {"tournaments": list(tournaments.values()), "teams": teams, "summary": summary, "builds": builds}
    return counts, output


def run_sync(client: Optional[LimitlessClient] = None, data: Optional[ShowdownData] = None,
             dry_run: Optional[str] = None, now: Optional[datetime] = None) -> Dict[str, Dict[str, int]]:
    """Importa o formato de duplas ativo e o último encerrado (até fechar a janela dele). Devolve as contagens por
    formato, pelo ID do Smogon."""
    sb = _db()
    now = now or datetime.now(timezone.utc)
    client = client or LimitlessClient()
    data = data or load_showdown_data()
    formats = doubles_formats(sb)
    on_limitless = limitless_formats(client)
    for fmt in map_formats(formats, on_limitless):
        logger.info("%s corresponde ao formato %s do Limitless", fmt["id"], fmt["limitless_format_id"])
        if not dry_run:
            sb.table(FORMATS_TABLE).update({"limitless_format_id": fmt["limitless_format_id"]}).eq("id", fmt["id"]) \
                .execute()

    # O ensaio não lê as tabelas dos times: serve também antes de a migration ser aplicada.
    summaries = {} if dry_run else {
        row["format_id"]: row["computed_at"]
        for row in sb.table(SUMMARY_TABLE).select("format_id, computed_at").execute().data or []
    }
    plans = []
    for fmt in formats:
        stored = [] if dry_run else _all(
            lambda fmt=fmt: sb.table(TOURNAMENTS_TABLE).select("*").eq("format_id", fmt["id"]))
        plan = format_plan(fmt, stored, summaries.get(fmt["id"]), now, on_limitless)
        if plan:
            plans.append((plan, stored))
    # Uma listagem só, desde o começo mais antigo: cada formato fica com os torneios do período dele.
    listed = list_tournaments(client, min(plan["since"] for plan, _ in plans)) if plans else []

    results, output = {}, {}
    for plan, stored in plans:
        format_id = plan["format"]["id"]
        results[format_id], output[format_id] = sync_format(sb, client, data, plan, stored, listed, now, bool(dry_run))
    if dry_run:
        with open(dry_run, "w", encoding="utf-8") as out:
            json.dump(output, out, ensure_ascii=False, indent=1, default=str)
    return results


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--dry-run", metavar="SAIDA.json", help="não grava no banco; escreve o resultado no arquivo")
    args = parser.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    logging.getLogger("httpx").setLevel(logging.WARNING)
    try:
        run_sync(dry_run=args.dry_run)
    except SyncError as error:
        logger.error("Importação do Limitless falhou: %s", error)
        sys.exit(1)
