"""Deep health check — exercises every external dependency the app needs.

Purpose
-------
/healthz is a liveness probe (returns 200 as soon as the process is up).
/healthz/deep is a deploy-gate: it performs one real operation against each
dependency, and fails loudly if any IAM, secret, or schema drift has occurred
since the last successful deploy.

Called from GitHub Actions deploy.yml after service rollout completes.
A 503 from this endpoint fails the deploy step.

Checks (see CHECKS below). Each check returns
    {name, ok, latency_ms, detail}
so you can see exactly what's broken without reading backend logs.

Safety
------
- Unauthenticated so CI can hit it without a JWT. Response contains no PII.
- Cognito check uses a stable sentinel email in a throwaway prefix
  (preflight-sentinel+<uuid>@example.invalid). Leaves no persistent data.
- Mailgun check uses the domains-list API (read-only). Does not send mail.
- DB check runs SELECT 1 + a pg_policies query; no writes.
"""
from __future__ import annotations

import asyncio
import logging
import os
import time
import uuid
from typing import Any, Awaitable, Callable

import boto3
import httpx
from botocore.exceptions import ClientError
from fastapi import APIRouter, Response
from sqlalchemy import text

from app.core.config import settings
from app.core.database import async_session_factory
from app.services.mailgun_service import MAILGUN_DOMAIN, get_mailgun_key

logger = logging.getLogger(__name__)

router = APIRouter(tags=["health"])


REQUIRED_ENV_VARS = [
    "APP_BASE_URL",
    "COGNITO_USER_POOL_ID",
    "COGNITO_APP_CLIENT_ID",
    "DATABASE_URL",
    "S3_BUCKET",
]

# Expected RLS policies on the invitations table (from migration 102).
EXPECTED_INVITATIONS_POLICIES = {
    "ease_team_all_invitations",
    "invitations_token_select",
    "invitations_token_update",
}


async def _timed(fn: Callable[[], Awaitable[dict[str, Any]]]) -> dict[str, Any]:
    """Wrap a check, measure latency, catch all exceptions."""
    started = time.perf_counter()
    try:
        result = await fn()
        ok = bool(result.pop("ok", True))
        detail = result.pop("detail", None)
        return {
            "ok": ok,
            "latency_ms": int((time.perf_counter() - started) * 1000),
            "detail": detail,
            **result,
        }
    except Exception as exc:
        logger.exception("preflight check crashed")
        return {
            "ok": False,
            "latency_ms": int((time.perf_counter() - started) * 1000),
            "detail": f"crash: {type(exc).__name__}: {exc}",
        }


# ──────────────────────────────────────────────────────────────────────────
# Individual checks
# ──────────────────────────────────────────────────────────────────────────


async def check_env() -> dict[str, Any]:
    missing = [v for v in REQUIRED_ENV_VARS if not os.environ.get(v)]
    if missing:
        return {"ok": False, "detail": f"missing: {', '.join(missing)}"}
    return {"ok": True, "detail": f"{len(REQUIRED_ENV_VARS)} vars set"}


async def check_db_ping() -> dict[str, Any]:
    async with async_session_factory() as session:
        await session.execute(text("SELECT 1"))
    return {"ok": True}


async def check_invitations_rls() -> dict[str, Any]:
    async with async_session_factory() as session:
        rows = await session.execute(
            text(
                "SELECT policyname FROM pg_policies "
                "WHERE schemaname='public' AND tablename='invitations'"
            )
        )
        found = {r[0] for r in rows.fetchall()}
        rls_row = await session.execute(
            text(
                "SELECT relrowsecurity, relforcerowsecurity FROM pg_class "
                "WHERE relname='invitations'"
            )
        )
        rls_enabled, rls_forced = rls_row.fetchone() or (False, False)

    missing = EXPECTED_INVITATIONS_POLICIES - found
    if missing:
        return {"ok": False, "detail": f"policies missing: {sorted(missing)}"}
    if not (rls_enabled and rls_forced):
        return {
            "ok": False,
            "detail": f"RLS not forced (enabled={rls_enabled}, forced={rls_forced})",
        }
    return {"ok": True, "detail": f"{len(found)} policies, RLS forced"}


async def check_cognito_write() -> dict[str, Any]:
    """Prove AdminCreateUser + AdminDeleteUser IAM by cycling a sentinel user.

    Uses a fresh UUID each run so there's no orphan if a prior check crashed
    between create and delete — the next run just creates a new sentinel.
    """
    pool_id = settings.COGNITO_USER_POOL_ID
    if not pool_id:
        return {"ok": False, "detail": "COGNITO_USER_POOL_ID not set"}

    # Uses a real TLD so Cognito's email-format validator accepts it, but a
    # local-part no human would ever use. MessageAction=SUPPRESS stops any
    # welcome mail from actually being sent, and we delete the user in the
    # same call chain — so no mail is ever attempted.
    sentinel = f"preflight-sentinel-{uuid.uuid4().hex[:12]}@easecompliance.ai"
    cognito = boto3.client("cognito-idp", region_name=settings.COGNITO_REGION)

    def _run():
        cognito.admin_create_user(
            UserPoolId=pool_id,
            Username=sentinel,
            MessageAction="SUPPRESS",
            UserAttributes=[
                {"Name": "email", "Value": sentinel},
                {"Name": "email_verified", "Value": "false"},
            ],
        )
        cognito.admin_delete_user(UserPoolId=pool_id, Username=sentinel)

    try:
        # boto3 is sync — run in thread pool so we don't block the event loop.
        await asyncio.to_thread(_run)
    except ClientError as exc:
        code = exc.response.get("Error", {}).get("Code", "Unknown")
        msg = exc.response.get("Error", {}).get("Message", "")
        # Try cleanup on failure (best-effort; may be no-op if create failed).
        try:
            cognito.admin_delete_user(UserPoolId=pool_id, Username=sentinel)
        except ClientError:
            pass
        return {"ok": False, "detail": f"{code}: {msg[:120]}"}
    return {"ok": True, "detail": "create+delete cycle passed"}


async def check_secrets_manager() -> dict[str, Any]:
    """Prove secretsmanager:GetSecretValue on the Mailgun secret + valid format."""
    try:
        key = await get_mailgun_key()
    except Exception as exc:
        return {"ok": False, "detail": f"fetch: {type(exc).__name__}: {str(exc)[:80]}"}
    if not key or len(key) < 20:
        return {"ok": False, "detail": "key empty or too short"}
    return {"ok": True, "detail": f"key len={len(key)}"}


async def check_mailgun_auth() -> dict[str, Any]:
    """Prove the Mailgun API key works for our configured sending domain."""
    try:
        key = await get_mailgun_key()
    except Exception as exc:
        return {"ok": False, "detail": f"secret fetch: {type(exc).__name__}"}

    url = f"https://api.mailgun.net/v3/domains/{MAILGUN_DOMAIN}"
    async with httpx.AsyncClient(timeout=10) as client:
        resp = await client.get(url, auth=("api", key))

    if resp.status_code == 200:
        return {"ok": True, "detail": f"domain {MAILGUN_DOMAIN} reachable"}
    if resp.status_code == 401:
        return {"ok": False, "detail": f"401 — key invalid for {MAILGUN_DOMAIN}"}
    if resp.status_code == 404:
        return {"ok": False, "detail": f"404 — {MAILGUN_DOMAIN} not in account"}
    return {"ok": False, "detail": f"HTTP {resp.status_code}"}


async def check_s3_bucket() -> dict[str, Any]:
    """Prove HeadBucket IAM on the documents bucket."""
    bucket = settings.S3_BUCKET
    s3 = boto3.client("s3", region_name=settings.S3_REGION)
    try:
        await asyncio.to_thread(s3.head_bucket, Bucket=bucket)
    except ClientError as exc:
        code = exc.response.get("Error", {}).get("Code", "Unknown")
        return {"ok": False, "detail": f"{code} on {bucket}"}
    return {"ok": True, "detail": bucket}


CHECKS: list[tuple[str, Callable[[], Awaitable[dict[str, Any]]]]] = [
    ("env.required", check_env),
    ("db.ping", check_db_ping),
    ("db.rls.invitations", check_invitations_rls),
    ("cognito.write", check_cognito_write),
    ("secrets.mailgun", check_secrets_manager),
    ("mailgun.auth", check_mailgun_auth),
    ("s3.head_bucket", check_s3_bucket),
]


# ──────────────────────────────────────────────────────────────────────────
# Endpoint
# ──────────────────────────────────────────────────────────────────────────


@router.get("/healthz/deep")
async def deep_health_check(response: Response):
    """Deep health check — runs every preflight probe in parallel.

    Returns 200 if all checks pass, 503 if any fails.
    Response always contains the full check list so operators can see exactly
    what's broken.
    """
    results = await asyncio.gather(
        *(_timed(fn) for _, fn in CHECKS),
        return_exceptions=False,
    )
    checks = [{"name": name, **r} for (name, _), r in zip(CHECKS, results)]
    all_ok = all(c["ok"] for c in checks)

    response.status_code = 200 if all_ok else 503
    return {
        "status": "ok" if all_ok else "fail",
        "checks": checks,
    }
