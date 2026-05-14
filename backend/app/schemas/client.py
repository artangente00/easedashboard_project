from __future__ import annotations

from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr


class ClientBase(BaseModel):
    company_name: str
    nmls_number: Optional[str] = None
    ein: Optional[str] = None
    primary_email: Optional[EmailStr] = None
    primary_phone: Optional[str] = None
    website: Optional[str] = None
    address_line1: Optional[str] = None
    address_line2: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    zip_code: Optional[str] = None
    status: Optional[str] = "active"


class ClientCreate(ClientBase):
    organization_id: Optional[UUID] = None


class ClientUpdate(BaseModel):
    company_name: Optional[str] = None
    nmls_number: Optional[str] = None
    ein: Optional[str] = None
    primary_email: Optional[EmailStr] = None
    primary_phone: Optional[str] = None
    website: Optional[str] = None
    address_line1: Optional[str] = None
    address_line2: Optional[str] = None
    city: Optional[str] = None
    state: Optional[str] = None
    zip_code: Optional[str] = None
    status: Optional[str] = None
    slug: Optional[str] = None
    version: Optional[int] = None


class ClientResponse(ClientBase):
    nmls_id: Optional[str] = None   # alias so service dict key maps through
    id: UUID
    slug: Optional[str] = None
    organization_id: Optional[UUID] = None
    version: int = 0
    license_count: int = 0
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class ClientDetailResponse(ClientResponse):
    """Extended response including related counts."""
    license_count: int = 0
    active_task_count: int = 0
    open_ticket_count: int = 0
