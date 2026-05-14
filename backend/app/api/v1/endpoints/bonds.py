"""Bonds endpoints — surety bond tracking with config-driven requirements."""

from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal

router = APIRouter(prefix="/clients/{client_id}/bonds", tags=["bonds"])


@router.get("")
async def list_bonds(
    client_id: UUID,
    state: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """List surety bonds for a client, joined with config requirements."""
    conditions = ["sb.client_id = :cid", "sb.deleted_at IS NULL"]
    params: dict = {"cid": str(client_id)}
    if state:
        conditions.append("sb.state = :state")
        params["state"] = state
    if status:
        conditions.append("sb.status = :status")
        params["status"] = status

    where = " AND ".join(conditions)
    rows = await db.execute(
        text(
            f"SELECT sb.id, sb.client_id, sb.state, sb.license_id, sb.license_name, "
            f"sb.required_amount, sb.current_amount, sb.bond_provider, sb.bond_number, "
            f"sb.effective_date, sb.expiration_date, sb.premium_amount, sb.status, "
            f"sb.renewal_status, sb.esb_status, "
            f"sb.provider_contact_name, sb.provider_contact_phone, sb.provider_contact_email, "
            f"sb.notes, sb.created_at, sb.updated_at, "
            f"cl.license_name_type, cl.license_number "
            f"FROM surety_bonds sb "
            f"LEFT JOIN company_licenses cl ON sb.license_id = cl.id "
            f"WHERE {where} "
            f"ORDER BY sb.expiration_date ASC NULLS LAST"
        ),
        params,
    )
    items = [dict(r._mapping) for r in rows]
    return {"items": items, "total": len(items)}


@router.get("/{bond_id}")
async def get_bond_detail(
    client_id: UUID,
    bond_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Get bond detail with tiered requirements from config."""
    # Bond record
    row = await db.execute(
        text(
            "SELECT sb.*, cl.license_name_type, cl.license_number "
            "FROM surety_bonds sb "
            "LEFT JOIN company_licenses cl ON sb.license_id = cl.id "
            "WHERE sb.id = :bid AND sb.client_id = :cid AND sb.deleted_at IS NULL"
        ),
        {"bid": str(bond_id), "cid": str(client_id)},
    )
    bond = row.mappings().first()
    if not bond:
        return {"error": "Bond not found"}
    bond_dict = dict(bond)

    # Tiered requirements from config
    config_rows = await db.execute(
        text(
            "SELECT * FROM bond_requirements_config "
            "WHERE UPPER(state_name) = UPPER(:state) "
            "ORDER BY required_bond_amount::numeric ASC NULLS LAST"
        ),
        {"state": bond_dict.get("state", "")},
    )
    tiers = [dict(r._mapping) for r in config_rows]

    return {"bond": bond_dict, "requirement_tiers": tiers}
