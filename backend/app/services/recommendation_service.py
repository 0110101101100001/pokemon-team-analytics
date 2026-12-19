import logging
from typing import List

import httpx
from supabase import Client

from app.schemas.recommendation import (
    RecommendRequest,
    RecommendResponse,
    PokemonRecommendation,
)
from app.core.config import DEFAULT_TIER
from app.services.ml_recommendation_service import (
    get_affinity_recommendations,
    build_composite_recommendations,
)
from app.services.pokeapi_service import (
    PokeAPIUnavailable,
    fetch_many_pokemon_data,
    get_pokemon_types_from_pokeapi,
    analyze_team_damage_profile,
    initialize_type_system,
    missing_team_types,
)
from app.services.champions_names import split_mega
from app.services.champions_repository import in_roster, resolve_format, roster_ids
from app.services.tier_model import load_tier_model

logger = logging.getLogger(__name__)


async def _pokeapi_by_base(names: List[str]):
    """Megas novas do Champions não existem na PokéAPI: os dados vêm da espécie base de cada nome."""
    by_base = await fetch_many_pokemon_data([split_mega(name).base for name in names])
    return {name: by_base[split_mega(name).base] for name in names}


async def build_recommendation(
    request: RecommendRequest,
    supabase: Client,
) -> RecommendResponse:
    champions = request.ruleset == "champions"
    tier = resolve_format(supabase, request.format) if champions else request.tier or DEFAULT_TIER
    team = [t.strip() for t in request.team if t.strip()]
    team_lower = {t.lower() for t in team}
    limit = max(request.limit or 5, 1)

    logger.info(
        "Iniciando recomendação ML | tier=%s | time=%s", tier, team
    )

    model = load_tier_model(supabase, tier)
    allowed = roster_ids(supabase, tier) if champions else None
    if champions and not allowed:
        raise ValueError(f"O roster do formato '{tier}' ainda não foi importado.")
    fetch_pokeapi = _pokeapi_by_base if champions else fetch_many_pokemon_data

    def legal(name: str) -> bool:
        return allowed is None or in_roster(name, allowed)

    async with httpx.AsyncClient() as client:
        all_types = await initialize_type_system(client)

        if not all_types:
            raise PokeAPIUnavailable("Não foi possível carregar os tipos oficiais da PokeAPI.")

        affinity_results = get_affinity_recommendations(
            team=team,
            similarity_matrix=model.similarity_matrix,
            usage_map=model.usage_map,
            # No Champions pede todos e filtra pelo roster depois, para não sobrar menos que limit * 4.
            top_k=limit * 4 if allowed is None else len(model.usage_map),
        )
        affinity_results = [item for item in affinity_results if legal(item["name"])][: limit * 4]

        if not affinity_results:
            logger.warning("Nenhum candidato de afinidade encontrado. Usando fallback por uso.")
            fallback_names = [
                name for name in model.by_usage if name.lower() not in team_lower and legal(name)
            ]
            affinity_results = [
                {"name": name, "affinity_score": 0.0, "synergy_with": ""}
                for name in fallback_names[: limit * 4]
            ]

        team_pokeapi_data = await fetch_pokeapi(team)
        team_analysis = analyze_team_damage_profile(team_pokeapi_data, all_types)
        missing_types = missing_team_types(team_pokeapi_data)

        logger.info(
            "Tipos faltando: %s | Candidatos de afinidade: %d",
            missing_types,
            len(affinity_results),
        )

        candidate_names = [c["name"] for c in affinity_results]
        candidate_pokeapi_data = await fetch_pokeapi(candidate_names)

        composite = build_composite_recommendations(
            affinity_results=affinity_results,
            usage_map=model.usage_map,
            pokeapi_data_map=candidate_pokeapi_data,
            missing_types=missing_types,
            top_k=limit,
        )

    recommendations: List[PokemonRecommendation] = []

    for item in composite:
        name = item["name"]
        pokeapi_data = candidate_pokeapi_data.get(name) or {}
        types = get_pokemon_types_from_pokeapi(pokeapi_data)
        raw_usage = item.get("usage_percent")

        confidence = round(min(max(item.get("composite_score", 0.0), 0.0), 1.0), 2)

        recommendations.append(
            PokemonRecommendation(
                name=name,
                tier=tier,
                usage_percent=raw_usage,
                raw_count=None,
                reason=item.get("reason", ""),
                confidence_score=confidence,
                counters=None,
                teammates=None,
                types=types if types else None,
                base_stats=pokeapi_data.get("base_stats"),
                sprite_url=pokeapi_data.get("sprite_url"),
                pokeapi_error=pokeapi_data.get("pokeapi_error"),
                ml_affinity_score=item.get("ml_affinity_score"),
                composite_score=item.get("composite_score"),
                affinity_norm=item.get("affinity_norm"),
                usage_norm=item.get("usage_norm"),
                type_coverage_score=item.get("type_coverage_score"),
                synergy_with=item.get("synergy_with"),
            )
        )

    main_rec = recommendations[0] if recommendations else None

    return RecommendResponse(
        recommended=main_rec,
        alternatives=recommendations[1:],
        team_coverage={
            **team_analysis,
            "missing_types": missing_types,
        },
        missing_types=missing_types,
    )
