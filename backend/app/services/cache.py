"""Redis cache service for EASE Dashboard.

Uses redis-py async client. Provides typed helpers for:
  - Health score caching (6hr TTL, invalidated by cascade engine)
  - JWKS persistence across pod restarts
  - Session-level tenant ID caching (5min TTL)

Connection: reads REDIS_URL from environment.
Falls back gracefully if Redis is unavailable (cache miss = recompute).
"""
from __future__ import annotations

import json
import logging
import os
from typing import Any, Optional

log = logging.getLogger(__name__)

_redis_client = None


async def get_redis():
    """Lazy-init Redis connection. Returns None if unavailable."""
    global _redis_client
    if _redis_client is not None:
        return _redis_client

    redis_url = os.environ.get("REDIS_URL")
    if not redis_url:
        return None

    try:
        import redis.asyncio as redis
        _redis_client = redis.from_url(
            redis_url,
            encoding="utf-8",
            decode_responses=True,
            socket_connect_timeout=2,
            socket_timeout=2,
            retry_on_timeout=False,
        )
        # Validate connection
        await _redis_client.ping()
        log.info("Redis connected: %s", redis_url.split("@")[-1])
        return _redis_client
    except Exception as exc:
        log.warning("Redis unavailable (%s) — caching disabled", exc)
        _redis_client = None
        return None


# ── Health Score Cache ────────────────────────────────────────────────

HEALTH_SCORE_TTL = 6 * 3600   # 6 hours
HEALTH_SCORE_PREFIX = "health_score:"


async def get_cached_health_score(client_id: str) -> Optional[dict]:
    """Return cached health score or None on miss/error."""
    r = await get_redis()
    if r is None:
        return None
    try:
        raw = await r.get(f"{HEALTH_SCORE_PREFIX}{client_id}")
        return json.loads(raw) if raw else None
    except Exception as exc:
        log.debug("Health score cache get failed: %s", exc)
        return None


async def set_cached_health_score(client_id: str, score: dict) -> None:
    """Cache health score with 6hr TTL."""
    r = await get_redis()
    if r is None:
        return
    try:
        await r.setex(
            f"{HEALTH_SCORE_PREFIX}{client_id}",
            HEALTH_SCORE_TTL,
            json.dumps(score),
        )
    except Exception as exc:
        log.debug("Health score cache set failed: %s", exc)


async def invalidate_health_score(client_id: str) -> None:
    """Invalidate health score — called by cascade engine on update_health_score action."""
    r = await get_redis()
    if r is None:
        return
    try:
        await r.delete(f"{HEALTH_SCORE_PREFIX}{client_id}")
        log.info("Health score cache invalidated for client=%s", client_id)
    except Exception as exc:
        log.debug("Health score cache invalidate failed: %s", exc)


# ── Tenant ID Cache ───────────────────────────────────────────────────

TENANT_TTL = 5 * 60   # 5 minutes
TENANT_PREFIX = "tenant_ids:"


async def get_cached_tenant_ids(cognito_sub: str) -> Optional[list[str]]:
    """Return cached client IDs for a user or None on miss."""
    r = await get_redis()
    if r is None:
        return None
    try:
        raw = await r.get(f"{TENANT_PREFIX}{cognito_sub}")
        return json.loads(raw) if raw else None
    except Exception:
        return None


async def set_cached_tenant_ids(cognito_sub: str, client_ids: list[str]) -> None:
    """Cache tenant IDs with 5min TTL."""
    r = await get_redis()
    if r is None:
        return
    try:
        await r.setex(
            f"{TENANT_PREFIX}{cognito_sub}",
            TENANT_TTL,
            json.dumps(client_ids),
        )
    except Exception:
        pass


# ── JWKS Cache ───────────────────────────────────────────────────────

JWKS_PREFIX = "jwks:"
JWKS_TTL = 3600   # 1 hour


async def get_cached_jwks(pool_id: str) -> Optional[dict]:
    """Return cached JWKS or None on miss."""
    r = await get_redis()
    if r is None:
        return None
    try:
        raw = await r.get(f"{JWKS_PREFIX}{pool_id}")
        return json.loads(raw) if raw else None
    except Exception:
        return None


async def set_cached_jwks(pool_id: str, jwks: dict) -> None:
    """Cache JWKS with 1hr TTL + stale fallback (keep old key for 24hr under different key)."""
    r = await get_redis()
    if r is None:
        return
    try:
        # Primary cache (1hr)
        await r.setex(f"{JWKS_PREFIX}{pool_id}", JWKS_TTL, json.dumps(jwks))
        # Stale fallback (24hr) — served if primary refresh fails
        await r.setex(f"{JWKS_PREFIX}{pool_id}:stale", 86400, json.dumps(jwks))
    except Exception:
        pass


async def get_stale_jwks(pool_id: str) -> Optional[dict]:
    """Return stale JWKS if primary refresh fails. Circuit breaker fallback."""
    r = await get_redis()
    if r is None:
        return None
    try:
        raw = await r.get(f"{JWKS_PREFIX}{pool_id}:stale")
        return json.loads(raw) if raw else None
    except Exception:
        return None


# ── Generic helpers ───────────────────────────────────────────────────

async def cache_get(key: str) -> Optional[Any]:
    r = await get_redis()
    if r is None:
        return None
    try:
        raw = await r.get(key)
        return json.loads(raw) if raw else None
    except Exception:
        return None


async def cache_set(key: str, value: Any, ttl: int = 300) -> None:
    r = await get_redis()
    if r is None:
        return
    try:
        await r.setex(key, ttl, json.dumps(value))
    except Exception:
        pass


async def cache_delete(key: str) -> None:
    r = await get_redis()
    if r is None:
        return
    try:
        await r.delete(key)
    except Exception:
        pass
