"""
Profile Extras API — bridges wizard-only data into Company Profile editing.

Captures four data domains the onboarding wizard writes to but had no
post-onboarding edit UI for:
  - Branding (client_branding: legal_name, primary_dba, primary_website, primary_logo_url)
  - DBAs (client_dbas: dba_name, nmls_id, state_jurisdictions, is_primary, is_active)
  - Additional Contacts (client_contacts: beyond the Primary Contact on clients table)
  - Teams (client_teams: team_type, branch, dba, manager)

Contacts CRUD already lives in clients.py; we re-expose the read here so
the Company Profile UI can fetch all four sections in a single call.
"""
from __future__ import annotations

import logging
from typing import Any
from uuid import UUID, uuid4

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal, set_tenant_context_team

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/clients", tags=["profile-extras"])


# ── Aggregate read ─────────────────────────────────────────────────────────


@router.get("/{client_id}/profile-extras")
async def get_profile_extras(
    client_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict[str, Any]:
    """One-shot read of branding + dbas + contacts + teams for the
    Company Profile UI."""
    cid = str(client_id)

    branding_r = await db.execute(
        text(
            """
            SELECT id, legal_name, primary_dba, primary_website,
                   primary_logo_url, primary_favicon_url
              FROM client_branding
             WHERE client_id = :cid
             LIMIT 1
            """
        ),
        {"cid": cid},
    )
    b = branding_r.mappings().first()
    branding = (
        {
            "id": str(b["id"]),
            "legal_name": b["legal_name"],
            "primary_dba": b["primary_dba"],
            "primary_website": b["primary_website"],
            "primary_logo_url": b["primary_logo_url"],
            "primary_favicon_url": b["primary_favicon_url"],
        }
        if b
        else {
            "id": None,
            "legal_name": None,
            "primary_dba": None,
            "primary_website": None,
            "primary_logo_url": None,
            "primary_favicon_url": None,
        }
    )

    dbas_r = await db.execute(
        text(
            """
            SELECT id, dba_name, nmls_id, state_jurisdictions,
                   is_primary, is_active, notes
              FROM client_dbas
             WHERE client_id = :cid AND deleted_at IS NULL
             ORDER BY is_primary DESC, dba_name
            """
        ),
        {"cid": cid},
    )
    dbas = [
        {
            "id": str(r["id"]),
            "dba_name": r["dba_name"],
            "nmls_id": r["nmls_id"],
            "state_jurisdictions": r["state_jurisdictions"] or [],
            "is_primary": bool(r["is_primary"]),
            "is_active": bool(r["is_active"]),
            "notes": r["notes"],
        }
        for r in dbas_r.mappings()
    ]

    contacts_r = await db.execute(
        text(
            """
            SELECT id, name, title, email, phone, roles, created_at
              FROM client_contacts
             WHERE client_id = :cid
             ORDER BY created_at NULLS LAST, name
            """
        ),
        {"cid": cid},
    )
    contacts = [
        {
            "id": str(r["id"]),
            "name": r["name"],
            "title": r["title"],
            "email": r["email"],
            "phone": r["phone"],
            "roles": r["roles"] or [],
        }
        for r in contacts_r.mappings()
    ]

    teams_r = await db.execute(
        text(
            """
            SELECT t.id, t.name, t.team_type, t.branch_id, t.dba_id,
                   t.manager_id, t.description, t.is_active, t.notes,
                   b.name        AS branch_name,
                   d.dba_name    AS dba_name
              FROM client_teams t
              LEFT JOIN client_branches b ON b.id = t.branch_id
              LEFT JOIN client_dbas    d ON d.id = t.dba_id
             WHERE t.client_id = :cid
             ORDER BY t.team_type, t.name
            """
        ),
        {"cid": cid},
    )
    teams = [
        {
            "id": str(r["id"]),
            "name": r["name"],
            "team_type": r["team_type"],
            "branch_id": str(r["branch_id"]) if r["branch_id"] else None,
            "branch_name": r["branch_name"],
            "dba_id": str(r["dba_id"]) if r["dba_id"] else None,
            "dba_name": r["dba_name"],
            "manager_id": str(r["manager_id"]) if r["manager_id"] else None,
            "description": r["description"],
            "is_active": bool(r["is_active"]),
            "notes": r["notes"],
        }
        for r in teams_r.mappings()
    ]

    return {
        "branding": branding,
        "dbas": dbas,
        "contacts": contacts,
        "teams": teams,
    }


# ── Branding upsert ────────────────────────────────────────────────────────


@router.put("/{client_id}/profile-branding")
async def upsert_branding(
    client_id: UUID,
    body: dict[str, Any],
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict[str, Any]:
    cid = str(client_id)
    # Build only the fields the caller actually provided. None means "leave
    # unchanged" — important so individual asset uploads (logo, favicon)
    # don't wipe other fields.
    field_map = {
        "legal_name": body.get("legal_name") or body.get("legalName"),
        "primary_dba": body.get("primary_dba") or body.get("primaryDba"),
        "primary_website": body.get("primary_website") or body.get("primaryWebsite"),
        "primary_logo_url": (
            body.get("primary_logo_url")
            if "primary_logo_url" in body
            else body.get("primaryLogoUrl")
        ),
        "primary_favicon_url": (
            body.get("primary_favicon_url")
            if "primary_favicon_url" in body
            else body.get("primaryFaviconUrl")
        ),
    }
    explicit = {
        k: v for k, v in field_map.items()
        if k in body or _camel_for(k) in body
    }

    r = await db.execute(
        text("SELECT id FROM client_branding WHERE client_id = :cid LIMIT 1"),
        {"cid": cid},
    )
    row = r.first()
    if row:
        if not explicit:
            return {"ok": True}
        set_clause = ", ".join(f"{k} = :{k}" for k in explicit)
        await db.execute(
            text(
                f"UPDATE client_branding SET {set_clause}, updated_at = NOW() "  # noqa: S608
                "WHERE id = :id"
            ),
            {**explicit, "id": row.id},
        )
    else:
        cols = ["id", "client_id"] + list(explicit.keys())
        placeholders = [":id", ":cid"] + [f":{k}" for k in explicit]
        await db.execute(
            text(
                f"INSERT INTO client_branding ({', '.join(cols)}) "  # noqa: S608
                f"VALUES ({', '.join(placeholders)})"
            ),
            {**explicit, "id": str(uuid4()), "cid": cid},
        )
    await db.commit()
    return {"ok": True}


def _camel_for(snake: str) -> str:
    parts = snake.split("_")
    return parts[0] + "".join(p.capitalize() for p in parts[1:])


# ── DBAs ───────────────────────────────────────────────────────────────────


@router.post("/{client_id}/profile-dbas", status_code=status.HTTP_201_CREATED)
async def create_dba(
    client_id: UUID,
    body: dict[str, Any],
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
) -> dict[str, Any]:
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to create profile DBAs")
    cid = str(client_id)
    name = (body.get("dba_name") or body.get("dbaName") or "").strip()
    if not name:
        raise HTTPException(status_code=400, detail="dba_name is required")

    branding_r = await db.execute(
        text("SELECT id FROM client_branding WHERE client_id = :cid LIMIT 1"),
        {"cid": cid},
    )
    bid_row = branding_r.first()
    if bid_row:
        bid = bid_row.id
    else:
        bid = str(uuid4())
        await db.execute(
            text(
                "INSERT INTO client_branding (id, client_id) VALUES (:id, :cid)"
            ),
            {"id": bid, "cid": cid},
        )

    new_id = str(uuid4())
    await db.execute(
        text(
            """
            INSERT INTO client_dbas
              (id, branding_id, client_id, dba_name, nmls_id,
               state_jurisdictions, is_primary, is_active, notes)
            VALUES (:id, :bid, :cid, :n, :nm, :sj, :pri, :act, :nt)
            """
        ),
        {
            "id": new_id,
            "bid": bid,
            "cid": cid,
            "n": name,
            "nm": body.get("nmls_id") or body.get("nmlsId") or None,
            "sj": body.get("state_jurisdictions") or body.get("stateJurisdictions") or [],
            "pri": bool(body.get("is_primary") or body.get("isPrimary", False)),
            "act": bool(body.get("is_active") if "is_active" in body else body.get("isActive", True)),
            "nt": body.get("notes") or None,
        },
    )
    await db.commit()
    return {"id": new_id, "ok": True}


@router.patch("/{client_id}/profile-dbas/{dba_id}")
async def update_dba(
    client_id: UUID,
    dba_id: UUID,
    body: dict[str, Any],
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
) -> dict[str, Any]:
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to update profile DBAs")
    allowed = {
        "dba_name": body.get("dba_name") or body.get("dbaName"),
        "nmls_id": body.get("nmls_id") or body.get("nmlsId"),
        "state_jurisdictions": body.get("state_jurisdictions") or body.get("stateJurisdictions"),
        "is_primary": body.get("is_primary") if "is_primary" in body else body.get("isPrimary"),
        "is_active": body.get("is_active") if "is_active" in body else body.get("isActive"),
        "notes": body.get("notes"),
    }
    updates = {k: v for k, v in allowed.items() if v is not None}
    if not updates:
        return {"ok": True}
    set_clause = ", ".join(f"{k} = :{k}" for k in updates)
    updates["id"] = str(dba_id)
    updates["cid"] = str(client_id)
    r = await db.execute(
        text(
            f"UPDATE client_dbas SET {set_clause}, updated_at = NOW() "  # noqa: S608
            "WHERE id = :id AND client_id = :cid AND deleted_at IS NULL "
            "RETURNING id"
        ),
        updates,
    )
    if not r.first():
        raise HTTPException(status_code=404, detail="DBA not found")
    await db.commit()
    return {"ok": True}


@router.delete("/{client_id}/profile-dbas/{dba_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_dba(
    client_id: UUID,
    dba_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to delete profile DBAs")
    r = await db.execute(
        text(
            "UPDATE client_dbas SET deleted_at = NOW() "
            "WHERE id = :id AND client_id = :cid AND deleted_at IS NULL "
            "RETURNING id"
        ),
        {"id": str(dba_id), "cid": str(client_id)},
    )
    if not r.first():
        raise HTTPException(status_code=404, detail="DBA not found")
    await db.commit()


# ── Branches ───────────────────────────────────────────────────────────────


@router.get("/{client_id}/profile-branches")
async def list_branches(
    client_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
) -> dict[str, Any]:
    r = await db.execute(
        text(
            """
            SELECT id, name AS branch_name, nmls_branch_id AS nmls_number,
                   address, city, state, zip_code, phone, email, website,
                   is_main_office, is_active,
                   CASE WHEN is_active THEN 'active' ELSE 'inactive' END AS status
              FROM client_branches
             WHERE client_id = :cid
             ORDER BY is_main_office DESC, name
            """
        ),
        {"cid": str(client_id)},
    )
    rows = [
        {
            "id": str(row["id"]),
            "branch_name": row["branch_name"],
            "nmls_number": row["nmls_number"],
            "address": row["address"],
            "city": row["city"],
            "state": row["state"],
            "zip_code": row["zip_code"],
            "phone": row["phone"],
            "email": row["email"],
            "website": row["website"],
            "is_main_office": bool(row["is_main_office"]),
            "is_active": bool(row["is_active"]),
            "status": row["status"],
        }
        for row in r.mappings()
    ]
    return {"branches": rows}


@router.post("/{client_id}/profile-branches", status_code=status.HTTP_201_CREATED)
async def create_branch(
    client_id: UUID,
    body: dict[str, Any],
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
) -> dict[str, Any]:
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to create profile branches")
    name = (body.get("name") or body.get("branch_name") or "").strip()
    if not name:
        raise HTTPException(status_code=400, detail="Branch name is required")
    new_id = str(uuid4())
    # `client_branches` has no `status` column — use is_active boolean.
    # Frontend "active"/"inactive" string maps to is_active true/false.
    raw_status = body.get("status")
    is_active = body.get("is_active")
    if is_active is None:
        is_active = (raw_status != "inactive")
    await db.execute(
        text(
            """
            INSERT INTO client_branches
              (id, client_id, name, nmls_branch_id, address, city, state,
               zip_code, phone, email, website, is_main_office, is_active)
            VALUES (:id, :cid, :n, :nmls, :addr, :ci, :st, :zip,
                    :ph, :em, :web, :hq, :ac)
            """
        ),
        {
            "id": new_id,
            "cid": str(client_id),
            "n": name,
            "nmls": body.get("nmls_branch_id") or body.get("nmls_number") or None,
            "addr": body.get("address") or None,
            "ci": body.get("city") or None,
            "st": body.get("state") or None,
            "zip": body.get("zip_code") or None,
            "ph": body.get("phone") or None,
            "em": body.get("email") or None,
            "web": body.get("website") or None,
            "hq": bool(body.get("is_main_office", False)),
            "ac": bool(is_active),
        },
    )
    await db.commit()
    return {"id": new_id, "ok": True}


@router.patch("/{client_id}/profile-branches/{branch_id}")
async def update_branch(
    client_id: UUID,
    branch_id: UUID,
    body: dict[str, Any],
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
) -> dict[str, Any]:
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to update profile branches")
    # Coerce status string ("active"/"inactive") to is_active boolean.
    is_active_val = body.get("is_active")
    if is_active_val is None and "status" in body:
        is_active_val = body["status"] != "inactive"
    field_map = {
        "name": body.get("name") or body.get("branch_name"),
        "nmls_branch_id": body.get("nmls_branch_id") if "nmls_branch_id" in body else body.get("nmls_number"),
        "address": body.get("address"),
        "city": body.get("city"),
        "state": body.get("state"),
        "zip_code": body.get("zip_code"),
        "phone": body.get("phone"),
        "email": body.get("email"),
        "website": body.get("website"),
        "is_active": is_active_val,
        "is_main_office": body.get("is_main_office"),
    }
    updates = {k: v for k, v in field_map.items() if v is not None}
    if not updates:
        return {"ok": True}
    set_clause = ", ".join(f"{k} = :{k}" for k in updates)
    updates["id"] = str(branch_id)
    updates["cid"] = str(client_id)
    r = await db.execute(
        text(
            f"UPDATE client_branches SET {set_clause}, updated_at = NOW() "  # noqa: S608
            "WHERE id = :id AND client_id = :cid RETURNING id"
        ),
        updates,
    )
    if not r.first():
        raise HTTPException(status_code=404, detail="Branch not found")
    await db.commit()
    return {"ok": True}


@router.delete("/{client_id}/profile-branches/{branch_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_branch(
    client_id: UUID,
    branch_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to delete profile branches")
    r = await db.execute(
        text(
            "DELETE FROM client_branches "
            "WHERE id = :id AND client_id = :cid RETURNING id"
        ),
        {"id": str(branch_id), "cid": str(client_id)},
    )
    if not r.first():
        raise HTTPException(status_code=404, detail="Branch not found")
    await db.commit()


# ── Teams ──────────────────────────────────────────────────────────────────


@router.post("/{client_id}/profile-teams", status_code=status.HTTP_201_CREATED)
async def create_team(
    client_id: UUID,
    body: dict[str, Any],
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
) -> dict[str, Any]:
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to create profile teams")
    name = (body.get("name") or "").strip()
    if not name:
        raise HTTPException(status_code=400, detail="name is required")
    new_id = str(uuid4())
    await db.execute(
        text(
            """
            INSERT INTO client_teams
              (id, client_id, name, team_type, branch_id, dba_id,
               manager_id, description, is_active, notes)
            VALUES (:id, :cid, :n, :tt, :br, :db, :mg, :ds, :ac, :nt)
            """
        ),
        {
            "id": new_id,
            "cid": str(client_id),
            "n": name,
            "tt": body.get("team_type") or body.get("teamType") or "Corporate Team",
            "br": body.get("branch_id") or body.get("branchId") or None,
            "db": body.get("dba_id") or body.get("dbaId") or None,
            "mg": body.get("manager_id") or body.get("managerId") or None,
            "ds": body.get("description") or None,
            "ac": bool(body.get("is_active") if "is_active" in body else body.get("isActive", True)),
            "nt": body.get("notes") or None,
        },
    )
    await db.commit()
    return {"id": new_id, "ok": True}


@router.patch("/{client_id}/profile-teams/{team_id}")
async def update_team(
    client_id: UUID,
    team_id: UUID,
    body: dict[str, Any],
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
) -> dict[str, Any]:
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to update profile teams")
    allowed = {
        "name": body.get("name"),
        "team_type": body.get("team_type") or body.get("teamType"),
        "branch_id": body.get("branch_id") if "branch_id" in body else body.get("branchId"),
        "dba_id": body.get("dba_id") if "dba_id" in body else body.get("dbaId"),
        "manager_id": body.get("manager_id") if "manager_id" in body else body.get("managerId"),
        "description": body.get("description"),
        "is_active": body.get("is_active") if "is_active" in body else body.get("isActive"),
        "notes": body.get("notes"),
    }
    updates = {k: v for k, v in allowed.items() if v is not None}
    if not updates:
        return {"ok": True}
    set_clause = ", ".join(f"{k} = :{k}" for k in updates)
    updates["id"] = str(team_id)
    updates["cid"] = str(client_id)
    r = await db.execute(
        text(
            f"UPDATE client_teams SET {set_clause}, updated_at = NOW() "  # noqa: S608
            "WHERE id = :id AND client_id = :cid RETURNING id"
        ),
        updates,
    )
    if not r.first():
        raise HTTPException(status_code=404, detail="Team not found")
    await db.commit()
    return {"ok": True}


@router.delete("/{client_id}/profile-teams/{team_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_team(
    client_id: UUID,
    team_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to delete profile teams")
    r = await db.execute(
        text(
            "DELETE FROM client_teams "
            "WHERE id = :id AND client_id = :cid RETURNING id"
        ),
        {"id": str(team_id), "cid": str(client_id)},
    )
    if not r.first():
        raise HTTPException(status_code=404, detail="Team not found")
    await db.commit()
