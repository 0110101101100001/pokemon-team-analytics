import logging

from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import ALLOWED_ORIGINS, DEFAULT_TIER
from app.core.rate_limit import limit_recommend
from app.core.supabase import get_supabase
from app.schemas.recommendation import RecommendRequest, RecommendResponse
from app.services.pokeapi_service import PokeAPIUnavailable
from app.services.recommendation_service import build_recommendation
from app.routers.champions import router as champions_router
from app.routers.pokemon_stats import router as pokemon_stats_router

logger = logging.getLogger(__name__)

app = FastAPI(
    title="Pokemon Team Analytics API",
    version="1.0.0",
    description="Microsserviço de recomendação de times de Pokémon com dados da Smogon e autenticação Supabase.",
)

# A autenticação vai no cabeçalho Authorization (sem cookies), por isso
# allow_credentials fica desligado.
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Accept"],
    max_age=600,
)

app.include_router(pokemon_stats_router)
app.include_router(champions_router)


@app.get("/health", tags=["Health"])
async def health():
    return {"status": "ok", "default_tier": DEFAULT_TIER}


@app.post(
    "/api/recommend",
    response_model=RecommendResponse,
    dependencies=[Depends(limit_recommend)],
    tags=["Recommendation"],
)
async def recommend(request: RecommendRequest):
    try:
        return await build_recommendation(request, get_supabase())
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    except PokeAPIUnavailable as exc:
        raise HTTPException(status_code=502, detail=str(exc))
    except HTTPException:
        raise
    except Exception:
        # O detalhe fica no log do servidor; o cliente não recebe mensagens internas (caminhos, SQL, chaves).
        logger.exception("Falha inesperada em /api/recommend")
        raise HTTPException(status_code=500, detail="Erro inesperado ao gerar a recomendação.")
