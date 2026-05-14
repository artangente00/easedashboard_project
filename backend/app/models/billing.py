"""Billing domain models: billing_items, invoices."""

from datetime import date, datetime
from decimal import Decimal
from typing import Optional
from uuid import UUID

from sqlalchemy import (
    Date,
    DateTime,
    ForeignKey,
    Index,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    text,
)
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import (
    BillingItemType,
    BillingStatus,
    InvoiceStatus,
)


# ============================================
# BILLING ITEMS
# ============================================


class BillingItem(Base):
    """Individual billing line items linked to filing requests, RA services, and invoices."""

    __tablename__ = "billing_items"
    __table_args__ = (
        Index("idx_billing_items_client_id", "client_id"),
        Index("idx_billing_items_filing_request_id", "filing_request_id"),
        Index("idx_billing_items_ra_service_id", "ra_service_id"),
        Index("idx_billing_items_invoice_id", "invoice_id"),
        Index("idx_billing_items_type", "type"),
    )

    billing_item_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
    )
    filing_request_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey(
            "filing_requests.filing_request_id",
            ondelete="SET NULL",
        ),
        nullable=True,
    )
    ra_service_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey(
            "registered_agent_services.ra_service_id",
            ondelete="SET NULL",
        ),
        nullable=True,
    )
    invoice_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("invoices.invoice_id", ondelete="SET NULL"),
        nullable=True,
    )

    description: Mapped[str] = mapped_column(String, nullable=False)
    type: Mapped[BillingItemType] = mapped_column(nullable=False)

    # Cost breakdown
    provider_cost: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(10, 2), nullable=True
    )
    state_fee: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(10, 2), nullable=True
    )
    elite_margin: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    total_amount: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)

    # Status
    billing_status: Mapped[Optional[BillingStatus]] = mapped_column(
        default=BillingStatus.READY_FOR_BILLING,
        server_default="READY_FOR_BILLING",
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
        nullable=False,
    )

    # Relationships
    invoice: Mapped[Optional["Invoice"]] = relationship(
        back_populates="billing_items",
    )


# ============================================
# INVOICES
# ============================================


class Invoice(Base):
    """Client invoices aggregating billing items."""

    __tablename__ = "invoices"
    __table_args__ = (
        Index("idx_invoices_client_id", "client_id"),
        Index("idx_invoices_status", "status"),
        Index("idx_invoices_invoice_number", "invoice_number"),
        Index("idx_invoices_due_date", "due_date"),
    )

    invoice_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
    )
    invoice_number: Mapped[str] = mapped_column(
        String, unique=True, nullable=False
    )

    # Totals
    subtotal: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    tax: Mapped[Decimal] = mapped_column(
        Numeric(10, 2), default=Decimal("0"), server_default="0", nullable=False
    )
    total: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)

    # Status and dates
    status: Mapped[InvoiceStatus] = mapped_column(
        default=InvoiceStatus.DRAFT,
        server_default="DRAFT",
        nullable=False,
    )
    issue_date: Mapped[date] = mapped_column(Date, nullable=False)
    due_date: Mapped[date] = mapped_column(Date, nullable=False)
    paid_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)

    # Metadata
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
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

    # Relationships
    billing_items: Mapped[list["BillingItem"]] = relationship(
        back_populates="invoice",
    )


__all__ = [
    "BillingItem",
    "Invoice",
]
