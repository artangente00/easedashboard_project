"""
Users endpoint — lookup by cognito_sub / email for frontend bootstrap after login,
and user creation for admin onboarding.
"""
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal, require_admin
from app.services import audit_service

router = APIRouter(prefix="/users", tags=["users"])


_USER_COLS = (
    "id, cognito_sub, email, username, role, is_ease_team, client_id, "
    "first_name, last_name, profile_picture, title, department, phone, "
    "created_at, updated_at"
)


def _serialize_user(row) -> dict:
    u = dict(row._mapping)
    for f in ("created_at", "updated_at"):
        if u.get(f) and hasattr(u[f], "isoformat"):
            u[f] = u[f].isoformat()
    return u


@router.get("")
async def list_users(
    cognito_sub: Optional[str] = Query(None),
    email: Optional[str] = Query(None),
    client_id: Optional[str] = Query(None),
    limit: int = Query(20, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """List users with tenant-scoped read gate (audit F-202 / 2026-05-06).

    Pre-fix this endpoint returned email/role/phone for every user across
    every tenant to anyone authenticated — a client_viewer could enumerate
    the entire EASE staff roster and every other tenant's users.

    Allowed today:
      • Bootstrap self-lookup (cognito_sub matches caller's own sub) — any
        authenticated principal. AuthContext.tsx hits this on every login.
      • EASE staff (super_admin / admin / team_member) — see all.
      • client_admin / client_viewer — scoped to their own organization_id;
        any client_id query param is overridden to the caller's own org.
      • Anything else — 403.
    """
    sub = cognito_sub
    is_self_lookup = bool(sub) and sub == current_user.sub

    if not is_self_lookup:
        if current_user.is_team_member:
            pass  # full visibility
        elif current_user.is_client_admin or current_user.is_client_viewer:
            org = current_user.organization_id or None
            if not org:
                raise HTTPException(
                    status_code=403,
                    detail="No organization context for client-portal user",
                )
            # Force scope to caller's own org regardless of the client_id param
            client_id = org
        else:
            raise HTTPException(
                status_code=403,
                detail="Insufficient permissions to list users",
            )

    conditions, params = [], {}
    if sub:
        conditions.append("cognito_sub = :sub"); params["sub"] = sub
    if email:
        conditions.append("email ILIKE :email"); params["email"] = f"%{email}%"
    if client_id:
        conditions.append("client_id = :client_id"); params["client_id"] = client_id
    where = ("WHERE " + " AND ".join(conditions)) if conditions else ""
    rows = await db.execute(
        text(
            f"SELECT {_USER_COLS} FROM public_users " + where +
            " ORDER BY created_at DESC LIMIT :limit"
        ),
        {**params, "limit": limit},
    )
    return [_serialize_user(r) for r in rows]


@router.get("/{user_id}")
async def get_user(
    user_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Single-user lookup with the same tenant-scoped gate as list_users."""
    row = await db.execute(
        text(f"SELECT {_USER_COLS} FROM public_users WHERE id = :id"),
        {"id": user_id},
    )
    u = row.fetchone()
    if not u:
        raise HTTPException(status_code=404, detail="User not found")

    target = dict(u._mapping)
    is_self = target.get("cognito_sub") == current_user.sub

    if not is_self:
        if current_user.is_team_member:
            pass
        elif (
            (current_user.is_client_admin or current_user.is_client_viewer)
            and current_user.organization_id
            and target.get("client_id") == current_user.organization_id
        ):
            pass
        else:
            raise HTTPException(
                status_code=403,
                detail="Insufficient permissions to view this user",
            )

    return _serialize_user(u)


class UserUpdate(BaseModel):
    """Admin-only update payload. Includes privileged fields (role,
    is_ease_team, client_id, cognito_sub, email) that allow privilege
    escalation if exposed to non-admins."""
    client_id: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    username: Optional[str] = None
    profile_picture: Optional[str] = None
    role: Optional[str] = None
    email: Optional[str] = None
    title: Optional[str] = None
    department: Optional[str] = None
    phone: Optional[str] = None
    is_ease_team: Optional[bool] = None
    cognito_sub: Optional[str] = None


class SelfUpdate(BaseModel):
    """Self-edit payload. Restricted to fields a user can safely change
    on their own record. NEVER includes role / is_ease_team / client_id /
    cognito_sub / email — those are privileged and only mutable via the
    admin route below."""
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    username: Optional[str] = None
    profile_picture: Optional[str] = None
    title: Optional[str] = None
    department: Optional[str] = None
    phone: Optional[str] = None


# Routes are matched in declaration order — keep /me ABOVE /{user_id} so
# FastAPI doesn't capture "me" as a UUID path param.

# Audit columns we capture for diffs (must mirror UserUpdate fields).
_AUDITED_COLS = (
    "role", "is_ease_team", "client_id", "email", "username",
    "first_name", "last_name", "profile_picture", "title",
    "department", "phone", "cognito_sub",
)


async def _do_user_update(
    db: AsyncSession,
    user_id: str,
    updates: dict,
    actor_sub: Optional[str],
    actor_email: Optional[str],
) -> dict:
    """Apply updates to public_users and write an audit log entry with
    the actual field-by-field diff."""
    if not updates:
        raise HTTPException(status_code=400, detail="No patchable fields")

    # Snapshot pre-update state so the audit log captures a real diff.
    pre = await db.execute(
        text(
            "SELECT " + ", ".join(_AUDITED_COLS) +
            " FROM public_users WHERE id = :id"
        ),
        {"id": user_id},
    )
    pre_row = pre.fetchone()
    if not pre_row:
        raise HTTPException(status_code=404, detail="User not found")
    pre_dict = dict(pre_row._mapping)

    set_clause = ", ".join(f"{k} = :{k}" for k in updates)
    params = {**updates, "user_id": user_id}
    try:
        row = await db.execute(
            text(
                "UPDATE public_users SET " + set_clause + ", updated_at = NOW() "
                "WHERE id = :user_id "
                "RETURNING id, cognito_sub, email, username, role, is_ease_team, client_id, "
                "first_name, last_name, profile_picture, title, department, phone, created_at, updated_at"
            ),
            params,
        )
        u = row.fetchone()
        if not u:
            raise HTTPException(status_code=404, detail="User not found")
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(status_code=409, detail="Username or email already exists")

    result = dict(u._mapping)
    for f in ("created_at", "updated_at"):
        if result.get(f) and hasattr(result[f], "isoformat"):
            result[f] = result[f].isoformat()

    # Compute the actual diff so the audit row is forensically useful
    # (the prior `details={}` made these rows worthless).
    diff = {
        k: {"old": pre_dict.get(k), "new": v}
        for k, v in updates.items()
        if pre_dict.get(k) != v
    }
    try:
        await audit_service.log_activity(
            db,
            action="update",
            entity_type="public_users",
            entity_id=str(user_id),
            user_id=actor_sub,
            user_email=actor_email,
            details={"changes": diff},
        )
        await db.commit()
    except Exception:
        try:
            await db.rollback()
        except Exception:
            pass

    return result


@router.patch("/me")
async def update_self(
    body: SelfUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Self-edit own user record. Restricted to safe fields — cannot
    grant role, change client_id, flip is_ease_team, or rebind
    cognito_sub. Anyone authenticated can hit this for their own row."""
    updates = body.model_dump(exclude_unset=True)
    # Look up the public_users.id for the current Cognito principal
    row = await db.execute(
        text("SELECT id FROM public_users WHERE cognito_sub = :sub"),
        {"sub": current_user.sub},
    )
    me = row.fetchone()
    if not me:
        raise HTTPException(status_code=404, detail="User not found")
    return await _do_user_update(
        db,
        str(me._mapping["id"]),
        updates,
        actor_sub=current_user.sub,
        actor_email=getattr(current_user, "email", None),
    )


@router.patch("/{user_id}")
async def update_user(
    user_id: str,
    body: UserUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_admin),
):
    """Admin-only user update. Accepts the privileged fields (role,
    is_ease_team, client_id, cognito_sub, email) that the self-edit
    route above refuses. Without this gate any authenticated user could
    PATCH their own row to grant themselves super_admin — that was the
    pre-fix behavior of this endpoint (F-201 / 2026-05-06 audit)."""
    updates = body.model_dump(exclude_unset=True)
    return await _do_user_update(
        db,
        user_id,
        updates,
        actor_sub=current_user.sub,
        actor_email=getattr(current_user, "email", None),
    )


EASE_TEAM_ROLES = {"super_admin", "admin", "team_member"}


class CreateUserRequest(BaseModel):
    cognito_sub: Optional[str] = None
    id: Optional[str] = None  # legacy: frontend may send Cognito sub as id
    username: str
    email: str
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    role: str
    client_id: Optional[str] = None
    is_ease_team: Optional[bool] = None
    title: Optional[str] = None
    department: Optional[str] = None
    phone: Optional[str] = None


@router.post("", status_code=201)
async def create_user(
    body: CreateUserRequest,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_admin),
):
    """Create a new user record in the database."""
    cog_sub = body.cognito_sub or body.id or None
    is_ease = body.is_ease_team if body.is_ease_team is not None else (body.role in EASE_TEAM_ROLES)

    try:
        row = await db.execute(
            text(
                "INSERT INTO public_users "
                "(id, cognito_sub, username, email, first_name, last_name, role, "
                "client_id, is_ease_team, title, department, phone, created_at, updated_at) "
                "VALUES (gen_random_uuid(), :cognito_sub, :username, :email, :first_name, "
                ":last_name, :role, :client_id, :is_ease_team, :title, :department, :phone, "
                "NOW(), NOW()) "
                "RETURNING id, cognito_sub, username, email, first_name, last_name, role, "
                "client_id, is_ease_team, title, department, phone, created_at, updated_at"
            ),
            {
                "cognito_sub": cog_sub,
                "username": body.username,
                "email": body.email,
                "first_name": body.first_name,
                "last_name": body.last_name,
                "role": body.role,
                "client_id": body.client_id,
                "is_ease_team": is_ease,
                "title": body.title,
                "department": body.department,
                "phone": body.phone,
            },
        )
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(status_code=409, detail="Username or email already exists")

    result = dict(row.fetchone()._mapping)
    for f in ("created_at", "updated_at"):
        if result.get(f) and hasattr(result[f], "isoformat"):
            result[f] = result[f].isoformat()

    try:
        await audit_service.log_activity(
            db, action="create", entity_type="public_users",
            entity_id=str(result["id"]), user_id=current_user.sub, details={},
        )
    except Exception:
        pass

    return result
