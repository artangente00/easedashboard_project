"""Elite RA Dashboard Stats API."""
from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal

router = APIRouter(prefix="/elite-ra", tags=["elite-ra"])


@router.get("/stats")
async def get_elite_ra_stats(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Dashboard stats for Elite Registered Agent module."""

    total_ra = await db.execute(text(
        "SELECT COUNT(*) FROM registered_agent_services WHERE status = 'ACTIVE'"
    ))

    renewals_30 = await db.execute(text("""
        SELECT COUNT(*) FROM registered_agent_services
        WHERE status = 'ACTIVE'
          AND next_renewal_date <= CURRENT_DATE + INTERVAL '30 days'
          AND next_renewal_date >= CURRENT_DATE
    """))

    renewals_90 = await db.execute(text("""
        SELECT COUNT(*) FROM registered_agent_services
        WHERE status = 'ACTIVE'
          AND next_renewal_date <= CURRENT_DATE + INTERVAL '90 days'
          AND next_renewal_date >= CURRENT_DATE
    """))

    pending_filings = await db.execute(text(
        "SELECT COUNT(*) FROM filing_queue WHERE status = 'PENDING'"
    ))

    overdue_filings = await db.execute(text(
        "SELECT COUNT(*) FROM filing_queue WHERE due_date < CURRENT_DATE AND status NOT IN ('COMPLETED', 'CANCELLED')"
    ))

    active_dbas = await db.execute(text(
        "SELECT COUNT(*) FROM dba_registrations WHERE status = 'ACTIVE' AND deleted_at IS NULL"
    ))

    dba_renewals_90 = await db.execute(text("""
        SELECT COUNT(*) FROM dba_registrations
        WHERE status = 'ACTIVE' AND deleted_at IS NULL
          AND renewal_date <= CURRENT_DATE + INTERVAL '90 days'
          AND renewal_date >= CURRENT_DATE
    """))

    pending_inv = await db.execute(text("""
        SELECT COUNT(*), COALESCE(SUM(total_amount), 0)
        FROM invoices
        WHERE status IN ('DRAFT', 'SENT')
    """))
    inv_row = pending_inv.first()

    return {
        "total_ra_services": total_ra.scalar() or 0,
        "upcoming_renewals_30d": renewals_30.scalar() or 0,
        "upcoming_renewals_90d": renewals_90.scalar() or 0,
        "pending_filings": pending_filings.scalar() or 0,
        "overdue_filings": overdue_filings.scalar() or 0,
        "active_dbas": active_dbas.scalar() or 0,
        "dba_renewals_90d": dba_renewals_90.scalar() or 0,
        "pending_invoices": inv_row[0] if inv_row else 0,
        "pending_invoices_amount": float(inv_row[1]) if inv_row else 0.0,
    }
