"""Public-schema user and invitation models.

Auth-schema (Supabase/GoTrue) models have been removed -- they are managed
by Supabase and do not belong in the application ORM layer.
"""

from datetime import datetime
from typing import Optional

from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    Index,
    Text,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from uuid import UUID

from app.core.database import Base


# =============================================================================
# PUBLIC SCHEMA MODELS
# =============================================================================


class PublicUser(Base):
    """public_users -- Application user profile (formerly @@map("users") with
    explicit public schema; now uses default schema)."""

    __tablename__ = "public_users"
    __table_args__ = (
        Index("idx_users_client_id", "client_id"),
        Index("idx_users_email", "email"),
        Index("idx_users_role", "role"),
        Index("idx_users_username", "username"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
    )
    username: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    email: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    first_name: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    last_name: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    role: Mapped[str] = mapped_column(Text, nullable=False)
    client_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", onupdate="NO ACTION"),
        nullable=True,
    )
    cognito_sub: Mapped[Optional[str]] = mapped_column(
        Text, unique=True, nullable=True
    )
    clerk_org_id: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_ease_team: Mapped[Optional[bool]] = mapped_column(
        Boolean, nullable=True, server_default=text("false")
    )
    phone: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    title: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    department: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    profile_picture: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    billing_access: Mapped[Optional[bool]] = mapped_column(
        Boolean, nullable=True, server_default=text("false")
    )
    fulfillment_contact: Mapped[Optional[bool]] = mapped_column(
        Boolean, nullable=True, server_default=text("false")
    )
    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=True
    )
    updated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=True
    )

    # Relationship to user_activity_logs (defined in audit_log.py via FK side)
    user_activity_logs: Mapped[list["UserActivityLog"]] = relationship(
        back_populates="user",
    )


class Invitation(Base):
    """invitations -- Pending user invitations."""

    __tablename__ = "invitations"
    __table_args__ = (
        Index("idx_invitations_token", "token"),
        Index("idx_invitations_email", "email"),
        Index("idx_invitations_status", "status"),
        Index("idx_invitations_client_id", "client_id"),
        Index("idx_invitations_is_ease_team", "is_ease_team"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    token: Mapped[str] = mapped_column(Text, unique=True, nullable=False)
    email: Mapped[str] = mapped_column(Text, nullable=False)
    role: Mapped[str] = mapped_column(Text, nullable=False)
    client_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=True,
    )
    is_ease_team: Mapped[Optional[bool]] = mapped_column(
        Boolean, nullable=True, server_default=text("false")
    )
    invited_by: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(
        Text, nullable=False, server_default=text("'pending'")
    )
    expires_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )
    accepted_by: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    accepted_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=True
    )
    updated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=True
    )


# ---------------------------------------------------------------------------
# Module-level exports
# ---------------------------------------------------------------------------

__all__ = [
    "PublicUser",
    "Invitation",
]
