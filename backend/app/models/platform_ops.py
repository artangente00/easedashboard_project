"""Platform Operations models — Phase 6 (managed service business layer).

service_agreements       MSA tracking per client
agreement_line_items     Per-service billing line items
client_lifecycle_events  CRM pipeline event log (immutable)
client_onboarding_steps  Structured onboarding checklist
notification_preferences Per-client alert routing configuration
proof_of_value_reports   Monthly value reporting
billing_cycles           Monthly billing records with LO band tracking
onboarding_templates     Standard onboarding checklist templates
"""
from __future__ import annotations
from datetime import date, datetime
from typing import Optional
from uuid import UUID

from sqlalchemy import (Boolean, Date, DateTime, ForeignKey, Index, Integer,
                        Numeric, String, Text, UniqueConstraint, text)
from sqlalchemy.dialects.postgresql import ARRAY, JSONB, UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base

_PK  = lambda: mapped_column(PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
_U   = lambda: PG_UUID(as_uuid=True)
_NOW = lambda: mapped_column(DateTime(timezone=True), server_default=text("now()"))


class ServiceAgreement(Base):
    __tablename__ = "service_agreements"
    __table_args__ = (
        Index("idx_service_agreements_client_id", "client_id"),
        Index("idx_service_agreements_tier", "tier"),
        Index("idx_service_agreements_status", "status"),
    )
    id:                   Mapped[UUID]  = _PK()
    client_id:            Mapped[UUID]  = mapped_column(_U(), ForeignKey("clients.id", ondelete="CASCADE"), nullable=False, unique=True)
    tier:                 Mapped[str]   = mapped_column(Text, nullable=False, default="Grow")
    payment_model:        Mapped[str]   = mapped_column(Text, nullable=False, default="Subscription")
    monthly_base_fee:     Mapped[float] = mapped_column(Numeric(10,2), nullable=False, default=0)
    hourly_rate:          Mapped[Optional[float]] = mapped_column(Numeric(8,2))
    lo_band:              Mapped[Optional[str]]   = mapped_column(Text)
    lo_band_monthly_fee:  Mapped[Optional[float]] = mapped_column(Numeric(10,2))
    current_lo_count:     Mapped[int]   = mapped_column(Integer, nullable=False, default=0)
    agreement_start_date: Mapped[date]  = mapped_column(Date, nullable=False)
    initial_term_months:  Mapped[int]   = mapped_column(Integer, nullable=False, default=12)
    auto_renews:          Mapped[bool]  = mapped_column(Boolean, nullable=False, default=True)
    renewal_notice_days:  Mapped[int]   = mapped_column(Integer, nullable=False, default=90)
    next_renewal_date:    Mapped[Optional[date]] = mapped_column(Date)
    termination_date:     Mapped[Optional[date]] = mapped_column(Date)
    billing_day_of_month: Mapped[int]   = mapped_column(Integer, nullable=False, default=1)
    net_payment_days:     Mapped[int]   = mapped_column(Integer, nullable=False, default=30)
    late_fee_pct:         Mapped[float] = mapped_column(Numeric(4,2), nullable=False, default=1.5)
    last_tier_review:     Mapped[Optional[date]] = mapped_column(Date)
    next_tier_review:     Mapped[Optional[date]] = mapped_column(Date)
    status:               Mapped[str]   = mapped_column(Text, nullable=False, default="Active")
    signed_by_client:     Mapped[Optional[str]]  = mapped_column(Text)
    signed_date:          Mapped[Optional[date]]  = mapped_column(Date)
    contract_doc_id:      Mapped[Optional[UUID]]  = mapped_column(_U())
    notes:                Mapped[Optional[str]]   = mapped_column(Text)
    created_at:           Mapped[datetime] = _NOW()
    updated_at:           Mapped[datetime] = _NOW()


class AgreementLineItem(Base):
    __tablename__ = "agreement_line_items"
    __table_args__ = (
        Index("idx_agreement_line_items_agreement_id", "agreement_id"),
        Index("idx_agreement_line_items_client_id", "client_id"),
    )
    id:           Mapped[UUID]  = _PK()
    agreement_id: Mapped[UUID]  = mapped_column(_U(), ForeignKey("service_agreements.id", ondelete="CASCADE"), nullable=False)
    client_id:    Mapped[UUID]  = mapped_column(_U(), ForeignKey("clients.id", ondelete="CASCADE"), nullable=False)
    service_name: Mapped[str]   = mapped_column(Text, nullable=False)
    service_code: Mapped[Optional[str]]  = mapped_column(Text)
    billing_type: Mapped[str]   = mapped_column(Text, nullable=False, default="Subscription")
    unit_price:   Mapped[float] = mapped_column(Numeric(10,2), nullable=False, default=0)
    quantity:     Mapped[float] = mapped_column(Numeric(8,2), nullable=False, default=1)
    frequency:    Mapped[str]   = mapped_column(Text, nullable=False, default="Monthly")
    is_active:    Mapped[bool]  = mapped_column(Boolean, nullable=False, default=True)
    start_date:   Mapped[Optional[date]] = mapped_column(Date)
    end_date:     Mapped[Optional[date]] = mapped_column(Date)
    notes:        Mapped[Optional[str]]  = mapped_column(Text)
    created_at:   Mapped[datetime] = _NOW()
    updated_at:   Mapped[datetime] = _NOW()


class ClientLifecycleEvent(Base):
    __tablename__ = "client_lifecycle_events"
    __table_args__ = (
        Index("idx_lifecycle_events_client_id", "client_id"),
        Index("idx_lifecycle_events_event_type", "event_type"),
        Index("idx_lifecycle_events_event_date", "event_date"),
    )
    id:          Mapped[UUID]  = _PK()
    client_id:   Mapped[UUID]  = mapped_column(_U(), ForeignKey("clients.id", ondelete="CASCADE"), nullable=False)
    event_type:  Mapped[str]   = mapped_column(Text, nullable=False)
    from_stage:  Mapped[Optional[str]] = mapped_column(Text)
    to_stage:    Mapped[Optional[str]] = mapped_column(Text)
    from_tier:   Mapped[Optional[str]] = mapped_column(Text)
    to_tier:     Mapped[Optional[str]] = mapped_column(Text)
    reason:      Mapped[Optional[str]] = mapped_column(Text)
    recorded_by: Mapped[Optional[UUID]] = mapped_column(_U())
    event_date:  Mapped[date]  = mapped_column(Date, nullable=False, server_default=text("CURRENT_DATE"))
    notes:       Mapped[Optional[str]] = mapped_column(Text)
    created_at:  Mapped[datetime] = _NOW()


class ClientOnboardingStep(Base):
    __tablename__ = "client_onboarding_steps"
    __table_args__ = (
        Index("idx_onboarding_steps_client_id", "client_id"),
        Index("idx_onboarding_steps_status", "status"),
    )
    id:             Mapped[UUID]  = _PK()
    client_id:      Mapped[UUID]  = mapped_column(_U(), ForeignKey("clients.id", ondelete="CASCADE"), nullable=False)
    step_name:      Mapped[str]   = mapped_column(Text, nullable=False)
    step_category:  Mapped[str]   = mapped_column(Text, nullable=False, default="Setup")
    description:    Mapped[Optional[str]] = mapped_column(Text)
    display_order:  Mapped[int]   = mapped_column(Integer, nullable=False, default=0)
    status:         Mapped[str]   = mapped_column(Text, nullable=False, default="Pending")
    assigned_to:    Mapped[Optional[UUID]] = mapped_column(_U())
    due_date:       Mapped[Optional[date]] = mapped_column(Date)
    completed_date: Mapped[Optional[date]] = mapped_column(Date)
    completed_by:   Mapped[Optional[UUID]] = mapped_column(_U())
    is_required:    Mapped[bool]  = mapped_column(Boolean, nullable=False, default=True)
    notes:          Mapped[Optional[str]] = mapped_column(Text)
    created_at:     Mapped[datetime] = _NOW()
    updated_at:     Mapped[datetime] = _NOW()


class NotificationPreference(Base):
    __tablename__ = "notification_preferences"
    __table_args__ = (
        UniqueConstraint("client_id", "alert_category", name="uq_notif_pref_client_category"),
        Index("idx_notification_prefs_client_id", "client_id"),
    )
    id:                 Mapped[UUID]  = _PK()
    client_id:          Mapped[UUID]  = mapped_column(_U(), ForeignKey("clients.id", ondelete="CASCADE"), nullable=False)
    alert_category:     Mapped[str]   = mapped_column(Text, nullable=False)
    email_enabled:      Mapped[bool]  = mapped_column(Boolean, nullable=False, default=True)
    email_recipients:   Mapped[list]  = mapped_column(ARRAY(Text), nullable=False, default=list)
    sms_enabled:        Mapped[bool]  = mapped_column(Boolean, nullable=False, default=False)
    sms_recipients:     Mapped[list]  = mapped_column(ARRAY(Text), nullable=False, default=list)
    in_app_enabled:     Mapped[bool]  = mapped_column(Boolean, nullable=False, default=True)
    slack_enabled:      Mapped[bool]  = mapped_column(Boolean, nullable=False, default=False)
    slack_webhook:      Mapped[Optional[str]] = mapped_column(Text)
    notify_critical:    Mapped[bool]  = mapped_column(Boolean, nullable=False, default=True)
    notify_high:        Mapped[bool]  = mapped_column(Boolean, nullable=False, default=True)
    notify_medium:      Mapped[bool]  = mapped_column(Boolean, nullable=False, default=True)
    notify_low:         Mapped[bool]  = mapped_column(Boolean, nullable=False, default=False)
    advance_days:       Mapped[int]   = mapped_column(Integer, nullable=False, default=30)
    digest_mode:        Mapped[bool]  = mapped_column(Boolean, nullable=False, default=False)
    digest_hour:        Mapped[Optional[int]] = mapped_column(Integer, default=8)
    created_at:         Mapped[datetime] = _NOW()
    updated_at:         Mapped[datetime] = _NOW()


class ProofOfValueReport(Base):
    __tablename__ = "proof_of_value_reports"
    __table_args__ = (
        UniqueConstraint("client_id", "report_period", name="uq_pov_client_period"),
        Index("idx_pov_reports_client_id", "client_id"),
        Index("idx_pov_reports_period", "report_period"),
        Index("idx_pov_reports_status", "status"),
    )
    id:                     Mapped[UUID]  = _PK()
    client_id:              Mapped[UUID]  = mapped_column(_U(), ForeignKey("clients.id", ondelete="CASCADE"), nullable=False)
    report_period:          Mapped[str]   = mapped_column(Text, nullable=False)
    period_start:           Mapped[date]  = mapped_column(Date, nullable=False)
    period_end:             Mapped[date]  = mapped_column(Date, nullable=False)
    status:                 Mapped[str]   = mapped_column(Text, nullable=False, default="Draft")
    licenses_obtained:      Mapped[int]   = mapped_column(Integer, nullable=False, default=0)
    licenses_renewed:       Mapped[int]   = mapped_column(Integer, nullable=False, default=0)
    filings_submitted:      Mapped[int]   = mapped_column(Integer, nullable=False, default=0)
    tasks_completed:        Mapped[int]   = mapped_column(Integer, nullable=False, default=0)
    tickets_resolved:       Mapped[int]   = mapped_column(Integer, nullable=False, default=0)
    obligations_fulfilled:  Mapped[int]   = mapped_column(Integer, nullable=False, default=0)
    assessments_completed:  Mapped[int]   = mapped_column(Integer, nullable=False, default=0)
    deficiencies_resolved:  Mapped[int]   = mapped_column(Integer, nullable=False, default=0)
    health_score_start:     Mapped[Optional[int]] = mapped_column(Integer)
    health_score_end:       Mapped[Optional[int]] = mapped_column(Integer)
    health_score_delta:     Mapped[Optional[int]] = mapped_column(Integer)
    executive_summary:      Mapped[Optional[str]] = mapped_column(Text)
    highlights:             Mapped[dict]  = mapped_column(JSONB, nullable=False, default=list)
    upcoming_deadlines:     Mapped[dict]  = mapped_column(JSONB, nullable=False, default=list)
    prepared_by:            Mapped[Optional[UUID]] = mapped_column(_U())
    reviewed_by:            Mapped[Optional[UUID]] = mapped_column(_U())
    delivered_at:           Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    delivered_to:           Mapped[list]  = mapped_column(ARRAY(Text), nullable=False, default=list)
    s3_path:                Mapped[Optional[str]] = mapped_column(Text)
    created_at:             Mapped[datetime] = _NOW()
    updated_at:             Mapped[datetime] = _NOW()


class BillingCycle(Base):
    __tablename__ = "billing_cycles"
    __table_args__ = (
        UniqueConstraint("client_id", "cycle_period", name="uq_billing_client_period"),
        Index("idx_billing_cycles_client_id", "client_id"),
        Index("idx_billing_cycles_status", "status"),
        Index("idx_billing_cycles_due_date", "due_date"),
    )
    id:                   Mapped[UUID]  = _PK()
    client_id:            Mapped[UUID]  = mapped_column(_U(), ForeignKey("clients.id", ondelete="CASCADE"), nullable=False)
    agreement_id:         Mapped[UUID]  = mapped_column(_U(), ForeignKey("service_agreements.id", ondelete="CASCADE"), nullable=False)
    cycle_period:         Mapped[str]   = mapped_column(Text, nullable=False)
    period_start:         Mapped[date]  = mapped_column(Date, nullable=False)
    period_end:           Mapped[date]  = mapped_column(Date, nullable=False)
    base_fee:             Mapped[float] = mapped_column(Numeric(10,2), nullable=False, default=0)
    lo_band_fee:          Mapped[float] = mapped_column(Numeric(10,2), nullable=False, default=0)
    lo_count_start:       Mapped[int]   = mapped_column(Integer, nullable=False, default=0)
    lo_count_end:         Mapped[int]   = mapped_column(Integer, nullable=False, default=0)
    lo_count_peak:        Mapped[int]   = mapped_column(Integer, nullable=False, default=0)
    hourly_hours_logged:  Mapped[float] = mapped_column(Numeric(8,2), nullable=False, default=0)
    hourly_amount:        Mapped[float] = mapped_column(Numeric(10,2), nullable=False, default=0)
    prepaid_amount:       Mapped[float] = mapped_column(Numeric(10,2), nullable=False, default=0)
    subtotal:             Mapped[float] = mapped_column(Numeric(10,2), nullable=False, default=0)
    adjustments:          Mapped[float] = mapped_column(Numeric(10,2), nullable=False, default=0)
    total_due:            Mapped[float] = mapped_column(Numeric(10,2), nullable=False, default=0)
    status:               Mapped[str]   = mapped_column(Text, nullable=False, default="Open")
    invoiced_at:          Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    due_date:             Mapped[Optional[date]] = mapped_column(Date)
    paid_at:              Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    payment_method:       Mapped[Optional[str]] = mapped_column(Text)
    invoice_doc_id:       Mapped[Optional[UUID]] = mapped_column(_U())
    notes:                Mapped[Optional[str]] = mapped_column(Text)
    created_at:           Mapped[datetime] = _NOW()
    updated_at:           Mapped[datetime] = _NOW()


class OnboardingTemplate(Base):
    __tablename__ = "onboarding_templates"
    id:            Mapped[UUID]  = _PK()
    template_name: Mapped[str]   = mapped_column(Text, nullable=False, unique=True)
    steps:         Mapped[dict]  = mapped_column(JSONB, nullable=False, default=list)
    applies_to_tier: Mapped[list] = mapped_column(ARRAY(Text), nullable=False, default=list)
    is_default:    Mapped[bool]  = mapped_column(Boolean, nullable=False, default=False)
    created_at:    Mapped[datetime] = _NOW()
    updated_at:    Mapped[datetime] = _NOW()
