from __future__ import annotations

import math
from typing import Any, Optional
from uuid import UUID

from sqlalchemy import func, select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.schemas.client import ClientCreate, ClientUpdate
from app.schemas.common import PaginatedResponse


async def list_clients(
    db: AsyncSession,
    *,
    page: int = 1,
    per_page: int = 20,
    search: Optional[str] = None,
    status: Optional[str] = None,
    sort_by: str = "name",
    sort_order: str = "asc",
) -> PaginatedResponse:
    """Return a paginated list of clients using raw SQL.

    Uses raw queries so the service layer works regardless of whether the
    models agent has created the ORM model yet.
    """
    conditions: list[str] = ["c.deleted_at IS NULL"]
    params: dict[str, Any] = {}

    if search:
        conditions.append("LOWER(c.name) LIKE LOWER(:search)")
        params["search"] = f"%{search}%"
    if status:
        conditions.append("UPPER(c.status) = UPPER(:status)")
        params["status"] = status

    where = " AND ".join(conditions)

    count_result = await db.execute(
        text(f"SELECT count(*) FROM clients c WHERE {where}"),  # noqa: S608
        params,
    )
    total = count_result.scalar_one()

    offset = (page - 1) * per_page
    params["limit"] = per_page
    params["offset"] = offset

    # Safe sort column mapping — never interpolate user input directly
    _sort_col_map = {
        "name": "c.name",
        "company_name": "c.name",
        "status": "c.status::text",
        "created_at": "c.created_at",
        "updated_at": "c.updated_at",
        "last_activity_at": "last_activity_at",
        "state": "c.state",
    }
    sort_col = _sort_col_map.get(sort_by, "c.name")
    sort_dir = "ASC" if sort_order.lower() == "asc" else "DESC"

    rows = await db.execute(
        text(
            "SELECT c.id, c.name AS company_name, c.nmls_number AS nmls_id, c.slug, "  # noqa: S608
            "c.status, c.state, c.organization_id, c.version, c.created_at, c.updated_at, "
            "COALESCE(lc.license_count, 0) AS license_count, "
            "COALESCE(tc.open_ticket_count, 0) AS open_ticket_count, "
            "GREATEST(c.updated_at, lc.max_updated, tk.max_updated, dc.max_updated, nc.max_updated, bi.max_updated) AS last_activity_at "
            f"FROM clients c "
            "LEFT JOIN LATERAL ("
            "  SELECT COUNT(*) AS license_count, MAX(cl.updated_at) AS max_updated "
            "  FROM company_licenses cl WHERE cl.client_id = c.id AND cl.deleted_at IS NULL"
            ") lc ON true "
            "LEFT JOIN LATERAL ("
            "  SELECT COUNT(*) AS open_ticket_count "
            "  FROM support_tickets st WHERE st.client_id = c.id AND st.deleted_at IS NULL AND st.status NOT IN ('CLOSED','RESOLVED')"
            ") tc ON true "
            "LEFT JOIN LATERAL ("
            "  SELECT MAX(t.updated_at) AS max_updated FROM tickets t WHERE t.client_id = c.id"
            ") tk ON true "
            "LEFT JOIN LATERAL ("
            "  SELECT MAX(cd.updated_at) AS max_updated FROM client_documents cd WHERE cd.client_id = c.id"
            ") dc ON true "
            "LEFT JOIN LATERAL ("
            "  SELECT MAX(cn.updated_at) AS max_updated FROM client_notes cn WHERE cn.client_id = c.id"
            ") nc ON true "
            "LEFT JOIN LATERAL ("
            "  SELECT MAX(bi2.updated_at) AS max_updated FROM billing_items bi2 WHERE bi2.client_id = c.id"
            ") bi ON true "
            f"WHERE {where} "
            f"ORDER BY {sort_col} {sort_dir} LIMIT :limit OFFSET :offset"
        ),
        params,
    )
    items = [dict(row._mapping) for row in rows]

    return PaginatedResponse(
        items=items,
        total=total,
        page=page,
        per_page=per_page,
        total_pages=math.ceil(total / per_page) if per_page else 0,
    )


async def get_client(db: AsyncSession, client_id: UUID) -> dict[str, Any] | None:
    result = await db.execute(
        text(
            "SELECT id, name AS company_name, nmls_number AS nmls_id, slug, state, risk_score, onboarding_completion_percent, "
            "handles_company_license_renewals, handles_registered_agent, "
            "company_type, entity_type, primary_contact, primary_contact_email, "
            "phone, is_active, status, audit_status, created_at, updated_at "
            "FROM clients WHERE id = :id AND deleted_at IS NULL"
        ),
        {"id": str(client_id)},
    )
    row = result.first()
    return dict(row._mapping) if row else None


async def create_client(
    db: AsyncSession, data: ClientCreate, organization_id: UUID | None = None
) -> dict[str, Any]:
    values = data.model_dump(exclude_unset=True)
    if organization_id:
        values["organization_id"] = str(organization_id)

    # `clients.name` is the legacy NOT NULL column; the wizard overwrites it
    # later via PUT step="overview". Seed it from company_name when caller
    # only supplied the new field, otherwise the INSERT fails with FK noise.
    if "name" not in values and values.get("company_name"):
        values["name"] = values["company_name"]

    # Postgres `clientstatus` enum is uppercase ('ONBOARDING','ACTIVE','INACTIVE')
    # but the Python ClientStatus enum and the Next.js wizard proxy send title
    # case ('Onboarding'). Title-case INSERTs fail with InvalidTextRepresentation.
    # Normalize at the service boundary so all callers work.
    if values.get("status"):
        values["status"] = values["status"].upper()

    columns = ", ".join(values.keys())
    placeholders = ", ".join(f":{k}" for k in values.keys())

    result = await db.execute(
        text(
            f"INSERT INTO clients (id, {columns}, created_at, updated_at) "  # noqa: S608
            f"VALUES (gen_random_uuid(), {placeholders}, now(), now()) "
            "RETURNING *"
        ),
        {k: str(v) if isinstance(v, UUID) else v for k, v in values.items()},
    )
    return dict(result.first()._mapping)


class OptimisticLockConflict(Exception):
    """Raised when the supplied version doesn't match the DB version."""

    def __init__(self, current_version: int) -> None:
        self.current_version = current_version


async def update_client(
    db: AsyncSession, client_id: UUID, data: ClientUpdate
) -> dict[str, Any] | None:
    values = data.model_dump(exclude_unset=True)

    # Extract version for optimistic locking (not a column we SET directly;
    # the bump_version trigger handles incrementing).
    expected_version: int | None = values.pop("version", None)

    if values.get("status"):
        values["status"] = values["status"].upper()

    if not values:
        return await get_client(db, client_id)

    set_clause = ", ".join(f"{k} = :{k}" for k in values.keys())
    values["id"] = str(client_id)

    where = "id = :id AND deleted_at IS NULL"
    if expected_version is not None:
        where += " AND version = :expected_version"
        values["expected_version"] = expected_version

    result = await db.execute(
        text(
            f"UPDATE clients SET {set_clause}, updated_at = now() "  # noqa: S608
            f"WHERE {where} RETURNING *"
        ),
        values,
    )
    row = result.first()

    if row is None and expected_version is not None:
        # Could be a genuine 404 or a version mismatch — check which
        check = await db.execute(
            text("SELECT version FROM clients WHERE id = :id AND deleted_at IS NULL"),
            {"id": str(client_id)},
        )
        existing = check.first()
        if existing is not None:
            raise OptimisticLockConflict(current_version=existing._mapping["version"])
        return None  # truly not found

    return dict(row._mapping) if row else None


async def soft_delete_client(db: AsyncSession, client_id: UUID) -> bool:
    result = await db.execute(
        text(
            "UPDATE clients SET deleted_at = now(), updated_at = now() "
            "WHERE id = :id AND deleted_at IS NULL"
        ),
        {"id": str(client_id)},
    )
    return result.rowcount > 0
