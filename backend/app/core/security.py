"""Autenticação da API: o access token de uma sessão do Supabase Auth.

O token precisa ter ``aud`` e ``role`` iguais a ``authenticated``; assim a chave anônima, a service role e tokens sem
papel não entram. Aceita a assinatura antiga (HS256 com o JWT secret) e as chaves de assinatura novas do Supabase
(ES256/RS256), validadas pelo JWKS público do projeto.
"""

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import jwt
from jwt import PyJWKClient
from jwt.exceptions import ExpiredSignatureError, InvalidTokenError, PyJWKClientError

from app.core.config import SUPABASE_JWT_SECRET, SUPABASE_URL

# Conferido aqui, e não em app.core.config: só a API valida tokens, e os scrapers rodam sem este secret.
if not SUPABASE_JWT_SECRET:
    raise ValueError("SUPABASE_JWT_SECRET deve estar definida no .env")

USER_ROLE = "authenticated"
ASYMMETRIC_ALGORITHMS = ["ES256", "RS256"]
# Toda assinatura precisa de validade: um token sem exp valeria para sempre.
REQUIRED_CLAIMS = ["exp", "sub", "role"]

security = HTTPBearer(auto_error=False)
# As chaves públicas ficam em cache no cliente (lifespan padrão de 5 minutos).
_jwks_client = PyJWKClient(f"{SUPABASE_URL.rstrip('/')}/auth/v1/.well-known/jwks.json", cache_keys=True)


def _unauthorized(detail: str) -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=detail,
        headers={"WWW-Authenticate": "Bearer"},
    )


def _bearer(credentials: HTTPAuthorizationCredentials | None) -> str:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise _unauthorized("Token de autenticação não fornecido. Use: Authorization: Bearer <token>")
    return credentials.credentials


def _decode(token: str) -> dict:
    try:
        algorithm = jwt.get_unverified_header(token).get("alg")
        if algorithm == "HS256":
            key, algorithms = SUPABASE_JWT_SECRET, ["HS256"]
        elif algorithm in ASYMMETRIC_ALGORITHMS:
            key, algorithms = _jwks_client.get_signing_key_from_jwt(token).key, ASYMMETRIC_ALGORITHMS
        else:
            raise _unauthorized("Token inválido")
        return jwt.decode(token, key, algorithms=algorithms, audience=USER_ROLE, options={"require": REQUIRED_CLAIMS})
    except ExpiredSignatureError:
        raise _unauthorized("Token expirado")
    except (InvalidTokenError, PyJWKClientError):
        raise _unauthorized("Token inválido")


def verify_supabase_token(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    """Sessão de um usuário logado no Supabase."""
    payload = _decode(_bearer(credentials))
    if payload.get("role") != USER_ROLE:
        raise _unauthorized("Token inválido")
    return payload
