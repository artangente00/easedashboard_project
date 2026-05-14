"""Module table models — Phase 5 (cross-cutting module layer).

assessments          Unified top-level for all 8 assessment types
assessment_findings  Individual findings within an assessment
corrective_actions   Cross-cutting remediation (QC, exam, regulatory)
regulatory_actions   Enforcement actions — C&D, consent orders, MOU
qc_plans             QC program config per client
mlo_training_records Individual MLO CE records
client_vendors       Vendor management with RLS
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

_PK   = lambda: mapped_column(PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
_UUID = lambda: PG_UUID(as_uuid=True)
_NOW  = lambda: mapped_column(DateTime(timezone=True), server_default=text("now()"))


class Assessment(Base):
    __tablename__ = "assessments"
    __table_args__ = (
        Index("idx_assessments_client_id", "client_id"),
        Index("idx_assessments_type", "assessment_type"),
        Index("idx_assessments_status", "status"),
        Index("idx_assessments_scheduled_date", "scheduled_date"),
        Index("idx_assessments_obligation_id", "obligation_id"),
    )
    id:                  Mapped[UUID]  = _PK()
    client_id:           Mapped[UUID]  = mapped_column(_UUID(), ForeignKey("clients.id", ondelete="CASCADE"), nullable=False)
    assessment_type:     Mapped[str]   = mapped_column(Text, nullable=False)
    assessment_name:     Mapped[str]   = mapped_column(Text, nullable=False)
    status:              Mapped[str]   = mapped_column(Text, nullable=False, default="Scheduled")
    scheduled_date:      Mapped[Optional[date]]     = mapped_column(Date)
    start_date:          Mapped[Optional[date]]     = mapped_column(Date)
    completion_date:     Mapped[Optional[date]]     = mapped_column(Date)
    next_due_date:       Mapped[Optional[date]]     = mapped_column(Date)
    frequency:           Mapped[str]   = mapped_column(Text, nullable=False, default="Annual")
    assigned_analyst_id: Mapped[Optional[UUID]]     = mapped_column(_UUID())
    overall_result:      Mapped[Optional[str]]      = mapped_column(Text)
    risk_rating:         Mapped[Optional[str]]      = mapped_column(Text)
    finding_count:       Mapped[int]   = mapped_column(Integer, nullable=False, default=0)
    open_findings:       Mapped[int]   = mapped_column(Integer, nullable=False, default=0)
    obligation_id:       Mapped[Optional[UUID]]     = mapped_column(_UUID(), ForeignKey("obligations.id", ondelete="SET NULL"))
    detail_table:        Mapped[Optional[str]]      = mapped_column(Text)
    detail_id:           Mapped[Optional[UUID]]     = mapped_column(_UUID())
    notes:               Mapped[Optional[str]]      = mapped_column(Text)
    created_at:          Mapped[datetime] = _NOW()
    updated_at:          Mapped[datetime] = _NOW()
    deleted_at:          Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))


class AssessmentFinding(Base):
    __tablename__ = "assessment_findings"
    __table_args__ = (
        Index("idx_assessment_findings_assessment_id", "assessment_id"),
        Index("idx_assessment_findings_client_id", "client_id"),
        Index("idx_assessment_findings_status", "status"),
    )
    id:                    Mapped[UUID]  = _PK()
    assessment_id:         Mapped[UUID]  = mapped_column(_UUID(), ForeignKey("assessments.id", ondelete="CASCADE"), nullable=False)
    client_id:             Mapped[UUID]  = mapped_column(_UUID(), ForeignKey("clients.id", ondelete="CASCADE"), nullable=False)
    finding_code:          Mapped[Optional[str]]  = mapped_column(Text)
    finding_text:          Mapped[str]   = mapped_column(Text, nullable=False)
    severity:              Mapped[str]   = mapped_column(Text, nullable=False, default="Minor")
    status:                Mapped[str]   = mapped_column(Text, nullable=False, default="Open")
    due_date:              Mapped[Optional[date]]     = mapped_column(Date)
    resolved_date:         Mapped[Optional[date]]     = mapped_column(Date)
    corrective_action_id:  Mapped[Optional[UUID]]     = mapped_column(_UUID())
    notes:                 Mapped[Optional[str]]      = mapped_column(Text)
    created_at:            Mapped[datetime] = _NOW()
    updated_at:            Mapped[datetime] = _NOW()


class CorrectiveAction(Base):
    __tablename__ = "corrective_actions"
    __table_args__ = (
        Index("idx_corrective_actions_client_id", "client_id"),
        Index("idx_corrective_actions_status", "status"),
        Index("idx_corrective_actions_due_date", "due_date"),
        Index("idx_corrective_actions_source_type", "source_type"),
    )
    id:                Mapped[UUID]  = _PK()
    client_id:         Mapped[UUID]  = mapped_column(_UUID(), ForeignKey("clients.id", ondelete="CASCADE"), nullable=False)
    source_type:       Mapped[str]   = mapped_column(Text, nullable=False)
    source_entity_id:  Mapped[Optional[UUID]]     = mapped_column(_UUID())
    title:             Mapped[str]   = mapped_column(Text, nullable=False)
    description:       Mapped[Optional[str]]      = mapped_column(Text)
    priority:          Mapped[str]   = mapped_column(Text, nullable=False, default="Medium")
    status:            Mapped[str]   = mapped_column(Text, nullable=False, default="Open")
    assigned_to:       Mapped[Optional[UUID]]     = mapped_column(_UUID())
    due_date:          Mapped[Optional[date]]     = mapped_column(Date)
    completed_date:    Mapped[Optional[date]]     = mapped_column(Date)
    evidence_required: Mapped[bool]  = mapped_column(Boolean, nullable=False, default=True)
    evidence_doc_id:   Mapped[Optional[UUID]]     = mapped_column(_UUID())
    verified_by:       Mapped[Optional[UUID]]     = mapped_column(_UUID())
    verified_at:       Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    obligation_id:     Mapped[Optional[UUID]]     = mapped_column(_UUID(), ForeignKey("obligations.id", ondelete="SET NULL"))
    notes:             Mapped[Optional[str]]      = mapped_column(Text)
    created_at:        Mapped[datetime] = _NOW()
    updated_at:        Mapped[datetime] = _NOW()
    deleted_at:        Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))


class RegulatoryAction(Base):
    __tablename__ = "regulatory_actions"
    __table_args__ = (
        Index("idx_regulatory_actions_client_id", "client_id"),
        Index("idx_regulatory_actions_status", "status"),
        Index("idx_regulatory_actions_state", "state"),
    )
    id:                       Mapped[UUID]  = _PK()
    client_id:                Mapped[UUID]  = mapped_column(_UUID(), ForeignKey("clients.id", ondelete="CASCADE"), nullable=False)
    action_type:              Mapped[str]   = mapped_column(Text, nullable=False)
    issuing_agency:           Mapped[str]   = mapped_column(Text, nullable=False)
    state:                    Mapped[Optional[str]]  = mapped_column(String(2))
    action_date:              Mapped[date]  = mapped_column(Date, nullable=False)
    effective_date:           Mapped[Optional[date]] = mapped_column(Date)
    resolution_date:          Mapped[Optional[date]] = mapped_column(Date)
    status:                   Mapped[str]   = mapped_column(Text, nullable=False, default="Active")
    description:              Mapped[str]   = mapped_column(Text, nullable=False)
    fine_amount:              Mapped[Optional[float]] = mapped_column(Numeric(12, 2))
    fine_paid_date:           Mapped[Optional[date]] = mapped_column(Date)
    public_record:            Mapped[bool]  = mapped_column(Boolean, nullable=False, default=False)
    nmls_case_number:         Mapped[Optional[str]]  = mapped_column(Text)
    response_due_date:        Mapped[Optional[date]] = mapped_column(Date)
    corrective_actions_count: Mapped[int]   = mapped_column(Integer, nullable=False, default=0)
    open_ca_count:            Mapped[int]   = mapped_column(Integer, nullable=False, default=0)
    obligation_id:            Mapped[Optional[UUID]] = mapped_column(_UUID(), ForeignKey("obligations.id", ondelete="SET NULL"))
    notes:                    Mapped[Optional[str]]  = mapped_column(Text)
    created_at:               Mapped[datetime] = _NOW()
    updated_at:               Mapped[datetime] = _NOW()
    deleted_at:               Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))


class QcPlan(Base):
    __tablename__ = "qc_plans"
    __table_args__ = (
        Index("idx_qc_plans_client_id", "client_id"),
    )
    id:                   Mapped[UUID]  = _PK()
    client_id:            Mapped[UUID]  = mapped_column(_UUID(), ForeignKey("clients.id", ondelete="CASCADE"), nullable=False, unique=True)
    plan_status:          Mapped[str]   = mapped_column(Text, nullable=False, default="Draft")
    cycle_frequency:      Mapped[str]   = mapped_column(Text, nullable=False, default="Quarterly")
    target_sample_rate:   Mapped[float] = mapped_column(Numeric(5, 2), nullable=False, default=10.0)
    min_sample_size:      Mapped[int]   = mapped_column(Integer, nullable=False, default=10)
    loan_types_in_scope:  Mapped[list]  = mapped_column(ARRAY(Text), nullable=False, default=list)
    reviewer_name:        Mapped[Optional[str]]  = mapped_column(Text)
    plan_effective_date:  Mapped[Optional[date]] = mapped_column(Date)
    plan_expiration_date: Mapped[Optional[date]] = mapped_column(Date)
    last_updated_by:      Mapped[Optional[UUID]] = mapped_column(_UUID())
    notes:                Mapped[Optional[str]]  = mapped_column(Text)
    created_at:           Mapped[datetime] = _NOW()
    updated_at:           Mapped[datetime] = _NOW()


class MloTrainingRecord(Base):
    __tablename__ = "mlo_training_records"
    __table_args__ = (
        UniqueConstraint("client_id", "mlo_id", "training_year", name="uq_mlo_training_client_mlo_year"),
        Index("idx_mlo_training_client_id", "client_id"),
        Index("idx_mlo_training_year", "training_year"),
        Index("idx_mlo_training_status", "ce_status"),
    )
    id:                  Mapped[UUID]  = _PK()
    client_id:           Mapped[UUID]  = mapped_column(_UUID(), ForeignKey("clients.id", ondelete="CASCADE"), nullable=False)
    mlo_id:              Mapped[str]   = mapped_column(Text, nullable=False)
    mlo_name:            Mapped[str]   = mapped_column(Text, nullable=False)
    nmls_id:             Mapped[Optional[str]]  = mapped_column(Text)
    training_year:       Mapped[int]   = mapped_column(Integer, nullable=False)
    ce_hours_required:   Mapped[float] = mapped_column(Numeric(4, 1), nullable=False, default=8.0)
    ce_hours_completed:  Mapped[float] = mapped_column(Numeric(4, 1), nullable=False, default=0.0)
    ce_deadline:         Mapped[Optional[date]] = mapped_column(Date)
    ce_status:           Mapped[str]   = mapped_column(Text, nullable=False, default="Not Started")
    provider:            Mapped[Optional[str]]  = mapped_column(Text)
    completion_date:     Mapped[Optional[date]] = mapped_column(Date)
    certificate_doc_id:  Mapped[Optional[UUID]] = mapped_column(_UUID())
    obligation_id:       Mapped[Optional[UUID]] = mapped_column(_UUID(), ForeignKey("obligations.id", ondelete="SET NULL"))
    notes:               Mapped[Optional[str]]  = mapped_column(Text)
    created_at:          Mapped[datetime] = _NOW()
    updated_at:          Mapped[datetime] = _NOW()


class ClientVendor(Base):
    __tablename__ = "client_vendors"
    __table_args__ = (
        Index("idx_client_vendors_client_id", "client_id"),
        Index("idx_client_vendors_status", "status"),
        Index("idx_client_vendors_risk_rating", "risk_rating"),
        Index("idx_client_vendors_next_review", "next_review_date"),
    )
    id:                    Mapped[UUID]  = _PK()
    client_id:             Mapped[UUID]  = mapped_column(_UUID(), ForeignKey("clients.id", ondelete="CASCADE"), nullable=False)
    vendor_name:           Mapped[str]   = mapped_column(Text, nullable=False)
    vendor_type:           Mapped[str]   = mapped_column(Text, nullable=False, default="Technology")
    services_provided:     Mapped[Optional[str]]   = mapped_column(Text)
    primary_contact:       Mapped[Optional[dict]]  = mapped_column(JSONB)
    contract_start_date:   Mapped[Optional[date]]  = mapped_column(Date)
    contract_end_date:     Mapped[Optional[date]]  = mapped_column(Date)
    contract_value:        Mapped[Optional[float]] = mapped_column(Numeric(12, 2))
    renewal_notice_days:   Mapped[int]   = mapped_column(Integer, nullable=False, default=30)
    due_diligence_status:  Mapped[str]   = mapped_column(Text, nullable=False, default="Pending")
    last_review_date:      Mapped[Optional[date]]  = mapped_column(Date)
    next_review_date:      Mapped[Optional[date]]  = mapped_column(Date)
    risk_rating:           Mapped[str]   = mapped_column(Text, nullable=False, default="Low")
    is_critical_vendor:    Mapped[bool]  = mapped_column(Boolean, nullable=False, default=False)
    status:                Mapped[str]   = mapped_column(Text, nullable=False, default="Active")
    obligation_id:         Mapped[Optional[UUID]]  = mapped_column(_UUID(), ForeignKey("obligations.id", ondelete="SET NULL"))
    notes:                 Mapped[Optional[str]]   = mapped_column(Text)
    created_at:            Mapped[datetime] = _NOW()
    updated_at:            Mapped[datetime] = _NOW()
    deleted_at:            Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
