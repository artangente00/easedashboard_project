"""Forms & Resources document library endpoints."""
from __future__ import annotations

import logging
import uuid
from datetime import datetime
from typing import Any, Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_internal, set_tenant_context_team
from app.schemas.common import paginated_response
from app.services import audit_service

logger = logging.getLogger(__name__)

# Client-scoped router
router = APIRouter(prefix="/clients/{client_id}/forms-resources", tags=["forms-resources"])

# Company-wide router (EASE team only)
company_router = APIRouter(prefix="/forms-resources", tags=["forms-resources"])


def _row_to_dict(row: Any) -> dict:
    return dict(row._mapping)


SELECT_COLS = (
    "id, client_id, title, description, category, "
    "topic_tags, state_tags, audience_tags, doc_type_tags, service_line_tags, "
    "internal_document_tags, status_tag, is_internal, owner, "
    "effective_date, next_review_date, file_url, original_file_name, "
    "created_at, updated_at"
)


@router.get("")
async def list_forms_resources(
    client_id: uuid.UUID,
    search: Optional[str] = None,
    category: Optional[str] = None,
    status: Optional[str] = None,
    is_internal: Optional[bool] = None,
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    conditions = ["client_id = :client_id", "deleted_at IS NULL"]
    params: dict[str, Any] = {"client_id": str(client_id)}

    if search:
        conditions.append("(title ILIKE :search OR description ILIKE :search)")
        params["search"] = f"%{search}%"
    if category:
        conditions.append("category = :category")
        params["category"] = category
    if status:
        conditions.append("status_tag = :status")
        params["status"] = status
    if is_internal is False or (current_user and not current_user.is_ease_team):
        conditions.append("is_internal = false")

    where = " AND ".join(conditions)

    count_result = await db.execute(
        text("SELECT COUNT(*) FROM forms_resource_documents WHERE " + where),
        params,
    )
    total = count_result.scalar() or 0

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page
    rows = await db.execute(
        text("SELECT " + SELECT_COLS + " FROM forms_resource_documents WHERE " + where + " ORDER BY created_at DESC LIMIT :limit OFFSET :offset"),
        params,
    )
    items = [_row_to_dict(r) for r in rows]
    return paginated_response(items, total, page, per_page)


@router.get("/{resource_id}")
async def get_forms_resource(
    client_id: uuid.UUID,
    resource_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    conditions = ["client_id = :client_id", "id = :id", "deleted_at IS NULL"]
    params: dict[str, Any] = {"client_id": str(client_id), "id": resource_id}
    if current_user and not current_user.is_ease_team:
        conditions.append("is_internal = false")
    where = " AND ".join(conditions)
    row = await db.execute(
        text("SELECT " + SELECT_COLS + " FROM forms_resource_documents WHERE " + where),
        params,
    )
    result = row.first()
    if not result:
        raise HTTPException(status_code=404, detail="Resource not found")
    return _row_to_dict(result)


@router.post("", status_code=201)
async def create_forms_resource(
    client_id: uuid.UUID,
    body: dict,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    required = {"title", "category", "file_url"}
    missing = required - body.keys()
    if missing:
        raise HTTPException(status_code=422, detail=f"Missing required fields: {missing}")

    new_id = str(uuid.uuid4())
    now = datetime.utcnow()
    await db.execute(
        text(
            "INSERT INTO forms_resource_documents "
            "(id, client_id, title, description, category, "
            "topic_tags, state_tags, audience_tags, doc_type_tags, service_line_tags, "
            "internal_document_tags, status_tag, is_internal, owner, "
            "effective_date, next_review_date, file_url, original_file_name, "
            "created_at, updated_at) VALUES "
            "(:id, CAST(:client_id AS UUID), :title, :description, :category, "
            ":topic_tags, :state_tags, :audience_tags, :doc_type_tags, :service_line_tags, "
            ":internal_document_tags, :status_tag, :is_internal, :owner, "
            ":effective_date, :next_review_date, :file_url, :original_file_name, "
            ":created_at, :updated_at)"
        ),
        {
            "id": new_id, "client_id": str(client_id),
            "title": body["title"], "description": body.get("description"),
            "category": body["category"],
            "topic_tags": body.get("topic_tags"), "state_tags": body.get("state_tags"),
            "audience_tags": body.get("audience_tags"), "doc_type_tags": body.get("doc_type_tags"),
            "service_line_tags": body.get("service_line_tags"),
            "internal_document_tags": body.get("internal_document_tags"),
            "status_tag": body.get("status_tag", "PUBLISHED"),
            "is_internal": body.get("is_internal", False),
            "owner": body.get("owner"),
            "effective_date": body.get("effective_date"),
            "next_review_date": body.get("next_review_date"),
            "file_url": body["file_url"],
            "original_file_name": body.get("original_file_name"),
            "created_at": now, "updated_at": now,
        },
    )
    await db.commit()
    try:
        await audit_service.log_activity(db, action="create", entity_type="forms_resource_documents", entity_id=str(new_id), user_id=None, details={})
    except Exception:
        pass
    return {"id": new_id, "client_id": str(client_id), **body, "created_at": now.isoformat()}


@router.delete("/{resource_id}", status_code=204)
async def delete_forms_resource(
    client_id: uuid.UUID,
    resource_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    if current_user and not current_user.is_ease_team:
        raise HTTPException(status_code=403, detail="Insufficient permissions")
    await db.execute(
        text(
            "UPDATE forms_resource_documents SET deleted_at = now(), status_tag = 'ARCHIVED' "
            "WHERE id = :id AND client_id = CAST(:client_id AS UUID) AND deleted_at IS NULL"
        ),
        {"id": resource_id, "client_id": str(client_id)},
    )
    await db.commit()
    try:
        await audit_service.log_activity(db, action="delete", entity_type="forms_resource_documents", entity_id=str(resource_id), user_id=None, details={})
    except Exception:
        pass


# Company-wide (EASE team only)
@company_router.get("")
async def list_all_forms_resources(
    search: Optional[str] = None,
    category: Optional[str] = None,
    status: Optional[str] = None,
    page: int = Query(1, ge=1),
    per_page: int = Query(25, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    conditions = ["deleted_at IS NULL"]
    params: dict[str, Any] = {}
    if search:
        conditions.append("(title ILIKE :search OR description ILIKE :search)")
        params["search"] = f"%{search}%"
    if category:
        conditions.append("category = :category")
        params["category"] = category
    if status:
        conditions.append("status_tag = :status")
        params["status"] = status
    where = " AND ".join(conditions)

    count_result = await db.execute(
        text("SELECT COUNT(*) FROM forms_resource_documents WHERE " + where),
        params,
    )
    total = count_result.scalar() or 0

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page
    rows = await db.execute(
        text("SELECT " + SELECT_COLS + " FROM forms_resource_documents WHERE " + where + " ORDER BY created_at DESC LIMIT :limit OFFSET :offset"),
        params,
    )
    items = [_row_to_dict(r) for r in rows]
    return paginated_response(items, total, page, per_page)
