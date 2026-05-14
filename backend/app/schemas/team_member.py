from __future__ import annotations

from datetime import datetime
from typing import Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr


class TeamMemberBase(BaseModel):
    first_name: str
    last_name: str
    email: EmailStr
    role: Optional[str] = "team_member"
    title: Optional[str] = None
    phone: Optional[str] = None
    department: Optional[str] = None
    is_active: bool = True


class TeamMemberCreate(TeamMemberBase):
    organization_id: Optional[UUID] = None


class TeamMemberUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[EmailStr] = None
    role: Optional[str] = None
    title: Optional[str] = None
    phone: Optional[str] = None
    department: Optional[str] = None
    is_active: Optional[bool] = None


class TeamMemberResponse(TeamMemberBase):
    id: UUID
    organization_id: Optional[UUID] = None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)
