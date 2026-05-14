"""Lead management domain models: Lead, LeadNote, LeadActivity, LeadAttachment."""

from datetime import datetime
from typing import Optional
from uuid import UUID

from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    text,
)
from sqlalchemy.dialects.postgresql import ARRAY, JSON, UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import (
    ActivityType,
    AnnualLoanVolumeRange,
    LeadPriority,
    LeadSource,
    LeadStatus,
    RelationshipType,
)


# ============================================
# LEAD
# ============================================


class Lead(Base):
    """Sales lead / prospect record with scoring, tagging, and conversion tracking."""

    __tablename__ = "Lead"
    __table_args__ = (
        Index("idx_leads_status", "status"),
        Index("idx_leads_owner_id", "lead_owner_id"),
        Index("idx_leads_archived", "archived"),
        Index("idx_leads_next_follow_up", "next_follow_up_at"),
        Index("idx_leads_last_activity", "last_activity_at"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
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

    status: Mapped[LeadStatus] = mapped_column(
        default=LeadStatus.LEAD_RECEIVED,
        server_default="LEAD_RECEIVED",
        nullable=False,
    )
    priority: Mapped[LeadPriority] = mapped_column(
        default=LeadPriority.MEDIUM,
        server_default="MEDIUM",
        nullable=False,
    )

    lead_owner_id: Mapped[str] = mapped_column(String, nullable=False)
    lead_owner_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    first_name: Mapped[str] = mapped_column(String, nullable=False)
    last_name: Mapped[str] = mapped_column(String, nullable=False)
    full_name: Mapped[str] = mapped_column(String, nullable=False)

    email: Mapped[str] = mapped_column(String, nullable=False)
    cell_phone: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    business_phone: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    company_name: Mapped[str] = mapped_column(String, nullable=False)
    company_website: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    company_nmls_id: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    relationship_type: Mapped[RelationshipType] = mapped_column(
        default=RelationshipType.PROSPECT,
        server_default="PROSPECT",
        nullable=False,
    )
    lead_source: Mapped[LeadSource] = mapped_column(
        default=LeadSource.OTHER,
        server_default="OTHER",
        nullable=False,
    )
    lead_source_detail: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    interested_in: Mapped[list[str]] = mapped_column(
        ARRAY(String), server_default="{}", nullable=False
    )
    priority_tags: Mapped[list[str]] = mapped_column(
        ARRAY(String), server_default="{}", nullable=False
    )

    lead_score: Mapped[int] = mapped_column(
        Integer, default=0, server_default="0", nullable=False
    )
    company_size_lo_count: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    states_licensed: Mapped[list[str]] = mapped_column(
        ARRAY(String), server_default="{}", nullable=False
    )
    annual_loan_volume_range: Mapped[Optional[AnnualLoanVolumeRange]] = mapped_column(
        default=AnnualLoanVolumeRange.UNKNOWN,
        server_default="UNKNOWN",
        nullable=True,
    )

    subscribe_compliance_digest: Mapped[bool] = mapped_column(
        Boolean, default=True, server_default="true", nullable=False
    )

    how_can_ease_help: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    details_internal: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    next_follow_up_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    last_activity_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    converted_client_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True), nullable=True
    )
    converted_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    watchers: Mapped[list[str]] = mapped_column(
        ARRAY(String), server_default="{}", nullable=False
    )

    archived: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false", nullable=False
    )

    # Relationships
    notes: Mapped[list["LeadNote"]] = relationship(
        back_populates="lead",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    activities: Mapped[list["LeadActivity"]] = relationship(
        back_populates="lead",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    attachments: Mapped[list["LeadAttachment"]] = relationship(
        back_populates="lead",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


# ============================================
# LEAD NOTE
# ============================================


class LeadNote(Base):
    """Free-form notes attached to a lead."""

    __tablename__ = "LeadNote"
    __table_args__ = (
        Index("idx_lead_notes_lead_id", "lead_id"),
        Index("idx_lead_notes_created_at", "created_at"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=text("now()"),
        nullable=False,
    )
    lead_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("Lead.id", ondelete="CASCADE"),
        nullable=False,
    )
    author_id: Mapped[str] = mapped_column(String, nullable=False)
    author_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    note: Mapped[str] = mapped_column(Text, nullable=False)
    is_internal: Mapped[bool] = mapped_column(
        Boolean, default=True, server_default="true", nullable=False
    )

    # Relationships
    lead: Mapped["Lead"] = relationship(back_populates="notes")


# ============================================
# LEAD ACTIVITY
# ============================================


class LeadActivity(Base):
    """Activity log entries for lead interactions (calls, emails, meetings, etc.)."""

    __tablename__ = "LeadActivity"
    __table_args__ = (
        Index("idx_lead_activities_lead_id", "lead_id"),
        Index("idx_lead_activities_timestamp", "timestamp"),
        Index("idx_lead_activities_type", "type"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    timestamp: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=text("now()"),
        nullable=False,
    )
    lead_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("Lead.id", ondelete="CASCADE"),
        nullable=False,
    )
    actor_id: Mapped[str] = mapped_column(String, nullable=False)
    actor_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    type: Mapped[ActivityType] = mapped_column(nullable=False)
    summary: Mapped[str] = mapped_column(String, nullable=False)
    details: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    metadata_: Mapped[Optional[dict]] = mapped_column("metadata", JSON, nullable=True)

    # Relationships
    lead: Mapped["Lead"] = relationship(back_populates="activities")


# ============================================
# LEAD ATTACHMENT
# ============================================


class LeadAttachment(Base):
    """File attachments uploaded to a lead."""

    __tablename__ = "LeadAttachment"
    __table_args__ = (
        Index("idx_lead_attachments_lead_id", "lead_id"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=text("now()"),
        nullable=False,
    )
    lead_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("Lead.id", ondelete="CASCADE"),
        nullable=False,
    )
    uploaded_by_id: Mapped[str] = mapped_column(String, nullable=False)
    uploaded_by: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    file_name: Mapped[str] = mapped_column(String, nullable=False)
    file_url: Mapped[str] = mapped_column(String, nullable=False)
    file_type: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    file_size_bytes: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    # Relationships
    lead: Mapped["Lead"] = relationship(back_populates="attachments")


__all__ = [
    "Lead",
    "LeadNote",
    "LeadActivity",
    "LeadAttachment",
]
