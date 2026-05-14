from __future__ import annotations

import logging
import re
from typing import Any, Literal, Optional
from uuid import UUID

from fastapi import APIRouter, Body, Depends, HTTPException, Query, Request, status
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from pydantic import BaseModel

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal, set_tenant_context_team, set_tenant_context_internal
from app.schemas.client import ClientCreate, ClientResponse, ClientUpdate
from app.schemas.common import PaginatedResponse
from app.services import audit_service, client_service
from app.services.cascade_engine import fire_triggers
from app.services.client_service import OptimisticLockConflict


# ── Inline Pydantic schemas for sub-resources ──────────────────────────

class DbaCreate(BaseModel):
    dba_name: str
    state: str = ""
    registration_status: str = "pending"
    registration_number: Optional[str] = None
    registration_date: Optional[str] = None
    expiration_date: Optional[str] = None


class RegisteredAgentCreate(BaseModel):
    state: str
    provider: str = ""
    agent_name: str = ""
    agent_address: str = ""
    is_elite_ra: bool = False
    # Explicit unification column added in migration 099. If omitted, the server
    # derives it from is_elite_ra so existing clients that only send the
    # boolean continue to work. Frontend AddRAChoiceModal should pass the
    # explicit value once UI plumbing is in place.
    provider_type: Optional[Literal["EASE", "THIRD_PARTY"]] = None
    annual_fee: Optional[float] = None
    renewal_date: Optional[str] = None
    notes: str = ""


class ContractUpdate(BaseModel):
    relationship_owner: Optional[str] = None
    client_type: Optional[str] = None
    service_tier: Optional[str] = None
    tier_status: Optional[str] = None
    contract_start_date: Optional[str] = None
    contract_end_date: Optional[str] = None
    monthly_subscription: Optional[float] = None
    monthly_alacarte: Optional[float] = None
    total_monthly_revenue: Optional[float] = None
    annual_value: Optional[float] = None
    num_los: Optional[int] = None
    num_states_licensed: Optional[int] = None
    billing_type: Optional[str] = None
    num_svc_contracted: Optional[int] = None
    num_svc_performing: Optional[int] = None
    internal_notes: Optional[str] = None
    discount_pct: Optional[float] = None
    discount_status: Optional[str] = None
    talentlms_branch_id: Optional[int] = None
    talentlms_branch_name: Optional[str] = None
    # SOS fields populated by the onboarding Plan & Services step
    # (migration 112). Editable here so contract changes after activation
    # don't require re-running onboarding.
    engagement_type: Optional[str] = None
    alacarte_band: Optional[str] = None
    pipeline_mgmt_model: Optional[str] = None
    pipeline_mgmt_level: Optional[int] = None


class SuretyBondCreate(BaseModel):
    state: str
    required_amount: Optional[float] = None
    current_amount: Optional[float] = None
    bond_provider: Optional[str] = None
    bond_number: Optional[str] = None
    effective_date: Optional[str] = None
    expiration_date: Optional[str] = None
    premium_amount: Optional[float] = None
    status: str = "active"
    notes: Optional[str] = None

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/clients", tags=["clients"])


@router.get("", response_model=PaginatedResponse[ClientResponse])
async def list_clients(
    request: Request,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=500),  # frontend may send up to 200
    search: Optional[str] = None,
    status_filter: Optional[str] = Query(None, alias="status"),
    sort_by: str = Query("name", alias="sort_by"),
    sort_order: str = Query("asc", alias="sort_order"),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    return await client_service.list_clients(
        db, page=page, per_page=per_page, search=search, status=status_filter,
        sort_by=sort_by, sort_order=sort_order,
    )


@router.get("/by-slug/{slug}")
async def get_client_by_slug(
    slug: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Look up a client by slug — returns id + full client record."""
    row = await db.execute(
        text("SELECT id, name, slug, status FROM clients WHERE slug = :slug AND deleted_at IS NULL"),
        {"slug": slug},
    )
    client = row.mappings().first()
    if not client:
        raise HTTPException(status_code=404, detail=f"Client with slug '{slug}' not found")
    return dict(client)


@router.get("/{client_id}", response_model=ClientResponse)
async def get_client(
    client_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    client = await client_service.get_client(db, client_id)
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    return client


@router.post("", response_model=ClientResponse, status_code=status.HTTP_201_CREATED)
async def create_client(
    data: ClientCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to create clients")
    try:
        client = await client_service.create_client(
            db, data, organization_id=current_user.organization_uuid
        )
    except Exception as exc:
        # FastAPI's default 500 returns `{"detail": "Internal server error"}`
        # which makes wizard 500s impossible to debug from the browser. Surface
        # the actual exception type + message so PR #180's `backend_body` in
        # the Next.js proxy carries something actionable. CloudWatch is also
        # logged via `logger.exception`.
        logger.exception("create_client failed")
        raise HTTPException(
            status_code=500,
            detail={
                "error": "create_client_failed",
                "exception_type": type(exc).__name__,
                "message": str(exc),
            },
        ) from exc
    try:
        await audit_service.log_activity(
            db,
            action="create",
            entity_type="client",
            entity_id=client["id"],
            user_id=UUID(current_user.sub),
            organization_id=current_user.organization_uuid,
            details=data.model_dump(exclude_unset=True),
        )
    except Exception:
        logger.warning("Audit log failed for client create %s", client["id"], exc_info=True)
    return client


@router.patch("/{client_id}", response_model=ClientResponse)
async def update_client(
    client_id: UUID,
    data: ClientUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to modify a client")
    # Capture old status before update for cascade evaluation
    old_status = None
    incoming_status = data.model_dump(exclude_unset=True).get("status")
    if incoming_status:
        old_row = await db.execute(
            text("SELECT status FROM clients WHERE id = :id AND deleted_at IS NULL"),
            {"id": str(client_id)},
        )
        old = old_row.mappings().first()
        old_status = old.get("status") if old else None

    try:
        client = await client_service.update_client(db, client_id, data)
    except OptimisticLockConflict as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "error": "conflict",
                "message": "Record was modified by another user. Refresh and retry.",
                "current_version": exc.current_version,
            },
        )
    if not client:
        raise HTTPException(status_code=404, detail="Client not found")
    try:
        await audit_service.log_activity(
            db,
            action="update",
            entity_type="client",
            entity_id=client_id,
            user_id=UUID(current_user.sub),
            details=data.model_dump(exclude_unset=True),
        )
    except Exception:
        logger.warning("Audit log failed for client update %s", client_id, exc_info=True)

    # Fire cascade triggers on status change
    if incoming_status and old_status and incoming_status != old_status:
        try:
            await fire_triggers(
                db=db,
                entity_type="client",
                entity_id=client_id,
                client_id=client_id,
                old_state=old_status,
                new_state=incoming_status,
                triggered_by=f"user:{current_user.sub}",
            )
        except Exception:
            logger.warning("Cascade trigger failed for client %s", client_id, exc_info=True)

    return client


@router.delete("/{client_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_client(
    client_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_super_admin:
        raise HTTPException(status_code=403, detail="Super admin role required to delete a client")
    deleted = await client_service.soft_delete_client(db, client_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Client not found")
    try:
        await audit_service.log_activity(
            db,
            action="delete",
            entity_type="client",
            entity_id=client_id,
            user_id=UUID(current_user.sub),
        )
    except Exception:
        logger.warning("Audit log failed for client delete %s", client_id, exc_info=True)


@router.get("/{client_id}/dbas")
async def list_client_dbas(
    client_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    try:
        rows = await db.execute(
            text("""
                SELECT id, client_id, dba_name, state, registration_status,
                       registration_date, expiration_date, registration_number,
                       created_at, updated_at
                FROM client_dbas
                WHERE client_id = :cid AND deleted_at IS NULL
                ORDER BY state, dba_name
            """),
            {"cid": str(client_id)},
        )
        items = [dict(r._mapping) for r in rows]
        return items
    except Exception:
        logger.warning("client_dbas query failed for %s (schema mismatch?), trying branding table", client_id, exc_info=True)
        try:
            rows2 = await db.execute(
                text("""
                    SELECT id, client_id, dba_name, nmls_id, state_jurisdictions,
                           is_primary, is_active, notes, created_at, updated_at
                    FROM client_dbas
                    WHERE client_id = :cid AND deleted_at IS NULL
                    ORDER BY dba_name
                """),
                {"cid": str(client_id)},
            )
            items2 = [dict(r._mapping) for r in rows2]
            return items2
        except Exception:
            logger.warning("client_dbas fallback also failed for %s", client_id, exc_info=True)
            return []


@router.post("/{client_id}/dbas")
async def create_client_dba(
    client_id: UUID,
    body: DbaCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to create a client DBA")
    try:
        result = await db.execute(
            text("""
                INSERT INTO client_dbas (id, client_id, dba_name, state, registration_status,
                    registration_number, registration_date, expiration_date, created_at, updated_at)
                VALUES (gen_random_uuid(), :cid, :dba_name, :state, :status,
                    :reg_num, :reg_date, :exp_date, NOW(), NOW())
                RETURNING id, client_id, dba_name, state, registration_status,
                    registration_number, registration_date, expiration_date
            """),
            {
                "cid": str(client_id),
                "dba_name": body.dba_name,
                "state": body.state,
                "status": body.registration_status,
                "reg_num": body.registration_number,
                "reg_date": body.registration_date,
                "exp_date": body.expiration_date,
            },
        )
        await db.commit()
        return dict(result.fetchone()._mapping)
    except Exception as e:
        await db.rollback()
        logger.warning("create_client_dba failed for %s: %s", client_id, e)
        raise HTTPException(status_code=400, detail="Failed to create DBA record")


@router.get("/{client_id}/registered-agents")
async def list_registered_agents(
    client_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    # Exclude soft-deleted rows — migration 070 added a partial unique index on
    # (client_id, state) WHERE deleted_at IS NULL, and the UI expects the list
    # to mirror that filter. Without this, tombstoned rows leak back into the
    # RA table on the client profile.
    #
    # NB: public_users has first_name + last_name (no full_name column). The
    # previous version of this endpoint referenced pu.full_name which caused
    # a 500 on every request. We synthesize assignee_name via
    # TRIM(CONCAT(...)) so users with only one name populated still render.
    rows = await db.execute(
        text(
            "SELECT ra.*, "
            "NULLIF(TRIM(CONCAT(COALESCE(pu.first_name, ''), ' ', COALESCE(pu.last_name, ''))), '') "
            "AS assignee_name "
            "FROM registered_agents ra "
            "LEFT JOIN public_users pu ON ra.next_annual_report_assignee_id = pu.id "
            "WHERE ra.client_id = :cid AND ra.deleted_at IS NULL "
            "ORDER BY ra.state ASC"
        ),
        {"cid": str(client_id)},
    )
    items = [dict(r._mapping) for r in rows]
    return items


@router.post("/{client_id}/registered-agents", status_code=201)
async def create_registered_agent(
    client_id: UUID,
    body: RegisteredAgentCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to create a registered agent")
    # Derive provider_type when the client didn't send one explicitly. Preserves
    # backward compatibility with the existing AddRAForm which only sends the
    # is_elite_ra boolean. Once the frontend passes provider_type explicitly,
    # is_elite_ra becomes redundant and can be dropped in a future migration.
    provider_type = body.provider_type or ("EASE" if body.is_elite_ra else "THIRD_PARTY")

    try:
        result = await db.execute(
            text("""
                INSERT INTO registered_agents (
                    id, client_id, state, provider, provider_type,
                    agent_name, agent_address, is_elite_ra,
                    annual_fee, renewal_date, notes,
                    created_at, updated_at
                ) VALUES (
                    gen_random_uuid(), :cid, :state, :provider, :provider_type,
                    :agent_name, :agent_address, :is_elite_ra,
                    :annual_fee, :renewal_date, :notes,
                    NOW(), NOW()
                )
                RETURNING *
            """),
            {
                "cid": str(client_id),
                "state": body.state,
                "provider": body.provider,
                "provider_type": provider_type,
                "agent_name": body.agent_name,
                "agent_address": body.agent_address,
                "is_elite_ra": body.is_elite_ra,
                "annual_fee": body.annual_fee,
                "renewal_date": body.renewal_date,
                "notes": body.notes,
            },
        )
        await db.commit()
        return dict(result.fetchone()._mapping)
    except Exception as e:
        await db.rollback()
        logger.warning("create_registered_agent failed for %s: %s", client_id, e)
        raise HTTPException(status_code=400, detail="Failed to create registered agent")


@router.delete("/{client_id}/registered-agents/{agent_id}", status_code=204)
async def delete_registered_agent(
    client_id: UUID,
    agent_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to delete a registered agent")
    """Soft-delete a registered_agents row.

    Sets deleted_at to now(). Mirrors the partial unique index on
    (client_id, state) WHERE deleted_at IS NULL — after soft-delete the
    same (client_id, state) pair can be re-used by a new row.

    404 if the row doesn't exist or belongs to a different client. The
    client scoping defends against a super-admin deleting cross-tenant
    rows by id alone.
    """
    try:
        result = await db.execute(
            text("""
                UPDATE registered_agents
                SET deleted_at = NOW(), updated_at = NOW()
                WHERE id = :agent_id
                  AND client_id = :cid
                  AND deleted_at IS NULL
                RETURNING id
            """),
            {"agent_id": agent_id, "cid": str(client_id)},
        )
        row = result.fetchone()
        if row is None:
            await db.commit()
            raise HTTPException(status_code=404, detail="Registered agent not found")
        # F-206: registered-agent changes affect tax/legal correspondence
        # for a tenant — capture the soft-delete with actor + agent id.
        await audit_service.log_activity(
            db,
            action="delete",
            entity_type="registered_agents",
            entity_id=agent_id,
            user_id=current_user.sub,
            user_email=getattr(current_user, "email", None),
            client_id=str(client_id),
            details={},
        )
        await db.commit()
        return None  # 204 No Content
    except HTTPException:
        raise
    except Exception as e:
        await db.rollback()
        logger.warning("delete_registered_agent failed for %s / %s: %s", client_id, agent_id, e)
        raise HTTPException(status_code=400, detail="Failed to delete registered agent")


@router.get("/{client_id}/licensing-settings")
async def get_licensing_settings(
    client_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Return licensing flags stored on the client row.

    The UI gates renewal and RA workflows on these booleans. They're
    columns on `clients` (handles_company_license_renewals,
    handles_registered_agent) — not a separate settings table yet.
    """
    row = await db.execute(
        text(
            "SELECT handles_company_license_renewals AS ease_handles_renewals, "
            "       handles_registered_agent AS ease_acts_as_ra "
            "FROM clients WHERE id = :cid"
        ),
        {"cid": str(client_id)},
    )
    r = row.mappings().first()
    if not r:
        raise HTTPException(status_code=404, detail="Client not found")
    return {
        "ease_handles_renewals": bool(r["ease_handles_renewals"]),
        "ease_acts_as_ra": bool(r["ease_acts_as_ra"]),
    }


_CONTACT_COLS = "id, client_id, name, title, email, phone, roles, created_at, updated_at"


class ContactCreate(BaseModel):
    name: str
    email: str
    title: Optional[str] = None
    phone: Optional[str] = None
    roles: Optional[list[str]] = None


class ContactUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    title: Optional[str] = None
    phone: Optional[str] = None
    roles: Optional[list[str]] = None


@router.get("/{client_id}/contacts")
async def list_contacts(
    client_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    rows = await db.execute(
        text(
            f"SELECT {_CONTACT_COLS} FROM client_contacts "  # noqa: S608
            "WHERE client_id = :client_id ORDER BY created_at DESC"
        ),
        {"client_id": str(client_id)},
    )
    return [dict(r._mapping) for r in rows]


@router.post("/{client_id}/contacts", status_code=status.HTTP_201_CREATED)
async def create_contact(
    client_id: UUID,
    data: ContactCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    import uuid as _uuid

    client_exists = await db.execute(
        text("SELECT 1 FROM clients WHERE id = :id AND deleted_at IS NULL"),
        {"id": str(client_id)},
    )
    if client_exists.first() is None:
        raise HTTPException(status_code=404, detail="Client not found")

    contact_id = f"contact_{_uuid.uuid4().hex[:20]}"
    await db.execute(
        text(
            "INSERT INTO client_contacts (id, client_id, name, title, email, phone, roles, created_at, updated_at) "
            "VALUES (:id, :client_id, :name, :title, :email, :phone, :roles, now(), now())"
        ),
        {
            "id": contact_id,
            "client_id": str(client_id),
            "name": data.name,
            "title": data.title,
            "email": data.email,
            "phone": data.phone,
            "roles": data.roles or [],
        },
    )
    await db.commit()

    row = await db.execute(
        text(f"SELECT {_CONTACT_COLS} FROM client_contacts WHERE id = :id"),  # noqa: S608
        {"id": contact_id},
    )
    record = row.first()
    await audit_service.log_activity(
        db,
        action="create",
        entity_type="client_contact",
        entity_id=contact_id,
        user_id=UUID(current_user.sub),
    )
    return dict(record._mapping) if record else {"id": contact_id}


@router.patch("/{client_id}/contacts/{contact_id}")
async def update_contact(
    client_id: UUID,
    contact_id: str,
    data: ContactUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    updates = data.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")

    set_clause = ", ".join(f"{k} = :{k}" for k in updates.keys())
    params = {**updates, "id": contact_id, "client_id": str(client_id)}

    result = await db.execute(
        text(
            f"UPDATE client_contacts SET {set_clause}, updated_at = now() "  # noqa: S608
            f"WHERE id = :id AND client_id = :client_id RETURNING {_CONTACT_COLS}"
        ),
        params,
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="Contact not found")
    await db.commit()
    await audit_service.log_activity(
        db,
        action="update",
        entity_type="client_contact",
        entity_id=contact_id,
        user_id=UUID(current_user.sub),
    )
    return dict(row._mapping)


@router.delete("/{client_id}/contacts/{contact_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_contact(
    client_id: UUID,
    contact_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to delete a contact")
    result = await db.execute(
        text("DELETE FROM client_contacts WHERE id = :id AND client_id = :client_id RETURNING id"),
        {"id": contact_id, "client_id": str(client_id)},
    )
    if not result.first():
        raise HTTPException(status_code=404, detail="Contact not found")
    await db.commit()
    await audit_service.log_activity(
        db,
        action="delete",
        entity_type="client_contact",
        entity_id=contact_id,
        user_id=UUID(current_user.sub),
    )
    return None


# ── /clients/{client_id}/people CRUD ────────────────────────────────────────
# Backs Step 6 of the new-client wizard and the People tab on the client page.
# Reads/writes the `people` table (51 state-license columns, employment status,
# NMLS, etc.). The legacy stub here used to hit a non-existent `team_members`
# table and silently return empty payloads, which is why Step 6 appeared blank
# even after Contacts→People mirror in PR #187 created rows.

_CAMEL_RE = re.compile(r'(?<!^)(?=[A-Z])')


def _camel_to_snake(s: str) -> str:
    return _CAMEL_RE.sub('_', s).lower()


def _snake_to_camel(s: str) -> str:
    parts = s.split('_')
    return parts[0] + ''.join(p[:1].upper() + p[1:] for p in parts[1:])


# Whitelist of writable columns on `people`. Excludes id / client_id / created_at
# / updated_at — those are server-controlled. Sourced from the SQLAlchemy
# Person model (backend/app/models/team.py).
_PEOPLE_WRITABLE_COLS: set[str] = {
    "full_name", "email", "phone", "nmls_id", "role",
    "acceptable_variations", "is_owner_or_exec", "company_name", "dba",
    "is_registered_branch_or_team", "branch_team", "worker_classification",
    "is_remote_worker", "employment_status", "termination_date", "employment_notes",
    "phone_number", "address", "website_url",
    "linkedin_url", "facebook_url", "twitter_url", "instagram_url",
    "reddit_url", "tiktok_url", "youtube_url", "google_business_url",
    "zillow_url", "linktree_url", "vimeo_url", "yelp_url", "alignable_url",
    "mortgage_matchup_url", "experience_url",
    *(f"licensed_in_{state}" for state in (
        "alabama", "alaska", "arizona", "arkansas", "california", "colorado",
        "connecticut", "delaware", "district_of_columbia", "florida", "georgia",
        "hawaii", "idaho", "illinois", "indiana", "iowa", "kansas", "kentucky",
        "louisiana", "maine", "maryland", "massachusetts", "michigan", "minnesota",
        "mississippi", "missouri", "montana", "nebraska", "nevada", "new_hampshire",
        "new_jersey", "new_mexico", "new_york", "north_carolina", "north_dakota",
        "ohio", "oklahoma", "oregon", "pennsylvania", "puerto_rico", "rhode_island",
        "south_carolina", "south_dakota", "tennessee", "texas", "utah", "vermont",
        "virginia", "washington", "west_virginia", "wisconsin", "wyoming",
    )),
}


def _person_row_to_camel(row: dict[str, Any]) -> dict[str, Any]:
    """Serialize a people-table row using camelCase keys for the wizard.

    Returns both `email` (already lowercase) and camelCase variants of all
    snake_case columns. Frontend code uses camelCase fields like
    `licensedInAlabama` and `phoneNumber` directly.
    """
    return {_snake_to_camel(k): v for k, v in row.items()}


def _person_body_to_columns(body: dict[str, Any]) -> dict[str, Any]:
    """Convert a JSON body (camelCase) to a dict of writable snake_case columns.

    Silently drops keys that aren't in the whitelist (id, client_id, unknown).
    """
    out: dict[str, Any] = {}
    for k, v in body.items():
        snake = _camel_to_snake(k)
        if snake in _PEOPLE_WRITABLE_COLS:
            out[snake] = v
    return out


@router.get("/{client_id}/people")
async def list_people(
    client_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    rows = await db.execute(
        text("SELECT * FROM people WHERE client_id = :cid ORDER BY full_name"),
        {"cid": str(client_id)},
    )
    return [_person_row_to_camel(dict(r._mapping)) for r in rows]


@router.post("/{client_id}/people", status_code=status.HTTP_201_CREATED)
async def create_person(
    client_id: UUID,
    body: dict[str, Any] = Body(...),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    client_exists = await db.execute(
        text("SELECT 1 FROM clients WHERE id = :id AND deleted_at IS NULL"),
        {"id": str(client_id)},
    )
    if client_exists.first() is None:
        raise HTTPException(status_code=404, detail="Client not found")

    values = _person_body_to_columns(body)
    if not values.get("full_name"):
        raise HTTPException(status_code=400, detail="fullName is required")

    values["client_id"] = str(client_id)
    cols = ", ".join(values.keys())
    placeholders = ", ".join(f":{k}" for k in values.keys())
    result = await db.execute(
        text(f"INSERT INTO people ({cols}) VALUES ({placeholders}) RETURNING *"),  # noqa: S608
        values,
    )
    row = result.first()
    await db.commit()
    return _person_row_to_camel(dict(row._mapping))


@router.patch("/{client_id}/people/{person_id}")
async def update_person(
    client_id: UUID,
    person_id: UUID,
    body: dict[str, Any] = Body(...),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    values = _person_body_to_columns(body)
    if not values:
        # Nothing writable in the body — return current row unchanged.
        rows = await db.execute(
            text("SELECT * FROM people WHERE id = :pid AND client_id = :cid"),
            {"pid": str(person_id), "cid": str(client_id)},
        )
        row = rows.first()
        if row is None:
            raise HTTPException(status_code=404, detail="Person not found")
        return _person_row_to_camel(dict(row._mapping))

    set_clause = ", ".join(f"{k} = :{k}" for k in values.keys())
    values["pid"] = str(person_id)
    values["cid"] = str(client_id)
    result = await db.execute(
        text(  # noqa: S608
            f"UPDATE people SET {set_clause}, updated_at = now() "
            "WHERE id = :pid AND client_id = :cid RETURNING *"
        ),
        values,
    )
    row = result.first()
    if row is None:
        raise HTTPException(status_code=404, detail="Person not found")
    await db.commit()
    return _person_row_to_camel(dict(row._mapping))


@router.delete("/{client_id}/people/{person_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_person(
    client_id: UUID,
    person_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to delete people")
    result = await db.execute(
        text("DELETE FROM people WHERE id = :pid AND client_id = :cid"),
        {"pid": str(person_id), "cid": str(client_id)},
    )
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Person not found")
    # F-206: hard-delete on a tenant-scoped entity needs an audit row so
    # we can answer "who deleted contact X on date Y" without trawling
    # CloudWatch.
    await audit_service.log_activity(
        db,
        action="delete",
        entity_type="people",
        entity_id=str(person_id),
        user_id=current_user.sub,
        user_email=getattr(current_user, "email", None),
        client_id=str(client_id),
        details={},
    )
    await db.commit()
    return None


# NOTE: /clients/{id}/examinations is served by app.api.v1.endpoints.examinations.
# A stub previously defined here shadowed the real router (clients router is
# registered first) and caused the UI list to always appear empty. Removed.


@router.get("/{client_id}/notes")
async def list_notes(
    client_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    rows = await db.execute(
        text(
            "SELECT id, client_id, content, author_name, created_by, tags, "
            "       associated_service, created_at, updated_at "
            "FROM client_notes WHERE client_id = :cid ORDER BY created_at DESC"
        ),
        {"cid": str(client_id)},
    )
    items = [dict(r._mapping) for r in rows]
    return {"items": items, "total": len(items)}


@router.get("/{client_id}/branding")
async def get_branding(
    client_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Client-level branding: legal name, NMLS, website, logo. The primary
    legal_name is the clients.name field; dba list comes from dba_registrations.
    """
    row = await db.execute(
        text(
            "SELECT name AS legal_name, nmls_id, website, logo AS logo_url "
            "FROM clients WHERE id = :cid"
        ),
        {"cid": str(client_id)},
    )
    c = row.mappings().first()
    if not c:
        raise HTTPException(status_code=404, detail="Client not found")

    dba_rows = await db.execute(
        text(
            "SELECT id, dba_name, state, status, filing_date, expiration_date "
            "FROM dba_registrations "
            "WHERE client_id = :cid AND deleted_at IS NULL "
            "ORDER BY dba_name"
        ),
        {"cid": str(client_id)},
    )
    dbas = [dict(r._mapping) for r in dba_rows]
    return {
        "legal_name": c["legal_name"],
        "nmls_id": c["nmls_id"],
        "website": c["website"],
        "logo_url": c["logo_url"],
        "dbas": dbas,
    }


@router.get("/{client_id}/contract")
async def get_client_contract(
    client_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    r = await db.execute(text("""
        SELECT id, name AS company_name, nmls_number, status::text AS status,
               relationship_owner, client_type, service_tier, tier_status,
               contract_start_date, contract_end_date,
               monthly_subscription, monthly_alacarte, total_monthly_revenue, annual_value,
               num_los, num_states_licensed, billing_type,
               num_svc_contracted, num_svc_performing,
               internal_notes, discount_pct, discount_status,
               talentlms_branch_id, talentlms_branch_name,
               engagement_type, alacarte_band,
               pipeline_mgmt_model, pipeline_mgmt_level,
               lo_band, lo_band_fee, preferred_partner_credit
        FROM clients WHERE id = :cid AND deleted_at IS NULL
    """), {"cid": client_id})
    row = r.first()
    if not row:
        raise HTTPException(status_code=404, detail="Client not found")
    return dict(row._mapping)


@router.put("/{client_id}/contract")
async def update_client_contract(
    client_id: str,
    body: ContractUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to modify a client contract")
    updates = body.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No valid fields")
    sets = ", ".join(f"{k} = :{k}" for k in updates)
    updates["cid"] = client_id
    await db.execute(text(f"UPDATE clients SET {sets}, updated_at = NOW() WHERE id = :cid"), updates)
    await db.commit()
    return {"ok": True}


@router.get("/{client_id}/surety-bonds")
async def list_surety_bonds(
    client_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    try:
        rows = await db.execute(
            text("""
                SELECT id, client_id, state, required_amount, current_amount,
                       bond_provider, bond_number, effective_date, expiration_date,
                       premium_amount, status, notes, created_at, updated_at
                FROM surety_bonds
                WHERE client_id = :cid AND deleted_at IS NULL
                ORDER BY state
            """),
            {"cid": str(client_id)},
        )
        items = [dict(r._mapping) for r in rows]
        return items
    except Exception:
        return []


@router.post("/{client_id}/surety-bonds")
async def create_surety_bond(
    client_id: UUID,
    body: SuretyBondCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to create a surety bond")
    try:
        result = await db.execute(
            text("""
                INSERT INTO surety_bonds (id, client_id, state, required_amount, current_amount,
                    bond_provider, bond_number, effective_date, expiration_date,
                    premium_amount, status, notes, created_at, updated_at)
                VALUES (gen_random_uuid(), :cid, :state, :req_amt, :cur_amt,
                    :provider, :bond_num, :eff_date, :exp_date,
                    :premium, :status, :notes, NOW(), NOW())
                RETURNING id, client_id, state, required_amount, current_amount,
                    bond_provider, bond_number, status
            """),
            {
                "cid": str(client_id),
                "state": body.state,
                "req_amt": body.required_amount,
                "cur_amt": body.current_amount,
                "provider": body.bond_provider,
                "bond_num": body.bond_number,
                "eff_date": body.effective_date,
                "exp_date": body.expiration_date,
                "premium": body.premium_amount,
                "status": body.status,
                "notes": body.notes,
            },
        )
        await db.commit()
        return dict(result.fetchone()._mapping)
    except Exception as e:
        await db.rollback()
        logger.warning("create_surety_bond failed for %s: %s", client_id, e)
        raise HTTPException(status_code=400, detail="Failed to create surety bond")


@router.get("/revenue/list")
async def get_revenue_clients(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """All clients with contract/revenue fields for the Revenue Review page."""
    r = await db.execute(text("""
        SELECT id, name AS company_name, nmls_number, status::text AS status,
               relationship_owner, client_type, service_tier, tier_status,
               total_monthly_revenue, annual_value, num_los, num_states_licensed,
               num_svc_contracted, num_svc_performing, internal_notes,
               talentlms_branch_id, talentlms_branch_name,
               contract_start_date, monthly_subscription,
               billing_type, discount_pct, discount_status,
               contract_renewal_date
        FROM clients
        WHERE deleted_at IS NULL
        ORDER BY total_monthly_revenue DESC NULLS LAST, name
        LIMIT 500
    """))
    return [dict(row._mapping) for row in r.fetchall()]



# ── Relationship owner assignment ────────────────────────────────────────────


class RelationshipOwnerUpdate(BaseModel):
    owner_id: Optional[UUID] = None


@router.patch("/{client_id}/relationship-owner")
async def update_relationship_owner(
    client_id: UUID,
    body: RelationshipOwnerUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Assign or clear the relationship owner for a client."""
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to change a relationship owner")
    owner_id = str(body.owner_id) if body.owner_id else None

    if owner_id:
        check = await db.execute(
            text("SELECT id FROM public_users WHERE id = :uid AND is_ease_team = TRUE"),
            {"uid": owner_id},
        )
        if not check.first():
            raise HTTPException(status_code=400, detail="Owner must be an EASE team member")

    result = await db.execute(
        text(
            "UPDATE clients SET relationship_owner_id = :owner_id, updated_at = NOW() "
            "WHERE id = :client_id AND deleted_at IS NULL RETURNING id"
        ),
        {"owner_id": owner_id, "client_id": str(client_id)},
    )
    if not result.first():
        raise HTTPException(status_code=404, detail="Client not found")

    await db.commit()
    return {"ok": True, "client_id": str(client_id), "relationship_owner_id": owner_id}
