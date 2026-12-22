from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Path

from app.core.rate_limit import limit_public
from app.core.config import SMOGON_STATS_TABLE
from app.core.supabase import get_supabase
from app.schemas.pokemon_stats import PokemonStatsResponse
from app.services.smogon_repository import month_of, month_start

router = APIRouter(tags=["Pokemon Stats"], dependencies=[Depends(limit_public)])

_STATS_COLUMNS = (
    "name, tier, date_month, raw_count, usage_percent, abilities, items, moves, "
    "spreads, tera_types, teammates, checks_and_counters"
)


@router.get(
    "/api/pokemon/{name}/stats",
    response_model=PokemonStatsResponse,
    summary="Estatísticas de um Pokémon na Smogon",
    description=(
        "Retorna as estatísticas de moveset e uso de um Pokémon específico "
        "para um tier e mês da Smogon. Se `date` não for informado, retorna "
        "os dados do mês mais recente disponível."
    ),
)
async def get_pokemon_stats(
    name: str = Path(..., description="Nome do Pokémon (ex: 'Great Tusk')."),
    tier: str = Query(
        "gen9ou",
        description="Tier da Smogon (ex: 'gen9ou', 'gen9uu', 'gen9ubers').",
    ),
    date: Optional[str] = Query(
        None,
        description="Mês de referência (ex: '2026-10'). Se omitido, busca o mais recente.",
    ),
):
    sb = get_supabase()
    name_key = name.strip().lower()

    if date is None:
        latest = (
            sb.table(SMOGON_STATS_TABLE)
            .select("date_month")
            .eq("tier", tier)
            .eq("name_key", name_key)
            .order("date_month", desc=True)
            .limit(1)
            .execute()
        )
        rows = latest.data or []
        if not rows:
            raise HTTPException(
                status_code=404,
                detail=(
                    f"Pokémon '{name}' não encontrado no tier '{tier}'. "
                    "Verifique o nome e o tier informados."
                ),
            )
        date = month_of(rows[0]["date_month"])

    response = (
        sb.table(SMOGON_STATS_TABLE)
        .select(_STATS_COLUMNS)
        .eq("tier", tier)
        .eq("date_month", month_start(date))
        .eq("name_key", name_key)
        .limit(1)
        .execute()
    )

    rows = response.data or []
    if not rows:
        raise HTTPException(
            status_code=404,
            detail=(
                f"Pokémon '{name}' não encontrado no tier '{tier}' "
                f"para a data '{date}'."
            ),
        )

    row = rows[0]
    return PokemonStatsResponse(
        name=row.get("name", name),
        tier=row.get("tier", tier),
        date=month_of(row["date_month"]) if row.get("date_month") else date,
        raw_count=row.get("raw_count"),
        usage_percent=row.get("usage_percent"),
        abilities=row.get("abilities") or {},
        items=row.get("items") or {},
        moves=row.get("moves") or {},
        spreads=row.get("spreads") or {},
        tera_types=row.get("tera_types") or {},
        teammates=row.get("teammates") or {},
        checks_and_counters=row.get("checks_and_counters") or [],
    )
