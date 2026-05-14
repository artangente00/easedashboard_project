from __future__ import annotations

import math
from typing import Any, Optional
from uuid import UUID

import boto3
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, status
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.database import get_db
from app.core.security import CurrentUser, resolve_internal_user_id
from app.core.tenant import set_tenant_context_internal, set_tenant_context_internal, set_tenant_context_team
from app.schemas.common import PaginatedResponse
from app.schemas.document import DocumentResponse, DocumentUpdate, DocumentUploadResponse
from app.services import audit_service

router = APIRouter(prefix="/clients/{client_id}/documents", tags=["documents"])


def _s3_client():
    return boto3.client("s3", region_name=settings.S3_REGION)


@router.get("", response_model=PaginatedResponse[DocumentResponse])
async def list_documents(
    client_id: UUID,
    page: int = Query(1, ge=1),
    per_page: int = Query(20, ge=1, le=500),
    document_type: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    conditions = ["client_id = :client_id", "deleted_at IS NULL"]
    params: dict[str, Any] = {"client_id": str(client_id)}

    if document_type:
        conditions.append("document_type = :document_type")
        params["document_type"] = document_type

    where = " AND ".join(conditions)

    count_result = await db.execute(
        text("SELECT count(*) FROM client_documents WHERE " + where),
        params,
    )
    total = count_result.scalar_one()

    params["limit"] = per_page
    params["offset"] = (page - 1) * per_page

    rows = await db.execute(
        text(
            f"SELECT id, client_id, category, file_name, file_path, file_size, file_type, uploaded_by, mcr_period_id, mcr_year, mcr_quarter, document_type, created_at, updated_at FROM client_documents WHERE {where} "  # noqa: S608
            "ORDER BY created_at DESC LIMIT :limit OFFSET :offset"
        ),
        params,
    )

    return PaginatedResponse(
        items=[dict(r._mapping) for r in rows],
        total=total,
        page=page,
        per_page=per_page,
        total_pages=math.ceil(total / per_page) if per_page else 0,
    )


@router.post("/upload", response_model=DocumentUploadResponse)
async def request_upload_url(
    client_id: UUID,
    filename: str = Query(...),
    content_type: str = Query("application/octet-stream"),
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Generate a pre-signed S3 upload URL and create a document record."""
    import uuid as _uuid

    file_key = f"clients/{client_id}/documents/{_uuid.uuid4()}/{filename}"

    s3 = _s3_client()
    upload_url = s3.generate_presigned_url(
        "put_object",
        Params={
            "Bucket": settings.S3_BUCKET,
            "Key": file_key,
            "ContentType": content_type,
        },
        ExpiresIn=3600,
    )

    result = await db.execute(
        text(
            "INSERT INTO client_documents "
            "(id, client_id, name, file_key, mime_type, uploaded_by_id, created_at, updated_at) "
            "VALUES (gen_random_uuid(), :client_id, :name, :file_key, :mime_type, :uploaded_by_id, now(), now()) "
            "RETURNING id"
        ),
        {
            "client_id": str(client_id),
            "name": filename,
            "file_key": file_key,
            "mime_type": content_type,
            "uploaded_by_id": await resolve_internal_user_id(db, current_user),
        },
    )
    doc_id = result.scalar_one()

    await audit_service.log_activity(
        db,
        action="upload",
        entity_type="document",
        entity_id=doc_id,
        user_id=UUID(current_user.sub),
    )

    return DocumentUploadResponse(
        document_id=doc_id,
        upload_url=upload_url,
        file_key=file_key,
    )


@router.get("/{document_id}/download")
async def get_download_url(
    client_id: UUID,
    document_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    """Generate a pre-signed S3 download URL."""
    result = await db.execute(
        text(
            "SELECT file_key, name FROM client_documents "
            "WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL"
        ),
        {"id": str(document_id), "client_id": str(client_id)},
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="Document not found")

    s3 = _s3_client()
    download_url = s3.generate_presigned_url(
        "get_object",
        Params={
            "Bucket": settings.S3_BUCKET,
            "Key": row._mapping["file_key"],
        },
        ExpiresIn=3600,
    )

    return {"download_url": download_url, "filename": row._mapping["name"]}


@router.patch("/{document_id}", response_model=DocumentResponse)
async def update_document(
    client_id: UUID,
    document_id: UUID,
    data: DocumentUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    values = data.model_dump(exclude_unset=True)
    if not values:
        raise HTTPException(status_code=400, detail="No fields to update")

    set_clause = ", ".join(f"{k} = :{k}" for k in values.keys())
    values["id"] = str(document_id)
    values["client_id"] = str(client_id)

    result = await db.execute(
        text(
            f"UPDATE client_documents SET {set_clause}, updated_at = now() "  # noqa: S608
            "WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL RETURNING *"
        ),
        values,
    )
    row = result.first()
    if not row:
        raise HTTPException(status_code=404, detail="Document not found")
    return dict(row._mapping)


@router.delete("/{document_id}", status_code=status.HTTP_200_OK)
async def delete_document(
    client_id: UUID,
    document_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    result = await db.execute(
        text(
            "UPDATE client_documents SET deleted_at = now(), updated_at = now() "
            "WHERE id = :id AND client_id = :client_id AND deleted_at IS NULL"
        ),
        {"id": str(document_id), "client_id": str(client_id)},
    )
    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Document not found")
    await audit_service.log_activity(
        db,
        action="delete",
        entity_type="document",
        entity_id=document_id,
        user_id=UUID(current_user.sub),
    )
    return {"deleted": True, "id": str(document_id)}
