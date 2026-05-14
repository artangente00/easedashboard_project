"""Activity / Audit Log endpoints."""
from __future__ import annotations

import logging
import math
from typing import Any, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/activity", tags=["activity"])

SELECT_COLS = """
    id, action, entity_type, entity_id, user_id, user_name, user_email,
    organization_id, client_id, client_name, ip_address, details, created_at
"""


@router.get("")
async def list_activity_global(
    page: int = Query(1, ge=1),
    per_page: int = Query(50, ge=1, le=500),
    client_id: Optional[str] = None,
    entity_type: Optional[str] = None,
    action: Optional[str] = None,
    search: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Global cross-client activity log. EASE team only."""
    conditions: list[str] = []
    params: dict[str, Any] = {}

    if client_id:
        conditions.append("client_id = :client_id")
        params["client_id"] = client_id
    if entity_type:
        conditions.append("entity_type = :entity_type")
        params["entity_type"] = entity_type
    if action:
        conditions.append("action = :action")
        params["action"] = action
    if search:
        conditions.append(
            "(user_name ILIKE :search OR user_email ILIKE :search OR "
            "client_name ILIKE :search OR entity_type ILIKE :search OR action ILIKE :search)"
        )
        params["search"] = f"%{search}%"
    if date_from:
        conditions.append("created_at >= :date_from")
        params["date_from"] = date_from
    if date_to:
        conditions.append("created_at <= :date_to")
        params["date_to"] = date_to

    where = "WHERE " + " AND ".join(conditions) if conditions else ""

    # Wrap each query individually so a downstream failure (e.g. a malformed
    # filter, a missing index timeout, or RLS surprises in production)
    # degrades to "0 entries" instead of a hard 500. The page is then
    # functional and the underlying error is visible in CloudWatch under
    # this logger name. Without this guard, a single bad row in
    # audit_log_entries took the whole Activity Log down silently.
    items: list[dict[str, Any]] = []
    total = 0
    client_names: list[str] = []
    debug_errors: list[str] = []  # Surfaced to admin callers when something fails

    try:
        count_row = await db.execute(
            text(f"SELECT count(*) FROM audit_log_entries {where}"), params
        )
        total = count_row.scalar_one()

        params["limit"] = per_page
        params["offset"] = (page - 1) * per_page

        rows = await db.execute(
            text(
                f"SELECT {SELECT_COLS} FROM audit_log_entries {where} "
                f"ORDER BY created_at DESC LIMIT :limit OFFSET :offset"
            ),
            params,
        )
        items = [dict(r._mapping) for r in rows]
    except Exception as exc:
        logger.exception(
            "activity.list_activity_global main query failed (params=%s, where=%s)",
            {k: v for k, v in params.items() if k not in ("limit", "offset")},
            where,
        )
        # Surface the error class + message in the response body so super_admin
        # callers can debug from browser DevTools without CloudWatch access
        # (F-031). Plain message only — no stack trace, no PII from params.
        if current_user.is_super_admin:
            debug_errors.append(f"main_query: {type(exc).__name__}: {exc}")

    # Client name list for filter dropdown — separate try block so a failure
    # here doesn't poison the main response.
    try:
        cn_rows = await db.execute(
            text(
                "SELECT DISTINCT client_name FROM audit_log_entries "
                "WHERE client_name IS NOT NULL ORDER BY client_name"
            )
        )
        client_names = [r[0] for r in cn_rows]
    except Exception as exc:
        logger.exception("activity.list_activity_global client_names query failed")
        if current_user.is_super_admin:
            debug_errors.append(f"client_names_query: {type(exc).__name__}: {exc}")

    response: dict[str, Any] = {
        "items": items,
        "total": total,
        "page": page,
        "per_page": per_page,
        "total_pages": math.ceil(total / per_page) if per_page else 0,
        "client_names": client_names,
    }
    # Only include the debug field when there are errors AND caller is admin.
    # Lets the operator see "what's actually broken" from the API response
    # in browser DevTools rather than chasing CloudWatch.
    if debug_errors:
        response["debug_errors"] = debug_errors
    return response


@router.get("/client/{client_id}")
async def list_activity_per_client(
    client_id: str,
    page: int = Query(1, ge=1),
    per_page: int = Query(50, ge=1, le=500),
    entity_type: Optional[str] = None,
    action: Optional[str] = None,
    search: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Per-client activity log."""
    conditions: list[str] = ["client_id = :client_id"]
    params: dict[str, Any] = {"client_id": client_id}

    if entity_type:
        conditions.append("entity_type = :entity_type")
        params["entity_type"] = entity_type
    if action:
        conditions.append("action = :action")
        params["action"] = action
    if search:
        conditions.append(
            "(user_name ILIKE :search OR entity_type ILIKE :search OR action ILIKE :search)"
        )
        params["search"] = f"%{search}%"
    if date_from:
        conditions.append("created_at >= :date_from")
        params["date_from"] = date_from
    if date_to:
        conditions.append("created_at <= :date_to")
        params["date_to"] = date_to

    where = "WHERE " + " AND ".join(conditions)

    count_row = await db.execute(
        text(f"SELECT count(*) FROM audit_log_entries {where}"), params
    )
    total = count_row.scalar_one()

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page

    rows = await db.execute(
        text(f"SELECT {SELECT_COLS} FROM audit_log_entries {where} ORDER BY created_at DESC LIMIT :limit OFFSET :offset"),
        params,
    )

    return {
        "items": [dict(r._mapping) for r in rows],
        "total": total,
        "page": page,
        "per_page": per_page,
        "total_pages": math.ceil(total / per_page) if per_page else 0,
    }
