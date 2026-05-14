"""Obligations API — Compliance Command Center core.

Obligations are proactive, recurring requirements tied to a license.
The gap between what an obligation EXPECTS and what the license shows
drives tasks, alerts, and the Health Score.
"""
from __future__ import annotations

import logging
import uuid as _uuid
from typing import Optional, List
from uuid import UUID

import boto3
from botocore.exceptions import ClientError
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import select, func, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal, set_tenant_context_team
from app.models.command_center import Obligation, ObligationFulfillment
from app.services import audit_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/obligations", tags=["obligations"])


# ── Pydantic Schemas ──────────────────────────────────────────────────────────

class ObligationOut(BaseModel):
    id: UUID
    client_id: UUID
    license_id: Optional[UUID]
    state: Optional[str]
    obligation_type: str
    obligation_name: str
    description: Optional[str]
    frequency: str
    due_date: Optional[str]
    cost: Optional[float]
    responsible_party: str
    evidence_required: bool
    compliance_status: str
    trigger_type: str
    source: str
    entity_type: Optional[str]
    notes: Optional[str]

    class Config:
        from_attributes = True


class ObligationCreate(BaseModel):
    client_id: UUID
    license_id: Optional[UUID] = None
    licensing_order_id: Optional[UUID] = None
    state: Optional[str] = None
    obligation_type: str
    obligation_name: str
    description: Optional[str] = None
    frequency: str = "Annual"
    due_date: Optional[str] = None
    due_date_rule: Optional[str] = None
    advance_warning_days: int = 30
    cost: Optional[float] = None
    responsible_party: str = "EASE"
    evidence_required: bool = False
    compliance_status: str = "Not Started"
    auto_generate_tasks: bool = True
    trigger_type: str = "Calendar"
    source: str = "Manual"
    entity_type: Optional[str] = None
    entity_id: Optional[UUID] = None
    notes: Optional[str] = None


class ObligationUpdate(BaseModel):
    compliance_status: Optional[str] = None
    due_date: Optional[str] = None
    notes: Optional[str] = None
    cost: Optional[float] = None
    responsible_party: Optional[str] = None
    evidence_required: Optional[bool] = None
    next_action_date: Optional[str] = None
    advance_warning_days: Optional[int] = None
    obligation_name: Optional[str] = None
    description: Optional[str] = None


class FulfillmentCreate(BaseModel):
    fulfillment_date: str
    notes: Optional[str] = None
    period: Optional[str] = None
    next_due_date: Optional[str] = None


class CompleteObligationBody(BaseModel):
    completed_by_id: Optional[str] = None
    completed_by_name: Optional[str] = None
    notes: Optional[str] = None
    next_due_date: Optional[str] = None


VALID_STATUSES = [
    "Not Started", "In Progress", "Under Review",
    "Compliant", "Non-Compliant", "Waived", "Deferred",
]


class StatusChangeBody(BaseModel):
    status: str
    changed_by_id: Optional[str] = None
    changed_by_name: Optional[str] = None
    reason: Optional[str] = None


class EvidencePresignedRequest(BaseModel):
    file_name: str
    content_type: str


# ── Endpoints ─────────────────────────────────────────────────────────────────

@router.get("/clients/{client_id}/obligations")
async def list_obligations(
    client_id: UUID,
    compliance_status: Optional[str] = Query(None),
    trigger_type: Optional[str] = Query(None),
    obligation_type: Optional[str] = Query(None),
    state: Optional[str] = Query(None),
    limit: int = Query(100, ge=1, le=500),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(set_tenant_context_internal),
):
    q = select(Obligation).where(
        Obligation.client_id == client_id,
        Obligation.deleted_at.is_(None),
    )
    if compliance_status:
        q = q.where(Obligation.compliance_status == compliance_status)
    if trigger_type:
        q = q.where(Obligation.trigger_type == trigger_type)
    if obligation_type:
        q = q.where(Obligation.obligation_type == obligation_type)
    if state:
        q = q.where(Obligation.state == state)

    total_q = select(func.count()).select_from(q.subquery())
    total = (await db.execute(total_q)).scalar_one()

    rows = (await db.execute(q.order_by(Obligation.due_date.asc().nullslast()).offset(offset).limit(limit))).scalars().all()

    return {
        "items": [_serialize(r) for r in rows],
        "total": total,
        "offset": offset,
        "limit": limit,
    }


@router.post("/clients/{client_id}/obligations", status_code=201)
async def create_obligation(
    client_id: UUID,
    body: ObligationCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to create obligations")
    obj = Obligation(**body.model_dump(exclude_unset=True))
    obj.client_id = client_id
    db.add(obj)
    await db.flush()
    await db.refresh(obj)
    try:
        await audit_service.log_activity(db, action="create", entity_type="obligations", entity_id=str(obj.id), user_id=None, details={})
    except Exception:
        pass
    return _serialize(obj)


@router.get("/{obligation_id}")
async def get_obligation(
    obligation_id: UUID,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(set_tenant_context_internal),
):
    obj = await db.get(Obligation, obligation_id)
    if not obj or obj.deleted_at:
        raise HTTPException(404, "Obligation not found")
    return _serialize(obj)


@router.patch("/{obligation_id}")
async def update_obligation(
    obligation_id: UUID,
    data: ObligationUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to update obligations")
    obj = await db.get(Obligation, obligation_id)
    if not obj or obj.deleted_at:
        raise HTTPException(404, "Obligation not found")
    from datetime import datetime, timezone
    updates = data.model_dump(exclude_unset=True)
    for k, v in updates.items():
        setattr(obj, k, v)
    obj.updated_at = datetime.now(timezone.utc)
    await db.flush()
    try:
        await audit_service.log_activity(db, action="update", entity_type="obligations", entity_id=str(obligation_id), user_id=None, details={})
    except Exception:
        pass
    return _serialize(obj)


@router.delete("/{obligation_id}", status_code=204)
async def delete_obligation(
    obligation_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to delete obligations")
    from datetime import datetime, timezone
    obj = await db.get(Obligation, obligation_id)
    if not obj:
        raise HTTPException(404, "Obligation not found")
    obj.deleted_at = datetime.now(timezone.utc)
    await db.flush()
    try:
        await audit_service.log_activity(db, action="delete", entity_type="obligations", entity_id=str(obligation_id), user_id=None, details={})
    except Exception:
        pass


@router.post("/{obligation_id}/fulfill", status_code=201)
async def fulfill_obligation(
    obligation_id: UUID,
    body: FulfillmentCreate,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(set_tenant_context_internal),
):
    """Record a fulfillment event for an obligation (audit trail)."""
    obj = await db.get(Obligation, obligation_id)
    if not obj or obj.deleted_at:
        raise HTTPException(404, "Obligation not found")

    from datetime import date
    previous_status = obj.compliance_status

    fulfillment = ObligationFulfillment(
        obligation_id=obligation_id,
        client_id=obj.client_id,
        fulfillment_date=date.fromisoformat(body.fulfillment_date),
        notes=body.notes,
        period=body.period,
        next_due_date=date.fromisoformat(body.next_due_date) if body.next_due_date else None,
    )
    db.add(fulfillment)

    obj.compliance_status = "Compliant"
    obj.last_fulfilled_date = fulfillment.fulfillment_date
    if body.next_due_date:
        obj.due_date = date.fromisoformat(body.next_due_date)

    await db.execute(text("""
        INSERT INTO obligation_status_history
            (obligation_id, client_id, previous_status, new_status, reason)
        VALUES
            (:obligation_id, :client_id, :previous_status, :new_status, :reason)
    """), {
        "obligation_id": str(obligation_id),
        "client_id": str(obj.client_id),
        "previous_status": previous_status,
        "new_status": "Compliant",
        "reason": body.notes or "Fulfilled",
    })

    await db.flush()
    try:
        await audit_service.log_activity(db, action="create", entity_type="obligation_fulfillments", entity_id=str(fulfillment.id), user_id=None, details={})
    except Exception:
        pass
    return {"id": str(fulfillment.id), "obligation_id": str(obligation_id), "status": "Compliant"}


@router.get("/{obligation_id}/fulfillments")
async def list_fulfillments(
    obligation_id: UUID,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(set_tenant_context_internal),
):
    rows = (await db.execute(
        select(ObligationFulfillment)
        .where(ObligationFulfillment.obligation_id == obligation_id)
        .order_by(ObligationFulfillment.fulfillment_date.desc())
    )).scalars().all()
    return [{"id": str(r.id), "fulfillment_date": str(r.fulfillment_date),
             "period": r.period, "notes": r.notes, "next_due_date": str(r.next_due_date) if r.next_due_date else None}
            for r in rows]


# ── Evidence (document uploads) ──────────────────────────────────────────────

class EvidenceCreate(BaseModel):
    file_name: str
    file_url: str
    file_size: Optional[int] = None
    mime_type: Optional[str] = None
    uploaded_by_id: Optional[str] = None
    uploaded_by_name: Optional[str] = None
    notes: Optional[str] = None


@router.get("/{obligation_id}/evidence")
async def list_evidence(
    obligation_id: UUID,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(set_tenant_context_internal),
):
    rows = await db.execute(text("""
        SELECT id, obligation_id, client_id, file_name, file_url,
               file_size, mime_type, uploaded_by_id, uploaded_by_name,
               notes, created_at
        FROM obligation_evidence
        WHERE obligation_id = :obligation_id AND deleted_at IS NULL
        ORDER BY created_at DESC
    """), {"obligation_id": str(obligation_id)})
    return [
        {
            "id": str(r["id"]),
            "obligation_id": str(r["obligation_id"]),
            "client_id": str(r["client_id"]),
            "fileName": r["file_name"],
            "fileUrl": r["file_url"],
            "fileSize": r["file_size"],
            "mimeType": r["mime_type"],
            "uploadedById": str(r["uploaded_by_id"]) if r["uploaded_by_id"] else None,
            "uploadedByName": r["uploaded_by_name"] or "Unknown",
            "createdAt": r["created_at"].isoformat() if r["created_at"] else None,
            "notes": r["notes"],
        }
        for r in rows.mappings()
    ]


@router.post("/{obligation_id}/evidence", status_code=201)
async def create_evidence(
    obligation_id: UUID,
    body: EvidenceCreate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to create obligation evidence")
    obj = await db.get(Obligation, obligation_id)
    if not obj or obj.deleted_at:
        raise HTTPException(404, "Obligation not found")

    result = await db.execute(text("""
        INSERT INTO obligation_evidence
            (obligation_id, client_id, file_name, file_url, file_size, mime_type,
             uploaded_by_id, uploaded_by_name, notes)
        VALUES
            (:obligation_id, :client_id, :file_name, :file_url, :file_size, :mime_type,
             :uploaded_by_id, :uploaded_by_name, :notes)
        RETURNING id, created_at
    """), {
        "obligation_id": str(obligation_id),
        "client_id": str(obj.client_id),
        "file_name": body.file_name,
        "file_url": body.file_url,
        "file_size": body.file_size,
        "mime_type": body.mime_type,
        "uploaded_by_id": body.uploaded_by_id,
        "uploaded_by_name": body.uploaded_by_name,
        "notes": body.notes,
    })
    row = result.mappings().one()
    await db.flush()
    return {
        "id": str(row["id"]),
        "obligation_id": str(obligation_id),
        "fileName": body.file_name,
        "fileUrl": body.file_url,
        "createdAt": row["created_at"].isoformat() if row["created_at"] else None,
    }


@router.delete("/{obligation_id}/evidence/{evidence_id}", status_code=204)
async def delete_evidence(
    obligation_id: UUID,
    evidence_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    if not current_user.is_admin:
        raise HTTPException(status_code=403, detail="Admin role required to delete evidence")
    from datetime import datetime, timezone
    result = await db.execute(text("""
        UPDATE obligation_evidence
        SET deleted_at = :now
        WHERE id = :evidence_id AND obligation_id = :obligation_id AND deleted_at IS NULL
    """), {
        "evidence_id": str(evidence_id),
        "obligation_id": str(obligation_id),
        "now": datetime.now(timezone.utc),
    })
    if result.rowcount == 0:
        raise HTTPException(404, "Evidence not found")
    await db.flush()


# ── Completion Workflow ──────────────────────────────────────────────────────

@router.post("/{obligation_id}/complete", status_code=200)
async def complete_obligation(
    obligation_id: UUID,
    body: CompleteObligationBody,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(set_tenant_context_internal),
):
    """Mark an obligation as complete with evidence validation."""
    obj = await db.get(Obligation, obligation_id)
    if not obj or obj.deleted_at:
        raise HTTPException(404, "Obligation not found")

    if obj.evidence_required:
        ev_count = await db.execute(text("""
            SELECT COUNT(*) FROM obligation_evidence
            WHERE obligation_id = :obligation_id AND deleted_at IS NULL
        """), {"obligation_id": str(obligation_id)})
        if ev_count.scalar_one() == 0:
            raise HTTPException(422, "Evidence document required before completing this obligation")

    from datetime import date, datetime, timezone
    previous_status = obj.compliance_status

    obj.compliance_status = "Compliant"
    obj.last_fulfilled_date = date.today()
    obj.updated_at = datetime.now(timezone.utc)
    if body.next_due_date:
        obj.due_date = date.fromisoformat(body.next_due_date)

    fulfillment = ObligationFulfillment(
        obligation_id=obligation_id,
        client_id=obj.client_id,
        fulfillment_date=date.today(),
        notes=body.notes,
        next_due_date=date.fromisoformat(body.next_due_date) if body.next_due_date else None,
    )
    db.add(fulfillment)

    await db.execute(text("""
        INSERT INTO obligation_status_history
            (obligation_id, client_id, previous_status, new_status,
             changed_by_id, changed_by_name, reason)
        VALUES
            (:obligation_id, :client_id, :previous_status, :new_status,
             :changed_by_id, :changed_by_name, :reason)
    """), {
        "obligation_id": str(obligation_id),
        "client_id": str(obj.client_id),
        "previous_status": previous_status,
        "new_status": "Compliant",
        "changed_by_id": body.completed_by_id,
        "changed_by_name": body.completed_by_name,
        "reason": body.notes or "Completed",
    })

    await db.flush()
    try:
        await audit_service.log_activity(db, action="complete", entity_type="obligations", entity_id=str(obligation_id), user_id=body.completed_by_id, details={"previous_status": previous_status})
    except Exception:
        pass
    return _serialize(obj)


@router.post("/{obligation_id}/status", status_code=200)
async def change_obligation_status(
    obligation_id: UUID,
    body: StatusChangeBody,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(set_tenant_context_internal),
):
    """Change obligation status with history tracking."""
    if body.status not in VALID_STATUSES:
        raise HTTPException(422, f"Invalid status. Must be one of: {', '.join(VALID_STATUSES)}")

    obj = await db.get(Obligation, obligation_id)
    if not obj or obj.deleted_at:
        raise HTTPException(404, "Obligation not found")

    from datetime import datetime, timezone
    previous_status = obj.compliance_status
    obj.compliance_status = body.status
    obj.updated_at = datetime.now(timezone.utc)

    await db.execute(text("""
        INSERT INTO obligation_status_history
            (obligation_id, client_id, previous_status, new_status,
             changed_by_id, changed_by_name, reason)
        VALUES
            (:obligation_id, :client_id, :previous_status, :new_status,
             :changed_by_id, :changed_by_name, :reason)
    """), {
        "obligation_id": str(obligation_id),
        "client_id": str(obj.client_id),
        "previous_status": previous_status,
        "new_status": body.status,
        "changed_by_id": body.changed_by_id,
        "changed_by_name": body.changed_by_name,
        "reason": body.reason,
    })

    await db.flush()
    try:
        await audit_service.log_activity(db, action="status_change", entity_type="obligations", entity_id=str(obligation_id), user_id=body.changed_by_id, details={"from": previous_status, "to": body.status})
    except Exception:
        pass
    return _serialize(obj)


@router.get("/{obligation_id}/history")
async def get_obligation_history(
    obligation_id: UUID,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(set_tenant_context_internal),
):
    """Get full timeline: status changes, fulfillments, and evidence uploads."""
    obj = await db.get(Obligation, obligation_id)
    if not obj or obj.deleted_at:
        raise HTTPException(404, "Obligation not found")

    status_rows = await db.execute(text("""
        SELECT id, previous_status, new_status, changed_by_id, changed_by_name,
               reason, created_at
        FROM obligation_status_history
        WHERE obligation_id = :obligation_id
        ORDER BY created_at DESC
    """), {"obligation_id": str(obligation_id)})
    status_events = [
        {
            "id": str(r["id"]),
            "event_type": "status_change",
            "previous_status": r["previous_status"],
            "new_status": r["new_status"],
            "changed_by_id": str(r["changed_by_id"]) if r["changed_by_id"] else None,
            "changed_by_name": r["changed_by_name"],
            "reason": r["reason"],
            "created_at": r["created_at"].isoformat() if r["created_at"] else None,
        }
        for r in status_rows.mappings()
    ]

    fulfillment_rows = (await db.execute(
        select(ObligationFulfillment)
        .where(ObligationFulfillment.obligation_id == obligation_id)
        .order_by(ObligationFulfillment.created_at.desc())
    )).scalars().all()
    fulfillment_events = [
        {
            "id": str(r.id),
            "event_type": "fulfillment",
            "fulfillment_date": str(r.fulfillment_date),
            "period": r.period,
            "notes": r.notes,
            "next_due_date": str(r.next_due_date) if r.next_due_date else None,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in fulfillment_rows
    ]

    evidence_rows = await db.execute(text("""
        SELECT id, file_name, uploaded_by_name, notes, created_at
        FROM obligation_evidence
        WHERE obligation_id = :obligation_id AND deleted_at IS NULL
        ORDER BY created_at DESC
    """), {"obligation_id": str(obligation_id)})
    evidence_events = [
        {
            "id": str(r["id"]),
            "event_type": "evidence_upload",
            "file_name": r["file_name"],
            "uploaded_by_name": r["uploaded_by_name"] or "Unknown",
            "notes": r["notes"],
            "created_at": r["created_at"].isoformat() if r["created_at"] else None,
        }
        for r in evidence_rows.mappings()
    ]

    timeline = status_events + fulfillment_events + evidence_events
    timeline.sort(key=lambda e: e.get("created_at") or "", reverse=True)

    return {
        "obligation_id": str(obligation_id),
        "timeline": timeline,
        "total": len(timeline),
    }


@router.get("/clients/{client_id}/obligations/summary")
async def get_obligations_summary(
    client_id: UUID,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(set_tenant_context_internal),
):
    """Completion stats for a client's obligations."""
    from datetime import date

    rows = await db.execute(text("""
        SELECT
            COUNT(*) AS total,
            COUNT(*) FILTER (WHERE compliance_status = 'Compliant') AS compliant_count,
            COUNT(*) FILTER (WHERE compliance_status = 'In Progress') AS in_progress_count,
            COUNT(*) FILTER (WHERE compliance_status = 'Not Started') AS not_started_count,
            COUNT(*) FILTER (WHERE compliance_status = 'Under Review') AS under_review_count,
            COUNT(*) FILTER (WHERE compliance_status = 'Non-Compliant') AS non_compliant_count,
            COUNT(*) FILTER (WHERE compliance_status = 'Waived') AS waived_count,
            COUNT(*) FILTER (WHERE compliance_status = 'Deferred') AS deferred_count,
            COUNT(*) FILTER (WHERE due_date < :today AND compliance_status != 'Compliant') AS overdue_count
        FROM obligations
        WHERE client_id = :client_id AND deleted_at IS NULL
    """), {"client_id": str(client_id), "today": date.today()})
    row = rows.mappings().one()

    total = row["total"]
    compliant = row["compliant_count"]
    completion_pct = round((compliant / total * 100), 1) if total > 0 else 0.0

    return {
        "client_id": str(client_id),
        "total": total,
        "compliant_count": compliant,
        "in_progress_count": row["in_progress_count"],
        "not_started_count": row["not_started_count"],
        "under_review_count": row["under_review_count"],
        "non_compliant_count": row["non_compliant_count"],
        "waived_count": row["waived_count"],
        "deferred_count": row["deferred_count"],
        "overdue_count": row["overdue_count"],
        "completion_percentage": completion_pct,
    }


@router.post("/{obligation_id}/evidence/presigned", status_code=200)
async def get_evidence_presigned_url(
    obligation_id: UUID,
    body: EvidencePresignedRequest,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(set_tenant_context_internal),
):
    """Generate a presigned S3 PUT URL for evidence document upload."""
    obj = await db.get(Obligation, obligation_id)
    if not obj or obj.deleted_at:
        raise HTTPException(404, "Obligation not found")

    file_key = f"evidence/{obligation_id}/{_uuid.uuid4()}_{body.file_name}"
    expires_in = 3600

    try:
        s3 = boto3.client("s3", region_name=settings.S3_REGION)
        upload_url = s3.generate_presigned_url(
            "put_object",
            Params={
                "Bucket": settings.S3_BUCKET,
                "Key": file_key,
                "ContentType": body.content_type,
            },
            ExpiresIn=expires_in,
        )
        return {
            "upload_url": upload_url,
            "file_key": file_key,
            "expires_in": expires_in,
        }
    except ClientError as e:
        logger.error("S3 presigned URL error: %s", e)
        raise HTTPException(500, "Failed to generate presigned upload URL")


def _serialize(obj: Obligation) -> dict:
    return {
        "id": str(obj.id),
        "client_id": str(obj.client_id),
        "license_id": str(obj.license_id) if obj.license_id else None,
        "licensing_order_id": str(obj.licensing_order_id) if obj.licensing_order_id else None,
        "state": obj.state,
        "obligation_type": obj.obligation_type,
        "obligation_name": obj.obligation_name,
        "description": obj.description,
        "frequency": obj.frequency,
        "due_date": str(obj.due_date) if obj.due_date else None,
        "due_date_rule": obj.due_date_rule,
        "advance_warning_days": obj.advance_warning_days,
        "cost": float(obj.cost) if obj.cost else None,
        "responsible_party": obj.responsible_party,
        "evidence_required": obj.evidence_required,
        "compliance_status": obj.compliance_status,
        "last_fulfilled_date": str(obj.last_fulfilled_date) if obj.last_fulfilled_date else None,
        "next_action_date": str(obj.next_action_date) if obj.next_action_date else None,
        "auto_generate_tasks": obj.auto_generate_tasks,
        "trigger_type": obj.trigger_type,
        "source": obj.source,
        "entity_type": obj.entity_type,
        "entity_id": str(obj.entity_id) if obj.entity_id else None,
        "notes": obj.notes,
        "created_at": obj.created_at.isoformat() if obj.created_at else None,
    }



@router.get("/clients/{client_id}/alerts")
async def get_obligation_alerts(
    client_id: UUID,
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(set_tenant_context_internal),
):
    """Return obligations due within 90 days or overdue, with urgency classification."""
    from datetime import date
    from sqlalchemy import text as _text

    rows = await db.execute(_text("""
        SELECT
            o.id,
            o.client_id,
            o.license_id,
            o.state,
            o.obligation_type,
            o.obligation_name,
            o.compliance_status,
            o.due_date,
            o.responsible_party,
            o.frequency,
            o.source,
            (o.due_date - CURRENT_DATE) AS days_until_due
        FROM obligations o
        WHERE o.client_id = :client_id
          AND o.deleted_at IS NULL
          AND o.compliance_status != 'Compliant'
          AND (
              o.due_date IS NULL
              OR o.due_date <= CURRENT_DATE + INTERVAL '90 days'
          )
        ORDER BY o.due_date ASC NULLS LAST
    """), {"client_id": str(client_id)})
    items = list(rows.mappings())

    alerts = []
    total_critical = 0
    total_high = 0
    total_medium = 0
    total_overdue = 0

    today = date.today()

    for row in items:
        due = row["due_date"]
        if due is None:
            days = None
            urgency = "low"
        else:
            days = (due - today).days
            if days < 0:
                urgency = "critical"
                total_overdue += 1
            elif days < 14:
                urgency = "critical"
            elif days < 30:
                urgency = "high"
            elif days < 60:
                urgency = "medium"
            else:
                urgency = "low"

        if urgency == "critical":
            total_critical += 1
        elif urgency == "high":
            total_high += 1
        elif urgency == "medium":
            total_medium += 1

        alerts.append({
            "id": str(row["id"]),
            "client_id": str(row["client_id"]),
            "license_id": str(row["license_id"]) if row["license_id"] else None,
            "state": row["state"],
            "obligation_type": row["obligation_type"],
            "obligation_name": row["obligation_name"],
            "compliance_status": row["compliance_status"],
            "due_date": str(due) if due else None,
            "days_until_due": days,
            "urgency_level": urgency,
            "responsible_party": row["responsible_party"],
            "frequency": row["frequency"],
            "source": row["source"],
        })

    return {
        "alerts": alerts,
        "total_critical": total_critical,
        "total_high": total_high,
        "total_medium": total_medium,
        "total_overdue": total_overdue,
        "total": len(alerts),
    }

@router.get("")
async def list_all_obligations(
    compliance_status: Optional[str] = Query(None),
    limit: int = Query(200, ge=1, le=1000),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    _: dict = Depends(set_tenant_context_internal),
):
    """Global obligations — cross-client (EASE team only)."""
    from sqlalchemy import text
    conditions = ["o.deleted_at IS NULL"]
    params: dict = {"limit": limit, "offset": offset}
    if compliance_status:
        conditions.append("o.compliance_status = :compliance_status")
        params["compliance_status"] = compliance_status
    where = " AND ".join(conditions)
    rows = await db.execute(text(
        "SELECT o.id, o.client_id, c.name as client_name, "
        "o.state, o.obligation_name, o.obligation_type, "
        "o.frequency, o.due_date, o.compliance_status, "
        "o.responsible_party, o.next_action_date, o.source "
        "FROM obligations o "
        "JOIN clients c ON c.id = o.client_id "
        "WHERE " + where + " "
        "ORDER BY o.due_date ASC NULLS LAST, c.name "
        "LIMIT :limit OFFSET :offset"
    ), params)
    items = [dict(r._mapping) for r in rows]
    for item in items:
        item["id"] = str(item["id"])
        item["client_id"] = str(item["client_id"])
        item["due_date"] = str(item["due_date"]) if item["due_date"] else None
        item["next_action_date"] = str(item["next_action_date"]) if item["next_action_date"] else None
    total_row = await db.execute(text("SELECT COUNT(*) FROM obligations o WHERE " + where), {k: v for k, v in params.items() if k not in ("limit", "offset")})
    return {"items": items, "total": total_row.scalar_one()}
