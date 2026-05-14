"""Client Credentials API — CRUD for stored passwords / login credentials."""
from __future__ import annotations

import logging
import uuid
from typing import Optional

from cryptography.fernet import Fernet, InvalidToken
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db
from app.core.limiter import limiter
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_team
from app.services import audit_service

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/clients/{client_id}/credentials",
    tags=["credentials"],
)


# ── Encryption helpers ─────────────────────────────────────────────────


def _get_fernet() -> Fernet:
    key = settings.CREDENTIAL_ENCRYPTION_KEY
    if not key:
        raise HTTPException(
            status_code=500,
            detail="Credential encryption key not configured",
        )
    return Fernet(key.encode() if isinstance(key, str) else key)


def _encrypt(plaintext: str) -> str:
    return _get_fernet().encrypt(plaintext.encode()).decode()


def _decrypt(ciphertext: str) -> str:
    try:
        return _get_fernet().decrypt(ciphertext.encode()).decode()
    except (InvalidToken, Exception):
        return "••••••••"


# ── Schemas ────────────────────────────────────────────────────────────


class CredentialCreate(BaseModel):
    service: str
    platform: Optional[str] = None
    username: Optional[str] = None
    password: str
    url: Optional[str] = None
    notes: Optional[str] = None


class CredentialUpdate(BaseModel):
    service: Optional[str] = None
    platform: Optional[str] = None
    username: Optional[str] = None
    password: Optional[str] = None
    url: Optional[str] = None
    notes: Optional[str] = None


# ── Endpoints ──────────────────────────────────────────────────────────


@router.get("")
@limiter.limit("30/minute")
async def list_credentials(
    request: Request,
    client_id: str,
    reveal: bool = False,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """List all credentials for a client. Admin only.

    By default, returns metadata only (password=None). Pass `?reveal=true`
    to receive decrypted plaintext — that path is audit-logged so we have
    forensic evidence of every plaintext exposure (F-023).

    Rate-limited to 30/minute per IP. Tighter than the 100/minute global
    default — credential reveals are admin-gated + audit-logged (F-023
    from #216), but capping the per-IP throughput is meaningful defense-
    in-depth against a compromised admin token. Audit F-204 / 2026-05-06
    enterprise audit (#7).
    """
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to read credentials")

    result = await db.execute(
        text("""
            SELECT id, client_id, service, platform, username,
                   password_encrypted, url, notes,
                   created_at, updated_at
            FROM client_credentials
            WHERE client_id = :client_id
            ORDER BY service ASC, updated_at DESC
        """),
        {"client_id": client_id},
    )
    rows = result.mappings().all()

    if reveal:
        await audit_service.log_activity(
            db,
            action="reveal",
            entity_type="client_credentials",
            entity_id=None,
            user_id=current_user.sub,
            user_email=current_user.email,
            client_id=client_id,
            details={"count": len(rows)},
        )
        await db.commit()

    return [
        {
            "id": row["id"],
            "service": row["service"],
            "platform": row["platform"],
            "username": row["username"],
            "password": _decrypt(row["password_encrypted"]) if (reveal and row["password_encrypted"]) else None,
            "url": row["url"],
            "notes": row["notes"],
            "lastUpdated": row["updated_at"].isoformat() if row["updated_at"] else None,
        }
        for row in rows
    ]


@router.post("", status_code=201)
async def create_credential(
    client_id: str,
    body: CredentialCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Create a new credential with encrypted password."""
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to create credentials")
    try:
        cred_id = str(uuid.uuid4())
        encrypted_pw = _encrypt(body.password)

        result = await db.execute(
            text("""
                INSERT INTO client_credentials
                    (id, client_id, service, platform, username,
                     password_encrypted, url, notes, created_at, updated_at)
                VALUES
                    (:id, :client_id, :service, :platform, :username,
                     :password_encrypted, :url, :notes, NOW(), NOW())
                RETURNING id, service, platform, username, url, notes, updated_at
            """),
            {
                "id": cred_id,
                "client_id": client_id,
                "service": body.service,
                "platform": body.platform,
                "username": body.username,
                "password_encrypted": encrypted_pw,
                "url": body.url,
                "notes": body.notes,
            },
        )
        row = result.mappings().first()
        await db.commit()

        return {
            "id": row["id"],
            "service": row["service"],
            "platform": row["platform"],
            "username": row["username"],
            "password": body.password,
            "url": row["url"],
            "notes": row["notes"],
            "lastUpdated": row["updated_at"].isoformat() if row["updated_at"] else None,
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("Failed to create credential for client %s: %s", client_id, e)
        raise HTTPException(status_code=500, detail=str(e))


@router.patch("/{credential_id}")
async def update_credential(
    client_id: str,
    credential_id: str,
    body: CredentialUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Update an existing credential."""
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to update credentials")
    try:
        updates = body.model_dump(exclude_unset=True)
        if not updates:
            raise HTTPException(status_code=400, detail="No fields to update")

        if "password" in updates:
            updates["password_encrypted"] = _encrypt(updates.pop("password"))

        set_parts = [f"{k} = :{k}" for k in updates]
        set_parts.append("updated_at = NOW()")

        result = await db.execute(
            text(f"""
                UPDATE client_credentials
                SET {', '.join(set_parts)}
                WHERE id = :credential_id AND client_id = :client_id
                RETURNING id, service, platform, username,
                          password_encrypted, url, notes, updated_at
            """),
            {**updates, "credential_id": credential_id, "client_id": client_id},
        )
        row = result.mappings().first()
        await db.commit()

        if not row:
            raise HTTPException(status_code=404, detail="Credential not found")

        return {
            "id": row["id"],
            "service": row["service"],
            "platform": row["platform"],
            "username": row["username"],
            "password": _decrypt(row["password_encrypted"]) if row["password_encrypted"] else None,
            "url": row["url"],
            "notes": row["notes"],
            "lastUpdated": row["updated_at"].isoformat() if row["updated_at"] else None,
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.exception("Failed to update credential %s: %s", credential_id, e)
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/{credential_id}", status_code=200)
async def delete_credential(
    client_id: str,
    credential_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Delete a credential (hard delete since it contains sensitive data)."""
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to delete credentials")
    result = await db.execute(
        text("""
            DELETE FROM client_credentials
            WHERE id = :credential_id AND client_id = :client_id
        """),
        {"credential_id": credential_id, "client_id": client_id},
    )
    await db.commit()

    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Credential not found")

    return {"success": True}
