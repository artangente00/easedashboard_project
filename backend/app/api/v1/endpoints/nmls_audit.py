"""NMLS number audit and backfill for clients."""

from typing import Optional

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import require_admin

router = APIRouter(prefix="/admin/nmls-audit", tags=["admin"])


class BackfillDetail(BaseModel):
    client_id: str
    company_name: Optional[str]
    nmls_id_applied: str


class BackfillResponse(BaseModel):
    backfilled: int
    still_missing: int
    details: list[BackfillDetail]


@router.get("")
async def nmls_audit(
    page: int = Query(1, ge=1),
    per_page: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_admin),
):
    """Return all clients with their current nmls_id status and suggested backfill."""
    count_result = await db.execute(text(
        "SELECT COUNT(*) FROM clients WHERE deleted_at IS NULL"
    ))
    total = count_result.scalar() or 0

    result = await db.execute(text("""
        SELECT
            c.id            AS client_id,
            c.name          AS company_name,
            c.nmls_id       AS nmls_id,
            CASE WHEN cl.license_number IS NOT NULL THEN TRUE ELSE FALSE END
                            AS has_license_nmls,
            cl.license_number AS suggested_nmls
        FROM clients c
        LEFT JOIN LATERAL (
            SELECT DISTINCT license_number
            FROM company_licenses
            WHERE client_id = c.id
              AND deleted_at IS NULL
              AND license_number IS NOT NULL
              AND license_number != ''
            LIMIT 1
        ) cl ON TRUE
        WHERE c.deleted_at IS NULL
        ORDER BY c.name
        LIMIT :limit OFFSET :offset
    """), {"limit": per_page, "offset": (page - 1) * per_page})

    items = [dict(r) for r in result.mappings().all()]
    return {
        "items": items,
        "total": total,
        "page": page,
        "per_page": per_page,
    }


@router.post("/backfill")
async def nmls_backfill(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_admin),
):
    """Backfill clients.nmls_id from company_licenses.license_number where missing."""
    # Find clients with NULL nmls_id that have a license_number in company_licenses
    candidates = await db.execute(text("""
        SELECT
            c.id   AS client_id,
            c.name AS company_name,
            cl.license_number
        FROM clients c
        INNER JOIN LATERAL (
            SELECT DISTINCT license_number
            FROM company_licenses
            WHERE client_id = c.id
              AND deleted_at IS NULL
              AND license_number IS NOT NULL
              AND license_number != ''
            LIMIT 1
        ) cl ON TRUE
        WHERE c.deleted_at IS NULL
          AND (c.nmls_id IS NULL OR c.nmls_id = '')
    """))
    rows = candidates.mappings().all()

    details: list[dict] = []
    for row in rows:
        await db.execute(text("""
            UPDATE clients
            SET nmls_id = :nmls_id, updated_at = NOW()
            WHERE id = :client_id
        """), {"nmls_id": row["license_number"], "client_id": str(row["client_id"])})
        details.append({
            "client_id": str(row["client_id"]),
            "company_name": row["company_name"],
            "nmls_id_applied": row["license_number"],
        })

    await db.commit()

    # Count clients still missing nmls_id
    still_missing_result = await db.execute(text("""
        SELECT COUNT(*) FROM clients
        WHERE deleted_at IS NULL
          AND (nmls_id IS NULL OR nmls_id = '')
    """))
    still_missing = still_missing_result.scalar() or 0

    return {
        "backfilled": len(details),
        "still_missing": still_missing,
        "details": details,
    }
