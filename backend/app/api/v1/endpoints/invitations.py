"""Invitation API endpoints — token-based user onboarding."""
from __future__ import annotations

import hashlib
import hmac
import logging
import time
from datetime import datetime, timezone
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import require_admin
from app.services import invitation_service
from app.services.mailgun_service import get_webhook_signing_key

logger = logging.getLogger(__name__)


RATE_LIMIT_MARKER = "Please wait"

# Webhook tolerates up to this much clock skew between Mailgun and us.
# Mailgun doesn't document their max skew; 10 min is generous.
WEBHOOK_TIMESTAMP_SKEW_SECONDS = 600


router = APIRouter(prefix="/invitations", tags=["invitations"])


class CreateInvitationRequest(BaseModel):
    email: EmailStr
    role: str
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    client_id: Optional[str] = None
    is_ease_team: Optional[bool] = None


class AcceptInvitationRequest(BaseModel):
    token: str
    # 12 chars matches the Cognito user pool policy (INFRA_SUMMARY.md §1).
    password: str = Field(..., min_length=12)
    first_name: str
    last_name: str


@router.post("", status_code=201)
async def create_invitation(
    body: CreateInvitationRequest,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_admin),
):
    """Create + email a new invitation. Requires admin or super_admin."""
    is_ease = (
        body.is_ease_team
        if body.is_ease_team is not None
        else body.role in invitation_service.EASE_TEAM_ROLES
    )
    inviter_name = current_user.email or current_user.sub
    try:
        return await invitation_service.create_invitation(
            db,
            email=body.email,
            role=body.role,
            client_id=body.client_id,
            is_ease_team=is_ease,
            invited_by_sub=current_user.sub,
            invited_by_email=current_user.email,
            invited_by_name=inviter_name,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("")
async def list_invitations(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_admin),
):
    """List all pending invitations. Requires admin or super_admin."""
    return await invitation_service.list_pending_invitations(db)


@router.delete("/{token}", status_code=204)
async def revoke_invitation(
    token: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_admin),
):
    """Revoke a pending invitation."""
    ok = await invitation_service.revoke_invitation(
        db,
        token=token,
        actor_sub=current_user.sub,
        actor_email=current_user.email,
    )
    if not ok:
        raise HTTPException(
            status_code=404, detail="Invitation not found or not pending"
        )


@router.post("/{token}/resend")
async def resend_invitation(
    token: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(require_admin),
):
    """Extend expiration + resend the invitation email. Rate-limited to 60s."""
    try:
        return await invitation_service.resend_invitation(
            db,
            token=token,
            inviter_name=current_user.email or current_user.sub,
            actor_sub=current_user.sub,
            actor_email=current_user.email,
        )
    except ValueError as e:
        msg = str(e)
        status_code = 429 if RATE_LIMIT_MARKER in msg else 400
        raise HTTPException(status_code=status_code, detail=msg)


# ── Public (unauthenticated) endpoints ────────────────────────────────────


@router.get("/token/{token}")
async def get_invitation_by_token(
    token: str,
    db: AsyncSession = Depends(get_db),
):
    """Public: validate a token and return invitation details for the accept page."""
    invitation = await invitation_service.get_invitation_by_token(db, token)
    if not invitation:
        raise HTTPException(status_code=404, detail="Invitation not found")

    expires_at = invitation["expires_at"]
    if isinstance(expires_at, str):
        expires_at_dt = datetime.fromisoformat(expires_at)
    else:
        expires_at_dt = expires_at
    expired = expires_at_dt < datetime.now(timezone.utc)

    return {
        "email": invitation["email"],
        "role": invitation["role"],
        "is_ease_team": invitation.get("is_ease_team", False),
        "status": invitation["status"],
        "expires_at": invitation["expires_at"],
        "expired": expired,
    }


@router.post("/accept")
async def accept_invitation(
    body: AcceptInvitationRequest,
    db: AsyncSession = Depends(get_db),
):
    """Public: accept an invitation with the chosen password."""
    try:
        return await invitation_service.accept_invitation(
            db,
            token=body.token,
            password=body.password,
            first_name=body.first_name,
            last_name=body.last_name,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


# ──────────────────────────────────────────────────────────────────────────
# Mailgun delivery webhook
# ──────────────────────────────────────────────────────────────────────────


def _verify_mailgun_signature(
    signing_key: str, token: str, timestamp: str, signature: str
) -> bool:
    """HMAC-SHA256 verification per Mailgun's webhook security spec.

    See https://documentation.mailgun.com/docs/mailgun/user-manual/tracking-messages/#securing-webhooks
    """
    if not signing_key or not token or not timestamp or not signature:
        return False
    try:
        ts_int = int(timestamp)
    except ValueError:
        return False
    if abs(time.time() - ts_int) > WEBHOOK_TIMESTAMP_SKEW_SECONDS:
        return False
    mac = hmac.new(
        signing_key.encode("utf-8"),
        msg=f"{timestamp}{token}".encode("utf-8"),
        digestmod=hashlib.sha256,
    )
    return hmac.compare_digest(mac.hexdigest(), signature)


@router.post("/webhooks/mailgun", status_code=200)
async def mailgun_delivery_webhook(
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    """Public webhook endpoint for Mailgun delivery events.

    Mailgun POSTs a signed JSON payload for each delivery event (delivered,
    failed, complained, etc.). We verify the HMAC signature, extract the
    invitation_id from the user-variables the send embedded, and update the
    invitation row's delivery_status.

    Returns 200 on success OR on ignored events (so Mailgun doesn't retry
    forever). Returns 401 on signature mismatch, 400 on malformed payload.
    """
    try:
        payload: dict[str, Any] = await request.json()
    except Exception:
        raise HTTPException(status_code=400, detail="malformed JSON")

    signature_obj = payload.get("signature", {}) or {}
    token = signature_obj.get("token", "")
    timestamp = signature_obj.get("timestamp", "")
    signature = signature_obj.get("signature", "")

    try:
        signing_key = await get_webhook_signing_key()
    except Exception:
        logger.exception("Unable to read Mailgun webhook signing key")
        # Return 500 so Mailgun retries — the signing key is always supposed
        # to be reachable; a transient Secrets Manager blip shouldn't cause
        # us to silently drop delivery events.
        raise HTTPException(status_code=500, detail="signing key unavailable")

    if not _verify_mailgun_signature(signing_key, token, timestamp, signature):
        logger.warning("Mailgun webhook signature verification failed")
        raise HTTPException(status_code=401, detail="invalid signature")

    event_data = payload.get("event-data", {}) or {}
    event_name = event_data.get("event", "")
    user_vars = event_data.get("user-variables", {}) or {}
    invitation_id = user_vars.get("invitation_id")

    if not invitation_id:
        # Not one of our invitation sends (could be tickets, alerts, etc.)
        # — acknowledge + ignore so Mailgun stops retrying.
        return {"status": "ignored", "reason": "no invitation_id in user-variables"}

    # Reason/detail varies by event type. Bounces expose a delivery-status;
    # complaints and deliveries don't carry a structured detail.
    delivery_status = event_data.get("delivery-status", {}) or {}
    detail_text = (
        delivery_status.get("description")
        or delivery_status.get("message")
        or event_data.get("reason")
    )

    # Mailgun timestamps are unix-seconds floats.
    ts_raw = event_data.get("timestamp")
    try:
        event_iso = datetime.fromtimestamp(float(ts_raw), tz=timezone.utc).isoformat() if ts_raw else None
    except (TypeError, ValueError):
        event_iso = None

    updated = await invitation_service.record_delivery_event(
        db,
        invitation_id=str(invitation_id),
        event=event_name,
        detail=detail_text,
        timestamp_iso=event_iso,
        raw_event=event_data,
    )
    if not updated:
        logger.info(
            "Mailgun webhook: invitation_id=%s not found (already deleted?)",
            invitation_id,
        )
    return {"status": "ok", "event": event_name, "invitation_updated": updated}
