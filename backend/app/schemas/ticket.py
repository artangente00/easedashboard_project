from __future__ import annotations

from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class TicketBase(BaseModel):
    subject: str
    description: Optional[str] = None
    status: Optional[str] = "open"
    priority: Optional[str] = "medium"
    category: Optional[str] = None
    assigned_to_id: Optional[UUID] = None


class TicketCreate(TicketBase):
    client_id: Optional[UUID] = None
    related_type: Optional[str] = None
    related_id: Optional[str] = None
    inbox_address: Optional[str] = None
    sender_email: Optional[str] = None


class TicketUpdate(BaseModel):
    subject: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    priority: Optional[str] = None
    category: Optional[str] = None
    assigned_to_id: Optional[UUID] = None


class TicketResponse(BaseModel):
    id: UUID
    client_id: Optional[UUID] = None
    subject: str
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = "open"
    priority: Optional[str] = "medium"
    category: Optional[str] = None
    owner_user_id: Optional[UUID] = None
    assigned_to: Optional[UUID] = None
    source: Optional[str] = "portal"
    sender_email: Optional[str] = None
    inbox_address: Optional[str] = None
    related_type: Optional[str] = None
    related_id: Optional[str] = None
    sla_hours: Optional[int] = None
    sla_due_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
