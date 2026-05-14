from __future__ import annotations

import json
import logging
import time
from typing import Any
from uuid import UUID

import httpx
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwk, jwt
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import async_session_factory

logger = logging.getLogger(__name__)

bearer_scheme = HTTPBearer()

# In-memory JWKS cache
_jwks_cache: dict[str, Any] = {}
_jwks_cache_expiry: float = 0.0
_JWKS_CACHE_TTL = 3600  # 1 hour


async def _load_jwks_from_db(pool_id: str) -> dict[str, Any] | None:
    """Load JWKS from the jwks_cache table. Returns None if missing or expired."""
    try:
        async with async_session_factory() as session:
            result = await session.execute(
                text(
                    "SELECT jwks_json, expires_at "
                    "FROM jwks_cache "
                    "WHERE pool_id = :pool_id AND expires_at > now()"
                ),
                {"pool_id": pool_id},
            )
            row = result.first()
            if row:
                return row._mapping["jwks_json"]
    except Exception:
        logger.debug("jwks_cache table read failed (table may not exist yet)", exc_info=True)
    return None


async def _load_stale_jwks_from_db(pool_id: str) -> dict[str, Any] | None:
    """Load JWKS from DB even if expired — used as fallback when Cognito is unreachable."""
    try:
        async with async_session_factory() as session:
            result = await session.execute(
                text(
                    "SELECT jwks_json "
                    "FROM jwks_cache "
                    "WHERE pool_id = :pool_id "
                    "ORDER BY fetched_at DESC LIMIT 1"
                ),
                {"pool_id": pool_id},
            )
            row = result.first()
            if row:
                return row._mapping["jwks_json"]
    except Exception:
        logger.debug("jwks_cache stale read failed", exc_info=True)
    return None


async def _save_jwks_to_db(pool_id: str, jwks_data: dict[str, Any]) -> None:
    """Upsert JWKS to the jwks_cache table."""
    try:
        async with async_session_factory() as session:
            await session.execute(
                text(
                    "INSERT INTO jwks_cache (id, pool_id, jwks_json, fetched_at, expires_at) "
                    "VALUES (gen_random_uuid(), :pool_id, :jwks_json, now(), now() + interval '1 hour') "
                    "ON CONFLICT (pool_id) DO UPDATE SET "
                    "  jwks_json = EXCLUDED.jwks_json, "
                    "  fetched_at = EXCLUDED.fetched_at, "
                    "  expires_at = EXCLUDED.expires_at"
                ),
                {"pool_id": pool_id, "jwks_json": json.dumps(jwks_data)},
            )
            await session.commit()
    except Exception:
        logger.debug("jwks_cache upsert failed (table may not exist yet)", exc_info=True)


async def _get_jwks() -> dict[str, Any]:
    global _jwks_cache, _jwks_cache_expiry

    # 1. Serve from in-memory cache if fresh
    if _jwks_cache and time.time() < _jwks_cache_expiry:
        return _jwks_cache

    pool_id = settings.COGNITO_USER_POOL_ID
    jwks_url = (
        f"https://cognito-idp.{settings.COGNITO_REGION}.amazonaws.com/"
        f"{pool_id}/.well-known/jwks.json"
    )

    # 2. Try fetching from Cognito
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.get(jwks_url, timeout=10)
            resp.raise_for_status()
            _jwks_cache = resp.json()
            _jwks_cache_expiry = time.time() + _JWKS_CACHE_TTL
            # Persist to DB so other pods / restarts benefit
            await _save_jwks_to_db(pool_id, _jwks_cache)
            return _jwks_cache
    except Exception:
        logger.warning("JWKS fetch from Cognito failed, trying DB cache", exc_info=True)

    # 3. Cognito unreachable — try DB (non-expired first, then stale)
    db_jwks = await _load_jwks_from_db(pool_id)
    if db_jwks is None:
        db_jwks = await _load_stale_jwks_from_db(pool_id)
        if db_jwks is not None:
            logger.warning("Serving stale JWKS from DB cache (Cognito unreachable)")

    if db_jwks is not None:
        _jwks_cache = db_jwks
        # Short TTL so we retry Cognito soon
        _jwks_cache_expiry = time.time() + 60
        return _jwks_cache

    raise HTTPException(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        detail="Unable to fetch JWKS for token verification",
    )


def _find_key(jwks: dict[str, Any], kid: str) -> dict[str, Any] | None:
    for key in jwks.get("keys", []):
        if key["kid"] == kid:
            return key
    return None


class CurrentUser:
    """Represents the authenticated user extracted from a Cognito JWT."""

    def __init__(self, claims: dict[str, Any]) -> None:
        self.sub: str = claims["sub"]
        self.email: str = claims.get("email", "")
        self.groups: list[str] = claims.get("cognito:groups", [])
        self.organization_id: str | None = claims.get("custom:organization_id")
        self.claims = claims

    @property
    def organization_uuid(self) -> UUID | None:
        """Organization id as a UUID, or None for the EASE-team sentinel.

        `custom:organization_id` is a UUID for client-portal users but the
        sentinel string 'ease-hq' for EASE-internal users. Callers that
        cast directly with `UUID(current_user.organization_id)` raise
        `ValueError: badly formed hexadecimal UUID string` for the
        sentinel — same bug class that caused the notifications.tenant_id
        500s. Use this property instead of casting directly.
        """
        raw = self.organization_id
        if not raw:
            return None
        try:
            return UUID(raw)
        except (ValueError, AttributeError):
            return None

    @property
    def is_super_admin(self) -> bool:
        return "super_admin" in self.groups

    @property
    def is_admin(self) -> bool:
        return "admin" in self.groups or self.is_super_admin

    @property
    def is_team_member(self) -> bool:
        return "team_member" in self.groups or self.is_admin

    @property
    def is_client_admin(self) -> bool:
        return "client_admin" in self.groups

    @property
    def is_client_viewer(self) -> bool:
        return "client_viewer" in self.groups or self.is_client_admin


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
) -> CurrentUser:
    token = credentials.credentials
    issuer = (
        f"https://cognito-idp.{settings.COGNITO_REGION}.amazonaws.com/"
        f"{settings.COGNITO_USER_POOL_ID}"
    )

    try:
        headers = jwt.get_unverified_headers(token)
        kid = headers["kid"]
    except (JWTError, KeyError) as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token headers",
        ) from exc

    jwks = await _get_jwks()
    key_data = _find_key(jwks, kid)
    if not key_data:
        # Refresh JWKS once in case of key rotation
        global _jwks_cache_expiry
        _jwks_cache_expiry = 0
        jwks = await _get_jwks()
        key_data = _find_key(jwks, kid)
        if not key_data:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token signing key not found",
            )

    try:
        public_key = jwk.construct(key_data)
        claims = jwt.decode(
            token,
            public_key.to_pem().decode("utf-8"),
            algorithms=["RS256"],
            audience=settings.COGNITO_APP_CLIENT_ID,
            issuer=issuer,
            # Cognito ID tokens issued via federated SSO (Microsoft, Google, …)
            # carry an `at_hash` claim that python-jose tries to verify against
            # the access_token. We don't have the access_token here (we only
            # need the ID token's claims for identity), so disable that check.
            # Signature + audience + issuer + exp are still enforced — at_hash
            # is a defense-in-depth tie-back to the access token, not the
            # authenticity check itself.
            options={"verify_at_hash": False},
        )
    except JWTError as exc:
        logger.warning(
            "JWT validation failed: %r (audience=%s issuer=%s)",
            exc, settings.COGNITO_APP_CLIENT_ID, issuer,
        )
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token validation failed",
        ) from exc

    return CurrentUser(claims)


# ── Role-checking dependencies ──────────────────────────────────────────


def _require_role(role_check: str):
    async def _checker(
        current_user: CurrentUser = Depends(get_current_user),
    ) -> CurrentUser:
        if not getattr(current_user, role_check, False):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions",
            )
        return current_user

    return _checker


require_super_admin = _require_role("is_super_admin")
require_admin = _require_role("is_admin")
require_team_member = _require_role("is_team_member")
require_client_admin = _require_role("is_client_admin")
require_client_viewer = _require_role("is_client_viewer")


# ── Cognito sub → public_users.id resolver ─────────────────────────────
#
# Many tables FK user columns (created_by_id, uploaded_by_id, assigned_to_id)
# to public_users(id). The Cognito `sub` claim is a different identifier —
# it's stored in public_users.cognito_sub, not used as the primary key.
#
# Endpoints inserting into FK-constrained columns must resolve the sub
# through this helper. Endpoints writing to unconstrained columns (e.g.
# audit_log_entries.user_id) historically pass the sub directly; that's a
# latent data-quality bug but not a blocker.


async def resolve_internal_user_id(
    db: AsyncSession, current_user: CurrentUser
) -> str:
    """Return the public_users.id for the authenticated Cognito user.

    Prefers a match on cognito_sub, falls back to email. If no match is found
    AND the user is in an EASE staff group (team_member/admin/super_admin),
    just-in-time provisions a public_users row — this keeps EASE staff
    unblocked when Cognito subs drift (e.g. pool recreation, SSO migration).

    Client-portal users are NEVER auto-provisioned — they must come through
    the explicit invitation flow so their client_id is set correctly. If a
    non-staff user has no public_users row, raises 403.
    """
    result = await db.execute(
        text(
            "SELECT id, cognito_sub FROM public_users "
            "WHERE cognito_sub = :sub OR (email IS NOT NULL AND email = :email) "
            "ORDER BY (cognito_sub = :sub) DESC "
            "LIMIT 1"
        ),
        {"sub": current_user.sub, "email": current_user.email or ""},
    )
    row = result.first()
    if row:
        # Opportunistic backfill: if we matched by email but cognito_sub is
        # missing/stale, patch it so future lookups hit the fast path.
        if row.cognito_sub != current_user.sub:
            logger.info(
                "Backfilling cognito_sub for public_users.id=%s (was %r, now %r)",
                row.id, row.cognito_sub, current_user.sub,
            )
            await db.execute(
                text("UPDATE public_users SET cognito_sub = :sub WHERE id = :id"),
                {"sub": current_user.sub, "id": row.id},
            )
        return str(row.id)

    # No row — only JIT-provision for EASE staff.
    if not current_user.is_team_member:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=(
                f"Authenticated user (sub={current_user.sub}, email={current_user.email}) "
                "has no public_users record and is not in an EASE staff group. "
                "Client users must be provisioned via the invitation flow."
            ),
        )

    if not current_user.email:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot auto-provision: JWT is missing email claim.",
        )

    # Derive role from the highest group the user belongs to.
    role = "team_member"
    if current_user.is_super_admin:
        role = "super_admin"
    elif current_user.is_admin:
        role = "admin"

    logger.warning(
        "JIT-provisioning public_users row for EASE staff sub=%s email=%s role=%s",
        current_user.sub, current_user.email, role,
    )
    insert = await db.execute(
        text(
            "INSERT INTO public_users (id, username, email, role, cognito_sub, "
            "is_ease_team, created_at, updated_at) "
            "VALUES (gen_random_uuid(), :username, :email, :role, :sub, true, now(), now()) "
            "RETURNING id"
        ),
        {
            "username": current_user.email,
            "email": current_user.email,
            "role": role,
            "sub": current_user.sub,
        },
    )
    new_row = insert.first()
    await db.commit()
    return str(new_row.id)
