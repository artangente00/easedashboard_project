"""Microsoft OAuth2 endpoints — connect/disconnect Microsoft 365 accounts."""
from __future__ import annotations

import base64
import hashlib
import hmac
import json
import logging
import time

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/microsoft", tags=["microsoft"])

# OAuth state TTL — short enough that a stolen state token expires before
# it can be replayed; long enough to cover slow human-in-the-loop consent.
_STATE_TTL_SEC = 600


def _state_signing_key() -> bytes:
    """Derive a purpose-bound signing key from the existing app secret.

    Reusing CREDENTIAL_ENCRYPTION_KEY as the root avoids needing a new
    env var, but we domain-separate via a constant prefix so a
    compromise of one purpose's signature doesn't trivially translate
    to forging the other (HKDF-style isolation, simplified)."""
    from app.core.config import settings
    base = settings.CREDENTIAL_ENCRYPTION_KEY
    if not base:
        raise HTTPException(
            status_code=500,
            detail="Server config error: state-signing secret not configured",
        )
    return hashlib.sha256(b"oauth-state-signing-v1:" + base.encode()).digest()


def _sign_oauth_state(sub: str) -> str:
    """Sign an OAuth state value with the user's sub embedded.

    Format: urlsafe-base64(json_payload + "." + hex_hmac). The payload
    holds the principal's Cognito sub plus a unix timestamp so we can
    reject replays older than _STATE_TTL_SEC.

    Pre-fix behavior was `state = current_user.sub`, taken at face
    value in /callback-public — anyone who could phish a single MS
    auth code could submit it with an arbitrary sub in `state` and
    graft tokens across users (2026-05-06 audit, finding #2)."""
    payload = {"sub": sub, "ts": int(time.time())}
    payload_json = json.dumps(payload, separators=(",", ":"), sort_keys=True)
    sig = hmac.new(
        _state_signing_key(), payload_json.encode(), hashlib.sha256
    ).hexdigest()
    return base64.urlsafe_b64encode(f"{payload_json}.{sig}".encode()).decode()


def _verify_oauth_state(state: str) -> str:
    """Validate a signed OAuth state and return the embedded sub.

    Raises 401 on invalid signature or expired timestamp."""
    try:
        decoded = base64.urlsafe_b64decode(state.encode()).decode()
        payload_json, sig = decoded.rsplit(".", 1)
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid OAuth state")

    expected_sig = hmac.new(
        _state_signing_key(), payload_json.encode(), hashlib.sha256
    ).hexdigest()
    if not hmac.compare_digest(sig, expected_sig):
        logger.warning("OAuth state signature mismatch")
        raise HTTPException(status_code=401, detail="Invalid OAuth state signature")

    try:
        payload = json.loads(payload_json)
        sub = payload["sub"]
        ts = int(payload["ts"])
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid OAuth state payload")

    if int(time.time()) - ts > _STATE_TTL_SEC:
        raise HTTPException(status_code=401, detail="OAuth state expired")

    return sub


@router.get("/auth-url")
async def get_microsoft_auth_url(
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Get the Microsoft OAuth consent URL to redirect the user."""
    from app.core.config import settings
    if not settings.MICROSOFT_CLIENT_ID:
        logger.error("MICROSOFT_CLIENT_ID env var is not set")
        from fastapi.responses import JSONResponse
        return JSONResponse(
            {"detail": "Microsoft integration not configured. MICROSOFT_CLIENT_ID is missing."},
            status_code=500,
        )
    from app.services.microsoft_graph_service import get_auth_url
    try:
        signed_state = _sign_oauth_state(current_user.sub)
        url = get_auth_url(state=signed_state)
        return {"url": url}
    except HTTPException:
        raise
    except Exception as e:
        logger.error("Failed to generate Microsoft auth URL: %s", e)
        from fastapi.responses import JSONResponse
        return JSONResponse(
            {"detail": f"Failed to generate auth URL: {str(e)}"},
            status_code=500,
        )


class CallbackBody(BaseModel):
    code: str


class CallbackPublicBody(BaseModel):
    code: str
    state: str  # signed state (HMAC); decodes to {sub, ts}


@router.post("/callback-public")
async def microsoft_callback_public(
    body: CallbackPublicBody,
    db: AsyncSession = Depends(get_db),
):
    """Exchange OAuth authorization code for tokens (public — no JWT required).

    Called from the OAuth redirect popup which has no auth cookies. The
    `state` param is HMAC-signed in /auth-url and must verify here —
    pre-fix this route accepted any string as user_id, allowing token
    grafting between users.
    """
    from app.core.config import settings
    if not settings.CREDENTIAL_ENCRYPTION_KEY:
        logger.error("CREDENTIAL_ENCRYPTION_KEY env var is not set — cannot store Microsoft tokens")
        from fastapi.responses import JSONResponse
        return JSONResponse(
            {"detail": "Server config error: CREDENTIAL_ENCRYPTION_KEY is not set."},
            status_code=500,
        )

    # Verify the signed state and recover the authenticated user's sub.
    # _verify_oauth_state raises 401 on tampering / expiry.
    sub = _verify_oauth_state(body.state)

    from app.services.microsoft_graph_service import exchange_code
    try:
        result = await exchange_code(
            db,
            code=body.code,
            user_id=sub,
            tenant_id=sub,
        )
        return result
    except Exception as e:
        logger.error("Failed to exchange Microsoft OAuth code (public): %s", e)
        from fastapi.responses import JSONResponse
        return JSONResponse(
            {"detail": f"Token exchange failed: {str(e)}"},
            status_code=500,
        )


@router.post("/callback")
async def microsoft_callback(
    body: CallbackBody,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Exchange OAuth authorization code for tokens."""
    from app.core.config import settings
    if not settings.CREDENTIAL_ENCRYPTION_KEY:
        logger.error("CREDENTIAL_ENCRYPTION_KEY env var is not set — cannot store Microsoft tokens")
        from fastapi.responses import JSONResponse
        return JSONResponse(
            {"detail": "Server config error: CREDENTIAL_ENCRYPTION_KEY is not set."},
            status_code=500,
        )
    from app.services.microsoft_graph_service import exchange_code
    try:
        result = await exchange_code(
            db,
            code=body.code,
            user_id=current_user.sub,
            tenant_id=str(getattr(current_user, "tenant_id", "")) or current_user.sub,
        )
        return result
    except Exception as e:
        logger.error("Failed to exchange Microsoft OAuth code: %s", e)
        from fastapi.responses import JSONResponse
        return JSONResponse(
            {"detail": f"Token exchange failed: {str(e)}"},
            status_code=500,
        )


@router.get("/status")
async def microsoft_status(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Check if the current user has connected their Microsoft account."""
    from app.services.microsoft_graph_service import get_connection_status
    return await get_connection_status(db, current_user.sub)


@router.post("/disconnect")
async def microsoft_disconnect(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Remove stored Microsoft tokens for the current user."""
    from app.services import audit_service
    from app.services.microsoft_graph_service import disconnect
    result = await disconnect(db, current_user.sub)
    # F-206: any token revocation is a sensitive event — calendar/email
    # access goes away. Capture actor sub so we can correlate with
    # downstream "why did my Outlook integration stop working" tickets.
    await audit_service.log_activity(
        db,
        action="disconnect",
        entity_type="microsoft_oauth_tokens",
        entity_id=current_user.sub,
        user_id=current_user.sub,
        user_email=getattr(current_user, "email", None),
        details={},
    )
    await db.commit()
    return result
