"""T6c: Registered Agent renewal scan.

Observability endpoint that surfaces upcoming RA subscription renewals.
Intended to be called on a daily schedule (EventBridge → HTTP) once
real Elite RA services exist. Today it returns what WOULD be renewed;
the actual auto-queue + auto-invoice pipeline is a follow-up that
requires Stripe sandbox coverage and filing-queue integration.

Route: GET /api/v1/admin/ra-renewals/scan

Query params:
- days_ahead: integer, default 60. Renewals due within this window are returned.
- status: string, default 'ACTIVE'. Filter by registered_agent_services.status.
- dry_run: bool, default True. Placeholder for the future create-billing path.

Response shape:
{
  "days_ahead": 60,
  "status": "ACTIVE",
  "scanned_at": "2026-04-21T02:45:00Z",
  "renewals": [
    {
      "ra_service_id": "...",
      "client_id": "...",
      "client_name": "...",
      "jurisdiction": "CA",
      "entity_name": "...",
      "next_billing_date": "2026-05-15",
      "days_until": 24,
      "client_annual_fee": 125.0,
      "billing_cycle": "ANNUAL",
      "is_orphaned": false
    },
    ...
  ],
  "counts": {
    "total": 3,
    "due_within_14_days": 0,
    "due_within_30_days": 1,
    "orphaned": 0
  }
}

Security: super-admin only. Set tenant context via require_admin so the
query honors RLS, but the super-admin bypass ensures we see all tenants.
"""
from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser, require_admin

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/admin/ra-renewals", tags=["admin"])


@router.get("/scan")
async def scan_ra_renewals(
    days_ahead: int = Query(60, ge=1, le=365),
    status: str = Query("ACTIVE"),
    dry_run: bool = Query(True),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_admin),
) -> dict:
    """List RA services whose next_billing_date falls within the window.

    Pure read today (dry_run is always effectively True). Parameter kept to
    signal future intent: when the auto-queue pipeline lands, dry_run=False
    will create billing_items + queue service_orders + fire notifications.
    """
    # Super-admin gate — mirrors admin_ra_audit pattern. require_admin above
    # sets tenant context and validates JWT; this re-checks the role.
    if not getattr(current_user, "is_super_admin", False):
        raise HTTPException(status_code=403, detail="Super-admin only")

    if not dry_run:
        raise HTTPException(
            status_code=501,
            detail=(
                "dry_run=false not yet implemented. Actual billing creation "
                "lands in a follow-up PR alongside Stripe sandbox coverage."
            ),
        )

    scanned_at = datetime.now(timezone.utc).isoformat()

    # Join ra-services to registered_agents via the T2 service_id FK so we
    # can surface orphan data integrity signals alongside the renewal info.
    result = await db.execute(
        text("""
            SELECT
                ras.ra_service_id,
                ras.client_id,
                c.name AS client_name,
                ras.jurisdiction,
                ras.entity_name,
                ras.next_billing_date,
                (ras.next_billing_date - CURRENT_DATE) AS days_until,
                ras.client_annual_fee,
                ras.billing_cycle,
                ras.status,
                ra.id IS NULL AS is_orphaned
            FROM registered_agent_services ras
            LEFT JOIN clients c
                ON c.id = ras.client_id
            LEFT JOIN registered_agents ra
                ON ra.service_id = ras.ra_service_id
                AND ra.deleted_at IS NULL
            WHERE ras.deleted_at IS NULL
              AND ras.status = :status
              AND ras.next_billing_date IS NOT NULL
              AND ras.next_billing_date <= CURRENT_DATE + :days_ahead
              -- Skip anything already fully in the past by more than the window
              -- so "Lapsed" rows don't flood the result; if you want those,
              -- add a separate overdue-scan endpoint.
              AND ras.next_billing_date >= CURRENT_DATE - INTERVAL '1 day'
            ORDER BY ras.next_billing_date ASC
        """),
        {"days_ahead": days_ahead, "status": status},
    )
    rows = [dict(r) for r in result.mappings().all()]

    # Shape for JSON: dates → ISO, Decimal → float (SQLAlchemy Row handles
    # basic types but explicit conversion avoids edge cases).
    renewals = []
    for r in rows:
        nbd = r.get("next_billing_date")
        renewals.append({
            "ra_service_id": str(r["ra_service_id"]),
            "client_id": str(r["client_id"]) if r.get("client_id") else None,
            "client_name": r.get("client_name"),
            "jurisdiction": r.get("jurisdiction"),
            "entity_name": r.get("entity_name"),
            "next_billing_date": nbd.isoformat() if nbd else None,
            "days_until": int(r["days_until"]) if r.get("days_until") is not None else None,
            "client_annual_fee": float(r["client_annual_fee"]) if r.get("client_annual_fee") is not None else None,
            "billing_cycle": r.get("billing_cycle"),
            "status": r.get("status"),
            "is_orphaned": bool(r.get("is_orphaned")),
        })

    counts = {
        "total": len(renewals),
        "due_within_14_days": sum(1 for r in renewals if (r["days_until"] or 999) <= 14),
        "due_within_30_days": sum(1 for r in renewals if (r["days_until"] or 999) <= 30),
        "orphaned": sum(1 for r in renewals if r["is_orphaned"]),
    }

    return {
        "days_ahead": days_ahead,
        "status": status,
        "scanned_at": scanned_at,
        "renewals": renewals,
        "counts": counts,
    }
