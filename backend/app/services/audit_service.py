from __future__ import annotations

import json
import logging
from typing import Any, Optional
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

logger = logging.getLogger("ease.audit")


async def log_activity(
    db: AsyncSession,
    *,
    action: str,
    entity_type: str,
    entity_id: Optional[Any] = None,
    user_id: Optional[Any] = None,
    user_name: Optional[str] = None,
    user_email: Optional[str] = None,
    organization_id: Optional[Any] = None,
    client_id: Optional[Any] = None,
    client_name: Optional[str] = None,
    ip_address: Optional[str] = None,
    user_agent: Optional[str] = None,
    details: Optional[dict[str, Any]] = None,
) -> None:
    """Write an immutable audit log entry. Never raises — audit failures must not break business logic."""
    try:
        # Note: SQLAlchemy text() treats `::jsonb` as a second bind placeholder
        # starting with `:`. Use CAST(... AS jsonb) instead. (Same bug we hit
        # in invitation_service.record_delivery_event — PR #102.)
        await db.execute(
            text("""
                INSERT INTO audit_log_entries
                    (id, action, entity_type, entity_id, user_id, user_name, user_email,
                     organization_id, client_id, client_name, ip_address, user_agent, details, created_at)
                VALUES
                    (gen_random_uuid(), :action, :entity_type, :entity_id, :user_id, :user_name, :user_email,
                     :organization_id, :client_id, :client_name, :ip_address, :user_agent,
                     CAST(:details AS jsonb), now())
            """),
            {
                "action": action,
                "entity_type": entity_type,
                "entity_id": str(entity_id) if entity_id else None,
                "user_id": str(user_id) if user_id else None,
                "user_name": user_name,
                "user_email": user_email,
                "organization_id": str(organization_id) if organization_id else None,
                "client_id": str(client_id) if client_id else None,
                "client_name": client_name,
                "ip_address": ip_address,
                "user_agent": user_agent,
                "details": json.dumps(details, default=str) if details else None,
            },
        )
        logger.info("audit: %s %s %s by %s", action, entity_type, entity_id, user_id)
    except Exception as exc:  # pragma: no cover
        logger.error("audit log failed (non-fatal): %s", exc)
        try:
            await db.rollback()
        except Exception:
            pass
