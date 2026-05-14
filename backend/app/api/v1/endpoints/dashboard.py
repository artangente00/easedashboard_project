"""Dashboard metrics endpoint.

Caching strategy:
- Primary: Redis (shared across all ECS tasks, 5-minute TTL)
- Fallback: in-process dict cache (single-task only, used when Redis unavailable)

This ensures:
1. All pods serve consistent data (no split-brain on multi-task deployments)
2. Graceful degradation if Redis is temporarily unreachable
"""
from __future__ import annotations

import json
import logging
import time
from typing import Any

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/dashboard", tags=["dashboard"])

_METRICS_CACHE_KEY = "ease:dashboard:metrics"
_METRICS_TTL = 300  # 5 minutes

# In-process fallback (used only when Redis is unreachable)
_local_cache: dict[str, Any] = {}
_local_cache_expiry: float = 0.0


async def _get_redis():
    """Return a Redis client, or None if Redis is not configured / unreachable."""
    if not settings.REDIS_URL:
        return None
    try:
        import redis.asyncio as aioredis
        client = aioredis.from_url(settings.REDIS_URL, socket_connect_timeout=1)
        await client.ping()
        return client
    except Exception:
        logger.warning("Redis unavailable for dashboard cache — falling back to in-process cache")
        return None


async def _cache_get(key: str) -> dict | None:
    r = await _get_redis()
    if r:
        try:
            raw = await r.get(key)
            await r.aclose()
            if raw:
                return json.loads(raw)
        except Exception:
            pass
        return None
    # Fallback: in-process
    global _local_cache, _local_cache_expiry
    if _local_cache and time.time() < _local_cache_expiry:
        return _local_cache
    return None


async def _cache_set(key: str, value: dict, ttl: int) -> None:
    r = await _get_redis()
    if r:
        try:
            await r.set(key, json.dumps(value), ex=ttl)
            await r.aclose()
            return
        except Exception:
            pass
    # Fallback: in-process
    global _local_cache, _local_cache_expiry
    _local_cache = value
    _local_cache_expiry = time.time() + ttl


@router.get("/metrics")
async def get_dashboard_metrics(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    # Try cache first
    cached = await _cache_get(_METRICS_CACHE_KEY)
    if cached:
        return cached

    results = await db.execute(text("""
SELECT
    (SELECT COUNT(*) FROM clients WHERE deleted_at IS NULL)                          AS total_clients,
    (SELECT COUNT(*) FROM clients WHERE status::text ILIKE 'active')                AS active_clients,
    (SELECT COUNT(*) FROM company_licenses WHERE deleted_at IS NULL)                AS total_licenses,
    (SELECT COUNT(*) FROM company_licenses WHERE status::text ILIKE 'active')       AS active_licenses,
    (SELECT COUNT(*) FROM company_licenses WHERE status::text ILIKE 'expired')      AS expired_licenses,
    (SELECT COUNT(*)
       FROM company_licenses
      WHERE expires_date IS NOT NULL
        AND expires_date::date <= CURRENT_DATE + INTERVAL '90 days'
        AND status::text ILIKE 'active'
        AND deleted_at IS NULL)                                                      AS expiring_licenses,
    (SELECT COUNT(*)
       FROM tickets
      WHERE status::text NOT IN ('CLOSED', 'RESOLVED')
        AND deleted_at IS NULL)                                                      AS open_tickets,
    (SELECT COUNT(*)
       FROM tasks
      WHERE status NOT IN ('completed', 'cancelled')
        AND deleted_at IS NULL)                                                      AS open_tasks
"""))

    row = results.first()
    if not row:
        return {}

    r = dict(row._mapping)
    result = {
        "totalClients":     int(r.get("total_clients") or 0),
        "activeClients":    int(r.get("active_clients") or 0),
        "totalLicenses":    int(r.get("total_licenses") or 0),
        "activeLicenses":   int(r.get("active_licenses") or 0),
        "expiredLicenses":  int(r.get("expired_licenses") or 0),
        "expiringLicenses": int(r.get("expiring_licenses") or 0),
        "openTickets":      int(r.get("open_tickets") or 0),
        "openTasks":        int(r.get("open_tasks") or 0),
    }

    await _cache_set(_METRICS_CACHE_KEY, result, _METRICS_TTL)
    return result
