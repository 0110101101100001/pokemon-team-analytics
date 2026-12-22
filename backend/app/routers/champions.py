"""Endpoints do Pokémon Champions: formatos, uso, ficha, roster e times de torneio.

Os números de uso vêm das partidas do Showdown publicadas pelo Smogon, não do ranked do jogo.
"""

import re
from typing import Optional

import httpx
from fastapi import APIRouter, Depends, HTTPException, Path, Query

from app.core.config import SMOGON_STATS_TABLE
from app.core.rate_limit import limit_public
from app.core.supabase import get_supabase
from app.routers.pokemon_stats import _STATS_COLUMNS
from app.schemas.champions import (
    ChampionsBuildsResponse,
    ChampionsFormatsResponse,
    ChampionsPokemonResponse,
    ChampionsRosterResponse,
    ChampionsTeam,
    ChampionsTeamsResponse,
    ChampionsTeamsSummary,
    ChampionsUsageResponse,
)
from app.services import champions_repository as repo
from app.services import champions_stats
from app.services.champions_builds import filter_builds
from app.services.champions_teams import filter_teams
from app.services.champions_names import split_mega
from app.services.pokeapi_service import fetch_pokemon_data
from app.services.smogon_repository import month_of

router = APIRouter(prefix="/api/champions", tags=["Champions"], dependencies=[Depends(limit_public)])

_TOP_SHARES = 15
_TOP_CORES = 20
_TOP_DISTRIBUTION = 6
_MEGA_SUFFIX = re.compile(r"-mega(?:-[xyz])?$", re.IGNORECASE)
_FORMAT_QUERY = Query(None, description="ID do formato (ex: 'gen9championsvgc2026regmc'). Sem ele, o VGC ativo.")


def _format_or_404(format_id: Optional[str]) -> str:
    try:
        return repo.resolve_format(get_supabase(), format_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.get("/formats", response_model=ChampionsFormatsResponse, summary="Formatos do Champions")
async def get_formats():
    return ChampionsFormatsResponse(formats=repo.list_formats(get_supabase()))


@router.get("/usage", response_model=ChampionsUsageResponse, summary="Uso, pares, itens e habilidades de um formato")
async def get_usage(format: Optional[str] = _FORMAT_QUERY):
    sb = get_supabase()
    format_id = _format_or_404(format)
    try:
        date, rows = repo.usage_rows(sb, format_id, "name, raw_count, usage_percent, items, abilities, teammates")
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc

    rates = repo.win_rates(sb, format_id, date)
    rows.sort(key=lambda row: row.get("usage_percent") or 0.0, reverse=True)
    usage = [
        {
            "name": row["name"],
            "base_species": split_mega(row["name"]).base,
            "mega": split_mega(row["name"]).mega,
            "usage_percent": row.get("usage_percent"),
            "raw_count": row.get("raw_count"),
            "win_rate": rates.get(row["name"]),
        }
        for row in rows
    ]
    return ChampionsUsageResponse(
        format=format_id,
        date=date,
        usage=usage,
        cores=repo.top_cores(rows, _TOP_CORES),
        items=repo.weighted_shares(rows, "items", _TOP_SHARES),
        abilities=repo.weighted_shares(rows, "abilities", _TOP_SHARES),
    )


@router.get("/pokemon/{name}", response_model=ChampionsPokemonResponse, summary="Ficha competitiva no Champions")
async def get_pokemon(
    name: str = Path(..., description="Nome no Showdown (ex: 'Rillaboom', 'Charizard-Mega-Y')."),
    format: Optional[str] = _FORMAT_QUERY,
):
    """Builds dos times do Limitless, distribuição e parceiros do chaos e velocidade no nível 50. O que faltar vem
    vazio; só um Pokémon fora do roster do formato dá 404."""
    sb = get_supabase()
    format_id = _format_or_404(format)
    roster = {repo.to_id(row["pokemon"]): row["pokemon"] for row in repo.roster_of(sb, format_id)}
    name = name.strip()
    mega = _MEGA_SUFFIX.search(name)
    base = name[:mega.start()] if mega else name
    legal = roster.get(repo.to_id(base)) or roster.get(repo.to_id(name))
    if not legal:
        raise HTTPException(status_code=404, detail=f"'{name}' não está liberado em '{format_id}'.")

    rows = (
        sb.table(SMOGON_STATS_TABLE).select(_STATS_COLUMNS).eq("tier", format_id)
        .eq("name_key", name.lower()).order("date_month", desc=True).limit(1).execute()
    ).data or []
    row = rows[0] if rows else {}
    canonical = row.get("name") or (legal + mega[0].title() if mega else legal)
    spreads = row.get("spreads") or {}

    speed = None
    async with httpx.AsyncClient() as client:
        base_stats = (await fetch_pokemon_data(client, canonical)).get("base_stats") or {}
    if base_stats.get("speed") is not None:
        speed = {**champions_stats.speed_tiers(base_stats["speed"]),
                 "meta": champions_stats.meta_speeds(base_stats["speed"], spreads)}

    return ChampionsPokemonResponse(
        name=canonical,
        format=format_id,
        base_species=split_mega(canonical).base,
        mega=split_mega(canonical).mega,
        date=month_of(row["date_month"]) if row else None,
        usage_percent=row.get("usage_percent"),
        sets=repo.builds_of(sb, format_id, canonical),
        moves=champions_stats.top_shares(row.get("moves"), _TOP_DISTRIBUTION),
        items=champions_stats.top_shares(row.get("items"), _TOP_DISTRIBUTION),
        abilities=champions_stats.top_shares(row.get("abilities"), _TOP_DISTRIBUTION),
        natures=champions_stats.nature_shares(spreads, _TOP_DISTRIBUTION),
        spreads=champions_stats.spread_shares(spreads, _TOP_DISTRIBUTION),
        teammates=champions_stats.top_shares(row.get("teammates"), _TOP_DISTRIBUTION),
        speed=speed,
    )


@router.get("/roster", response_model=ChampionsRosterResponse, summary="Pokémon legais em um formato")
async def get_roster(format: Optional[str] = _FORMAT_QUERY):
    format_id = _format_or_404(format)
    roster = sorted(repo.roster_of(get_supabase(), format_id), key=lambda row: row["pokemon"])
    return ChampionsRosterResponse(format=format_id, roster=roster)


_TEAMS_PAGE = 20
_BUILDS_PAGE = 50


def _page(rows: list, page: int, size: int) -> dict:
    pages = max(1, -(-len(rows) // size))
    return {"page": page, "pages": pages, "total": len(rows), "rows": rows[(page - 1) * size:page * size]}


def _tournaments(sb, format_id: str) -> dict:
    rows = sb.table(repo.TOURNAMENTS_TABLE).select("id, name, date, players, url").eq("format_id", format_id) \
        .execute().data or []
    return {row["id"]: row for row in rows}


def _ranked_teams(sb, format_id: str) -> list:
    """Os 200 melhores times da janela, na ordem do score, com o torneio junto."""
    tournaments = _tournaments(sb, format_id)
    rows = sb.table(repo.TEAMS_TABLE).select("*").eq("format_id", format_id).execute().data or []
    ranked = sorted((row for row in rows if row.get("top_rank")), key=lambda row: row["top_rank"])
    return [{**row, "tournament": tournaments.get(row["tournament_id"])} for row in ranked]


@router.get("/teams/summary", response_model=ChampionsTeamsSummary, summary="Arquétipos, pares e núcleos dos times")
async def get_teams_summary(format: Optional[str] = _FORMAT_QUERY):
    sb = get_supabase()
    format_id = _format_or_404(format)
    rows = sb.table(repo.SUMMARY_TABLE).select("payload").eq("format_id", format_id).execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail=f"Sem times de torneio importados em '{format_id}'.")
    payload = rows[0]["payload"]
    teams = {(team["tournament_id"], team["player_id"]): team for team in _ranked_teams(sb, format_id)}
    archetypes = [
        {**stat, "example": teams.get((stat["example"]["tournament_id"], stat["example"]["player_id"]))}
        for stat in payload["archetypes"]
    ]
    return ChampionsTeamsSummary(
        format=format_id, computed_at=payload["computed_at"], teams=payload["teams"],
        tournaments=payload["tournaments"], top_size=payload["top_size"], archetypes=archetypes,
        pairs=payload["pairs"], cores=payload["cores"], **(payload.get("highlights") or {}),
    )


@router.get("/teams", response_model=ChampionsTeamsResponse, summary="Melhores times de torneio (top 200)")
async def get_teams(
    format: Optional[str] = _FORMAT_QUERY,
    archetype: Optional[str] = Query(None, description="Chave do arquétipo (ex: 'tailwind', 'trick_room')."),
    pokemon: Optional[str] = Query(None, description="Espécie ou forma no nome do Showdown."),
    page: int = Query(1, ge=1),
):
    format_id = _format_or_404(format)
    teams = filter_teams(_ranked_teams(get_supabase(), format_id), archetype, pokemon)
    paged = _page(teams, page, _TEAMS_PAGE)
    return ChampionsTeamsResponse(format=format_id, page=page, pages=paged["pages"], total=paged["total"],
                                  teams=paged["rows"])


@router.get("/teams/{tournament_id}/{player_id}", response_model=ChampionsTeam, summary="Um time de torneio")
async def get_team(tournament_id: str, player_id: str):
    sb = get_supabase()
    rows = sb.table(repo.TEAMS_TABLE).select("*").eq("tournament_id", tournament_id).eq("player_id", player_id) \
        .execute().data or []
    if not rows:
        raise HTTPException(status_code=404, detail="Time não encontrado.")
    tournament = sb.table(repo.TOURNAMENTS_TABLE).select("id, name, date, players, url").eq("id", tournament_id) \
        .execute().data or []
    return {**rows[0], "tournament": tournament[0] if tournament else None}


@router.get("/builds", response_model=ChampionsBuildsResponse, summary="Builds dos times de torneio")
async def get_builds(
    format: Optional[str] = _FORMAT_QUERY,
    tier: Optional[str] = Query(None, pattern="^[SABCD]$"),
    type: Optional[str] = Query(None, description="Tipo da forma (ex: 'Fire')."),
    q: Optional[str] = Query(None, description="Busca em Pokémon, golpe ou item."),
    mega: bool = Query(False, description="Só builds de Mega."),
    sort: str = Query("teams", pattern="^(teams|win_rate|coverage)$"),
    page: int = Query(1, ge=1),
):
    format_id = _format_or_404(format)
    rows = get_supabase().table(repo.BUILDS_TABLE).select("*").eq("format_id", format_id).execute().data or []
    builds = filter_builds(rows, tier=tier, move_type=type, query=q, mega=mega, sort=sort)
    paged = _page(builds, page, _BUILDS_PAGE)
    return ChampionsBuildsResponse(format=format_id, page=page, pages=paged["pages"], total=paged["total"],
                                   builds=paged["rows"])
