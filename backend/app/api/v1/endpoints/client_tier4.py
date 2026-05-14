"""Tier-4 client-scoped list endpoints.

Small backends for tabs/features that had no FastAPI route — the data tables
existed and the Next.js proxies expected `/clients/{id}/<resource>` but the
backend endpoints were never written. This module exposes a minimal GET
list-all-for-client endpoint per resource so the UI renders instead of 404.

Mutations (POST/PATCH/DELETE) are intentionally NOT in this module — add them
when the UI actually needs them. Each list respects tenant context via
`set_tenant_context_internal` + an explicit `WHERE client_id = :client_id`
filter so RLS + row-filter are both engaged.

Resources covered:
  - /clients/{id}/onboarding-steps   ← client_onboarding_steps (the per-client
                                        checklist used by the Onboarding Queue;
                                        NOT the wizard — see onboarding.py)
  - /clients/{id}/closed-loans       ← closed_loans
  - /clients/{id}/audit-hound/cycles ← audit_cycles
  - /clients/{id}/complaint-audits   ← complaint_audits
  - /clients/{id}/training-audits    ← training_audits
  - /clients/{id}/i9-audits          ← i9_audits
  - /clients/{id}/activities         ← alias → activity_log_entries filtered by client
  - /clients/{id}/service-orders     ← alias → service_orders filtered by client
"""
from __future__ import annotations

import logging
from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal

logger = logging.getLogger(__name__)


def _client_router(resource: str) -> APIRouter:
    """Create a router at /clients/{client_id}/<resource>."""
    return APIRouter(
        prefix=f"/clients/{{client_id}}/{resource}",
        tags=[resource],
    )


async def _list_for_client(
    db: AsyncSession,
    table: str,
    client_id: UUID,
    cols: str = "*",
    order_by: str = "created_at DESC",
    limit: int = 500,
) -> list[dict[str, Any]]:
    """Generic list helper — SELECT from a table filtered by client_id."""
    rows = await db.execute(
        text(
            f"SELECT {cols} FROM {table} WHERE client_id = :cid "  # noqa: S608
            f"ORDER BY {order_by} LIMIT :limit"
        ),
        {"cid": str(client_id), "limit": limit},
    )
    return [dict(r._mapping) for r in rows]


# ── /clients/{id}/onboarding-steps ──────────────────────────────────────
# Renamed from /onboarding so the wizard's GET/PUT/POST endpoints in
# onboarding.py can claim that prefix. Nothing in the frontend currently
# consumes this list — it's exposed for the future Onboarding Queue UI.
onboarding_router = _client_router("onboarding-steps")


@onboarding_router.get("")
async def list_onboarding_steps(
    client_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    items = await _list_for_client(
        db, "client_onboarding_steps", client_id,
        cols="id, client_id, step_name, step_category, description, "
             "display_order, status, created_at, updated_at",
        order_by="display_order ASC, created_at ASC",
    )
    return {"items": items, "total": len(items)}


# ── /clients/{id}/closed-loans ──────────────────────────────────────────
closed_loans_router = _client_router("closed-loans")


@closed_loans_router.get("")
async def list_closed_loans(
    client_id: UUID,
    limit: int = Query(500, ge=1, le=2000),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    items = await _list_for_client(
        db, "closed_loans", client_id,
        cols="id, client_id, loan_number, closing_date, application_date, "
             "borrower_names, property_address, created_at",
        order_by="closing_date DESC NULLS LAST",
        limit=limit,
    )
    return {"items": items, "total": len(items)}


# ── /clients/{id}/audit-hound/cycles ────────────────────────────────────
audit_hound_router = APIRouter(
    prefix="/clients/{client_id}/audit-hound",
    tags=["audit-hound"],
)


@audit_hound_router.get("/cycles")
async def list_audit_cycles(
    client_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    items = await _list_for_client(
        db, "audit_cycles", client_id,
        cols="id, client_id, cycle_period_start, cycle_period_end, "
             "cycle_type, label, status, created_at, updated_at",
        order_by="cycle_period_start DESC NULLS LAST",
    )
    return {"items": items, "total": len(items)}


# ── /clients/{id}/complaint-audits ──────────────────────────────────────
complaint_audits_router = _client_router("complaint-audits")


@complaint_audits_router.get("")
async def list_complaint_audits(
    client_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    items = await _list_for_client(
        db, "complaint_audits", client_id,
        cols="id, client_id, name, period_start, period_end, period_label, "
             "scope_summary, created_at, updated_at",
    )
    return {"items": items, "total": len(items)}


# ── /clients/{id}/training-audits ───────────────────────────────────────
training_audits_router = _client_router("training-audits")


@training_audits_router.get("")
async def list_training_audits(
    client_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    items = await _list_for_client(
        db, "training_audits", client_id,
        cols="id, client_id, name, period_start, period_end, period_label, "
             "scope_summary, created_at, updated_at",
    )
    return {"items": items, "total": len(items)}


# ── /clients/{id}/i9-audits ─────────────────────────────────────────────
i9_audits_router = _client_router("i9-audits")


@i9_audits_router.get("")
async def list_i9_audits(
    client_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    items = await _list_for_client(
        db, "i9_audits", client_id,
        cols="id, client_id, name, audit_date, scope_summary, objective, "
             "status, created_at, updated_at",
        order_by="audit_date DESC NULLS LAST, created_at DESC",
    )
    return {"items": items, "total": len(items)}


# ── /clients/{id}/activities ────────────────────────────────────────────
# Alias for the activity_log_entries feed filtered to a single client.
# The existing /activity and /activity-log routers expose this data under
# different paths; the UI proxy expects /clients/{id}/activities, so we
# mirror it here to avoid a breaking change.
activities_router = _client_router("activities")


@activities_router.get("")
async def list_client_activities(
    client_id: UUID,
    limit: int = Query(200, ge=1, le=500),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    rows = await db.execute(
        text(
            "SELECT id, action, entity_type, entity_id, user_id, user_name, "
            "user_email, client_id, ip_address, created_at "
            "FROM audit_log_entries "
            "WHERE client_id = :cid "
            "ORDER BY created_at DESC LIMIT :limit"
        ),
        {"cid": str(client_id), "limit": limit},
    )
    items = [dict(r._mapping) for r in rows]
    return {"items": items, "total": len(items)}


# ── /clients/{id}/service-orders ────────────────────────────────────────
# Alias for service_orders filtered by client. Backend also exposes
# /service-orders/client/{client_id} — this one matches the proxy's URL.
service_orders_alias_router = _client_router("service-orders")


@service_orders_alias_router.get("")
async def list_client_service_orders(
    client_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    # Keep the column list small — the full service_orders schema is wide and
    # the list view only needs the identifier fields + status.
    rows = await db.execute(
        text(
            "SELECT id, client_id, order_number, status, service_type, "
            "jurisdiction, total_client_charge, created_at, updated_at "
            "FROM service_orders "
            "WHERE client_id = :cid "
            "ORDER BY created_at DESC"
        ),
        {"cid": str(client_id)},
    )
    items = [dict(r._mapping) for r in rows]
    return {"items": items, "total": len(items)}
