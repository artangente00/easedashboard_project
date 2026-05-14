"""Audit-log models: user_activity_logs.

TaskAuditLog lives in task.py and is NOT defined here.
"""

from datetime import datetime
from typing import Optional
from uuid import UUID

from sqlalchemy import DateTime, ForeignKey, Index, String, Text, func, text
from sqlalchemy.dialects.postgresql import JSON, UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class UserActivityLog(Base):
    """public.user_activity_logs -- Tracks user actions across the application."""

    __tablename__ = "user_activity_logs"
    __table_args__ = (
        Index("idx_user_activity_logs_timestamp", "timestamp"),
        Index("idx_user_activity_logs_user_id", "user_id"),
        Index("idx_user_activity_logs_clerk_user_id", "clerk_user_id"),
        Index("idx_user_activity_logs_action_type", "action_type"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    timestamp: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    user_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", ondelete="SET NULL", onupdate="NO ACTION"),
        nullable=True,
    )
    clerk_user_id: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    user_email: Mapped[str] = mapped_column(
        Text, nullable=False, server_default=text("''")
    )
    user_name: Mapped[str] = mapped_column(
        Text, nullable=False, server_default=text("''")
    )
    user_role: Mapped[str] = mapped_column(
        Text, nullable=False, server_default=text("''")
    )

    action_type: Mapped[str] = mapped_column(Text, nullable=False)
    action: Mapped[str] = mapped_column(
        Text, nullable=False, server_default=text("''")
    )
    description: Mapped[str] = mapped_column(
        Text, nullable=False, server_default=text("''")
    )

    ip_address: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    user_agent: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    metadata_: Mapped[Optional[dict]] = mapped_column(
        "metadata", JSON, nullable=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # Relationship back to public.users
    user: Mapped[Optional["PublicUser"]] = relationship(
        "PublicUser",
        back_populates="user_activity_logs",
    )


__all__ = [
    "UserActivityLog",
]
