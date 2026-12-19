"""Endpoints do Pokémon Champions: formatos, uso, ficha, roster e times de torneio.

Os números de uso vêm das partidas do Showdown publicadas pelo Smogon, não do ranked do jogo.
"""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Path, Query

from app.core.config import SMOGON_STATS_TABLE
from app.core.rate_limit import limit_public
from app.routers.pokemon_stats import _STATS_COLUMNS, _get_supabase
from app.schemas.champions import (
    ChampionsFormatsResponse,
    ChampionsPokemonResponse,
    ChampionsRosterResponse,
    ChampionsTeamsResponse,
    ChampionsUsageResponse,
)
from app.services import champions_repository as repo
from app.services.champions_names import split_mega
from app.services.smogon_repository import month_of

router = APIRouter(prefix="/api/champions", tags=["Champions"], dependencies=[Depends(limit_public)])

_TOP_SHARES = 15
_TOP_CORES = 20
_FORMAT_QUERY = Query(None, description="ID do formato (ex: 'gen9championsvgc2026regmc'). Sem ele, o VGC ativo.")


def _format_or_404(format_id: Optional[str]) -> str:
    try:
        return repo.resolve_format(_get_supabase(), format_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc


@router.get("/formats", response_model=ChampionsFormatsResponse, summary="Formatos do Champions")
async def get_formats():
    return ChampionsFormatsResponse(formats=repo.list_formats(_get_supabase()))


@router.get("/usage", response_model=ChampionsUsageResponse, summary="Uso, pares, itens e habilidades de um formato")
async def get_usage(format: Optional[str] = _FORMAT_QUERY):
    sb = _get_supabase()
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
    name: str = Path(..., description="Nome no Smogon (ex: 'Sneasler', 'Charizard-Mega-Y')."),
    format: Optional[str] = _FORMAT_QUERY,
):
    sb = _get_supabase()
    format_id = _format_or_404(format)
    rows = (
        sb.table(SMOGON_STATS_TABLE)
        .select(_STATS_COLUMNS)
        .eq("tier", format_id)
        .eq("name_key", name.strip().lower())
        .order("date_month", desc=True)
        .limit(1)
        .execute()
    ).data or []
    if not rows:
        raise HTTPException(status_code=404, detail=f"'{name}' não tem uso registrado em '{format_id}'.")

    row = rows[0]
    species = split_mega(row["name"])
    return ChampionsPokemonResponse(
        **{key: row.get(key) or {} for key in ("abilities", "items", "moves", "spreads", "tera_types", "teammates")},
        name=row["name"],
        tier=format_id,
        date=month_of(row["date_month"]),
        raw_count=row.get("raw_count"),
        usage_percent=row.get("usage_percent"),
        checks_and_counters=row.get("checks_and_counters") or [],
        base_species=species.base,
        mega=species.mega,
    )


@router.get("/roster", response_model=ChampionsRosterResponse, summary="Pokémon legais em um formato")
async def get_roster(format: Optional[str] = _FORMAT_QUERY):
    format_id = _format_or_404(format)
    roster = sorted(repo.roster_of(_get_supabase(), format_id), key=lambda row: row["pokemon"])
    return ChampionsRosterResponse(format=format_id, roster=roster)


@router.get("/teams", response_model=ChampionsTeamsResponse, summary="Times de torneio de um formato")
async def get_teams(format: Optional[str] = _FORMAT_QUERY, limit: int = Query(30, ge=1, le=100)):
    format_id = _format_or_404(format)
    rows = (
        _get_supabase().table(repo.TEAMS_TABLE).select("*").eq("format_id", format_id)
        .order("date", desc=True).limit(limit).execute()
    ).data or []
    return ChampionsTeamsResponse(format=format_id, teams=rows)
