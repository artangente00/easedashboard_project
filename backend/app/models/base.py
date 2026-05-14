"""Base model mixins with common columns for all tables."""

from datetime import datetime
from typing import Optional
from uuid import UUID, uuid4

from sqlalchemy import DateTime, text, func
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class TimestampMixin:
    """Mixin providing id (UUID PK), created_at, updated_at, deleted_at columns."""

    id: Mapped[UUID] = mapped_column(
        primary_key=True,
        default=uuid4,
        server_default=text("gen_random_uuid()"),
    )
    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=True,
    )
    updated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=True,
    )
    deleted_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )


class SoftDeleteMixin:
    """Mixin that adds deleted_at column and a helper to build the soft-delete filter.

    Usage in raw SQL queries:
        WHERE deleted_at IS NULL

    Usage in ORM queries:
        query = select(MyModel).where(MyModel.not_deleted())
    """

    deleted_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True,
    )

    @classmethod
    def not_deleted(cls):
        """Return a SQLAlchemy filter expression: deleted_at IS NULL."""
        return cls.deleted_at.is_(None)


__all__ = ["Base", "TimestampMixin", "SoftDeleteMixin"]
