from __future__ import annotations

from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class DocumentBase(BaseModel):
    name: str
    document_type: Optional[str] = None
    description: Optional[str] = None
    file_key: Optional[str] = None
    file_size: Optional[int] = None
    mime_type: Optional[str] = None


class DocumentCreate(DocumentBase):
    client_id: UUID


class DocumentUpdate(BaseModel):
    name: Optional[str] = None
    document_type: Optional[str] = None
    description: Optional[str] = None


class DocumentResponse(DocumentBase):
    id: UUID
    client_id: UUID
    uploaded_by_id: Optional[UUID] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class DocumentUploadResponse(BaseModel):
    document_id: UUID
    upload_url: str
    file_key: str
