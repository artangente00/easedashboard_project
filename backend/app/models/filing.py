"""Filing domain models: MCR filings, state filings, filing requests, RA services, and filing queue."""

from datetime import date, datetime
from decimal import Decimal
from typing import TYPE_CHECKING, Optional
from uuid import UUID

from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import (
    DomesticOrForeign,
    ExpediteLevel,
    FilingDeliveryMethod,
    FilingQueueStatus,
    FilingRequestStatus,
    FilingStatus,
    FilingType,
    RABillingAnchorType,
    RAServiceDocumentType,
    RAServiceStatus,
)

if TYPE_CHECKING:
    pass


# ============================================
# MCR PERIODS & FILINGS
# ============================================


class McrPeriod(Base):
    """MCR reporting periods (quarterly) per client."""

    __tablename__ = "mcr_periods"
    __table_args__ = (
        UniqueConstraint(
            "client_id",
            "year",
            "quarter",
            name="mcr_periods_client_year_quarter_unique",
        ),
        Index("idx_mcr_periods_client_year", "client_id", "year"),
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
    year: Mapped[int] = mapped_column(Integer, nullable=False)
    quarter: Mapped[str] = mapped_column(String, nullable=False)
    period_start: Mapped[date] = mapped_column(Date, nullable=False)
    period_end: Mapped[date] = mapped_column(Date, nullable=False)
    due_date: Mapped[date] = mapped_column(Date, nullable=False)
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

    # Relationships — same file
    filings: Mapped[list["McrFiling"]] = relationship(
        back_populates="period",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class McrFiling(Base):
    """Individual MCR filing records per state/license within a period."""

    __tablename__ = "mcr_filings"
    __table_args__ = (
        UniqueConstraint(
            "period_id",
            "state_code",
            "license_id",
            name="mcr_filings_period_state_license_unique",
        ),
        Index("idx_mcr_filings_period_id", "period_id"),
        Index("idx_mcr_filings_client_id", "client_id"),
        Index("idx_mcr_filings_status", "status"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    period_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("mcr_periods.id", ondelete="CASCADE", onupdate="NO ACTION"),
        nullable=False,
    )
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        nullable=False,
    )
    state_code: Mapped[str] = mapped_column(String, nullable=False)
    license_id: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    license_type: Mapped[str] = mapped_column(String, nullable=False)
    filing_type: Mapped[str] = mapped_column(
        String, default="Standard MCR", server_default="Standard MCR", nullable=False,
    )
    status: Mapped[FilingStatus] = mapped_column(
        default=FilingStatus.NOT_STARTED,
        server_default="not_started",
        nullable=False,
    )
    due_date: Mapped[date] = mapped_column(Date, nullable=False)
    filed_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    is_late: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false", nullable=False)
    confirmation_number: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    owner_user_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", onupdate="NO ACTION"),
        nullable=True,
    )
    client_email_sent_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    notes: Mapped[Optional[str]] = mapped_column(String, nullable=True)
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

    # Relationships — same file
    period: Mapped["McrPeriod"] = relationship(back_populates="filings")
    activities: Mapped[list["McrFilingActivity"]] = relationship(
        back_populates="filing",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    attachments: Mapped[list["McrFilingAttachment"]] = relationship(
        back_populates="filing",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class McrFilingActivity(Base):
    """Activity log entries for MCR filings."""

    __tablename__ = "mcr_filing_activities"
    __table_args__ = (
        Index("idx_mcr_filing_activities_filing_id", "filing_id"),
        Index("idx_mcr_filing_activities_timestamp", "timestamp"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    filing_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("mcr_filings.id", ondelete="CASCADE", onupdate="NO ACTION"),
        nullable=False,
    )
    user_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", onupdate="NO ACTION"),
        nullable=True,
    )
    action: Mapped[str] = mapped_column(String, nullable=False)
    details: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    timestamp: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        server_default=text("now()"),
        nullable=True,
    )

    # Relationships
    filing: Mapped["McrFiling"] = relationship(back_populates="activities")


class McrFilingAttachment(Base):
    """File attachments for MCR filings."""

    __tablename__ = "mcr_filing_attachments"
    __table_args__ = (
        Index("idx_mcr_filing_attachments_filing_id", "filing_id"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    filing_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("mcr_filings.id", ondelete="CASCADE", onupdate="NO ACTION"),
        nullable=False,
    )
    type: Mapped[str] = mapped_column(String, nullable=False)
    file_name: Mapped[str] = mapped_column(String, nullable=False)
    file_path: Mapped[str] = mapped_column(String, nullable=False)
    file_size: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    file_type: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    uploaded_by: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", onupdate="NO ACTION"),
        nullable=True,
    )
    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        server_default=text("now()"),
        nullable=True,
    )

    # Relationships
    filing: Mapped["McrFiling"] = relationship(back_populates="attachments")


# ============================================
# STATE FILING PERIODS & FILINGS
# ============================================


class StateFilingPeriod(Base):
    """State filing periods (annual) per client."""

    __tablename__ = "state_filing_periods"
    __table_args__ = (
        UniqueConstraint(
            "client_id",
            "year",
            name="state_filing_periods_client_year_unique",
        ),
        Index("idx_state_filing_periods_client_year", "client_id", "year"),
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
    year: Mapped[int] = mapped_column(Integer, nullable=False)
    period_start: Mapped[date] = mapped_column(Date, nullable=False)
    period_end: Mapped[date] = mapped_column(Date, nullable=False)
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

    # Relationships — same file
    filings: Mapped[list["StateFiling"]] = relationship(
        back_populates="period",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class StateFiling(Base):
    """Individual state filing records within a period."""

    __tablename__ = "state_filings"
    __table_args__ = (
        UniqueConstraint(
            "period_id",
            "license_name",
            name="state_filings_period_license_unique",
        ),
        Index("idx_state_filings_period_id", "period_id"),
        Index("idx_state_filings_client_id", "client_id"),
        Index("idx_state_filings_status", "status"),
        Index("idx_state_filings_license_order_id", "license_order_id"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    period_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("state_filing_periods.id", ondelete="CASCADE", onupdate="NO ACTION"),
        nullable=False,
    )
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        nullable=False,
    )
    license_name: Mapped[str] = mapped_column(String, nullable=False)
    license_order_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("company_license_orders.id", ondelete="SET NULL", onupdate="NO ACTION"),
        nullable=True,
    )
    report_name: Mapped[str] = mapped_column(String, nullable=False)
    report_due_date: Mapped[date] = mapped_column(Date, nullable=False)
    status: Mapped[FilingStatus] = mapped_column(
        default=FilingStatus.NOT_STARTED,
        server_default="not_started",
        nullable=False,
    )
    filed_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    is_late: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false", nullable=False)
    confirmation_number: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    owner_user_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", onupdate="NO ACTION"),
        nullable=True,
    )
    client_email_sent_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    notes: Mapped[Optional[str]] = mapped_column(String, nullable=True)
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

    # Relationships — same file
    period: Mapped["StateFilingPeriod"] = relationship(back_populates="filings")
    activities: Mapped[list["StateFilingActivity"]] = relationship(
        back_populates="filing",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    attachments: Mapped[list["StateFilingAttachment"]] = relationship(
        back_populates="filing",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class StateFilingActivity(Base):
    """Activity log entries for state filings."""

    __tablename__ = "state_filing_activities"
    __table_args__ = (
        Index("idx_state_filing_activities_filing_id", "filing_id"),
        Index("idx_state_filing_activities_timestamp", "timestamp"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    filing_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("state_filings.id", ondelete="CASCADE", onupdate="NO ACTION"),
        nullable=False,
    )
    user_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", onupdate="NO ACTION"),
        nullable=True,
    )
    action: Mapped[str] = mapped_column(String, nullable=False)
    details: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    timestamp: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        server_default=text("now()"),
        nullable=True,
    )

    # Relationships
    filing: Mapped["StateFiling"] = relationship(back_populates="activities")


class StateFilingAttachment(Base):
    """File attachments for state filings."""

    __tablename__ = "state_filing_attachments"
    __table_args__ = (
        Index("idx_state_filing_attachments_filing_id", "filing_id"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    filing_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("state_filings.id", ondelete="CASCADE", onupdate="NO ACTION"),
        nullable=False,
    )
    type: Mapped[str] = mapped_column(String, nullable=False)
    file_name: Mapped[str] = mapped_column(String, nullable=False)
    file_path: Mapped[str] = mapped_column(String, nullable=False)
    file_size: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    file_type: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    uploaded_by: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", onupdate="NO ACTION"),
        nullable=True,
    )
    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        server_default=text("now()"),
        nullable=True,
    )

    # Relationships
    filing: Mapped["StateFiling"] = relationship(back_populates="attachments")


# ============================================
# FILING REQUESTS (Elite Registered Agent)
# ============================================


class FilingRequest(Base):
    """Filing requests for state registrations, DBAs, amendments, etc."""

    __tablename__ = "filing_requests"
    __table_args__ = (
        Index("idx_filing_requests_client_id", "client_id"),
        Index("idx_filing_requests_status", "status"),
        Index("idx_filing_requests_filing_type", "filing_type"),
        Index("idx_filing_requests_jurisdiction", "jurisdiction"),
    )

    filing_request_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
    )
    filing_type: Mapped[FilingType] = mapped_column(nullable=False)
    jurisdiction: Mapped[str] = mapped_column(String, nullable=False)
    entity_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    entity_type: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    domestic_or_foreign: Mapped[Optional[DomesticOrForeign]] = mapped_column(nullable=True)
    expedite_level: Mapped[ExpediteLevel] = mapped_column(nullable=False)
    delivery_method: Mapped[FilingDeliveryMethod] = mapped_column(nullable=False)
    additional_parameters: Mapped[Optional[dict]] = mapped_column(JSONB, nullable=True)

    # Fee resolution fields
    fee_scenario_key: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    state_fee: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 2), nullable=True)
    elite_margin: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 2), nullable=True)
    total_client_charge: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 2), nullable=True)

    # Status and workflow
    status: Mapped[FilingRequestStatus] = mapped_column(
        default=FilingRequestStatus.DRAFT,
        server_default="DRAFT",
        nullable=False,
    )
    created_by: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", ondelete="SET NULL"),
        nullable=True,
    )
    assigned_to: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", ondelete="SET NULL"),
        nullable=True,
    )

    # Fulfillment tracking
    submitted_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    accepted_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    rejected_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    rejection_reason: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    confirmation_number: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=text("now()"),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=text("now()"),
        onupdate=text("now()"),
        nullable=False,
    )

    # Relationships — same file
    filing_queue: Mapped[list["FilingQueueItem"]] = relationship(
        back_populates="filing_request",
    )


# ============================================
# REGISTERED AGENT SERVICES
# ============================================


class RegisteredAgentService(Base):
    """Registered agent service records per client entity/jurisdiction."""

    __tablename__ = "registered_agent_services"
    __table_args__ = (
        Index("idx_ra_services_client_id", "client_id"),
        Index("idx_ra_services_status", "status"),
        Index("idx_ra_services_jurisdiction", "jurisdiction"),
        Index("idx_ra_services_next_billing_date", "next_billing_date"),
        Index("idx_ra_services_filing_type", "filing_type"),
        Index("idx_ra_services_deleted_at", "deleted_at"),
        Index("idx_ra_services_task_id", "task_id"),
    )

    ra_service_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
    )
    entity_name: Mapped[str] = mapped_column(String, nullable=False)
    entity_type: Mapped[str] = mapped_column(String, nullable=False)
    jurisdiction: Mapped[str] = mapped_column(String, nullable=False)
    domestic_or_foreign: Mapped[DomesticOrForeign] = mapped_column(nullable=False)

    # Pricing
    provider_cost: Mapped[Decimal] = mapped_column(
        Numeric(10, 2), default=Decimal("45.00"), server_default="45.00", nullable=False,
    )
    elite_margin: Mapped[Decimal] = mapped_column(
        Numeric(10, 2), default=Decimal("80.00"), server_default="80.00", nullable=False,
    )
    client_annual_fee: Mapped[Decimal] = mapped_column(
        Numeric(10, 2), default=Decimal("125.00"), server_default="125.00", nullable=False,
    )

    # Billing configuration
    billing_cycle: Mapped[str] = mapped_column(
        String, default="ANNUAL", server_default="ANNUAL", nullable=False,
    )
    started_ra_on: Mapped[date] = mapped_column(Date, nullable=False)
    billing_anchor_type: Mapped[RABillingAnchorType] = mapped_column(
        default=RABillingAnchorType.ANNIVERSARY,
        server_default="ANNIVERSARY",
        nullable=False,
    )
    billing_anchor_value: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    next_billing_date: Mapped[date] = mapped_column(Date, nullable=False)

    # Status
    status: Mapped[RAServiceStatus] = mapped_column(
        default=RAServiceStatus.PENDING,
        server_default="PENDING",
        nullable=False,
    )

    # Filing service configuration
    filing_type: Mapped[Optional[FilingType]] = mapped_column(
        default=FilingType.PERIODIC_REPORT,
        server_default="PERIODIC_REPORT",
        nullable=True,
    )
    dba_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    expedite_level: Mapped[Optional[ExpediteLevel]] = mapped_column(
        default=ExpediteLevel.STANDARD,
        server_default="STANDARD",
        nullable=True,
    )
    delivery_method: Mapped[Optional[FilingDeliveryMethod]] = mapped_column(
        default=FilingDeliveryMethod.ONLINE,
        server_default="ONLINE",
        nullable=True,
    )

    # Metadata
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    deleted_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )
    task_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        nullable=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=text("now()"),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=text("now()"),
        onupdate=text("now()"),
        nullable=False,
    )

    # Relationships — same file
    documents: Mapped[list["RaServiceDocument"]] = relationship(
        back_populates="ra_service",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    filing_queue: Mapped[list["FilingQueueItem"]] = relationship(
        back_populates="ra_service",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


# ============================================
# RA SERVICE DOCUMENTS
# ============================================


class RaServiceDocument(Base):
    """Documents received for registered agent services (annual reports, tax notices, etc.)."""

    __tablename__ = "ra_service_documents"
    __table_args__ = (
        Index("idx_ra_service_documents_ra_service_id", "ra_service_id"),
        Index("idx_ra_service_documents_document_type", "document_type"),
    )

    document_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    ra_service_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("registered_agent_services.ra_service_id", ondelete="CASCADE"),
        nullable=False,
    )
    document_type: Mapped[RAServiceDocumentType] = mapped_column(nullable=False)
    file_name: Mapped[str] = mapped_column(String, nullable=False)
    file_path: Mapped[str] = mapped_column(String, nullable=False)
    file_url: Mapped[str] = mapped_column(String, nullable=False)
    file_size: Mapped[int] = mapped_column(Integer, nullable=False)
    mime_type: Mapped[str] = mapped_column(String, nullable=False)
    received_date: Mapped[date] = mapped_column(Date, nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    uploaded_by: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", ondelete="SET NULL"),
        nullable=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=text("now()"),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=text("now()"),
        onupdate=text("now()"),
        nullable=False,
    )

    # Relationships
    ra_service: Mapped["RegisteredAgentService"] = relationship(back_populates="documents")


# ============================================
# FILING QUEUE
# ============================================


class FilingQueueItem(Base):
    """Queue of upcoming filings generated from RA services."""

    __tablename__ = "filing_queue"
    __table_args__ = (
        Index("idx_filing_queue_ra_service_id", "ra_service_id"),
        Index("idx_filing_queue_status", "status"),
        Index("idx_filing_queue_due_date", "due_date"),
        Index("idx_filing_queue_earliest_filing_date", "earliest_filing_date"),
        Index("idx_filing_queue_jurisdiction", "jurisdiction"),
        Index("idx_filing_queue_filing_request_id", "filing_request_id"),
    )

    queue_item_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    ra_service_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("registered_agent_services.ra_service_id", ondelete="CASCADE"),
        nullable=False,
    )
    filing_type: Mapped[FilingType] = mapped_column(
        default=FilingType.PERIODIC_REPORT,
        server_default="PERIODIC_REPORT",
        nullable=False,
    )
    jurisdiction: Mapped[str] = mapped_column(String, nullable=False)
    entity_name: Mapped[str] = mapped_column(String, nullable=False)
    entity_type: Mapped[str] = mapped_column(String, nullable=False)
    due_date: Mapped[date] = mapped_column(Date, nullable=False)
    earliest_filing_date: Mapped[date] = mapped_column(Date, nullable=False)
    status: Mapped[FilingQueueStatus] = mapped_column(
        default=FilingQueueStatus.PENDING,
        server_default="PENDING",
        nullable=False,
    )
    filing_request_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("filing_requests.filing_request_id", ondelete="SET NULL"),
        nullable=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=text("now()"),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=text("now()"),
        onupdate=text("now()"),
        nullable=False,
    )

    # Relationships
    ra_service: Mapped["RegisteredAgentService"] = relationship(back_populates="filing_queue")
    filing_request: Mapped[Optional["FilingRequest"]] = relationship(back_populates="filing_queue")


__all__ = [
    "McrPeriod",
    "McrFiling",
    "McrFilingActivity",
    "McrFilingAttachment",
    "StateFilingPeriod",
    "StateFiling",
    "StateFilingActivity",
    "StateFilingAttachment",
    "FilingRequest",
    "RegisteredAgentService",
    "RaServiceDocument",
    "FilingQueueItem",
]
