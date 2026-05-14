"""Mailgun email service for compliance alerts and ticket emails."""

from __future__ import annotations

import json
import logging
from typing import Any

import httpx

logger = logging.getLogger(__name__)

# Single sending domain for all EASE mail. Earlier versions referenced a
# `mg.easecompliance.ai` subdomain that was never added to the Mailgun
# account, causing 401s on every send_single / send_bulk call while ticket
# mail (which used the outbound constant) kept working.
MAILGUN_DOMAIN = "mail.easecompliance.ai"
MAILGUN_API_BASE = f"https://api.mailgun.net/v3/{MAILGUN_DOMAIN}"

# Kept as an alias for ticket code that still references it explicitly.
MAILGUN_OUTBOUND_DOMAIN = MAILGUN_DOMAIN
MAILGUN_OUTBOUND_URL = f"https://api.mailgun.net/v3/{MAILGUN_OUTBOUND_DOMAIN}/messages"


async def get_mailgun_key() -> str:
    """Read the Mailgun API key from AWS Secrets Manager."""
    try:
        import boto3

        client = boto3.client("secretsmanager", region_name="us-east-1")
        response = client.get_secret_value(SecretId="ease-dashboard/mailgun")
        secret = response.get("SecretString", "")
        if not secret:
            raise RuntimeError("Mailgun API key is empty in Secrets Manager")
        # Handle JSON-wrapped secrets
        try:
            parsed = json.loads(secret)
            return parsed.get("api_key", parsed.get("MAILGUN_API_KEY", secret))
        except (json.JSONDecodeError, TypeError):
            return secret
    except Exception as exc:
        logger.error("Failed to retrieve Mailgun key from Secrets Manager: %s", exc)
        raise RuntimeError(
            "Mailgun not configured — cannot retrieve API key from AWS Secrets Manager"
        ) from exc


async def send_bulk(
    from_address: str,
    subject: str,
    body_template: str,
    recipients: list[dict[str, Any]],
    cc: list[str] | None = None,
    attachments: list[Any] | None = None,
) -> dict[str, Any]:
    """Send bulk email via Mailgun with recipient-variables for personalisation."""
    api_key = await get_mailgun_key()

    to_addresses = [r["email"] for r in recipients]
    recipient_variables: dict[str, dict[str, str]] = {}
    for r in recipients:
        variables = r.get("variables", {})
        variables.setdefault("name", r.get("name", ""))
        recipient_variables[r["email"]] = variables

    data: dict[str, Any] = {
        "from": from_address,
        "to": to_addresses,
        "subject": subject,
        "html": body_template,
        "recipient-variables": json.dumps(recipient_variables),
    }
    if cc:
        data["cc"] = cc

    async with httpx.AsyncClient(timeout=60) as client:
        response = await client.post(
            f"{MAILGUN_API_BASE}/messages",
            auth=("api", api_key),
            data=data,
        )
        response.raise_for_status()
        return response.json()


async def send_single(
    from_address: str,
    to_email: str,
    subject: str,
    body: str,
    variables: dict[str, str] | None = None,
) -> dict[str, Any]:
    """Send a single email via Mailgun.

    `variables` are attached as Mailgun custom variables (``v:name=value``).
    They travel with the message through every event webhook (delivered,
    permanent_fail, complained, etc.) — use this to tag a send with the
    DB row it relates to (e.g. ``{"invitation_id": "<uuid>"}``).
    """
    api_key = await get_mailgun_key()

    data: dict[str, Any] = {
        "from": from_address,
        "to": [to_email],
        "subject": subject,
        "html": body,
    }
    if variables:
        for k, v in variables.items():
            data[f"v:{k}"] = str(v)

    async with httpx.AsyncClient(timeout=30) as client:
        response = await client.post(
            f"{MAILGUN_API_BASE}/messages",
            auth=("api", api_key),
            data=data,
        )
        response.raise_for_status()
        return response.json()


async def get_webhook_signing_key() -> str:
    """Read the Mailgun webhook signing key from AWS Secrets Manager.

    Webhook payloads include an HMAC signature computed with this key so
    receivers can verify the request came from Mailgun and wasn't forged.
    """
    try:
        import boto3

        client = boto3.client("secretsmanager", region_name="us-east-1")
        response = client.get_secret_value(SecretId="ease-dashboard/mailgun")
        secret = response.get("SecretString", "")
        if not secret:
            raise RuntimeError("Mailgun secret empty")
        try:
            parsed = json.loads(secret)
            return parsed.get("webhook_signing_key", "")
        except (json.JSONDecodeError, TypeError):
            return ""
    except Exception as exc:
        logger.error("Failed to retrieve Mailgun webhook key: %s", exc)
        raise RuntimeError("Mailgun webhook signing key unavailable") from exc


async def send_ticket_email(
    *,
    from_address: str,
    to_email: str,
    to_name: str | None = None,
    subject: str,
    body_text: str,
    body_html: str | None = None,
    message_id: str | None = None,
    in_reply_to: str | None = None,
    references: str | None = None,
    cc: list[str] | None = None,
    reply_to: str | None = None,
) -> dict[str, Any]:
    """Send a ticket email via Mailgun with full threading header support.

    Uses the outbound domain (mail.easecompliance.ai) for ticket correspondence.
    """
    api_key = await get_mailgun_key()

    to_formatted = f"{to_name} <{to_email}>" if to_name else to_email

    data: dict[str, Any] = {
        "from": from_address,
        "to": to_formatted,
        "subject": subject,
        "text": body_text,
    }

    if body_html:
        data["html"] = body_html
    if message_id:
        data["h:Message-Id"] = message_id
    if in_reply_to:
        data["h:In-Reply-To"] = in_reply_to
    if references:
        data["h:References"] = references
    if cc:
        data["cc"] = ", ".join(cc)
    if reply_to:
        data["h:Reply-To"] = reply_to

    async with httpx.AsyncClient(timeout=15) as client:
        response = await client.post(
            MAILGUN_OUTBOUND_URL,
            auth=("api", api_key),
            data=data,
        )
        response.raise_for_status()
        result = response.json()

    logger.info("Ticket email sent to %s, subject=%s", to_email, subject)
    return result
