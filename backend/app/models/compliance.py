"""Compliance domain models — bond audits, BSA audits, LO comp audits,
compliance huddles, AuditHound / marketing compliance, examinations,
I-9 audits, and regulatory intelligence.

45 models total.
"""

from datetime import date, datetime
from decimal import Decimal
from typing import Optional
from uuid import UUID

from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    text,
    func,
)
from sqlalchemy.dialects.postgresql import ARRAY, JSONB, UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import (
    # LO Comp enums
    LoCompAuditStatus,
    LoCompVarianceType,
    LoCompVarianceReason,
    LoCompFindingCategory,
    LoCompFindingSeverity,
    LoCompDocumentType,
    LoCompCompEventType,
    # I-9 enums
    I9AuditStatus,
    I9ReviewStatus,
    I9Timeliness,
    I9Section,
    I9IssueCategory,
    I9IssueSeverity,
    I9CorrectionType,
    I9Section3Reason,
    I9DocumentType,
    # Examination enums
    ExamStatus,
    ExamType,
    ExamRiskLevel,
    FindingSeverity,
    FindingStatus,
    RemediationStatus,
    # Regulatory intelligence enums
    EnforcementType,
)


# ============================================================================
# BOND AUDITS  (3 models)
# ============================================================================


class BondAuditRecord(Base):
    """Individual license bond-compliance record within an audit."""

    __tablename__ = "bond_audit_records"
    __table_args__ = (
        Index("idx_bond_audit_records_audit_id", "audit_id"),
        Index("idx_bond_audit_records_license_type", "license_type"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    audit_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("bond_audits.id", ondelete="CASCADE", onupdate="NO ACTION"),
        nullable=False,
    )
    license_type: Mapped[str] = mapped_column(String, nullable=False)
    current_bond_amount: Mapped[Decimal] = mapped_column(
        Numeric(15, 2), nullable=False
    )
    required_bond_amount: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(15, 2), nullable=True
    )
    difference: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(15, 2), nullable=True
    )
    status: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    internal_notes: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    # Loan volume columns
    loan_volume_prior_year: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(15, 2), nullable=True
    )
    loan_volume_prior_calendar_year: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(15, 2), nullable=True
    )
    loan_volume_prior_calendar_year_combination: Mapped[Optional[Decimal]] = (
        mapped_column(Numeric(15, 2), nullable=True)
    )
    loan_volume_prior_calendar_year_banker: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(15, 2), nullable=True
    )
    loan_volume_prior_calendar_year_broker: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(15, 2), nullable=True
    )
    loan_volume_prior_calendar_year_corr_lender: Mapped[Optional[Decimal]] = (
        mapped_column(Numeric(15, 2), nullable=True)
    )
    loan_volume_prior_calendar_year_lender: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(15, 2), nullable=True
    )
    loan_volume_prior_calendar_year_dual: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(15, 2), nullable=True
    )
    aggregate_loan_volume_prior_calendar_year: Mapped[Optional[Decimal]] = (
        mapped_column(Numeric(15, 2), nullable=True)
    )
    sponsored_mlo_count_current_licensing_year: Mapped[Optional[int]] = mapped_column(
        Integer, nullable=True
    )
    total_assets_plus_unpaid_loans_prior_fy: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(15, 2), nullable=True
    )
    loan_volume_brokered: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(15, 2), nullable=True
    )
    loan_volume_funded: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(15, 2), nullable=True
    )
    loan_volume_serviced: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(15, 2), nullable=True
    )
    loan_volume: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(15, 2), nullable=True
    )
    number_of_ny_applications: Mapped[Optional[int]] = mapped_column(
        Integer, nullable=True
    )
    number_of_locations: Mapped[Optional[int]] = mapped_column(
        Integer, nullable=True
    )
    metric1_value: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(15, 2), nullable=True
    )
    metric1_as_of_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    additional_metrics: Mapped[Optional[dict]] = mapped_column(JSONB, nullable=True)

    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=True
    )
    updated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=True
    )

    # Relationships
    bond_audit: Mapped["BondAudit"] = relationship(
        "BondAudit", back_populates="bond_audit_records"
    )


class BondAuditResult(Base):
    """Aggregate results for a bond audit."""

    __tablename__ = "bond_audit_results"
    __table_args__ = (
        Index("idx_bond_audit_results_audit_id", "audit_id"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    audit_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("bond_audits.id", ondelete="CASCADE", onupdate="NO ACTION"),
        unique=True,
        nullable=False,
    )
    total_licenses: Mapped[Optional[int]] = mapped_column(
        Integer, server_default=text("0"), nullable=True
    )
    compliant_licenses: Mapped[Optional[int]] = mapped_column(
        Integer, server_default=text("0"), nullable=True
    )
    non_compliant_licenses: Mapped[Optional[int]] = mapped_column(
        Integer, server_default=text("0"), nullable=True
    )
    total_required_bond: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(15, 2), server_default=text("0"), nullable=True
    )
    total_current_bond: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(15, 2), server_default=text("0"), nullable=True
    )
    total_deficiency: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(15, 2), server_default=text("0"), nullable=True
    )
    recommendations: Mapped[Optional[dict]] = mapped_column(JSONB, nullable=True)

    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=True
    )
    updated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=True
    )

    # Relationships
    bond_audit: Mapped["BondAudit"] = relationship(
        "BondAudit", back_populates="bond_audit_result"
    )


class BondAudit(Base):
    """Top-level bond audit for a client."""

    __tablename__ = "bond_audits"
    __table_args__ = (
        UniqueConstraint("client_id", "audit_id", name="uq_bond_audits_client_audit"),
        Index("idx_bond_audits_audit_id", "audit_id"),
        Index("idx_bond_audits_client_id", "client_id"),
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
    audit_id: Mapped[str] = mapped_column(String, nullable=False)
    is_finalized: Mapped[Optional[bool]] = mapped_column(
        Boolean, server_default=text("false"), nullable=True
    )
    finalized_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    finalized_by: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", onupdate="NO ACTION"),
        nullable=True,
    )
    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=True
    )
    updated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=True
    )

    # Relationships (within this file)
    bond_audit_records: Mapped[list["BondAuditRecord"]] = relationship(
        "BondAuditRecord", back_populates="bond_audit", cascade="all, delete-orphan"
    )
    bond_audit_result: Mapped[Optional["BondAuditResult"]] = relationship(
        "BondAuditResult", back_populates="bond_audit", uselist=False, cascade="all, delete-orphan"
    )


# ============================================================================
# BSA AUDITS  (5 models)
# ============================================================================


class BsaAuditAttachment(Base):
    """File attachment for a BSA audit risk factor."""

    __tablename__ = "bsa_audit_attachments"
    __table_args__ = (
        Index("idx_bsa_audit_attachments_audit_id", "audit_id"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    audit_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("bsa_audits.id", ondelete="CASCADE", onupdate="NO ACTION"),
        nullable=False,
    )
    risk_factor_id: Mapped[str] = mapped_column(String, nullable=False)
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
        DateTime(timezone=True), server_default=func.now(), nullable=True
    )

    # Relationships
    bsa_audit: Mapped["BsaAudit"] = relationship(
        "BsaAudit", back_populates="bsa_audit_attachments"
    )


class BsaAuditComment(Base):
    """Comment on a BSA audit risk factor."""

    __tablename__ = "bsa_audit_comments"
    __table_args__ = (
        Index("idx_bsa_audit_comments_audit_id", "audit_id"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    audit_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("bsa_audits.id", ondelete="CASCADE", onupdate="NO ACTION"),
        nullable=False,
    )
    risk_factor_id: Mapped[str] = mapped_column(String, nullable=False)
    comment: Mapped[str] = mapped_column(String, nullable=False)
    created_by: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", onupdate="NO ACTION"),
        nullable=True,
    )
    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=True
    )
    updated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=True
    )

    # Relationships
    bsa_audit: Mapped["BsaAudit"] = relationship(
        "BsaAudit", back_populates="bsa_audit_comments"
    )


class BsaAuditHistory(Base):
    """Historical record of finalized BSA audits."""

    __tablename__ = "bsa_audit_history"
    __table_args__ = (
        Index("idx_bsa_audit_history_client_id", "client_id"),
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
    audit_id: Mapped[str] = mapped_column(String, nullable=False)
    finalized_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )
    finalized_by: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", onupdate="NO ACTION"),
        nullable=True,
    )
    audit_type: Mapped[str] = mapped_column(
        String, server_default=text("'BSA Risk Assessment'"), nullable=False
    )
    file_name: Mapped[str] = mapped_column(String, nullable=False)
    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=True
    )


class BsaAuditInput(Base):
    """Risk-factor scoring input for a BSA audit."""

    __tablename__ = "bsa_audit_inputs"
    __table_args__ = (
        UniqueConstraint(
            "audit_id", "risk_factor_id", name="uq_bsa_audit_inputs_audit_risk"
        ),
        Index("idx_bsa_audit_inputs_audit_id", "audit_id"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    audit_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("bsa_audits.id", ondelete="CASCADE", onupdate="NO ACTION"),
        nullable=False,
    )
    risk_factor_id: Mapped[str] = mapped_column(String, nullable=False)
    inherent_risk_definition: Mapped[Optional[str]] = mapped_column(
        String, nullable=True
    )
    control_strength: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    likelihood_score: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    impact_score: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    residual_risk: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    residual_score: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=True
    )
    updated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=True
    )

    # Relationships
    bsa_audit: Mapped["BsaAudit"] = relationship(
        "BsaAudit", back_populates="bsa_audit_inputs"
    )


class BsaAudit(Base):
    """Top-level BSA risk assessment audit for a client."""

    __tablename__ = "bsa_audits"
    __table_args__ = (
        UniqueConstraint("client_id", "audit_id", name="uq_bsa_audits_client_audit"),
        Index("idx_bsa_audits_audit_id", "audit_id"),
        Index("idx_bsa_audits_client_id", "client_id"),
        Index("idx_bsa_audits_finalized", "is_finalized"),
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
    audit_id: Mapped[str] = mapped_column(String, nullable=False)
    company_name: Mapped[str] = mapped_column(String, nullable=False)
    nmls_id: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    assessment_period_start: Mapped[Optional[date]] = mapped_column(
        Date, nullable=True
    )
    assessment_period_end: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    reviewer_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    reviewer_role: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    is_finalized: Mapped[Optional[bool]] = mapped_column(
        Boolean, server_default=text("false"), nullable=True
    )
    finalized_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    finalized_by: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", onupdate="NO ACTION"),
        nullable=True,
    )
    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=True
    )
    updated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=True
    )

    # Relationships
    bsa_audit_attachments: Mapped[list["BsaAuditAttachment"]] = relationship(
        "BsaAuditAttachment", back_populates="bsa_audit", cascade="all, delete-orphan"
    )
    bsa_audit_comments: Mapped[list["BsaAuditComment"]] = relationship(
        "BsaAuditComment", back_populates="bsa_audit", cascade="all, delete-orphan"
    )
    bsa_audit_inputs: Mapped[list["BsaAuditInput"]] = relationship(
        "BsaAuditInput", back_populates="bsa_audit", cascade="all, delete-orphan"
    )


# ============================================================================
# LO COMP AUDITS  (5 models)
# ============================================================================


class LoCompAudit(Base):
    """LO compensation compliance audit."""

    __tablename__ = "lo_comp_audits"
    __table_args__ = (
        Index("idx_lo_comp_audits_client_id", "client_id"),
        Index("idx_lo_comp_audits_status", "status"),
        Index("idx_lo_comp_audits_lead_auditor_id", "lead_auditor_id"),
        Index("idx_lo_comp_audits_finalized_at", "finalized_at"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
    )

    name: Mapped[str] = mapped_column(String, nullable=False)
    period_start: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    period_end: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    pay_period_label: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    objective: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    scope_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    status: Mapped[LoCompAuditStatus] = mapped_column(
        String, server_default=text("'DRAFT'"), nullable=False
    )
    risk_rating: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    risk_score: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    sampled_lo_count: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    sampled_loan_count: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    lead_auditor_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", onupdate="NO ACTION"),
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )
    finalized_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    summary_conclusion: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    key_recommendations: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    internal_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    client_summary_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Relationships
    loans: Mapped[list["LoCompAuditLoan"]] = relationship(
        "LoCompAuditLoan", back_populates="audit", cascade="all, delete-orphan"
    )
    findings: Mapped[list["LoCompAuditFinding"]] = relationship(
        "LoCompAuditFinding", back_populates="audit", cascade="all, delete-orphan"
    )
    documents: Mapped[list["LoCompAuditDocument"]] = relationship(
        "LoCompAuditDocument", back_populates="audit", cascade="all, delete-orphan"
    )
    comp_events: Mapped[list["LoCompCompEvent"]] = relationship(
        "LoCompCompEvent", back_populates="audit", cascade="all, delete-orphan"
    )


class LoCompAuditLoan(Base):
    """Individual loan sampled within an LO comp audit."""

    __tablename__ = "lo_comp_audit_loans"
    __table_args__ = (
        Index("idx_lo_comp_audit_loans_audit_id", "audit_id"),
        Index("idx_lo_comp_audit_loans_loan_id", "loan_id"),
        Index("idx_lo_comp_audit_loans_lo_id", "lo_id"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    audit_id: Mapped[str] = mapped_column(
        String,
        ForeignKey("lo_comp_audits.id", ondelete="CASCADE"),
        nullable=False,
    )

    loan_id: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    loan_number: Mapped[str] = mapped_column(String, nullable=False)

    lo_id: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    lo_name: Mapped[str] = mapped_column(String, nullable=False)

    plan_name_snapshot: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    plan_effective_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)

    expected_comp_amount: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(10, 2), nullable=True
    )
    actual_comp_amount: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(10, 2), nullable=True
    )
    variance_amount: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(10, 2), nullable=True
    )

    variance_type: Mapped[Optional[LoCompVarianceType]] = mapped_column(
        String, nullable=True
    )
    variance_reason: Mapped[Optional[LoCompVarianceReason]] = mapped_column(
        String, nullable=True
    )
    variance_reason_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    variance_permissible: Mapped[Optional[bool]] = mapped_column(
        Boolean, nullable=True
    )

    documentation_complete: Mapped[bool] = mapped_column(
        Boolean, server_default=text("false"), nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    audit: Mapped["LoCompAudit"] = relationship(
        "LoCompAudit", back_populates="loans"
    )
    findings: Mapped[list["LoCompAuditFinding"]] = relationship(
        "LoCompAuditFinding", back_populates="loan_audit_loan"
    )


class LoCompAuditFinding(Base):
    """Finding discovered during an LO comp audit."""

    __tablename__ = "lo_comp_audit_findings"
    __table_args__ = (
        Index("idx_lo_comp_audit_findings_audit_id", "audit_id"),
        Index("idx_lo_comp_audit_findings_category", "category"),
        Index("idx_lo_comp_audit_findings_severity", "severity"),
        Index("idx_lo_comp_audit_findings_loan_id", "loan_audit_loan_id"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    audit_id: Mapped[str] = mapped_column(
        String,
        ForeignKey("lo_comp_audits.id", ondelete="CASCADE"),
        nullable=False,
    )

    category: Mapped[LoCompFindingCategory] = mapped_column(String, nullable=False)
    severity: Mapped[LoCompFindingSeverity] = mapped_column(String, nullable=False)

    title: Mapped[str] = mapped_column(String, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)

    reg_citation: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    policy_ref: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    control_impact: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    recommendation: Mapped[str] = mapped_column(Text, nullable=False)
    management_response: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    loan_audit_loan_id: Mapped[Optional[str]] = mapped_column(
        String,
        ForeignKey("lo_comp_audit_loans.id", ondelete="SET NULL"),
        nullable=True,
    )

    resolved: Mapped[bool] = mapped_column(
        Boolean, server_default=text("false"), nullable=False
    )
    resolved_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    audit: Mapped["LoCompAudit"] = relationship(
        "LoCompAudit", back_populates="findings"
    )
    loan_audit_loan: Mapped[Optional["LoCompAuditLoan"]] = relationship(
        "LoCompAuditLoan", back_populates="findings"
    )


class LoCompAuditDocument(Base):
    """Supporting document attached to an LO comp audit."""

    __tablename__ = "lo_comp_audit_documents"
    __table_args__ = (
        Index("idx_lo_comp_audit_documents_audit_id", "audit_id"),
        Index("idx_lo_comp_audit_documents_type", "type"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    audit_id: Mapped[str] = mapped_column(
        String,
        ForeignKey("lo_comp_audits.id", ondelete="CASCADE"),
        nullable=False,
    )

    type: Mapped[LoCompDocumentType] = mapped_column(String, nullable=False)
    label: Mapped[str] = mapped_column(String, nullable=False)
    url: Mapped[str] = mapped_column(String, nullable=False)

    lo_id: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    lo_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    audit: Mapped["LoCompAudit"] = relationship(
        "LoCompAudit", back_populates="documents"
    )


class LoCompCompEvent(Base):
    """Compensation event associated with an LO comp audit."""

    __tablename__ = "lo_comp_comp_events"
    __table_args__ = (
        Index("idx_lo_comp_comp_events_audit_id", "audit_id"),
        Index("idx_lo_comp_comp_events_lo_id", "lo_id"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    audit_id: Mapped[str] = mapped_column(
        String,
        ForeignKey("lo_comp_audits.id", ondelete="CASCADE"),
        nullable=False,
    )

    lo_id: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    lo_name: Mapped[str] = mapped_column(String, nullable=False)

    event_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    payroll_reference: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    description: Mapped[str] = mapped_column(String, nullable=False)

    amount: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)

    event_type: Mapped[LoCompCompEventType] = mapped_column(String, nullable=False)

    variance_reason: Mapped[Optional[LoCompVarianceReason]] = mapped_column(
        String, nullable=True
    )
    variance_reason_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    variance_permissible: Mapped[Optional[bool]] = mapped_column(
        Boolean, nullable=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    audit: Mapped["LoCompAudit"] = relationship(
        "LoCompAudit", back_populates="comp_events"
    )


# ============================================================================
# COMPLIANCE HUDDLES  (5 models)
# ============================================================================


class ComplianceHuddleMeeting(Base):
    """A scheduled compliance huddle meeting with a client."""

    __tablename__ = "compliance_huddle_meetings"
    __table_args__ = (
        Index("idx_compliance_huddle_meetings_client_id", "client_id"),
        Index("idx_compliance_huddle_meetings_date", "meeting_date"),
        Index("idx_compliance_huddle_meetings_category", "category"),
        Index(
            "idx_compliance_huddle_meetings_fireflies_id", "fireflies_meeting_id"
        ),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
    )
    meeting_date: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )
    category: Mapped[str] = mapped_column(
        String, server_default=text("'ad_hoc'"), nullable=False
    )
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    fireflies_meeting_id: Mapped[Optional[str]] = mapped_column(
        String, unique=True, nullable=True
    )
    fireflies_meeting_url: Mapped[Optional[str]] = mapped_column(
        String, nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    agenda_topics: Mapped[list["ComplianceHuddleAgendaTopic"]] = relationship(
        "ComplianceHuddleAgendaTopic",
        back_populates="meeting",
        cascade="all, delete-orphan",
    )
    action_items: Mapped[list["ComplianceHuddleActionItem"]] = relationship(
        "ComplianceHuddleActionItem",
        back_populates="meeting",
        cascade="all, delete-orphan",
    )
    linked_items: Mapped[list["ComplianceHuddleLinkedItem"]] = relationship(
        "ComplianceHuddleLinkedItem",
        back_populates="meeting",
        cascade="all, delete-orphan",
    )
    attachments: Mapped[list["ComplianceHuddleAttachment"]] = relationship(
        "ComplianceHuddleAttachment",
        back_populates="meeting",
        cascade="all, delete-orphan",
    )


class ComplianceHuddleAgendaTopic(Base):
    """Agenda topic for a compliance huddle meeting."""

    __tablename__ = "compliance_huddle_agenda_topics"
    __table_args__ = (
        Index("idx_compliance_huddle_agenda_topics_meeting_id", "meeting_id"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    meeting_id: Mapped[str] = mapped_column(
        String,
        ForeignKey("compliance_huddle_meetings.id", ondelete="CASCADE"),
        nullable=False,
    )
    topic: Mapped[str] = mapped_column(String, nullable=False)
    order: Mapped[int] = mapped_column(
        Integer, server_default=text("0"), nullable=False
    )

    # Relationships
    meeting: Mapped["ComplianceHuddleMeeting"] = relationship(
        "ComplianceHuddleMeeting", back_populates="agenda_topics"
    )


class ComplianceHuddleActionItem(Base):
    """Action item from a compliance huddle meeting."""

    __tablename__ = "compliance_huddle_action_items"
    __table_args__ = (
        Index("idx_compliance_huddle_action_items_meeting_id", "meeting_id"),
        Index("idx_compliance_huddle_action_items_completed", "completed"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    meeting_id: Mapped[str] = mapped_column(
        String,
        ForeignKey("compliance_huddle_meetings.id", ondelete="CASCADE"),
        nullable=False,
    )
    description: Mapped[str] = mapped_column(String, nullable=False)
    owner: Mapped[str] = mapped_column(String, nullable=False)
    due_date: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    completed: Mapped[bool] = mapped_column(
        Boolean, server_default=text("false"), nullable=False
    )
    completed_date: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    # Relationships
    meeting: Mapped["ComplianceHuddleMeeting"] = relationship(
        "ComplianceHuddleMeeting", back_populates="action_items"
    )


class ComplianceHuddleLinkedItem(Base):
    """Cross-reference linking a huddle meeting to exams, policies, tasks, etc."""

    __tablename__ = "compliance_huddle_linked_items"
    __table_args__ = (
        Index("idx_compliance_huddle_linked_items_meeting_id", "meeting_id"),
        Index("idx_compliance_huddle_linked_items_type", "type"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    meeting_id: Mapped[str] = mapped_column(
        String,
        ForeignKey("compliance_huddle_meetings.id", ondelete="CASCADE"),
        nullable=False,
    )
    type: Mapped[str] = mapped_column(String, nullable=False)
    item_id: Mapped[str] = mapped_column(String, nullable=False)
    item_name: Mapped[str] = mapped_column(String, nullable=False)
    item_description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Relationships
    meeting: Mapped["ComplianceHuddleMeeting"] = relationship(
        "ComplianceHuddleMeeting", back_populates="linked_items"
    )


class ComplianceHuddleAttachment(Base):
    """File attachment for a compliance huddle meeting."""

    __tablename__ = "compliance_huddle_attachments"
    __table_args__ = (
        Index("idx_compliance_huddle_attachments_meeting_id", "meeting_id"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    meeting_id: Mapped[str] = mapped_column(
        String,
        ForeignKey("compliance_huddle_meetings.id", ondelete="CASCADE"),
        nullable=False,
    )
    file_name: Mapped[str] = mapped_column(String, nullable=False)
    file_url: Mapped[str] = mapped_column(String, nullable=False)
    uploaded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # Relationships
    meeting: Mapped["ComplianceHuddleMeeting"] = relationship(
        "ComplianceHuddleMeeting", back_populates="attachments"
    )


# ============================================================================
# AUDITHOUND / MARKETING COMPLIANCE  (12 models)
# ============================================================================


class AuditCycle(Base):
    """Marketing compliance audit cycle (monthly, quarterly, ad-hoc)."""

    __tablename__ = "audit_cycles"
    __table_args__ = (
        Index("idx_audit_cycles_client_id", "client_id"),
        Index("idx_audit_cycles_status", "status"),
        Index("idx_audit_cycles_period", "cycle_period_start", "cycle_period_end"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
    )
    cycle_period_start: Mapped[date] = mapped_column(Date, nullable=False)
    cycle_period_end: Mapped[date] = mapped_column(Date, nullable=False)
    cycle_type: Mapped[str] = mapped_column(String, nullable=False)
    label: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    status: Mapped[str] = mapped_column(
        String, server_default=text("'planned'"), nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    findings: Mapped[list["AuditFinding"]] = relationship(
        "AuditFinding", back_populates="cycle"
    )
    reports: Mapped[list["AuditReport"]] = relationship(
        "AuditReport", back_populates="cycle"
    )
    runs: Mapped[list["AuditRun"]] = relationship(
        "AuditRun", back_populates="cycle"
    )
    risk_scores: Mapped[list["AuditEntityRiskScore"]] = relationship(
        "AuditEntityRiskScore", back_populates="cycle"
    )
    compliance_scores: Mapped[list["AuditComplianceScore"]] = relationship(
        "AuditComplianceScore", back_populates="cycle"
    )


class AuditRun(Base):
    """Individual audit run within a cycle, targeting a specific entity."""

    __tablename__ = "audit_runs"
    __table_args__ = (
        Index("idx_audit_runs_client_id", "client_id"),
        Index("idx_audit_runs_entity_id", "entity_id"),
        Index("idx_audit_runs_cycle_id", "cycle_id"),
        Index("idx_audit_runs_status", "status"),
        Index("idx_audit_runs_run_type", "run_type"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
    )
    entity_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("audit_entities.id", ondelete="CASCADE"),
        nullable=False,
    )
    cycle_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("audit_cycles.id", ondelete="SET NULL"),
        nullable=True,
    )
    run_type: Mapped[str] = mapped_column(String, nullable=False)
    status: Mapped[str] = mapped_column(
        String, server_default=text("'not_started'"), nullable=False
    )
    run_label: Mapped[str] = mapped_column(String, nullable=False)
    run_date: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    total_items_reviewed: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    total_findings: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    overdue_finding_count: Mapped[Optional[int]] = mapped_column(
        Integer, nullable=True
    )
    scope_summary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    platforms_covered: Mapped[Optional[dict]] = mapped_column(JSONB, nullable=True)
    urls_reviewed: Mapped[Optional[dict]] = mapped_column(JSONB, nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    entity: Mapped["AuditEntity"] = relationship(
        "AuditEntity", back_populates="runs"
    )
    cycle: Mapped[Optional["AuditCycle"]] = relationship(
        "AuditCycle", back_populates="runs"
    )
    findings: Mapped[list["AuditFinding"]] = relationship(
        "AuditFinding", back_populates="run"
    )
    reports: Mapped[list["AuditReport"]] = relationship(
        "AuditReport", back_populates="run"
    )
    actions_log: Mapped[list["AuditActionsLog"]] = relationship(
        "AuditActionsLog", back_populates="run"
    )
    run_notes: Mapped[list["AuditRunNote"]] = relationship(
        "AuditRunNote", back_populates="run", cascade="all, delete-orphan"
    )
    run_attachments: Mapped[list["AuditRunAttachment"]] = relationship(
        "AuditRunAttachment", back_populates="run", cascade="all, delete-orphan"
    )


class AuditEntity(Base):
    """Entity being audited (company, branch, team, DBA, person, etc.)."""

    __tablename__ = "audit_entities"
    __table_args__ = (
        Index("idx_audit_entities_client_id", "client_id"),
        Index("idx_audit_entities_type", "entity_type"),
        Index("idx_audit_entities_reference", "entity_reference_id"),
        Index("idx_audit_entities_active", "is_active"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
    )
    entity_type: Mapped[str] = mapped_column(String, nullable=False)
    entity_reference_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True), nullable=True
    )
    name: Mapped[str] = mapped_column(String, nullable=False)
    role_or_title: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    urls: Mapped[Optional[dict]] = mapped_column(
        JSONB, server_default=text("'[]'::jsonb"), nullable=True
    )
    primary_urls: Mapped[Optional[dict]] = mapped_column(
        JSONB, server_default=text("'[]'::jsonb"), nullable=True
    )
    is_active: Mapped[bool] = mapped_column(
        Boolean, server_default=text("true"), nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    findings: Mapped[list["AuditFinding"]] = relationship(
        "AuditFinding", back_populates="entity"
    )
    reports: Mapped[list["AuditReport"]] = relationship(
        "AuditReport", back_populates="entity"
    )
    runs: Mapped[list["AuditRun"]] = relationship(
        "AuditRun", back_populates="entity"
    )
    risk_scores: Mapped[list["AuditEntityRiskScore"]] = relationship(
        "AuditEntityRiskScore", back_populates="entity"
    )
    compliance_scores: Mapped[list["AuditComplianceScore"]] = relationship(
        "AuditComplianceScore", back_populates="entity"
    )
    actions_log: Mapped[list["AuditActionsLog"]] = relationship(
        "AuditActionsLog", back_populates="entity"
    )
    notes: Mapped[list["AuditEntityNote"]] = relationship(
        "AuditEntityNote", back_populates="entity", cascade="all, delete-orphan"
    )
    attachments: Mapped[list["AuditEntityAttachment"]] = relationship(
        "AuditEntityAttachment", back_populates="entity", cascade="all, delete-orphan"
    )


class AuditFinding(Base):
    """Individual compliance finding from a marketing audit."""

    __tablename__ = "audit_findings"
    __table_args__ = (
        Index("idx_audit_findings_client_id", "client_id"),
        Index("idx_audit_findings_cycle_id", "cycle_id"),
        Index("idx_audit_findings_entity_id", "entity_id"),
        Index("idx_audit_findings_run_id", "run_id"),
        Index("idx_audit_findings_severity", "severity"),
        Index("idx_audit_findings_status", "status"),
        Index("idx_audit_findings_category", "category"),
        Index("idx_audit_findings_assigned_to", "assigned_to_user_id"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
    )
    cycle_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("audit_cycles.id", ondelete="SET NULL"),
        nullable=True,
    )
    entity_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("audit_entities.id", ondelete="CASCADE"),
        nullable=False,
    )
    run_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("audit_runs.id", ondelete="SET NULL"),
        nullable=True,
    )
    severity: Mapped[str] = mapped_column(String, nullable=False)
    category: Mapped[str] = mapped_column(String, nullable=False)
    finding_type: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    type: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    platform: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    content_url: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    evidence_urls: Mapped[Optional[dict]] = mapped_column(
        JSONB, server_default=text("'[]'::jsonb"), nullable=True
    )
    screenshot_urls: Mapped[Optional[dict]] = mapped_column(
        JSONB, server_default=text("'[]'::jsonb"), nullable=True
    )

    # Remediation tracking
    status: Mapped[str] = mapped_column(
        String, server_default=text("'open'"), nullable=False
    )
    remediation_due_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    remediation_completed_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    remediation_evidence_urls: Mapped[Optional[dict]] = mapped_column(
        JSONB, server_default=text("'[]'::jsonb"), nullable=True
    )
    remediation_evidence: Mapped[Optional[dict]] = mapped_column(
        JSONB, nullable=True
    )
    remediation_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    assigned_to_user_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", ondelete="SET NULL"),
        nullable=True,
    )
    validated_by_user_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", ondelete="SET NULL"),
        nullable=True,
    )
    validated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    cycle: Mapped[Optional["AuditCycle"]] = relationship(
        "AuditCycle", back_populates="findings"
    )
    entity: Mapped["AuditEntity"] = relationship(
        "AuditEntity", back_populates="findings"
    )
    run: Mapped[Optional["AuditRun"]] = relationship(
        "AuditRun", back_populates="findings"
    )
    actions_log: Mapped[list["AuditActionsLog"]] = relationship(
        "AuditActionsLog", back_populates="finding"
    )


class AuditReport(Base):
    """Uploaded audit report document."""

    __tablename__ = "audit_reports"
    __table_args__ = (
        Index("idx_audit_reports_client_id", "client_id"),
        Index("idx_audit_reports_cycle_id", "cycle_id"),
        Index("idx_audit_reports_entity_id", "entity_id"),
        Index("idx_audit_reports_run_id", "run_id"),
        Index("idx_audit_reports_type", "report_type"),
        Index("idx_audit_reports_uploaded_at", "uploaded_at"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
    )
    cycle_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("audit_cycles.id", ondelete="SET NULL"),
        nullable=True,
    )
    entity_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("audit_entities.id", ondelete="SET NULL"),
        nullable=True,
    )
    run_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("audit_runs.id", ondelete="SET NULL"),
        nullable=True,
    )
    report_type: Mapped[str] = mapped_column(String, nullable=False)
    title: Mapped[str] = mapped_column(String, nullable=False)
    file_url: Mapped[str] = mapped_column(String, nullable=False)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    uploaded_by_user_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", ondelete="RESTRICT"),
        nullable=False,
    )
    uploaded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # Relationships
    cycle: Mapped[Optional["AuditCycle"]] = relationship(
        "AuditCycle", back_populates="reports"
    )
    entity: Mapped[Optional["AuditEntity"]] = relationship(
        "AuditEntity", back_populates="reports"
    )
    run: Mapped[Optional["AuditRun"]] = relationship(
        "AuditRun", back_populates="reports"
    )
    actions_log: Mapped[list["AuditActionsLog"]] = relationship(
        "AuditActionsLog", back_populates="report"
    )


class AuditActionsLog(Base):
    """Audit trail of actions taken on marketing compliance items."""

    __tablename__ = "audit_actions_log"
    __table_args__ = (
        Index("idx_audit_actions_log_client_id", "client_id"),
        Index("idx_audit_actions_log_entity_id", "entity_id"),
        Index("idx_audit_actions_log_finding_id", "finding_id"),
        Index("idx_audit_actions_log_report_id", "report_id"),
        Index("idx_audit_actions_log_run_id", "run_id"),
        Index("idx_audit_actions_log_action_type", "action_type"),
        Index("idx_audit_actions_log_created_at", "created_at"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
    )
    entity_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("audit_entities.id", ondelete="CASCADE"),
        nullable=True,
    )
    finding_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("audit_findings.id", ondelete="CASCADE"),
        nullable=True,
    )
    report_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("audit_reports.id", ondelete="CASCADE"),
        nullable=True,
    )
    run_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("audit_runs.id", ondelete="CASCADE"),
        nullable=True,
    )
    performed_by_user_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", ondelete="RESTRICT"),
        nullable=False,
    )
    action_type: Mapped[str] = mapped_column(String, nullable=False)
    metadata_json: Mapped[Optional[dict]] = mapped_column(JSONB, nullable=True)
    metadata_v2: Mapped[Optional[dict]] = mapped_column(
        "metadata", JSONB, nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # Relationships
    entity: Mapped[Optional["AuditEntity"]] = relationship(
        "AuditEntity", back_populates="actions_log"
    )
    finding: Mapped[Optional["AuditFinding"]] = relationship(
        "AuditFinding", back_populates="actions_log"
    )
    report: Mapped[Optional["AuditReport"]] = relationship(
        "AuditReport", back_populates="actions_log"
    )
    run: Mapped[Optional["AuditRun"]] = relationship(
        "AuditRun", back_populates="actions_log"
    )


class AuditComplianceScore(Base):
    """Legacy compliance score per entity per cycle."""

    __tablename__ = "audit_compliance_score"
    __table_args__ = (
        UniqueConstraint(
            "client_id",
            "entity_id",
            "cycle_id",
            name="uq_audit_compliance_score_client_entity_cycle",
        ),
        Index("idx_audit_compliance_score_client_id", "client_id"),
        Index("idx_audit_compliance_score_entity_id", "entity_id"),
        Index("idx_audit_compliance_score_cycle_id", "cycle_id"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
    )
    entity_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("audit_entities.id", ondelete="CASCADE"),
        nullable=False,
    )
    cycle_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("audit_cycles.id", ondelete="CASCADE"),
        nullable=False,
    )
    score: Mapped[int] = mapped_column(Integer, nullable=False)
    trend_direction: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    entity: Mapped["AuditEntity"] = relationship(
        "AuditEntity", back_populates="compliance_scores"
    )
    cycle: Mapped["AuditCycle"] = relationship(
        "AuditCycle", back_populates="compliance_scores"
    )


class AuditEntityRiskScore(Base):
    """v2 risk score per entity, optionally linked to a cycle."""

    __tablename__ = "audit_entity_risk_score"
    __table_args__ = (
        UniqueConstraint(
            "client_id",
            "entity_id",
            "cycle_id",
            name="uq_audit_entity_risk_score_client_entity_cycle",
        ),
        Index("idx_audit_entity_risk_score_client_id", "client_id"),
        Index("idx_audit_entity_risk_score_entity_id", "entity_id"),
        Index("idx_audit_entity_risk_score_cycle_id", "cycle_id"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
    )
    entity_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("audit_entities.id", ondelete="CASCADE"),
        nullable=False,
    )
    cycle_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("audit_cycles.id", ondelete="SET NULL"),
        nullable=True,
    )
    score: Mapped[int] = mapped_column(Integer, nullable=False)
    trend: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    calculated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # Relationships
    entity: Mapped["AuditEntity"] = relationship(
        "AuditEntity", back_populates="risk_scores"
    )
    cycle: Mapped[Optional["AuditCycle"]] = relationship(
        "AuditCycle", back_populates="risk_scores"
    )


class AuditEntityNote(Base):
    """Free-form note on an audit entity."""

    __tablename__ = "audit_entity_notes"
    __table_args__ = (
        Index("idx_audit_entity_notes_client_id", "client_id"),
        Index("idx_audit_entity_notes_entity_id", "entity_id"),
        Index("idx_audit_entity_notes_author_id", "author_id"),
        Index("idx_audit_entity_notes_created_at", "created_at"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
    )
    entity_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("audit_entities.id", ondelete="CASCADE"),
        nullable=False,
    )
    author_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", ondelete="RESTRICT"),
        nullable=False,
    )
    body: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    entity: Mapped["AuditEntity"] = relationship(
        "AuditEntity", back_populates="notes"
    )


class AuditEntityAttachment(Base):
    """File attachment on an audit entity."""

    __tablename__ = "audit_entity_attachments"
    __table_args__ = (
        Index("idx_audit_entity_attachments_client_id", "client_id"),
        Index("idx_audit_entity_attachments_entity_id", "entity_id"),
        Index("idx_audit_entity_attachments_uploaded_by_id", "uploaded_by_id"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
    )
    entity_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("audit_entities.id", ondelete="CASCADE"),
        nullable=False,
    )
    uploaded_by_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", ondelete="RESTRICT"),
        nullable=False,
    )
    file_name: Mapped[str] = mapped_column(String, nullable=False)
    file_url: Mapped[str] = mapped_column(String, nullable=False)
    file_size: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    file_type: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # Relationships
    entity: Mapped["AuditEntity"] = relationship(
        "AuditEntity", back_populates="attachments"
    )


class AuditRunNote(Base):
    """Free-form note on an audit run."""

    __tablename__ = "audit_run_notes"
    __table_args__ = (
        Index("idx_audit_run_notes_client_id", "client_id"),
        Index("idx_audit_run_notes_run_id", "run_id"),
        Index("idx_audit_run_notes_author_id", "author_id"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
    )
    run_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("audit_runs.id", ondelete="CASCADE"),
        nullable=False,
    )
    author_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", ondelete="RESTRICT"),
        nullable=False,
    )
    body: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    run: Mapped["AuditRun"] = relationship(
        "AuditRun", back_populates="run_notes"
    )


class AuditRunAttachment(Base):
    """File attachment on an audit run."""

    __tablename__ = "audit_run_attachments"
    __table_args__ = (
        Index("idx_audit_run_attachments_client_id", "client_id"),
        Index("idx_audit_run_attachments_run_id", "run_id"),
        Index("idx_audit_run_attachments_uploaded_by_id", "uploaded_by_id"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("gen_random_uuid()"),
    )
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
    )
    run_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("audit_runs.id", ondelete="CASCADE"),
        nullable=False,
    )
    uploaded_by_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", ondelete="RESTRICT"),
        nullable=False,
    )
    file_name: Mapped[str] = mapped_column(String, nullable=False)
    file_url: Mapped[str] = mapped_column(String, nullable=False)
    file_size: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    file_type: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # Relationships
    run: Mapped["AuditRun"] = relationship(
        "AuditRun", back_populates="run_attachments"
    )


# ============================================================================
# EXAMINATIONS  (6 models)
# ============================================================================


class Examination(Base):
    """Regulatory examination for a client."""

    __tablename__ = "examinations"
    __table_args__ = (
        Index("idx_examinations_client_id", "client_id"),
        Index("idx_examinations_status", "status"),
        Index("idx_examinations_regulator", "regulator"),
        Index("idx_examinations_next_deadline", "next_deadline"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
    )
    name: Mapped[str] = mapped_column(String, nullable=False)
    states: Mapped[list[str]] = mapped_column(
        ARRAY(String), nullable=False
    )
    regulator: Mapped[str] = mapped_column(String, nullable=False)
    exam_type: Mapped[ExamType] = mapped_column(String, nullable=False)
    status: Mapped[ExamStatus] = mapped_column(String, nullable=False)
    risk: Mapped[ExamRiskLevel] = mapped_column(String, nullable=False)
    start_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    target_end_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    next_deadline: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    next_deadline_description: Mapped[Optional[str]] = mapped_column(
        Text, nullable=True
    )
    ease_owner_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True), nullable=True
    )
    ease_owner_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    client_contact_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    client_contact_email: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    client_contact_phone: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    findings_count: Mapped[int] = mapped_column(
        Integer, server_default=text("0"), nullable=False
    )
    document_requests_count: Mapped[int] = mapped_column(
        Integer, server_default=text("0"), nullable=False
    )
    document_uploads_count: Mapped[int] = mapped_column(
        Integer, server_default=text("0"), nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    milestones: Mapped[list["ExamMilestone"]] = relationship(
        "ExamMilestone", back_populates="examination", cascade="all, delete-orphan"
    )
    findings: Mapped[list["ExamFinding"]] = relationship(
        "ExamFinding", back_populates="examination", cascade="all, delete-orphan"
    )
    remediations: Mapped[list["ExamRemediation"]] = relationship(
        "ExamRemediation", back_populates="examination", cascade="all, delete-orphan"
    )
    attachments: Mapped[list["ExamAttachment"]] = relationship(
        "ExamAttachment", back_populates="examination", cascade="all, delete-orphan"
    )


class ExamMilestone(Base):
    """Milestone within an examination."""

    __tablename__ = "exam_milestones"
    __table_args__ = (
        Index("idx_exam_milestones_exam_id", "exam_id"),
        Index("idx_exam_milestones_due_date", "due_date"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    exam_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("examinations.id", ondelete="CASCADE"),
        nullable=False,
    )
    name: Mapped[str] = mapped_column(String, nullable=False)
    due_date: Mapped[date] = mapped_column(Date, nullable=False)
    completed: Mapped[bool] = mapped_column(
        Boolean, server_default=text("false"), nullable=False
    )
    completed_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    examination: Mapped["Examination"] = relationship(
        "Examination", back_populates="milestones"
    )


class ExamFinding(Base):
    """Finding from a regulatory examination."""

    __tablename__ = "exam_findings"
    __table_args__ = (
        Index("idx_exam_findings_exam_id", "exam_id"),
        Index("idx_exam_findings_severity", "severity"),
        Index("idx_exam_findings_status", "status"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    exam_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("examinations.id", ondelete="CASCADE"),
        nullable=False,
    )
    title: Mapped[str] = mapped_column(String, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    severity: Mapped[FindingSeverity] = mapped_column(String, nullable=False)
    status: Mapped[FindingStatus] = mapped_column(
        String, server_default=text("'open'"), nullable=False
    )
    identified_date: Mapped[date] = mapped_column(Date, nullable=False)
    due_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    remediation_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    examination: Mapped["Examination"] = relationship(
        "Examination", back_populates="findings"
    )
    remediations: Mapped[list["ExamRemediation"]] = relationship(
        "ExamRemediation", back_populates="finding"
    )


class ExamRemediation(Base):
    """Remediation action for an exam finding."""

    __tablename__ = "exam_remediations"
    __table_args__ = (
        Index("idx_exam_remediations_exam_id", "exam_id"),
        Index("idx_exam_remediations_finding_id", "finding_id"),
        Index("idx_exam_remediations_status", "status"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    exam_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("examinations.id", ondelete="CASCADE"),
        nullable=False,
    )
    finding_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("exam_findings.id", ondelete="SET NULL"),
        nullable=True,
    )
    title: Mapped[str] = mapped_column(String, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[RemediationStatus] = mapped_column(
        String, server_default=text("'pending'"), nullable=False
    )
    due_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    completed_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    assigned_to: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    examination: Mapped["Examination"] = relationship(
        "Examination", back_populates="remediations"
    )
    finding: Mapped[Optional["ExamFinding"]] = relationship(
        "ExamFinding", back_populates="remediations"
    )
    documents: Mapped[list["ExamRemediationDocument"]] = relationship(
        "ExamRemediationDocument",
        back_populates="remediation",
        cascade="all, delete-orphan",
    )


class ExamRemediationDocument(Base):
    """Document attached to an exam remediation."""

    __tablename__ = "exam_remediation_documents"
    __table_args__ = (
        Index("idx_exam_remediation_docs_remediation_id", "remediation_id"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    remediation_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("exam_remediations.id", ondelete="CASCADE"),
        nullable=False,
    )
    name: Mapped[str] = mapped_column(String, nullable=False)
    url: Mapped[str] = mapped_column(String, nullable=False)
    uploaded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    uploaded_by: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True), nullable=True
    )
    size: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # Relationships
    remediation: Mapped["ExamRemediation"] = relationship(
        "ExamRemediation", back_populates="documents"
    )


class ExamAttachment(Base):
    """General file attachment on an examination."""

    __tablename__ = "exam_attachments"
    __table_args__ = (
        Index("idx_exam_attachments_exam_id", "exam_id"),
        Index("idx_exam_attachments_category", "category"),
    )

    id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        primary_key=True,
        server_default=text("uuid_generate_v4()"),
    )
    exam_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("examinations.id", ondelete="CASCADE"),
        nullable=False,
    )
    name: Mapped[str] = mapped_column(String, nullable=False)
    url: Mapped[str] = mapped_column(String, nullable=False)
    uploaded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    uploaded_by: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True), nullable=True
    )
    size: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    category: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # Relationships
    examination: Mapped["Examination"] = relationship(
        "Examination", back_populates="attachments"
    )


# ============================================================================
# I-9 AUDITS  (6 models)
# ============================================================================


class I9Audit(Base):
    """I-9 compliance audit for a client."""

    __tablename__ = "i9_audits"
    __table_args__ = (
        Index("idx_i9_audits_client_id", "client_id"),
        Index("idx_i9_audits_status", "status"),
        Index("idx_i9_audits_lead_auditor_id", "lead_auditor_id"),
        Index("idx_i9_audits_finalized_at", "finalized_at"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
    )

    name: Mapped[str] = mapped_column(String, nullable=False)
    audit_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    scope_summary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    objective: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    status: Mapped[I9AuditStatus] = mapped_column(
        String, server_default=text("'DRAFT'"), nullable=False
    )

    lead_auditor_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", onupdate="NO ACTION"),
        nullable=True,
    )

    total_i9s_reviewed: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    clean_count: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    issues_found_count: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    corrected_count: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )
    finalized_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    summary_conclusion: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    key_recommendations: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    internal_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    client_summary_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Relationships
    items: Mapped[list["I9AuditItem"]] = relationship(
        "I9AuditItem", back_populates="audit", cascade="all, delete-orphan"
    )
    documents: Mapped[list["I9AuditDocument"]] = relationship(
        "I9AuditDocument", back_populates="audit", cascade="all, delete-orphan"
    )
    governance: Mapped[Optional["I9AuditGovernance"]] = relationship(
        "I9AuditGovernance",
        back_populates="audit",
        uselist=False,
        cascade="all, delete-orphan",
    )


class I9AuditItem(Base):
    """Individual I-9 form reviewed within an audit."""

    __tablename__ = "i9_audit_items"
    __table_args__ = (
        Index("idx_i9_audit_items_audit_id", "audit_id"),
        Index("idx_i9_audit_items_employee_id", "employee_id"),
        Index("idx_i9_audit_items_review_status", "review_status"),
        Index("idx_i9_audit_items_assigned_reviewer_id", "assigned_reviewer_id"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    audit_id: Mapped[str] = mapped_column(
        String,
        ForeignKey("i9_audits.id", ondelete="CASCADE"),
        nullable=False,
    )

    employee_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("people.id", onupdate="NO ACTION"),
        nullable=True,
    )
    employee_name: Mapped[str] = mapped_column(String, nullable=False)
    employee_ssn_last4: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    hire_date: Mapped[date] = mapped_column(Date, nullable=False)
    termination_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    i9_completion_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)

    i9_form_version: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    i9_document_url: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    i9_location: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    section1_completed_date: Mapped[Optional[date]] = mapped_column(
        Date, nullable=True
    )
    section1_completed_by: Mapped[Optional[str]] = mapped_column(
        String, nullable=True
    )
    section1_timeliness: Mapped[Optional[I9Timeliness]] = mapped_column(
        String, nullable=True
    )

    section2_completed_date: Mapped[Optional[date]] = mapped_column(
        Date, nullable=True
    )
    section2_completed_by_user_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", onupdate="NO ACTION"),
        nullable=True,
    )
    section2_timeliness: Mapped[Optional[I9Timeliness]] = mapped_column(
        String, nullable=True
    )
    section2_remote_verification: Mapped[bool] = mapped_column(
        Boolean, server_default=text("false"), nullable=False
    )
    section2_remote_procedures_notes: Mapped[Optional[str]] = mapped_column(
        Text, nullable=True
    )

    section3_required: Mapped[bool] = mapped_column(
        Boolean, server_default=text("false"), nullable=False
    )
    section3_completed_date: Mapped[Optional[date]] = mapped_column(
        Date, nullable=True
    )
    section3_reason: Mapped[Optional[I9Section3Reason]] = mapped_column(
        String, nullable=True
    )

    everify_used: Mapped[bool] = mapped_column(
        Boolean, server_default=text("false"), nullable=False
    )
    everify_case_number: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    everify_result: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    everify_tnc_resolution: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    retention_required_until: Mapped[Optional[date]] = mapped_column(
        Date, nullable=True
    )
    can_be_destroyed: Mapped[bool] = mapped_column(
        Boolean, server_default=text("false"), nullable=False
    )
    destruction_eligibility_date: Mapped[Optional[date]] = mapped_column(
        Date, nullable=True
    )

    review_status: Mapped[I9ReviewStatus] = mapped_column(
        String, server_default=text("'NOT_STARTED'"), nullable=False
    )
    assigned_reviewer_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", onupdate="NO ACTION"),
        nullable=True,
    )
    review_started_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    review_completed_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    requires_reverification: Mapped[bool] = mapped_column(
        Boolean, server_default=text("false"), nullable=False
    )
    reverification_due_date: Mapped[Optional[date]] = mapped_column(
        Date, nullable=True
    )

    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    audit: Mapped["I9Audit"] = relationship("I9Audit", back_populates="items")
    issues: Mapped[list["I9AuditIssue"]] = relationship(
        "I9AuditIssue", back_populates="item", cascade="all, delete-orphan"
    )


class I9AuditIssue(Base):
    """Issue found on an individual I-9 audit item."""

    __tablename__ = "i9_audit_issues"
    __table_args__ = (
        Index("idx_i9_audit_issues_item_id", "item_id"),
        Index("idx_i9_audit_issues_category", "category"),
        Index("idx_i9_audit_issues_severity", "severity"),
        Index("idx_i9_audit_issues_resolved", "resolved"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    item_id: Mapped[str] = mapped_column(
        String,
        ForeignKey("i9_audit_items.id", ondelete="CASCADE"),
        nullable=False,
    )

    category: Mapped[I9IssueCategory] = mapped_column(String, nullable=False)
    severity: Mapped[I9IssueSeverity] = mapped_column(String, nullable=False)
    issue_code: Mapped[str] = mapped_column(String, nullable=False)
    section: Mapped[I9Section] = mapped_column(String, nullable=False)

    title: Mapped[str] = mapped_column(String, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)

    resolved: Mapped[bool] = mapped_column(
        Boolean, server_default=text("false"), nullable=False
    )
    resolved_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    item: Mapped["I9AuditItem"] = relationship(
        "I9AuditItem", back_populates="issues"
    )
    correction: Mapped[Optional["I9AuditCorrection"]] = relationship(
        "I9AuditCorrection",
        back_populates="issue",
        uselist=False,
        cascade="all, delete-orphan",
    )


class I9AuditCorrection(Base):
    """Correction applied to an I-9 audit issue."""

    __tablename__ = "i9_audit_corrections"
    __table_args__ = (
        Index("idx_i9_audit_corrections_issue_id", "issue_id"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    issue_id: Mapped[str] = mapped_column(
        String,
        ForeignKey("i9_audit_issues.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )

    correction_type: Mapped[I9CorrectionType] = mapped_column(String, nullable=False)
    correction_date: Mapped[date] = mapped_column(Date, nullable=False)

    corrected_by_user_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", onupdate="NO ACTION"),
        nullable=True,
    )

    description: Mapped[str] = mapped_column(Text, nullable=False)
    document_url: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    approved: Mapped[bool] = mapped_column(
        Boolean, server_default=text("false"), nullable=False
    )
    approved_by_user_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", onupdate="NO ACTION"),
        nullable=True,
    )
    approved_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    issue: Mapped["I9AuditIssue"] = relationship(
        "I9AuditIssue", back_populates="correction"
    )


class I9AuditDocument(Base):
    """Supporting document for an I-9 audit."""

    __tablename__ = "i9_audit_documents"
    __table_args__ = (
        Index("idx_i9_audit_documents_audit_id", "audit_id"),
        Index("idx_i9_audit_documents_type", "type"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    audit_id: Mapped[str] = mapped_column(
        String,
        ForeignKey("i9_audits.id", ondelete="CASCADE"),
        nullable=False,
    )

    type: Mapped[I9DocumentType] = mapped_column(String, nullable=False)
    label: Mapped[str] = mapped_column(String, nullable=False)
    url: Mapped[str] = mapped_column(String, nullable=False)

    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    audit: Mapped["I9Audit"] = relationship("I9Audit", back_populates="documents")


class I9AuditGovernance(Base):
    """Governance assessment for an I-9 audit (one-to-one with audit)."""

    __tablename__ = "i9_audit_governance"
    __table_args__ = (
        Index("idx_i9_audit_governance_audit_id", "audit_id"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    audit_id: Mapped[str] = mapped_column(
        String,
        ForeignKey("i9_audits.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )

    has_i9_policy: Mapped[bool] = mapped_column(
        Boolean, server_default=text("false"), nullable=False
    )
    i9_policy_adequate: Mapped[Optional[bool]] = mapped_column(
        Boolean, nullable=True
    )
    i9_policy_comments: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    has_documented_procedures: Mapped[bool] = mapped_column(
        Boolean, server_default=text("false"), nullable=False
    )
    procedures_adequate: Mapped[Optional[bool]] = mapped_column(
        Boolean, nullable=True
    )
    procedures_comments: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    has_designated_i9_administrator: Mapped[bool] = mapped_column(
        Boolean, server_default=text("false"), nullable=False
    )
    administrator_trained: Mapped[Optional[bool]] = mapped_column(
        Boolean, nullable=True
    )
    administrator_comments: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    has_training_program: Mapped[bool] = mapped_column(
        Boolean, server_default=text("false"), nullable=False
    )
    training_adequate: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True)
    training_comments: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    has_retention_procedures: Mapped[bool] = mapped_column(
        Boolean, server_default=text("false"), nullable=False
    )
    retention_procedures_adequate: Mapped[Optional[bool]] = mapped_column(
        Boolean, nullable=True
    )
    retention_procedures_comments: Mapped[Optional[str]] = mapped_column(
        Text, nullable=True
    )

    has_destruction_procedures: Mapped[bool] = mapped_column(
        Boolean, server_default=text("false"), nullable=False
    )
    destruction_procedures_adequate: Mapped[Optional[bool]] = mapped_column(
        Boolean, nullable=True
    )
    destruction_procedures_comments: Mapped[Optional[str]] = mapped_column(
        Text, nullable=True
    )

    everify_procedures_documented: Mapped[bool] = mapped_column(
        Boolean, server_default=text("false"), nullable=False
    )
    everify_procedures_comments: Mapped[Optional[str]] = mapped_column(
        Text, nullable=True
    )

    remote_verification_procedures_documented: Mapped[bool] = mapped_column(
        Boolean, server_default=text("false"), nullable=False
    )
    remote_verification_procedures_comments: Mapped[Optional[str]] = mapped_column(
        Text, nullable=True
    )

    program_reviewed_annually: Mapped[bool] = mapped_column(
        Boolean, server_default=text("false"), nullable=False
    )
    last_review_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    governance_overall_comments: Mapped[Optional[str]] = mapped_column(
        Text, nullable=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    audit: Mapped["I9Audit"] = relationship("I9Audit", back_populates="governance")


# ============================================================================
# REGULATORY INTELLIGENCE  (3 models)
# ============================================================================


class RegulatoryIntelligence(Base):
    """Regulatory enforcement action or intelligence item."""

    __tablename__ = "regulatory_intelligence"
    __table_args__ = (
        Index("idx_regulatory_intelligence_state", "state"),
        Index("idx_regulatory_intelligence_regulator", "regulator_name"),
        Index("idx_regulatory_intelligence_enforcement_type", "enforcement_type"),
        Index(
            "idx_regulatory_intelligence_violation_category", "violation_category"
        ),
        Index(
            "idx_regulatory_intelligence_date_issued",
            "date_issued",
        ),
        Index("idx_regulatory_intelligence_is_client_safe", "is_client_safe"),
        Index(
            "idx_regulatory_intelligence_state_client_safe",
            "state",
            "is_client_safe",
        ),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    state: Mapped[str] = mapped_column(String, nullable=False)
    regulator_name: Mapped[str] = mapped_column(String, nullable=False)
    enforcement_type: Mapped[EnforcementType] = mapped_column(String, nullable=False)
    violation_category: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    title: Mapped[str] = mapped_column(String, nullable=False)
    respondent_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    case_number: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    date_issued: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )
    source_url: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    # Structured citations
    statute_citation: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    statute_subsections: Mapped[list[str]] = mapped_column(
        ARRAY(String), server_default=text("'{}'::text[]"), nullable=False
    )
    federal_citation: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    # Content fields
    summary: Mapped[str] = mapped_column(Text, nullable=False)
    allegations: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    specific_example: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    outcome_terms: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    penalty_amount: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(12, 2), nullable=True
    )
    license_action: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    # Visibility control
    is_client_safe: Mapped[bool] = mapped_column(
        Boolean, server_default=text("false"), nullable=False
    )
    internal_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Audit fields
    created_by: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id"),
        nullable=True,
    )
    updated_by: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id"),
        nullable=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    tags: Mapped[list["RegulatoryIntelligenceTag"]] = relationship(
        "RegulatoryIntelligenceTag",
        back_populates="intelligence",
        cascade="all, delete-orphan",
    )
    documents: Mapped[list["RegulatoryIntelligenceDocument"]] = relationship(
        "RegulatoryIntelligenceDocument",
        back_populates="intelligence",
        cascade="all, delete-orphan",
    )


class RegulatoryIntelligenceTag(Base):
    """Tag on a regulatory intelligence item."""

    __tablename__ = "regulatory_intelligence_tags"
    __table_args__ = (
        UniqueConstraint(
            "intelligence_id",
            "tag",
            name="idx_regulatory_intelligence_tags_unique",
        ),
        Index(
            "idx_regulatory_intelligence_tags_intelligence_id", "intelligence_id"
        ),
        Index("idx_regulatory_intelligence_tags_tag", "tag"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    intelligence_id: Mapped[str] = mapped_column(
        String,
        ForeignKey("regulatory_intelligence.id", ondelete="CASCADE"),
        nullable=False,
    )
    tag: Mapped[str] = mapped_column(String, nullable=False)

    # Relationships
    intelligence: Mapped["RegulatoryIntelligence"] = relationship(
        "RegulatoryIntelligence", back_populates="tags"
    )


class RegulatoryIntelligenceDocument(Base):
    """Document attached to a regulatory intelligence item."""

    __tablename__ = "regulatory_intelligence_documents"
    __table_args__ = (
        Index(
            "idx_regulatory_intelligence_documents_intelligence_id",
            "intelligence_id",
        ),
        Index(
            "idx_regulatory_intelligence_documents_uploaded_by", "uploaded_by"
        ),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    intelligence_id: Mapped[str] = mapped_column(
        String,
        ForeignKey("regulatory_intelligence.id", ondelete="CASCADE"),
        nullable=False,
    )
    file_name: Mapped[str] = mapped_column(String, nullable=False)
    file_url: Mapped[str] = mapped_column(String, nullable=False)
    file_size: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    file_type: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    uploaded_by: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id"),
        nullable=True,
    )
    uploaded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # Relationships
    intelligence: Mapped["RegulatoryIntelligence"] = relationship(
        "RegulatoryIntelligence", back_populates="documents"
    )


# ============================================================================
# __all__ export
# ============================================================================

__all__ = [
    # Bond Audits
    "BondAuditRecord",
    "BondAuditResult",
    "BondAudit",
    # BSA Audits
    "BsaAuditAttachment",
    "BsaAuditComment",
    "BsaAuditHistory",
    "BsaAuditInput",
    "BsaAudit",
    # LO Comp Audits
    "LoCompAudit",
    "LoCompAuditLoan",
    "LoCompAuditFinding",
    "LoCompAuditDocument",
    "LoCompCompEvent",
    # Compliance Huddles
    "ComplianceHuddleMeeting",
    "ComplianceHuddleAgendaTopic",
    "ComplianceHuddleActionItem",
    "ComplianceHuddleLinkedItem",
    "ComplianceHuddleAttachment",
    # AuditHound / Marketing Compliance
    "AuditCycle",
    "AuditRun",
    "AuditEntity",
    "AuditFinding",
    "AuditReport",
    "AuditActionsLog",
    "AuditComplianceScore",
    "AuditEntityRiskScore",
    "AuditEntityNote",
    "AuditEntityAttachment",
    "AuditRunNote",
    "AuditRunAttachment",
    # Examinations
    "Examination",
    "ExamMilestone",
    "ExamFinding",
    "ExamRemediation",
    "ExamRemediationDocument",
    "ExamAttachment",
    # I-9 Audits
    "I9Audit",
    "I9AuditItem",
    "I9AuditIssue",
    "I9AuditCorrection",
    "I9AuditDocument",
    "I9AuditGovernance",
    # Regulatory Intelligence
    "RegulatoryIntelligence",
    "RegulatoryIntelligenceTag",
    "RegulatoryIntelligenceDocument",
]
