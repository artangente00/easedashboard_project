"""Document domain models: client_documents, forms_resource_documents."""

from datetime import date, datetime
from typing import Optional
from uuid import UUID

from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    text,
)
from sqlalchemy.dialects.postgresql import JSON, UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.enums import (
    ClientDocumentCategory,
    FormsResourceCategory,
    FormsResourceStatus,
)


# ============================================
# CLIENT DOCUMENTS
# ============================================


class ClientDocument(Base):
    """Client-uploaded documents (formation docs, licensing, financials, etc.)."""

    __tablename__ = "client_documents"
    __table_args__ = (
        Index("idx_client_documents_client_id", "client_id"),
        Index("idx_client_documents_category", "category"),
        Index("idx_client_documents_mcr_period_id", "mcr_period_id"),
        Index(
            "idx_client_documents_mcr_category_period",
            "category",
            "mcr_year",
            "mcr_quarter",
        ),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE", onupdate="NO ACTION"),
        nullable=False,
    )
    category: Mapped[ClientDocumentCategory] = mapped_column(nullable=False)
    file_name: Mapped[str] = mapped_column(String, nullable=False)
    file_path: Mapped[str] = mapped_column(String, nullable=False)
    file_size: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    file_type: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    uploaded_by: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", onupdate="NO ACTION"),
        nullable=True,
    )
    mcr_period_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("mcr_periods.id", ondelete="SET NULL", onupdate="NO ACTION"),
        nullable=True,
    )
    mcr_year: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    mcr_quarter: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    document_type: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        server_default=text("now()"),
        nullable=True,
    )
    updated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        server_default=text("now()"),
        nullable=True,
    )


# ============================================
# FORMS & RESOURCE DOCUMENTS
# ============================================


class FormsResourceDocument(Base):
    """Forms, templates, checklists and resource documents shared with clients."""

    __tablename__ = "forms_resource_documents"
    __table_args__ = (
        Index("idx_forms_resource_client_id", "client_id"),
        Index("idx_forms_resource_category", "category"),
        Index("idx_forms_resource_status", "status_tag"),
        Index("idx_forms_resource_is_internal", "is_internal"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
    )

    title: Mapped[str] = mapped_column(String, nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    category: Mapped[FormsResourceCategory] = mapped_column(nullable=False)

    # Tag columns stored as JSON arrays
    topic_tags: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    state_tags: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    audience_tags: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    doc_type_tags: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    service_line_tags: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    internal_document_tags: Mapped[Optional[dict]] = mapped_column(JSON, nullable=True)
    status_tag: Mapped[FormsResourceStatus] = mapped_column(
        default=FormsResourceStatus.DRAFT,
        server_default="DRAFT",
        nullable=False,
    )

    is_internal: Mapped[bool] = mapped_column(
        Boolean,
        default=False,
        server_default="false",
        nullable=False,
    )

    owner: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    effective_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    next_review_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)

    file_url: Mapped[str] = mapped_column(String, nullable=False)
    original_file_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=text("now()"),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=text("now()"),
        nullable=False,
    )


__all__ = [
    "ClientDocument",
    "FormsResourceDocument",
]
