"""Admin endpoints — EASE internal staff lookup."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal
from app.schemas.common import paginated_response

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/team-members")
async def list_ease_team_members(
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Return EASE internal staff users (not client users).

    Used for relationship owner assignment dropdowns.
    """
    count_result = await db.execute(text("""
        SELECT COUNT(*) FROM public_users
        WHERE is_ease_team = TRUE
          AND client_id IS NULL
    """))
    total = count_result.scalar() or 0

    result = await db.execute(text("""
        SELECT
            id,
            NULLIF(TRIM(COALESCE(first_name, '') || ' ' || COALESCE(last_name, '')), '') AS full_name,
            email,
            role
        FROM public_users
        WHERE is_ease_team = TRUE
          AND client_id IS NULL
        ORDER BY first_name, last_name
        LIMIT :limit OFFSET :offset
    """), {"limit": per_page, "offset": (page - 1) * per_page})
    items = [dict(r) for r in result.mappings().all()]
    return paginated_response(items, total, page, per_page)
