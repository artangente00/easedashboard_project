"""Invitation service — token-based user invitations for EASE team onboarding.

Flow:
  1. Admin calls create_invitation() -> row in `invitations` with unique token
  2. Email sent via Mailgun with link to /accept-invitation?token=...
  3. Invitee hits the accept page, which calls accept_invitation(token, password)
  4. Cognito user + public_users row are created; invitation marked accepted

All mutations (create/accept/revoke/resend) are recorded in audit_log_entries.
"""
from __future__ import annotations

import logging
import os
import re
import secrets
from datetime import datetime, timedelta, timezone
from typing import Any, Optional

import boto3
from botocore.exceptions import ClientError
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.services import audit_service
from app.services.mailgun_service import send_single

logger = logging.getLogger(__name__)


INVITE_TTL_DAYS = 7
RESEND_COOLDOWN_SECONDS = 60  # Rate limit: can't resend more than once per minute
EASE_TEAM_ROLES = {"super_admin", "admin", "team_member"}
EASE_EMAIL_DOMAIN = "easeca.com"
INVITE_FROM_ADDRESS = "EASE Dashboard <noreply@mail.easecompliance.ai>"
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def generate_token() -> str:
    """URL-safe 32-byte random token (~43 chars)."""
    return secrets.token_urlsafe(32)


def app_base_url() -> str:
    """Base URL for the frontend accept-invitation link."""
    return os.environ.get("APP_BASE_URL", "https://easecompliance.ai")


def accept_url_for(token: str) -> str:
    return f"{app_base_url()}/accept-invitation?token={token}"


async def create_invitation(
    db: AsyncSession,
    *,
    email: str,
    role: str,
    invited_by_sub: str,
    invited_by_email: str,
    invited_by_name: str,
    client_id: Optional[str] = None,
    is_ease_team: bool = True,
    ttl_days: int = INVITE_TTL_DAYS,
) -> dict[str, Any]:
    """Create a pending invitation and send the email.

    Enforces:
      - role is valid for invitee type
      - email matches @easeca.com when inviting to an EASE team role
      - email is not already a user or has a pending invitation
    """
    email = email.strip().lower()

    if not EMAIL_RE.match(email):
        raise ValueError(f"Invalid email address: {email}")

    if is_ease_team and role not in EASE_TEAM_ROLES:
        raise ValueError(f"Invalid EASE team role: {role}")

    if is_ease_team and not email.endswith("@" + EASE_EMAIL_DOMAIN):
        raise ValueError(
            f"EASE team members must use an @{EASE_EMAIL_DOMAIN} email address"
        )

    existing_user = await db.execute(
        text("SELECT id FROM public_users WHERE lower(email) = :email"),
        {"email": email},
    )
    if existing_user.first():
        raise ValueError(f"A user with email {email} already exists")

    pending = await db.execute(
        text(
            "SELECT id FROM invitations "
            "WHERE lower(email) = :email AND status = 'pending' AND expires_at > now()"
        ),
        {"email": email},
    )
    if pending.first():
        raise ValueError(f"A pending invitation already exists for {email}")

    token = generate_token()
    expires_at = datetime.now(timezone.utc) + timedelta(days=ttl_days)

    row = await db.execute(
        text(
            "INSERT INTO invitations "
            "(token, email, role, client_id, is_ease_team, invited_by, "
            " status, expires_at, created_at, updated_at) "
            "VALUES (:token, :email, :role, :client_id, :is_ease_team, :invited_by, "
            " 'pending', :expires_at, now(), now()) "
            "RETURNING id, token, email, role, client_id, is_ease_team, "
            " invited_by, status, expires_at, created_at"
        ),
        {
            "token": token,
            "email": email,
            "role": role,
            "client_id": client_id,
            "is_ease_team": is_ease_team,
            "invited_by": invited_by_sub,
            "expires_at": expires_at,
        },
    )
    invitation = dict(row.fetchone()._mapping)
    await db.commit()

    await audit_service.log_activity(
        db,
        action="invitation.create",
        entity_type="invitations",
        entity_id=invitation["id"],
        user_id=invited_by_sub,
        user_email=invited_by_email,
        details={"email": email, "role": role, "is_ease_team": is_ease_team},
    )
    try:
        await db.commit()
    except Exception:
        pass

    email_sent = True
    try:
        await _send_invitation_email(
            to_email=email,
            token=token,
            role=role,
            inviter_name=invited_by_name or invited_by_email,
            expires_at=expires_at,
            invitation_id=str(invitation["id"]),
        )
    except Exception as exc:
        logger.exception("Failed to send invitation email to %s: %s", email, exc)
        email_sent = False

    for f in ("expires_at", "created_at"):
        if invitation.get(f) and hasattr(invitation[f], "isoformat"):
            invitation[f] = invitation[f].isoformat()
    invitation["accept_url"] = accept_url_for(token)
    invitation["email_sent"] = email_sent
    return invitation


async def _send_invitation_email(
    *,
    to_email: str,
    token: str,
    role: str,
    inviter_name: str,
    expires_at: datetime,
    invitation_id: str | None = None,
) -> None:
    """Send the invitation email via Mailgun.

    Tags the send with ``v:invitation_id`` so the Mailgun webhook receiver
    can look up which row to update when delivery events fire.
    """
    accept_url = accept_url_for(token)
    role_display = " ".join(w.capitalize() for w in role.split("_"))
    expires_str = expires_at.strftime("%B %d, %Y")

    subject = "You've been invited to EASE Dashboard"
    html = f"""<!DOCTYPE html>
<html>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; line-height: 1.6; color: #1f2937; max-width: 600px; margin: 0 auto; padding: 20px;">
  <div style="background: #035F9E; padding: 28px; text-align: center; border-radius: 10px 10px 0 0;">
    <h1 style="color: white; margin: 0; font-size: 26px;">You're invited to EASE Dashboard</h1>
  </div>
  <div style="background: #ffffff; padding: 28px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 10px 10px;">
    <p style="font-size: 16px; margin-bottom: 18px;">Hi,</p>
    <p style="font-size: 16px; margin-bottom: 18px;">
      <strong>{inviter_name}</strong> has invited you to join the
      <strong>EASE Dashboard</strong> as a <strong>{role_display}</strong>.
    </p>
    <p style="font-size: 16px; margin-bottom: 18px;">
      Click the button below to accept and set up your password.
    </p>
    <div style="text-align: center; margin: 28px 0;">
      <a href="{accept_url}" style="display: inline-block; background: #035F9E; color: white; padding: 12px 28px; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 16px;">
        Accept Invitation
      </a>
    </div>
    <p style="font-size: 13px; color: #6b7280;">
      Or copy and paste this link into your browser:<br>
      <a href="{accept_url}" style="color: #035F9E; word-break: break-all;">{accept_url}</a>
    </p>
    <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 12px 14px; margin: 20px 0; border-radius: 4px;">
      <p style="margin: 0; font-size: 13px; color: #92400e;">
        This invitation expires on <strong>{expires_str}</strong>. If it expires before you accept,
        ask your administrator to resend it.
      </p>
    </div>
    <p style="font-size: 13px; color: #6b7280; margin-top: 24px; border-top: 1px solid #e5e7eb; padding-top: 16px;">
      If you weren't expecting this invitation, you can safely ignore this email.
    </p>
  </div>
</body>
</html>"""
    await send_single(
        from_address=INVITE_FROM_ADDRESS,
        to_email=to_email,
        subject=subject,
        body=html,
        variables={"invitation_id": str(invitation_id)} if invitation_id else None,
    )


async def list_pending_invitations(db: AsyncSession) -> list[dict[str, Any]]:
    """Return all pending invitations with inviter name + client name."""
    rows = await db.execute(
        text(
            "SELECT i.id, i.token, i.email, i.role, i.client_id, i.is_ease_team, "
            " i.invited_by, i.status, i.expires_at, i.created_at, i.updated_at, "
            " i.delivery_status, i.delivery_detail, i.delivered_at, "
            " c.name AS client_name, "
            " NULLIF(TRIM(COALESCE(u.first_name,'') || ' ' || COALESCE(u.last_name,'')), '') "
            "   AS inviter_name, "
            " u.email AS inviter_email "
            "FROM invitations i "
            "LEFT JOIN clients c ON c.id = i.client_id "
            "LEFT JOIN public_users u ON u.cognito_sub = i.invited_by "
            "WHERE i.status = 'pending' "
            "ORDER BY i.expires_at < now() DESC, i.created_at DESC"
        )
    )
    items = []
    now = datetime.now(timezone.utc)
    for r in rows.mappings().all():
        item = dict(r)
        # Determine expired + resent flags before JSONifying datetimes.
        expires_at = item.get("expires_at")
        created_at = item.get("created_at")
        updated_at = item.get("updated_at")
        item["is_expired"] = bool(expires_at and expires_at < now)
        # "Resent" = updated_at materially after created_at (> 10s — first commit settles).
        if created_at and updated_at:
            item["was_resent"] = (updated_at - created_at).total_seconds() > 10
            item["resent_at"] = updated_at.isoformat() if item["was_resent"] else None
        else:
            item["was_resent"] = False
            item["resent_at"] = None

        for f in ("expires_at", "created_at", "updated_at", "delivered_at"):
            if item.get(f) and hasattr(item[f], "isoformat"):
                item[f] = item[f].isoformat()

        if item.get("client_name"):
            item["clients"] = {"name": item.pop("client_name")}
        else:
            item.pop("client_name", None)
        items.append(item)
    return items


async def _set_token_access(db: AsyncSession, token: str) -> None:
    """Scope the current DB session to exactly the invitation row matching `token`.

    RLS policies `invitations_token_select` / `invitations_token_update`
    check this session variable. Admin-authenticated requests set
    `app.is_ease_team='true'` via tenant middleware and don't need this.
    """
    await db.execute(
        text("SELECT set_config('app.invitation_token_access', :t, true)"),
        {"t": token},
    )


async def get_invitation_by_token(
    db: AsyncSession, token: str
) -> Optional[dict[str, Any]]:
    """Return the invitation matching `token` or None.

    Scopes the DB session via `app.invitation_token_access` so RLS only
    exposes the row whose token we already possess.
    """
    await _set_token_access(db, token)
    row = await db.execute(
        text(
            "SELECT id, token, email, role, client_id, is_ease_team, "
            " status, expires_at, updated_at, invited_by "
            "FROM invitations WHERE token = :token"
        ),
        {"token": token},
    )
    record = row.first()
    if not record:
        return None
    item = dict(record._mapping)
    for f in ("expires_at", "updated_at"):
        if item.get(f) and hasattr(item[f], "isoformat"):
            item[f] = item[f].isoformat()
    return item


async def revoke_invitation(
    db: AsyncSession,
    *,
    token: str,
    actor_sub: Optional[str] = None,
    actor_email: Optional[str] = None,
) -> bool:
    """Mark invitation as revoked. Returns True if a row was updated."""
    result = await db.execute(
        text(
            "UPDATE invitations SET status = 'revoked', updated_at = now() "
            "WHERE token = :token AND status = 'pending' "
            "RETURNING id, email, role"
        ),
        {"token": token},
    )
    row = result.first()
    await db.commit()
    if not row:
        return False

    await audit_service.log_activity(
        db,
        action="invitation.revoke",
        entity_type="invitations",
        entity_id=row._mapping["id"],
        user_id=actor_sub,
        user_email=actor_email,
        details={"email": row._mapping["email"], "role": row._mapping["role"]},
    )
    try:
        await db.commit()
    except Exception:
        pass
    return True


async def resend_invitation(
    db: AsyncSession,
    *,
    token: str,
    inviter_name: str,
    actor_sub: Optional[str] = None,
    actor_email: Optional[str] = None,
    ttl_days: int = INVITE_TTL_DAYS,
) -> dict[str, Any]:
    """Extend expiration + resend the email. Rate-limited to prevent double-sends."""
    invitation = await get_invitation_by_token(db, token)
    if not invitation:
        raise ValueError("Invitation not found")
    if invitation["status"] != "pending":
        raise ValueError(f"Cannot resend invitation with status: {invitation['status']}")

    # Rate limit: prevent resend within cooldown window.
    updated_at = invitation.get("updated_at")
    if updated_at:
        if isinstance(updated_at, str):
            updated_dt = datetime.fromisoformat(updated_at)
        else:
            updated_dt = updated_at
        age_seconds = (datetime.now(timezone.utc) - updated_dt).total_seconds()
        if 0 < age_seconds < RESEND_COOLDOWN_SECONDS:
            wait = int(RESEND_COOLDOWN_SECONDS - age_seconds)
            raise ValueError(
                f"Please wait {wait}s before resending this invitation again"
            )

    new_expires = datetime.now(timezone.utc) + timedelta(days=ttl_days)
    await db.execute(
        text(
            "UPDATE invitations SET expires_at = :exp, updated_at = now() "
            "WHERE token = :token"
        ),
        {"exp": new_expires, "token": token},
    )
    await db.commit()

    await audit_service.log_activity(
        db,
        action="invitation.resend",
        entity_type="invitations",
        entity_id=invitation["id"],
        user_id=actor_sub,
        user_email=actor_email,
        details={"email": invitation["email"], "role": invitation["role"]},
    )
    try:
        await db.commit()
    except Exception:
        pass

    await _send_invitation_email(
        to_email=invitation["email"],
        token=token,
        role=invitation["role"],
        inviter_name=inviter_name,
        expires_at=new_expires,
        invitation_id=str(invitation["id"]),
    )
    return {
        "token": token,
        "expires_at": new_expires.isoformat(),
        "accept_url": accept_url_for(token),
    }


# ──────────────────────────────────────────────────────────────────────────
# Mailgun webhook delivery-status tracking
# ──────────────────────────────────────────────────────────────────────────

# Mailgun event -> our delivery_status value.
# Anything not in this map is recorded in delivery_events but doesn't change
# the primary status (e.g. "accepted" happens before "delivered").
MAILGUN_EVENT_TO_STATUS = {
    "delivered": "delivered",
    "failed": "failed",           # covers permanent_fail in v3 payloads
    "permanent_fail": "failed",
    "complained": "complained",
    "rejected": "failed",
}


async def record_delivery_event(
    db: AsyncSession,
    *,
    invitation_id: str,
    event: str,
    detail: str | None = None,
    timestamp_iso: str | None = None,
    raw_event: dict[str, Any] | None = None,
) -> bool:
    """Record a Mailgun delivery event on an invitation. Returns True if the row
    was found and updated. Idempotent: the same event can fire twice safely.

    Updates delivery_status only for terminal events (delivered/failed/complained).
    Appends every event to the delivery_events JSONB array for full history.
    """
    import json as _json

    # RLS gate: set the access token so the UPDATE can write the row
    # (webhook handler doesn't have a JWT, so tenant middleware doesn't fire).
    # Looking up the invitation also needs this. We use invitation_id here, not
    # token — so we route through an EASE-team-flagged session briefly.
    await db.execute(
        text("SELECT set_config('app.is_ease_team', 'true', true)")
    )

    new_status = MAILGUN_EVENT_TO_STATUS.get(event)
    event_entry = {
        "event": event,
        "timestamp": timestamp_iso or datetime.now(timezone.utc).isoformat(),
        "detail": detail,
    }
    params: dict[str, Any] = {
        "id": invitation_id,
        "event_json": _json.dumps(event_entry),
    }

    # Note: Postgres `::jsonb` cast syntax conflicts with SQLAlchemy text()'s
    # :name placeholder parser — it treats `::jsonb` as a second bind starting
    # with ':'. Using the equivalent CAST() form keeps asyncpg happy.
    if new_status:
        # Terminal state — update status + detail, set delivered_at on success.
        delivered_clause = (
            ", delivered_at = COALESCE(delivered_at, now())"
            if new_status == "delivered"
            else ""
        )
        # Never downgrade: delivered should not be overwritten by a later
        # retry that reports failed. First terminal state sticks.
        sql = (
            "UPDATE invitations SET "
            " delivery_status = CASE WHEN delivery_status = 'pending' "
            "   THEN :new_status ELSE delivery_status END, "
            " delivery_detail = CASE WHEN delivery_status = 'pending' "
            "   THEN :detail ELSE delivery_detail END, "
            " delivery_events = delivery_events || CAST(:event_json AS jsonb), "
            " updated_at = now()"
            f"{delivered_clause} "
            "WHERE id = :id"
        )
        params["new_status"] = new_status
        params["detail"] = detail
    else:
        # Non-terminal informational event — just append.
        sql = (
            "UPDATE invitations SET "
            " delivery_events = delivery_events || CAST(:event_json AS jsonb), "
            " updated_at = now() "
            "WHERE id = :id"
        )

    result = await db.execute(text(sql), params)
    await db.commit()
    rows_affected = (result.rowcount or 0) > 0

    # Structured log lines for CloudWatch metric filters. The filter patterns
    # key off the literal 'invitation.delivery.*' prefix — don't rename
    # without updating the corresponding metric filter in AWS.
    if rows_affected and new_status:
        if new_status == "failed":
            logger.warning(
                "invitation.delivery.bounced id=%s detail=%s",
                invitation_id, detail,
            )
        elif new_status == "complained":
            logger.warning(
                "invitation.delivery.complained id=%s", invitation_id,
            )
        elif new_status == "delivered":
            logger.info(
                "invitation.delivery.delivered id=%s", invitation_id,
            )
    return rows_affected


async def accept_invitation(
    db: AsyncSession,
    *,
    token: str,
    password: str,
    first_name: str,
    last_name: str,
) -> dict[str, Any]:
    """Accept an invitation: create Cognito user + public_users row, mark accepted."""
    invitation = await get_invitation_by_token(db, token)
    if not invitation:
        raise ValueError("Invalid invitation token")
    if invitation["status"] != "pending":
        raise ValueError(f"Invitation is {invitation['status']}")

    expires_at = invitation["expires_at"]
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at < datetime.now(timezone.utc):
        raise ValueError("Invitation has expired — ask your administrator to resend")

    email = invitation["email"]
    role = invitation["role"]
    client_id = invitation.get("client_id")
    is_ease_team = bool(invitation.get("is_ease_team"))

    cognito = boto3.client("cognito-idp", region_name=settings.COGNITO_REGION)
    pool_id = settings.COGNITO_USER_POOL_ID

    user_attrs = [
        {"Name": "email", "Value": email},
        {"Name": "email_verified", "Value": "true"},
    ]
    if client_id:
        user_attrs.append({"Name": "custom:organization_id", "Value": str(client_id)})
        user_attrs.append({"Name": "custom:client_id", "Value": str(client_id)})

    try:
        create_resp = cognito.admin_create_user(
            UserPoolId=pool_id,
            Username=email,
            TemporaryPassword=password,
            UserAttributes=user_attrs,
            MessageAction="SUPPRESS",
        )
    except ClientError as e:
        code = e.response["Error"]["Code"]
        msg = e.response["Error"]["Message"]
        if code == "UsernameExistsException":
            raise ValueError("An account with this email already exists")
        if code in ("InvalidPasswordException", "InvalidParameterException"):
            raise ValueError(msg)
        raise ValueError(f"Failed to create account: {msg}")

    try:
        cognito.admin_set_user_password(
            UserPoolId=pool_id,
            Username=email,
            Password=password,
            Permanent=True,
        )
    except ClientError as e:
        logger.error("admin_set_user_password failed for %s: %s", email, e)

    try:
        cognito.admin_add_user_to_group(
            UserPoolId=pool_id, Username=email, GroupName=role
        )
    except ClientError as e:
        logger.warning("admin_add_user_to_group failed for %s/%s: %s", email, role, e)

    cognito_sub = None
    for attr in create_resp.get("User", {}).get("Attributes", []):
        if attr["Name"] == "sub":
            cognito_sub = attr["Value"]
            break

    username = email.split("@")[0]
    try:
        await db.execute(
            text(
                "INSERT INTO public_users "
                "(id, cognito_sub, username, email, first_name, last_name, role, "
                " client_id, is_ease_team, created_at, updated_at) "
                "VALUES (gen_random_uuid(), :cognito_sub, :username, :email, "
                " :first_name, :last_name, :role, "
                " :client_id, :is_ease_team, now(), now())"
            ),
            {
                "cognito_sub": cognito_sub,
                "username": username,
                "email": email,
                "first_name": first_name,
                "last_name": last_name,
                "role": role,
                "client_id": client_id,
                "is_ease_team": is_ease_team,
            },
        )
    except Exception as exc:
        try:
            cognito.admin_delete_user(UserPoolId=pool_id, Username=email)
        except ClientError:
            pass
        logger.exception("Failed to insert public_users row for %s", email)
        raise ValueError(f"Failed to create user profile: {exc}")

    # Re-assert RLS token scope in case the transaction boundary reset it.
    await _set_token_access(db, token)
    await db.execute(
        text(
            "UPDATE invitations SET status = 'accepted', accepted_at = now(), "
            " accepted_by = :sub, updated_at = now() "
            "WHERE token = :token"
        ),
        {"sub": cognito_sub or "", "token": token},
    )
    await db.commit()

    await audit_service.log_activity(
        db,
        action="invitation.accept",
        entity_type="invitations",
        entity_id=invitation["id"],
        user_id=cognito_sub,
        user_email=email,
        details={"role": role, "is_ease_team": is_ease_team},
    )
    try:
        await db.commit()
    except Exception:
        pass

    return {
        "email": email,
        "role": role,
        "is_ease_team": is_ease_team,
    }
