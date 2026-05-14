"""Tenant context dependency — sets PostgreSQL session variables for RLS.

Import ``set_tenant_context`` (or the role-aware variants) in every endpoint
that touches RLS-protected tables instead of the plain ``get_current_user``.
"""
from __future__ import annotations

from fastapi import Depends, HTTPException, Request, status
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser, get_current_user
from app.core.security import require_team_member as _security_require_team_member


def _is_postgres(db: AsyncSession) -> bool:
    """RLS session-vars (set_config) are Postgres-only. Tests run on SQLite —
    skip the calls there. Production and CI both run Postgres."""
    return db.bind.dialect.name in ("postgresql", "postgres")


async def set_tenant_context(
    request: Request,
    current_user: CurrentUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
) -> CurrentUser:
    """Set PostgreSQL session variables for RLS before any query executes.

    Canonical tenant resolution (Item 7):
    - EASE team members: is_ease_team=true, RLS grants full access
    - Client users: client_id from JWT custom:organization_id claim
    - current_tenant_ids set from x-client-ids header (set by Next.js middleware
      from the tenant.ts helper) OR falls back to organization_id claim directly
    """
    is_team = 'true' if current_user.is_team_member else 'false'

    # For client portal users, client_id comes from JWT custom:organization_id
    # For EASE team members acting on behalf of a client, it comes from x-client-ids header
    client_id = current_user.organization_id or ''
    tenant_ids = request.headers.get('x-client-ids', '') or client_id

    # Client portal role flags
    is_client_portal = 'true' if (current_user.is_client_admin or current_user.is_client_viewer) else 'false'
    is_client_admin  = 'true' if current_user.is_client_admin else 'false'

    if _is_postgres(db):
        await db.execute(text(
            "SELECT set_config('app.is_ease_team', :flag, true), "
            "set_config('app.current_user_sub', :sub, true), "
            "set_config('app.current_client_id', :client_id, true), "
            "set_config('app.current_tenant_ids', :tenant_ids, true), "
            "set_config('app.is_client_portal', :is_client_portal, true), "
            "set_config('app.is_client_admin', :is_client_admin, true)"
        ), {
            'flag': is_team,
            'sub': current_user.sub,
            'client_id': client_id,
            'tenant_ids': tenant_ids,
            'is_client_portal': is_client_portal,
            'is_client_admin': is_client_admin,
        })

    return current_user


# ── Role-checking variants that also set tenant context ─────────────


def _require_role_with_tenant(role_check: str):
    async def _checker(
        current_user: CurrentUser = Depends(set_tenant_context),
    ) -> CurrentUser:
        if not getattr(current_user, role_check, False):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions",
            )
        return current_user

    return _checker


require_team_member = _require_role_with_tenant("is_team_member")
require_admin = _require_role_with_tenant("is_admin")


async def set_tenant_context_team(
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> CurrentUser:
    """Team-member variant of set_tenant_context_internal.

    Goes through the same DEMO_MODE / service-key bypass as `_internal`
    (so internal tooling and tests work uniformly), then enforces the
    is_team_member role.
    """
    current_user = await set_tenant_context_internal(request=request, db=db)
    if not current_user.is_team_member:
        raise HTTPException(
            status_code=403,
            detail="Insufficient permissions: team_member role required",
        )
    return current_user



# ── Demo/internal bypass ─────────────────────────────────────────────────────

import os as _os

class _DemoUser:
    # sub must be a valid UUID — dozens of callsites do `UUID(current_user.sub)`
    # (mostly for audit_service.log_activity). The previous literal string
    # "demo-ease-team" crashed every one of those paths with ValueError. This
    # fixed nil-ish UUID is reserved for the service-key bypass caller and is
    # JIT-provisioned into public_users with email demo@easeca.com on first use.
    sub = "00000000-0000-4000-8000-000000000001"
    email = "demo@easeca.com"
    is_team_member = True
    is_ease_team = True
    is_admin = True
    is_super_admin = True
    is_client_admin = False
    is_client_viewer = False
    organization_id = ""
    organization_uuid = None
    groups = ["super_admin"]


async def set_tenant_context_internal(
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> CurrentUser:
    """Resolve the authenticated principal. JWT wins over service-key bypass.

    Priority order:
      1. Cognito JWT (Authorization: Bearer ...) — real user identity, proper
         RLS via set_tenant_context, proper audit attribution. Always wins
         when present.
      2. Service-key bypass (X-Service-Key header) — trusted service-to-service
         calls with no JWT (migrations, webhooks, internal tooling). Returns
         _DemoUser as a max-privileged synthetic principal.
      3. DEMO_MODE — local dev only (P0-guarded out of ECS production).
      4. Otherwise 401.

    Historically this was inverted (service-key wins when both present), which
    worked for EASE-only staff but would leak cross-tenant data to client-portal
    users. Inverted 2026-04-23 as part of client-portal launch prep — real
    users now always get their real identity even when the Next.js proxy
    also happens to send the service key.
    """
    auth_header = request.headers.get("authorization", "")

    # ── (1) Real user JWT always wins ────────────────────────────────
    if auth_header.startswith("Bearer "):
        from fastapi.security import HTTPAuthorizationCredentials
        from app.core.security import get_current_user as _get_current_user
        creds = HTTPAuthorizationCredentials(
            scheme="Bearer", credentials=auth_header[7:]
        )
        user = await _get_current_user(credentials=creds)
        return await set_tenant_context(request=request, current_user=user, db=db)

    # ── (2/3) No JWT — check bypass paths ────────────────────────────
    demo_mode = (
        _os.environ.get("DEMO_MODE", "false").lower() == "true"
        and _os.environ.get("APP_ENV", "production") != "production"
    )

    # P0 SAFETY: DEMO_MODE must never run in ECS production. AWS_EXECUTION_ENV
    # is set automatically by every ECS task container.
    if demo_mode and _os.environ.get("AWS_EXECUTION_ENV"):
        import logging as _logging
        _logging.getLogger(__name__).critical(
            "DEMO_MODE=true detected in ECS environment. "
            "P0 misconfiguration — auth bypass refused. "
            "Remove DEMO_MODE from the ECS task definition immediately."
        )
        raise HTTPException(
            status_code=500,
            detail="Server misconfiguration: DEMO_MODE cannot be enabled in production.",
        )

    from app.core.secrets import get_secret
    service_key = get_secret(
        "ease-dashboard/service-key", "key", env_var="INTERNAL_SERVICE_KEY"
    )
    req_service_key = request.headers.get("x-service-key", "")

    bypass = demo_mode or (service_key and req_service_key == service_key)
    if bypass:
        if _is_postgres(db):
            await db.execute(text(
                "SELECT set_config('app.is_ease_team', 'true', true), "
                "set_config('app.current_user_sub', :sub, true), "
                "set_config('app.current_client_id', '', true)"
            ), {"sub": _DemoUser.sub})
        return _DemoUser()  # type: ignore

    raise HTTPException(status_code=401, detail="Not authenticated")
