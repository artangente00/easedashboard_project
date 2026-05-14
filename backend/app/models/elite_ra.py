"""Elite Registered Agent domain models: sos_filings, elite_pricing,
service_orders, no_charge_rules, volume_discount_tiers, tenant_settings,
service_order_activity_log, service_order_notes."""

from datetime import date, datetime
from decimal import Decimal
from typing import Optional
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
    CheckConstraint,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import SoftDeleteMixin


# ============================================
# SOS FILINGS (replaces state_rules)
# ============================================


class SosFiling(SoftDeleteMixin, Base):
    """Unified SoS filing requirements. One row per
    (state, filing_type, entity_type, domestic_foreign).
    Replaces the old state_rules table."""

    __tablename__ = "sos_filings"
    __table_args__ = (
        # Unique constraint is now a functional index (migration 097)
        # with COALESCE(county_or_locality, '') to handle NULLs properly.
        CheckConstraint(
            "filing_type IN ("
            "'registered_agent', 'corp_annual_report', 'llc_annual_report', "
            "'dba_trade_name', 'amendment', 'change_of_agent', 'dissolution', "
            "'withdrawal', 'foreign_qualification', 'conversion', "
            "'reinstatement', 'certificate_of_good_standing', "
            "'miscellaneous', 'other')",
            name="chk_sos_filings_filing_type",
        ),
        CheckConstraint(
            "domestic_foreign IN ('domestic', 'foreign', 'both')",
            name="chk_sos_filings_domestic_foreign",
        ),
        Index("idx_sos_filings_tenant_state", "tenant_id", "state_code"),
        Index("idx_sos_filings_tenant_type", "tenant_id", "filing_type"),
        Index("idx_sos_filings_tenant_state_type", "tenant_id", "state_code", "filing_type"),
        Index("idx_sos_filings_tenant_type_entity_dom", "tenant_id", "filing_type", "entity_type_applicability", "domestic_foreign"),
        Index("idx_sos_filings_deleted_at", "deleted_at"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"),
    )
    tenant_id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), nullable=False)

    # Jurisdiction
    state_code: Mapped[str] = mapped_column(String(2), nullable=False)
    state_name: Mapped[str] = mapped_column(String(100), nullable=False)
    county_or_locality: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)

    # Filing classification
    filing_type: Mapped[str] = mapped_column(String(50), nullable=False)
    entity_type_applicability: Mapped[str] = mapped_column(String(20), nullable=False)
    domestic_foreign: Mapped[str] = mapped_column(String(10), nullable=False)
    display_name: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)

    # Fee structure (3 speed tiers)
    fee_standard: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 2), nullable=True)
    fee_expedited: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 2), nullable=True)
    fee_same_day: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 2), nullable=True)
    fee_online: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 2), nullable=True)
    fee_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Processing times
    processing_days_standard: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    processing_days_expedited: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    processing_days_same_day: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    same_day_available: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false")

    # Filing methods
    filing_method_online: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false")
    filing_method_paper: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true")
    filing_method_fax: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false")

    # Deadline / renewal info
    filing_frequency: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    filing_pattern: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)
    fixed_month: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    fixed_day: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    biennial_parity: Mapped[Optional[str]] = mapped_column(String(4), nullable=True)
    grace_period_days: Mapped[int] = mapped_column(Integer, default=0, server_default="0")
    no_filing_required: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false")

    # Forms & agency
    required_forms: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    filing_agency: Mapped[str] = mapped_column(String(200), default="Secretary of State", server_default="Secretary of State")
    agency_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    publication_required: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false")

    # Metadata
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true")
    fee_last_verified: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    verification_source: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"), nullable=False)


# ============================================
# ELITE PRICING
# ============================================


class ElitePricing(SoftDeleteMixin, Base):
    """EASE Elite RA service pricing. One row per service_type."""

    __tablename__ = "elite_pricing"
    __table_args__ = (
        UniqueConstraint("tenant_id", "service_type", name="uq_elite_pricing_tenant_service"),
        Index("idx_elite_pricing_tenant", "tenant_id"),
        Index("idx_elite_pricing_deleted_at", "deleted_at"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"),
    )
    tenant_id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), nullable=False)
    service_type: Mapped[str] = mapped_column(String(50), nullable=False)
    service_label: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    fee_amount: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    fee_frequency: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true")
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"), nullable=False)


# ============================================
# SERVICE ORDERS
# ============================================


class ServiceOrder(SoftDeleteMixin, Base):
    """Individual filing service orders with cost breakdown, status workflow,
    Stripe integration, document attachments, and renewal chaining."""

    __tablename__ = "service_orders"
    __table_args__ = (
        CheckConstraint(
            "status IN ("
            "'pending_invoice', 'invoice_sent', 'paid', 'ready_to_file', "
            "'assigned', 'in_progress', 'submitted_to_state', 'completed', "
            "'on_hold', 'overdue', 'pending_approval')",
            name="chk_service_orders_status",
        ),
        CheckConstraint("speed_tier IN ('standard', 'expedited', 'same_day')", name="chk_service_orders_speed_tier"),
        CheckConstraint("priority IN ('normal', 'high', 'urgent')", name="chk_service_orders_priority"),
        Index("idx_service_orders_tenant_client", "tenant_id", "client_id"),
        Index("idx_service_orders_tenant_status", "tenant_id", "status"),
        Index("idx_service_orders_tenant_assigned", "tenant_id", "assigned_to"),
        Index("idx_service_orders_tenant_jurisdiction", "tenant_id", "jurisdiction_code"),
        Index("idx_service_orders_tenant_due_date", "tenant_id", "due_date"),
        Index("idx_service_orders_tenant_type_status", "tenant_id", "filing_type", "status"),
        Index("idx_service_orders_deleted_at", "deleted_at"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"),
    )
    tenant_id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), nullable=False)
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), ForeignKey("clients.id", ondelete="RESTRICT"), nullable=False,
    )
    filing_type: Mapped[str] = mapped_column(String(50), nullable=False)
    jurisdiction_code: Mapped[str] = mapped_column(String(2), nullable=False)
    jurisdiction_name: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    county_or_locality: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    entity_type: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    entity_name: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    domestic_foreign: Mapped[Optional[str]] = mapped_column(String(10), nullable=True)
    speed_tier: Mapped[str] = mapped_column(String(15), default="standard", server_default="standard")
    dba_name: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    confirmation_number: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)

    # Cost breakdown
    state_fee: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 2), nullable=True)
    elite_fee: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 2), nullable=True)
    discount_amount: Mapped[Decimal] = mapped_column(Numeric(10, 2), default=Decimal("0"), server_default="0")
    discount_type: Mapped[Optional[str]] = mapped_column(String(10), nullable=True)
    discount_billing_code: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)
    total_amount: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 2), nullable=True)

    # Status & workflow
    status: Mapped[str] = mapped_column(String(30), nullable=False, default="pending_invoice", server_default="pending_invoice")
    assigned_to: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True), ForeignKey("public_users.id", ondelete="SET NULL"), nullable=True,
    )
    priority: Mapped[str] = mapped_column(String(10), default="normal", server_default="normal")
    due_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    requires_approval: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false")

    # Stripe
    stripe_invoice_id: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    stripe_payment_intent_id: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    stripe_subscription_id: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)

    # Documents
    documents: Mapped[Optional[dict]] = mapped_column(JSONB, server_default=text("'[]'::jsonb"), nullable=True)

    # Notes & tracking
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    internal_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"), nullable=False)
    created_by: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True), ForeignKey("public_users.id", ondelete="SET NULL"), nullable=True,
    )

    # Renewal chain
    parent_order_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True), ForeignKey("service_orders.id", ondelete="SET NULL"), nullable=True,
    )
    next_order_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True), ForeignKey("service_orders.id", ondelete="SET NULL"), nullable=True,
    )

    # Related task
    task_id: Mapped[Optional[UUID]] = mapped_column(PG_UUID(as_uuid=True), nullable=True)

    # Relationships
    parent_order: Mapped[Optional["ServiceOrder"]] = relationship(
        foreign_keys=[parent_order_id], remote_side="ServiceOrder.id", uselist=False,
    )
    next_order: Mapped[Optional["ServiceOrder"]] = relationship(
        foreign_keys=[next_order_id], remote_side="ServiceOrder.id", uselist=False,
    )


# ============================================
# NO-CHARGE RULES
# ============================================


class NoChargeRule(SoftDeleteMixin, Base):
    """No-charge / comp scenarios for Elite RA billing engine."""

    __tablename__ = "no_charge_rules"
    __table_args__ = (
        UniqueConstraint("organization_id", "billing_code", name="uq_no_charge_rules_billing_code"),
        Index("idx_no_charge_rules_tenant", "organization_id"),
        Index("idx_no_charge_rules_deleted_at", "deleted_at"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"),
    )
    organization_id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), nullable=False)
    billing_code: Mapped[str] = mapped_column(String(30), nullable=False)
    scenario_name: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    waiver_type: Mapped[Optional[str]] = mapped_column(String(20), nullable=True)
    max_amount: Mapped[Optional[Decimal]] = mapped_column(Numeric(10, 2), nullable=True)
    frequency_limit: Mapped[Optional[str]] = mapped_column(String(50), nullable=True)
    approval_required: Mapped[bool] = mapped_column(Boolean, default=False, server_default="false")
    approver_role: Mapped[Optional[str]] = mapped_column(String(30), nullable=True)
    auto_apply_condition: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"), nullable=False)


# ============================================
# VOLUME DISCOUNT TIERS
# ============================================


class VolumeDiscountTier(SoftDeleteMixin, Base):
    """Volume discount tiers: 5-9 = 10%, 10-24 = 15%, 25+ = 20%.
    Applies to service fees only, never state fees."""

    __tablename__ = "volume_discount_tiers"
    __table_args__ = (
        Index("idx_volume_discount_tiers_tenant", "tenant_id"),
        Index("idx_volume_discount_tiers_deleted_at", "deleted_at"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"),
    )
    tenant_id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), nullable=False)
    min_entities: Mapped[int] = mapped_column(Integer, nullable=False)
    max_entities: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    discount_percent: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False)
    applies_to: Mapped[str] = mapped_column(String(20), default="service_fee", server_default="service_fee")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, server_default="true")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"), nullable=False)


# ============================================
# TENANT SETTINGS
# ============================================


class TenantSetting(SoftDeleteMixin, Base):
    """Lightweight key-value settings for tenant-level config."""

    __tablename__ = "tenant_settings"
    __table_args__ = (
        UniqueConstraint("tenant_id", "key", name="uq_tenant_settings_tenant_key"),
        Index("idx_tenant_settings_tenant", "tenant_id"),
        Index("idx_tenant_settings_deleted_at", "deleted_at"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"),
    )
    tenant_id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), nullable=False)
    key: Mapped[str] = mapped_column(Text, nullable=False)
    value: Mapped[str] = mapped_column(Text, nullable=False, server_default="true")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"), nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"), nullable=False)


# ============================================
# SERVICE ORDER ACTIVITY LOG
# ============================================


class ServiceOrderActivityLog(SoftDeleteMixin, Base):
    """Audit trail for service order events."""

    __tablename__ = "service_order_activity_log"
    __table_args__ = (
        Index("ix_so_activity_log_order_created", "service_order_id", "created_at"),
        Index("idx_so_activity_log_tenant", "tenant_id"),
        Index("idx_service_order_activity_log_deleted_at", "deleted_at"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"),
    )
    tenant_id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), nullable=False)
    service_order_id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), nullable=False, index=True)
    event_type: Mapped[str] = mapped_column(String(50), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    performed_by: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    metadata_: Mapped[Optional[dict]] = mapped_column("metadata", JSONB, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"), nullable=False)


# ============================================
# SERVICE ORDER NOTES
# ============================================


class ServiceOrderNote(SoftDeleteMixin, Base):
    """Notes attached to service orders (internal and client-facing)."""

    __tablename__ = "service_order_notes"
    __table_args__ = (
        Index("ix_so_notes_order_created", "service_order_id", "created_at"),
        Index("idx_so_notes_tenant", "tenant_id"),
        Index("idx_service_order_notes_deleted_at", "deleted_at"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"),
    )
    tenant_id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), nullable=False)
    service_order_id: Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), nullable=False, index=True)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    is_internal: Mapped[bool] = mapped_column(Boolean, nullable=False, server_default="true")
    created_by: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"), nullable=False)


__all__ = [
    "SosFiling",
    "ElitePricing",
    "ServiceOrder",
    "NoChargeRule",
    "VolumeDiscountTier",
    "TenantSetting",
    "ServiceOrderActivityLog",
    "ServiceOrderNote",
]
