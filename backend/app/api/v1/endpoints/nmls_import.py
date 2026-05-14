from __future__ import annotations

"""
NMLS Import Pipeline — FastAPI endpoints for CSV upload, processing, and item management.

All endpoints are internal-service-key protected via InternalHeaderGuard middleware.
Auth: X-Service-Key header validated by middleware; set_tenant_context_internal sets RLS vars.
"""

import json
import logging
import os
from typing import Any, Optional
from uuid import UUID, uuid4

import boto3
from botocore.config import Config as BotoConfig
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal
from app.services.cascade_engine import fire_triggers

logger = logging.getLogger("ease.nmls_import")

router = APIRouter(prefix="/nmls", tags=["nmls"])

# ── ENV ───────────────────────────────────────────────────────────────────────

NMLS_S3_BUCKET = os.environ.get("NMLS_S3_BUCKET", "ease-dashboard-nmls-uploads")
NMLS_SQS_QUEUE_URL = os.environ.get(
    "NMLS_SQS_QUEUE_URL",
    "https://sqs.us-east-1.amazonaws.com/038329057502/ease-dashboard-nmls-processing",
)

# Lazy-initialised boto3 clients (created once per process)
_s3_client = None
_sqs_client = None


def _get_s3():
    global _s3_client
    if _s3_client is None:
        _s3_client = boto3.client(
            "s3",
            region_name=os.environ.get("S3_REGION", "us-east-1"),
            config=BotoConfig(signature_version="s3v4"),
        )
    return _s3_client


def _get_sqs():
    global _sqs_client
    if _sqs_client is None:
        _sqs_client = boto3.client(
            "sqs",
            region_name=os.environ.get("S3_REGION", "us-east-1"),
        )
    return _sqs_client


# ── Pydantic request/response schemas ────────────────────────────────────────


class PresignRequest(BaseModel):
    client_id: UUID
    filename: str
    content_type: str = "text/csv"
    report_type: str = "unknown"


class PresignResponse(BaseModel):
    upload_url: str
    s3_key: str
    import_log_id: UUID


class ConfirmRequest(BaseModel):
    import_log_id: UUID


class ConfirmResponse(BaseModel):
    status: str
    message: str


class ResolveItemRequest(BaseModel):
    resolution_type: str
    notes: str = ""


# ── Helpers ───────────────────────────────────────────────────────────────────

IMPORT_LOG_COLUMNS = (
    "id, client_id, report_type, file_name, status, total_rows, "
    "new_count, changed_count, removed_count, unchanged_count, "
    "error_message, processing_started_at, processing_completed_at, "
    "created_at, as_of_date, file_hash, file_size_bytes, s3_key, "
    "nmls_company_id, uploaded_by"
)

LICENSE_ITEM_COLUMNS = (
    "li.id, li.client_id, li.import_log_id, li.snapshot_id, "
    "li.company_license_id, li.mlo_person_id, li.mlo_state_license_id, "
    "li.nmls_entity_id, li.license_number, li.license_name, li.license_status, "
    "li.item_type, li.item_title, li.item_category, li.entity_type, "
    "li.ease_priority, li.needs_triage, li.task_id, li.item_status, "
    "li.first_detected_at, li.resolved_at, li.resolution_type, "
    "li.created_at, li.updated_at"
)


async def _send_sqs_message(import_log_id: UUID) -> None:
    """Send an NMLS import processing message to SQS."""
    _get_sqs().send_message(
        QueueUrl=NMLS_SQS_QUEUE_URL,
        MessageBody=json.dumps({
            "message_type": "nmls_import",
            "import_log_id": str(import_log_id),
        }),
        MessageGroupId="nmls-import",
    )


# ══════════════════════════════════════════════════════════════════════════════
# POST /nmls/upload/presign — Generate presigned S3 URL for direct browser upload
# ══════════════════════════════════════════════════════════════════════════════


@router.post("/upload/presign", response_model=PresignResponse, status_code=status.HTTP_201_CREATED)
async def presign_upload(
    body: PresignRequest,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    # 1. Validate client exists
    client_check = await db.execute(
        text("SELECT id FROM clients WHERE id = :cid AND deleted_at IS NULL"),
        {"cid": str(body.client_id)},
    )
    if not client_check.first():
        raise HTTPException(status_code=404, detail="Client not found")

    # 2. Generate S3 key
    upload_id = uuid4()
    s3_key = f"nmls/{body.client_id}/{upload_id}/{body.filename}"

    # 3. Create import_log row
    result = await db.execute(
        text(
            "INSERT INTO nmls_import_log "
            "(id, client_id, report_type, file_name, file_hash, status, s3_key, "
            " uploaded_by, created_at, updated_at) "
            "VALUES (:id, :client_id, :report_type, :file_name, :file_hash, 'queued', :s3_key, "
            "        :uploaded_by, now(), now()) "
            "RETURNING id"
        ),
        {
            "id": str(upload_id),
            "client_id": str(body.client_id),
            "report_type": body.report_type,
            "file_name": body.filename,
            # Placeholder hash using upload_id — real hash computed post-upload by worker
            "file_hash": f"pending-{upload_id}",
            "s3_key": s3_key,
            "uploaded_by": getattr(current_user, "sub", "service"),
        },
    )
    import_log_id = result.scalar_one()
    await db.flush()

    # 4. Generate presigned PUT URL (expires 900s)
    upload_url = _get_s3().generate_presigned_url(
        "put_object",
        Params={
            "Bucket": NMLS_S3_BUCKET,
            "Key": s3_key,
            "ContentType": body.content_type,
        },
        ExpiresIn=900,
    )

    logger.info("Presigned upload URL generated for client=%s key=%s", body.client_id, s3_key)

    return PresignResponse(
        upload_url=upload_url,
        s3_key=s3_key,
        import_log_id=import_log_id,
    )


# ══════════════════════════════════════════════════════════════════════════════
# POST /nmls/upload/confirm — Confirm S3 upload complete, queue SQS processing
# ══════════════════════════════════════════════════════════════════════════════


@router.post("/upload/confirm", response_model=ConfirmResponse)
async def confirm_upload(
    body: ConfirmRequest,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    # 1. Verify import_log exists and status='queued'
    row = await db.execute(
        text(
            "SELECT id, s3_key, status, client_id FROM nmls_import_log "
            "WHERE id = :id AND deleted_at IS NULL"
        ),
        {"id": str(body.import_log_id)},
    )
    log_row = row.first()
    if not log_row:
        raise HTTPException(status_code=404, detail="Import log not found")

    log_data = dict(log_row._mapping)
    if log_data["status"] != "queued":
        raise HTTPException(
            status_code=409,
            detail=f"Import log status is '{log_data['status']}', expected 'queued'",
        )

    s3_key = log_data["s3_key"]

    # 2. Verify S3 object exists
    try:
        head = _get_s3().head_object(Bucket=NMLS_S3_BUCKET, Key=s3_key)
        file_size = head.get("ContentLength", 0)
    except _get_s3().exceptions.ClientError:
        raise HTTPException(
            status_code=400,
            detail="S3 object not found — upload may not have completed",
        )

    # 3. Update import_log with file size
    await db.execute(
        text(
            "UPDATE nmls_import_log "
            "SET file_size_bytes = :size, status = 'processing', "
            "    processing_started_at = now(), updated_at = now() "
            "WHERE id = :id"
        ),
        {"size": file_size, "id": str(body.import_log_id)},
    )
    await db.flush()

    # 4. Send SQS message
    await _send_sqs_message(body.import_log_id)

    logger.info("Upload confirmed, SQS queued: import_log_id=%s", body.import_log_id)

    return ConfirmResponse(
        status="queued",
        message=f"Import {body.import_log_id} queued for processing ({file_size} bytes)",
    )


# ══════════════════════════════════════════════════════════════════════════════
# GET /nmls/imports/{client_id} — List import history
# ══════════════════════════════════════════════════════════════════════════════


@router.get("/imports/{client_id}")
async def list_imports(
    client_id: UUID,
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    count_result = await db.execute(
        text(
            "SELECT count(*) FROM nmls_import_log "
            "WHERE client_id = :cid AND deleted_at IS NULL"
        ),
        {"cid": str(client_id)},
    )
    total = count_result.scalar_one()

    rows = await db.execute(
        text(
            f"SELECT {IMPORT_LOG_COLUMNS} FROM nmls_import_log "
            "WHERE client_id = :cid AND deleted_at IS NULL "
            "ORDER BY created_at DESC "
            "LIMIT :limit OFFSET :offset"
        ),
        {"cid": str(client_id), "limit": limit, "offset": offset},
    )

    items = [dict(r._mapping) for r in rows]
    return {"items": items, "total": total, "limit": limit, "offset": offset}


# ══════════════════════════════════════════════════════════════════════════════
# GET /nmls/imports/{client_id}/{import_log_id} — Single import detail
# ══════════════════════════════════════════════════════════════════════════════


@router.get("/imports/{client_id}/{import_log_id}")
async def get_import_detail(
    client_id: UUID,
    import_log_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    # Fetch import log
    result = await db.execute(
        text(
            f"SELECT {IMPORT_LOG_COLUMNS} FROM nmls_import_log "
            "WHERE id = :id AND client_id = :cid AND deleted_at IS NULL"
        ),
        {"id": str(import_log_id), "cid": str(client_id)},
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="Import log not found")

    import_data = dict(row._mapping)

    # Fetch snapshot summary by change_type
    snap_result = await db.execute(
        text(
            "SELECT change_type, count(*) AS cnt "
            "FROM nmls_import_snapshot "
            "WHERE import_log_id = :log_id AND deleted_at IS NULL "
            "GROUP BY change_type"
        ),
        {"log_id": str(import_log_id)},
    )
    snapshot_summary = {r._mapping["change_type"]: r._mapping["cnt"] for r in snap_result}

    import_data["snapshot_summary"] = snapshot_summary

    # Auto-process pending cascade events for this import when status is complete
    if import_data.get("status") == "complete":
        try:
            cascade_rows = await db.execute(text(
                "SELECT id, entity_type, entity_id, client_id, old_state, new_state, extra_context "
                "FROM nmls_cascade_pending "
                "WHERE import_log_id = :log_id AND processed = FALSE "
                "LIMIT 50"
            ), {"log_id": str(import_log_id)})
            cascade_count = 0
            for cr in cascade_rows:
                cm = dict(cr._mapping)
                extra = cm.get("extra_context") or {}
                if isinstance(extra, str):
                    extra = json.loads(extra)
                try:
                    await fire_triggers(
                        db=db, entity_type=cm["entity_type"], entity_id=cm["entity_id"],
                        client_id=str(cm["client_id"]), old_state=cm["old_state"],
                        new_state=cm["new_state"], triggered_by="nmls_import",
                        extra_context=extra,
                    )
                    await db.execute(text(
                        "UPDATE nmls_cascade_pending SET processed = TRUE WHERE id = :id"
                    ), {"id": str(cm["id"])})
                    cascade_count += 1
                except Exception:
                    pass
            if cascade_count:
                await db.flush()
                import_data["cascade_processed"] = cascade_count
        except Exception:
            pass  # Table may not exist yet

    return import_data


# ══════════════════════════════════════════════════════════════════════════════
# POST /nmls/imports/{import_log_id}/reprocess — Re-queue a failed import
# ══════════════════════════════════════════════════════════════════════════════


@router.post("/imports/{import_log_id}/reprocess")
async def reprocess_import(
    import_log_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    # Verify log exists and is in a retriable state
    result = await db.execute(
        text(
            "SELECT id, status, s3_key FROM nmls_import_log "
            "WHERE id = :id AND deleted_at IS NULL"
        ),
        {"id": str(import_log_id)},
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="Import log not found")

    row_data = dict(row._mapping)
    if row_data["status"] not in ("failed", "complete"):
        raise HTTPException(
            status_code=409,
            detail=f"Cannot reprocess import with status '{row_data['status']}'",
        )

    # Reset to queued
    await db.execute(
        text(
            "UPDATE nmls_import_log "
            "SET status = 'queued', error_message = NULL, "
            "    processing_started_at = NULL, processing_completed_at = NULL, "
            "    updated_at = now() "
            "WHERE id = :id"
        ),
        {"id": str(import_log_id)},
    )
    await db.flush()

    # Queue SQS
    await _send_sqs_message(import_log_id)

    logger.info("Reprocessing queued: import_log_id=%s", import_log_id)
    return {"status": "queued", "message": f"Import {import_log_id} re-queued for processing"}


# ══════════════════════════════════════════════════════════════════════════════
# GET /nmls/license-items/{client_id} — List open license items
# ══════════════════════════════════════════════════════════════════════════════


@router.get("/license-items/{client_id}")
async def list_license_items(
    client_id: UUID,
    entity_type: Optional[str] = Query(None, description="company or individual"),
    priority: Optional[str] = Query(None, description="P1, P2, P3, P4"),
    item_status: str = Query("open", description="open, resolved, all"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    conditions = ["li.client_id = :cid", "li.deleted_at IS NULL"]
    params: dict[str, Any] = {"cid": str(client_id)}

    if entity_type:
        conditions.append("li.entity_type = :entity_type")
        params["entity_type"] = entity_type
    if priority:
        conditions.append("li.ease_priority = :priority")
        params["priority"] = priority
    if item_status and item_status != "all":
        conditions.append("li.item_status = :item_status")
        params["item_status"] = item_status

    where = " AND ".join(conditions)

    count_result = await db.execute(
        text(f"SELECT count(*) FROM nmls_license_items li WHERE {where}"),
        params,
    )
    total = count_result.scalar_one()

    rows = await db.execute(
        text(
            f"SELECT {LICENSE_ITEM_COLUMNS} "
            f"FROM nmls_license_items li "
            f"WHERE {where} "
            "ORDER BY li.ease_priority ASC, li.first_detected_at DESC "
            "LIMIT :limit OFFSET :offset"
        ),
        {**params, "limit": limit, "offset": offset},
    )

    items = [dict(r._mapping) for r in rows]
    return {"items": items, "total": total, "limit": limit, "offset": offset}


# ══════════════════════════════════════════════════════════════════════════════
# POST /nmls/license-items/{item_id}/resolve — Mark item manually resolved
# ══════════════════════════════════════════════════════════════════════════════


@router.post("/license-items/{item_id}/resolve")
async def resolve_license_item(
    item_id: UUID,
    body: ResolveItemRequest,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    # Verify item exists and is open
    result = await db.execute(
        text(
            "SELECT id, item_status, client_id FROM nmls_license_items "
            "WHERE id = :id AND deleted_at IS NULL"
        ),
        {"id": str(item_id)},
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="License item not found")

    row_data = dict(row._mapping)
    if row_data["item_status"] != "open":
        raise HTTPException(
            status_code=409,
            detail=f"Item status is '{row_data['item_status']}', cannot resolve",
        )

    # Update to resolved
    await db.execute(
        text(
            "UPDATE nmls_license_items "
            "SET item_status = 'resolved', "
            "    resolution_type = :resolution_type, "
            "    resolved_at = now(), "
            "    updated_at = now() "
            "WHERE id = :id"
        ),
        {"id": str(item_id), "resolution_type": body.resolution_type},
    )

    # Audit log
    user_id = getattr(current_user, "sub", "service")
    await db.execute(
        text(
            "INSERT INTO audit_log_entries "
            "(id, action, entity_type, entity_id, user_id, organization_id, details, created_at) "
            "VALUES (gen_random_uuid(), :action, :entity_type, :entity_id, :user_id, "
            "        :org_id, :details::jsonb, now())"
        ),
        {
            "action": "resolve",
            "entity_type": "nmls_license_item",
            "entity_id": str(item_id),
            "user_id": user_id,
            "org_id": str(row_data["client_id"]),
            "details": json.dumps({
                "resolution_type": body.resolution_type,
                "notes": body.notes,
            }),
        },
    )

    logger.info("License item %s resolved: %s", item_id, body.resolution_type)
    return {"status": "resolved", "item_id": str(item_id)}


# ══════════════════════════════════════════════════════════════════════════════
# GET /nmls/company-license-items/{client_id}
# ══════════════════════════════════════════════════════════════════════════════

COMPANY_LICENSE_ITEM_COLUMNS = (
    "id, client_id, import_log_id, nmls_company_id, company_branch_name, "
    "branch_id_nmls, license_number, license_name, license_status, "
    "license_item_type, license_item_title, license_item_category, "
    "ease_priority, needs_triage, active_in_last_report, license_id, "
    "first_seen_in_report_at, last_seen_in_report_at, "
    "report_as_of_date, report_generated_at, "
    "resolved_at, resolution_notes, created_at, updated_at"
)


@router.get("/company-license-items/{client_id}")
async def list_company_license_items(
    client_id: UUID,
    active_only: bool = Query(True, description="Show only active_in_last_report=TRUE"),
    priority: Optional[str] = Query(None, description="P1, P2, P3"),
    needs_triage: Optional[bool] = Query(None),
    license_id: Optional[str] = Query(None, description="Filter by license UUID"),
    license_number: Optional[str] = Query(None, description="Filter by license number"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    conditions = ["client_id = :cid", "deleted_at IS NULL"]
    params: dict[str, Any] = {"cid": str(client_id)}

    if active_only:
        conditions.append("active_in_last_report = TRUE")
    if priority:
        conditions.append("ease_priority = :priority")
        params["priority"] = priority
    if needs_triage is not None:
        conditions.append("needs_triage = :needs_triage")
        params["needs_triage"] = needs_triage
    if license_id:
        conditions.append("license_id = :license_id")
        params["license_id"] = license_id
    elif license_number:
        conditions.append("license_number = :license_number")
        params["license_number"] = license_number

    where = " AND ".join(conditions)

    count_result = await db.execute(
        text(f"SELECT count(*) FROM nmls_company_license_items WHERE {where}"),
        params,
    )
    total = count_result.scalar_one()

    rows = await db.execute(
        text(
            f"SELECT {COMPANY_LICENSE_ITEM_COLUMNS} "
            f"FROM nmls_company_license_items "
            f"WHERE {where} "
            "ORDER BY ease_priority ASC, last_seen_in_report_at DESC "
            "LIMIT :limit OFFSET :offset"
        ),
        {**params, "limit": limit, "offset": offset},
    )

    items = [dict(r._mapping) for r in rows]
    return {"items": items, "total": total, "limit": limit, "offset": offset}


# ══════════════════════════════════════════════════════════════════════════════
# GET /nmls/individual-license-items/{client_id}
# ══════════════════════════════════════════════════════════════════════════════

INDIVIDUAL_LICENSE_ITEM_COLUMNS = (
    "id, client_id, import_log_id, individual_nmls_id, "
    "last_name, first_name, middle_name, suffix, email, "
    "license_number, license_name, license_status, "
    "license_item_type, license_item_title, license_item_category, "
    "ease_priority, needs_triage, active_in_last_report, license_id, "
    "first_seen_in_report_at, last_seen_in_report_at, "
    "report_as_of_date, report_generated_at, "
    "resolved_at, resolution_notes, created_at, updated_at"
)


@router.get("/individual-license-items/{client_id}")
async def list_individual_license_items(
    client_id: UUID,
    active_only: bool = Query(True, description="Show only active_in_last_report=TRUE"),
    priority: Optional[str] = Query(None, description="P1, P2, P3"),
    needs_triage: Optional[bool] = Query(None),
    license_id: Optional[str] = Query(None, description="Filter by license UUID"),
    license_number: Optional[str] = Query(None, description="Filter by license number"),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    conditions = ["client_id = :cid", "deleted_at IS NULL"]
    params: dict[str, Any] = {"cid": str(client_id)}

    if active_only:
        conditions.append("active_in_last_report = TRUE")
    if priority:
        conditions.append("ease_priority = :priority")
        params["priority"] = priority
    if needs_triage is not None:
        conditions.append("needs_triage = :needs_triage")
        params["needs_triage"] = needs_triage
    if license_id:
        conditions.append("license_id = :license_id")
        params["license_id"] = license_id
    elif license_number:
        conditions.append("license_number = :license_number")
        params["license_number"] = license_number

    where = " AND ".join(conditions)

    count_result = await db.execute(
        text(f"SELECT count(*) FROM nmls_individual_license_items WHERE {where}"),
        params,
    )
    total = count_result.scalar_one()

    rows = await db.execute(
        text(
            f"SELECT {INDIVIDUAL_LICENSE_ITEM_COLUMNS} "
            f"FROM nmls_individual_license_items "
            f"WHERE {where} "
            "ORDER BY ease_priority ASC, last_seen_in_report_at DESC "
            "LIMIT :limit OFFSET :offset"
        ),
        {**params, "limit": limit, "offset": offset},
    )

    items = [dict(r._mapping) for r in rows]
    return {"items": items, "total": total, "limit": limit, "offset": offset}


# ══════════════════════════════════════════════════════════════════════════════
# GET /nmls/status-history/{client_id}
# ══════════════════════════════════════════════════════════════════════════════

STATUS_HISTORY_COLUMNS = (
    "id, client_id, record_type, record_id, entity_name, "
    "prior_status, new_status, changed_at, import_log_id, detected_at"
)


@router.get("/status-history/{client_id}")
async def list_status_history(
    client_id: UUID,
    record_type: Optional[str] = Query(None, description="company_license, mlo_license, etc."),
    limit: int = Query(50, ge=1, le=200),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    conditions = ["client_id = :cid"]
    params: dict[str, Any] = {"cid": str(client_id)}

    if record_type:
        conditions.append("record_type = :record_type")
        params["record_type"] = record_type

    where = " AND ".join(conditions)

    count_result = await db.execute(
        text(f"SELECT count(*) FROM nmls_status_history WHERE {where}"),
        params,
    )
    total = count_result.scalar_one()

    rows = await db.execute(
        text(
            f"SELECT {STATUS_HISTORY_COLUMNS} "
            f"FROM nmls_status_history "
            f"WHERE {where} "
            "ORDER BY changed_at DESC "
            "LIMIT :limit OFFSET :offset"
        ),
        {**params, "limit": limit, "offset": offset},
    )

    items = [dict(r._mapping) for r in rows]
    return {"items": items, "total": total, "limit": limit, "offset": offset}


# ══════════════════════════════════════════════════════════════════════════════
# GET /nmls/license-item-counts/{client_id}
# ══════════════════════════════════════════════════════════════════════════════


@router.get("/license-item-counts/{client_id}")
async def get_license_item_counts(
    client_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Return item counts grouped by license_id for badge display."""
    cid = str(client_id)
    counts: dict[str, dict[str, int]] = {}

    # Company/Branch items — group by license_id
    co_rows = await db.execute(text(
        "SELECT license_id::text, count(*) as cnt "
        "FROM nmls_company_license_items "
        "WHERE client_id = :cid AND deleted_at IS NULL AND active_in_last_report = TRUE "
        "  AND license_id IS NOT NULL "
        "GROUP BY license_id"
    ), {"cid": cid})
    for r in co_rows:
        m = r._mapping
        key = m["license_id"]
        if key:
            counts.setdefault(key, {"company": 0, "individual": 0})["company"] = m["cnt"]

    # Individual items — group by license_id
    ind_rows = await db.execute(text(
        "SELECT license_id::text, count(*) as cnt "
        "FROM nmls_individual_license_items "
        "WHERE client_id = :cid AND deleted_at IS NULL AND active_in_last_report = TRUE "
        "  AND license_id IS NOT NULL "
        "GROUP BY license_id"
    ), {"cid": cid})
    for r in ind_rows:
        m = r._mapping
        key = m["license_id"]
        if key:
            counts.setdefault(key, {"company": 0, "individual": 0})["individual"] = m["cnt"]

    return {"counts": counts}


# ══════════════════════════════════════════════════════════════════════════════
# POST /nmls/process-cascade — Process pending cascade events from NMLS imports
# ══════════════════════════════════════════════════════════════════════════════


@router.post("/process-cascade")
async def process_cascade_events(
    limit: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Process pending cascade events enqueued by NMLS worker status changes."""
    # Check if table exists (pre-migration safety)
    table_check = await db.execute(text(
        "SELECT EXISTS (SELECT 1 FROM information_schema.tables "
        "WHERE table_name = 'nmls_cascade_pending')"
    ))
    if not table_check.scalar_one():
        return {"processed": 0, "message": "nmls_cascade_pending table not yet created"}

    rows = await db.execute(text(
        "SELECT id, import_log_id, entity_type, entity_id, client_id, "
        "       old_state, new_state, extra_context "
        "FROM nmls_cascade_pending "
        "WHERE processed = FALSE "
        "ORDER BY created_at ASC "
        "LIMIT :limit"
    ), {"limit": limit})

    processed = 0
    errors = 0
    for r in rows:
        m = dict(r._mapping)
        try:
            extra = m.get("extra_context") or {}
            if isinstance(extra, str):
                extra = json.loads(extra)
            await fire_triggers(
                db=db,
                entity_type=m["entity_type"],
                entity_id=m["entity_id"],
                client_id=str(m["client_id"]),
                old_state=m["old_state"],
                new_state=m["new_state"],
                triggered_by="nmls_import",
                extra_context=extra,
            )
            await db.execute(text(
                "UPDATE nmls_cascade_pending SET processed = TRUE WHERE id = :id"
            ), {"id": str(m["id"])})
            processed += 1
        except Exception as exc:
            logger.warning("Cascade event %s failed: %s", m["id"], exc)
            errors += 1

    await db.flush()
    return {"processed": processed, "errors": errors}
