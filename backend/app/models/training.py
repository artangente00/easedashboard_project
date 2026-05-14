"""Training audit, LMS training, and loan audit SQLAlchemy models.

Covers:
  - Training audits: training_audits, training_audit_participants,
    training_audit_records, training_audit_findings,
    training_audit_documents, training_audit_governance
  - LMS training: lms_training_sync_log, lms_training_users,
    lms_training_courses, lms_training_progress, lms_training_metrics
  - Loan audits: loan_audit_cycles, loan_audits,
    loan_audit_checklist_items, loan_audit_findings,
    loan_audit_attachments, loan_audit_audit_trail,
    loan_audit_cycle_responses, closed_loans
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
    func,
)
from sqlalchemy.dialects.postgresql import ARRAY, JSONB
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import (
    CheckpointStatus,
    LoanAuditAttachmentCategory,
    LoanAuditClientResponseType,
    LoanAuditCycleStatus,
    LoanAuditFindingSeverity,
    LoanAuditOverallResult,
    LoanAuditStatus,
    TrainingAuditStatus,
    TrainingAudience,
    TrainingCategory,
    TrainingCompletionStatus,
    TrainingDocumentType,
    TrainingFindingCategory,
    TrainingFindingSeverity,
    TrainingFrequency,
)


# ============================================
# Training Audit Models
# ============================================


class TrainingAudit(Base):
    """Core training audit record, scoped to a client."""

    __tablename__ = "training_audits"
    __table_args__ = (
        Index("idx_training_audits_client_id", "client_id"),
        Index("idx_training_audits_status", "status"),
        Index("idx_training_audits_lead_auditor_id", "lead_auditor_id"),
        Index("idx_training_audits_finalized_at", "finalized_at"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), ForeignKey("clients.id", ondelete="CASCADE"), nullable=False
    )

    name: Mapped[str] = mapped_column(String, nullable=False)
    period_start: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    period_end: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    period_label: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    scope_summary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    objective: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    status: Mapped[TrainingAuditStatus] = mapped_column(
        default=TrainingAuditStatus.DRAFT, server_default="DRAFT", nullable=False
    )
    risk_rating: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    risk_score: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    total_participants: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    total_training_records: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    overall_completion_rate: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    high_risk_exception_count: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    lead_auditor_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True), ForeignKey("public_users.id"), nullable=True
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

    # -- relationships (within this module) --
    participants: Mapped[list["TrainingAuditParticipant"]] = relationship(
        back_populates="audit", cascade="all, delete-orphan", passive_deletes=True
    )
    records: Mapped[list["TrainingAuditRecord"]] = relationship(
        back_populates="audit", cascade="all, delete-orphan", passive_deletes=True
    )
    findings: Mapped[list["TrainingAuditFinding"]] = relationship(
        back_populates="audit", cascade="all, delete-orphan", passive_deletes=True
    )
    documents: Mapped[list["TrainingAuditDocument"]] = relationship(
        back_populates="audit", cascade="all, delete-orphan", passive_deletes=True
    )
    governance_review: Mapped[Optional["TrainingAuditGovernance"]] = relationship(
        back_populates="audit", uselist=False, cascade="all, delete-orphan", passive_deletes=True
    )


class TrainingAuditParticipant(Base):
    """Individual participant within a training audit."""

    __tablename__ = "training_audit_participants"
    __table_args__ = (
        Index("idx_training_audit_participants_audit_id", "audit_id"),
        Index("idx_training_audit_participants_person_id", "person_id"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    audit_id: Mapped[str] = mapped_column(
        String, ForeignKey("training_audits.id", ondelete="CASCADE"), nullable=False
    )

    person_id: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    name: Mapped[str] = mapped_column(String, nullable=False)

    role: Mapped[str] = mapped_column(String, nullable=False)
    department: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    location: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    states_covered: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    start_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    active_during_period: Mapped[bool] = mapped_column(
        Boolean, default=True, server_default="true", nullable=False
    )

    required_training_count: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    completed_training_count: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    completion_rate: Mapped[Optional[float]] = mapped_column(Float, nullable=True)

    has_high_risk_gaps: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # -- relationships --
    audit: Mapped["TrainingAudit"] = relationship(back_populates="participants")
    records: Mapped[list["TrainingAuditRecord"]] = relationship(
        back_populates="participant", cascade="all, delete-orphan", passive_deletes=True
    )
    findings: Mapped[list["TrainingAuditFinding"]] = relationship(
        back_populates="participant"
    )


class TrainingAuditRecord(Base):
    """Individual training record for a participant within an audit."""

    __tablename__ = "training_audit_records"
    __table_args__ = (
        Index("idx_training_audit_records_audit_id", "audit_id"),
        Index("idx_training_audit_records_participant_id", "participant_id"),
        Index("idx_training_audit_records_category", "training_category"),
        Index("idx_training_audit_records_status", "status"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    audit_id: Mapped[str] = mapped_column(
        String, ForeignKey("training_audits.id", ondelete="CASCADE"), nullable=False
    )
    participant_id: Mapped[str] = mapped_column(
        String,
        ForeignKey("training_audit_participants.id", ondelete="CASCADE"),
        nullable=False,
    )

    training_name: Mapped[str] = mapped_column(String, nullable=False)
    training_category: Mapped[TrainingCategory] = mapped_column(nullable=False)
    required_audience: Mapped[Optional[TrainingAudience]] = mapped_column(nullable=True)

    required_frequency: Mapped[TrainingFrequency] = mapped_column(nullable=False)
    is_required: Mapped[bool] = mapped_column(
        Boolean, default=True, server_default="true", nullable=False
    )

    assigned_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    due_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    completed_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)

    status: Mapped[TrainingCompletionStatus] = mapped_column(
        default=TrainingCompletionStatus.INCOMPLETE,
        server_default="INCOMPLETE",
        nullable=False,
    )
    score: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    version_label: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    proof_url: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    exception_flag: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false", nullable=False
    )
    exception_reason: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    remediation_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)

    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # -- relationships --
    audit: Mapped["TrainingAudit"] = relationship(back_populates="records")
    participant: Mapped["TrainingAuditParticipant"] = relationship(back_populates="records")


class TrainingAuditFinding(Base):
    """Finding / issue discovered during a training audit."""

    __tablename__ = "training_audit_findings"
    __table_args__ = (
        Index("idx_training_audit_findings_audit_id", "audit_id"),
        Index("idx_training_audit_findings_participant_id", "participant_id"),
        Index("idx_training_audit_findings_severity", "severity"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    audit_id: Mapped[str] = mapped_column(
        String, ForeignKey("training_audits.id", ondelete="CASCADE"), nullable=False
    )

    category: Mapped[TrainingFindingCategory] = mapped_column(nullable=False)
    severity: Mapped[TrainingFindingSeverity] = mapped_column(nullable=False)

    title: Mapped[str] = mapped_column(String, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)

    reg_citation: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    policy_ref: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    control_impact: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    recommendation: Mapped[str] = mapped_column(Text, nullable=False)
    management_response: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    participant_id: Mapped[Optional[str]] = mapped_column(
        String,
        ForeignKey("training_audit_participants.id", ondelete="SET NULL"),
        nullable=True,
    )

    resolved: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false", nullable=False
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

    # -- relationships --
    audit: Mapped["TrainingAudit"] = relationship(back_populates="findings")
    participant: Mapped[Optional["TrainingAuditParticipant"]] = relationship(
        back_populates="findings"
    )


class TrainingAuditDocument(Base):
    """Supporting document attached to a training audit."""

    __tablename__ = "training_audit_documents"
    __table_args__ = (
        Index("idx_training_audit_documents_audit_id", "audit_id"),
        Index("idx_training_audit_documents_type", "type"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    audit_id: Mapped[str] = mapped_column(
        String, ForeignKey("training_audits.id", ondelete="CASCADE"), nullable=False
    )

    type: Mapped[TrainingDocumentType] = mapped_column(nullable=False)
    label: Mapped[str] = mapped_column(String, nullable=False)
    url: Mapped[str] = mapped_column(String, nullable=False)

    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # -- relationships --
    audit: Mapped["TrainingAudit"] = relationship(back_populates="documents")


class TrainingAuditGovernance(Base):
    """One-to-one governance review checklist for a training audit."""

    __tablename__ = "training_audit_governance"
    __table_args__ = (
        Index("idx_training_audit_governance_audit_id", "audit_id"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    audit_id: Mapped[str] = mapped_column(
        String,
        ForeignKey("training_audits.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )

    has_training_policy: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false", nullable=False
    )
    training_policy_adequate: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True)
    training_policy_comments: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    has_annual_training_plan: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false", nullable=False
    )
    plan_covers_reg_requirements: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True)
    annual_plan_comments: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    has_role_based_matrix: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false", nullable=False
    )
    role_matrix_comments: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    uses_lms_or_tracking_system: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false", nullable=False
    )
    tracking_system_comments: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    has_escalation_process: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false", nullable=False
    )
    escalation_comments: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    program_reviewed_annually: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false", nullable=False
    )
    last_review_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    governance_overall_comments: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # -- relationships --
    audit: Mapped["TrainingAudit"] = relationship(back_populates="governance_review")


# ============================================
# LMS Training Models
# ============================================


class LmsTrainingSyncLog(Base):
    """Log entry for each LMS data synchronisation run."""

    __tablename__ = "lms_training_sync_log"
    __table_args__ = (
        Index("idx_lms_training_sync_log_client_id", "client_id"),
        Index("idx_lms_training_sync_log_started_at", "started_at"),
        Index("idx_lms_training_sync_log_status", "sync_status"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), ForeignKey("clients.id", ondelete="CASCADE"), nullable=False
    )
    sync_status: Mapped[str] = mapped_column(String, nullable=False)
    users_synced: Mapped[int] = mapped_column(Integer, default=0, server_default="0", nullable=False)
    courses_synced: Mapped[int] = mapped_column(Integer, default=0, server_default="0", nullable=False)
    progress_records_synced: Mapped[int] = mapped_column(
        Integer, default=0, server_default="0", nullable=False
    )
    error_message: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    started_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    completed_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )


class LmsTrainingUser(Base):
    """TalentLMS user record synced per client."""

    __tablename__ = "lms_training_users"
    __table_args__ = (
        UniqueConstraint(
            "client_id", "talentlms_user_id", name="idx_lms_training_users_client_talentlms"
        ),
        Index("idx_lms_training_users_client_id", "client_id"),
        Index("idx_lms_training_users_talentlms_user_id", "talentlms_user_id"),
        Index("idx_lms_training_users_email", "email"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), ForeignKey("clients.id", ondelete="CASCADE"), nullable=False
    )
    talentlms_user_id: Mapped[str] = mapped_column(String, nullable=False)
    login: Mapped[str] = mapped_column(String, nullable=False)
    first_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    last_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    email: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    status: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    level: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    points: Mapped[int] = mapped_column(Integer, default=0, server_default="0", nullable=False)
    created_on: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    last_updated: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    synced_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )


class LmsTrainingCourse(Base):
    """TalentLMS course record synced per client."""

    __tablename__ = "lms_training_courses"
    __table_args__ = (
        UniqueConstraint(
            "client_id",
            "talentlms_course_id",
            name="idx_lms_training_courses_client_talentlms",
        ),
        Index("idx_lms_training_courses_client_id", "client_id"),
        Index("idx_lms_training_courses_talentlms_course_id", "talentlms_course_id"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), ForeignKey("clients.id", ondelete="CASCADE"), nullable=False
    )
    talentlms_course_id: Mapped[str] = mapped_column(String, nullable=False)
    name: Mapped[str] = mapped_column(String, nullable=False)
    code: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    description: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    category_id: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    price: Mapped[Decimal] = mapped_column(
        Numeric(10, 2), default=Decimal("0"), server_default="0", nullable=False
    )
    status: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    created_on: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    last_updated: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    synced_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )


class LmsTrainingProgress(Base):
    """Per-user per-course progress record from TalentLMS."""

    __tablename__ = "lms_training_progress"
    __table_args__ = (
        UniqueConstraint(
            "client_id",
            "talentlms_user_id",
            "talentlms_course_id",
            name="idx_lms_training_progress_unique",
        ),
        Index("idx_lms_training_progress_client_id", "client_id"),
        Index("idx_lms_training_progress_user_id", "talentlms_user_id"),
        Index("idx_lms_training_progress_course_id", "talentlms_course_id"),
        Index("idx_lms_training_progress_completed", "completed"),
        Index("idx_lms_training_progress_synced_at", "synced_at"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), ForeignKey("clients.id", ondelete="CASCADE"), nullable=False
    )
    talentlms_user_id: Mapped[str] = mapped_column(String, nullable=False)
    talentlms_course_id: Mapped[str] = mapped_column(String, nullable=False)
    course_name: Mapped[str] = mapped_column(String, nullable=False)
    progress_percent: Mapped[int] = mapped_column(
        Integer, default=0, server_default="0", nullable=False
    )
    completed: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false", nullable=False
    )
    completed_on: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    last_accessed: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    time_spent: Mapped[int] = mapped_column(
        Integer, default=0, server_default="0", nullable=False
    )
    synced_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )


class LmsTrainingMetrics(Base):
    """Aggregated training metrics per client (one row per client)."""

    __tablename__ = "lms_training_metrics"
    __table_args__ = (
        UniqueConstraint("client_id", name="idx_lms_training_metrics_client_unique"),
        Index("idx_lms_training_metrics_client_id", "client_id"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )
    total_users: Mapped[int] = mapped_column(
        Integer, default=0, server_default="0", nullable=False
    )
    total_courses: Mapped[int] = mapped_column(
        Integer, default=0, server_default="0", nullable=False
    )
    total_progress_records: Mapped[int] = mapped_column(
        Integer, default=0, server_default="0", nullable=False
    )
    completed_courses_count: Mapped[int] = mapped_column(
        Integer, default=0, server_default="0", nullable=False
    )
    in_progress_courses_count: Mapped[int] = mapped_column(
        Integer, default=0, server_default="0", nullable=False
    )
    overall_completion_rate: Mapped[Decimal] = mapped_column(
        Numeric(5, 2), default=Decimal("0"), server_default="0", nullable=False
    )
    average_time_spent: Mapped[int] = mapped_column(
        Integer, default=0, server_default="0", nullable=False
    )
    users_with_100_percent_completion: Mapped[int] = mapped_column(
        Integer, default=0, server_default="0", nullable=False
    )
    recent_activity_7_days: Mapped[int] = mapped_column(
        Integer, default=0, server_default="0", nullable=False
    )
    recent_activity_30_days: Mapped[int] = mapped_column(
        Integer, default=0, server_default="0", nullable=False
    )
    calculated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )


# ============================================
# Loan Audit Models
# ============================================


class LoanAuditCycle(Base):
    """A quarterly / periodic loan-audit cycle for a client."""

    __tablename__ = "loan_audit_cycles"
    __table_args__ = (
        Index("idx_loan_audit_cycles_client_id", "client_id"),
        Index("idx_loan_audit_cycles_status", "status"),
        Index(
            "idx_loan_audit_cycles_period", "cycle_period_start", "cycle_period_end"
        ),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), ForeignKey("clients.id", ondelete="CASCADE"), nullable=False
    )
    cycle_period_start: Mapped[date] = mapped_column(Date, nullable=False)
    cycle_period_end: Mapped[date] = mapped_column(Date, nullable=False)
    cycle_label: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    status: Mapped[LoanAuditCycleStatus] = mapped_column(
        default=LoanAuditCycleStatus.PLANNED, server_default="PLANNED", nullable=False
    )
    total_loans_audited: Mapped[int] = mapped_column(
        Integer, default=0, server_default="0", nullable=False
    )
    report_generated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    report_sent_to_client_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # -- relationships --
    audits: Mapped[list["LoanAudit"]] = relationship(
        back_populates="cycle", cascade="all, delete-orphan", passive_deletes=True
    )
    responses: Mapped[list["LoanAuditCycleResponse"]] = relationship(
        back_populates="cycle", cascade="all, delete-orphan", passive_deletes=True
    )
    closed_loans: Mapped[list["ClosedLoan"]] = relationship(
        back_populates="audit_cycle"
    )


class LoanAudit(Base):
    """Individual loan-level audit within a cycle."""

    __tablename__ = "loan_audits"
    __table_args__ = (
        Index("idx_loan_audits_cycle_id", "cycle_id"),
        Index("idx_loan_audits_status", "status"),
        Index("idx_loan_audits_assigned_user_id", "assigned_user_id"),
        Index("idx_loan_audits_loan_number", "loan_number"),
        Index("idx_loan_audits_reviewed_by_user_id", "reviewed_by_user_id"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    cycle_id: Mapped[str] = mapped_column(
        String, ForeignKey("loan_audit_cycles.id", ondelete="CASCADE"), nullable=False
    )
    loan_number: Mapped[str] = mapped_column(String, nullable=False)
    status: Mapped[LoanAuditStatus] = mapped_column(
        default=LoanAuditStatus.DRAFT, server_default="DRAFT", nullable=False
    )
    assigned_user_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True), ForeignKey("public_users.id"), nullable=True
    )
    audit_completion_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    due_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    overall_result: Mapped[Optional[LoanAuditOverallResult]] = mapped_column(nullable=True)
    risk_score: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    compliance_score: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    application_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    closing_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    borrower_names: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    occupancy: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    broker_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    broker_nmls_id: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    lender: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    loan_officer_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True), ForeignKey("people.id", ondelete="SET NULL"), nullable=True
    )
    property_address: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    reviewed_by_am: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false", nullable=False
    )
    audits_completed_from_service_orders: Mapped[Optional[int]] = mapped_column(
        Integer, nullable=True
    )
    internal_comments: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    reviewed_by_user_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True), ForeignKey("public_users.id"), nullable=True
    )
    reviewed_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    review_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    approved_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    revision_requested_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    revision_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # -- relationships --
    cycle: Mapped["LoanAuditCycle"] = relationship(back_populates="audits")
    checklist_items: Mapped[list["LoanAuditChecklistItem"]] = relationship(
        back_populates="audit", cascade="all, delete-orphan", passive_deletes=True
    )
    findings: Mapped[list["LoanAuditFinding"]] = relationship(
        back_populates="audit", cascade="all, delete-orphan", passive_deletes=True
    )
    attachments: Mapped[list["LoanAuditAttachment"]] = relationship(
        back_populates="audit", cascade="all, delete-orphan", passive_deletes=True
    )
    audit_trail: Mapped[list["LoanAuditAuditTrail"]] = relationship(
        back_populates="audit", cascade="all, delete-orphan", passive_deletes=True
    )
    closed_loan: Mapped[Optional["ClosedLoan"]] = relationship(
        back_populates="audit", uselist=False
    )


class LoanAuditChecklistItem(Base):
    """Regulatory checkpoint item within a loan audit."""

    __tablename__ = "loan_audit_checklist_items"
    __table_args__ = (
        Index("idx_loan_audit_checklist_items_audit_id", "audit_id"),
        Index("idx_loan_audit_checklist_items_checkpoint_id", "checkpoint_id"),
        Index("idx_loan_audit_checklist_items_status", "status"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    audit_id: Mapped[str] = mapped_column(
        String, ForeignKey("loan_audits.id", ondelete="CASCADE"), nullable=False
    )
    checkpoint_id: Mapped[str] = mapped_column(String, nullable=False)
    category: Mapped[str] = mapped_column(String, nullable=False)
    status: Mapped[CheckpointStatus] = mapped_column(
        default=CheckpointStatus.WAITING, server_default="WAITING", nullable=False
    )
    document_verification: Mapped[Optional[dict]] = mapped_column(JSONB, nullable=True)
    timing_compliance: Mapped[Optional[dict]] = mapped_column(JSONB, nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # -- relationships --
    audit: Mapped["LoanAudit"] = relationship(back_populates="checklist_items")


class LoanAuditFinding(Base):
    """Finding raised against a loan audit."""

    __tablename__ = "loan_audit_findings"
    __table_args__ = (
        Index("idx_loan_audit_findings_audit_id", "audit_id"),
        Index("idx_loan_audit_findings_severity", "severity"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    audit_id: Mapped[str] = mapped_column(
        String, ForeignKey("loan_audits.id", ondelete="CASCADE"), nullable=False
    )
    related_checkpoint_ids: Mapped[list[str]] = mapped_column(
        ARRAY(String), server_default="{}", nullable=False
    )
    issue_summary: Mapped[str] = mapped_column(String, nullable=False)
    explanation: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    recommendation: Mapped[str] = mapped_column(String, nullable=False)
    severity: Mapped[LoanAuditFindingSeverity] = mapped_column(
        default=LoanAuditFindingSeverity.LOW, server_default="LOW", nullable=False
    )
    internal_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    evidence_files: Mapped[list[str]] = mapped_column(
        ARRAY(String), server_default="{}", nullable=False
    )
    regulatory_citation: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # -- relationships --
    audit: Mapped["LoanAudit"] = relationship(back_populates="findings")
    cycle_responses: Mapped[list["LoanAuditCycleResponse"]] = relationship(
        back_populates="finding"
    )


class LoanAuditAttachment(Base):
    """File attached to a loan audit."""

    __tablename__ = "loan_audit_attachments"
    __table_args__ = (
        Index("idx_loan_audit_attachments_audit_id", "audit_id"),
        Index("idx_loan_audit_attachments_category", "category"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    audit_id: Mapped[str] = mapped_column(
        String, ForeignKey("loan_audits.id", ondelete="CASCADE"), nullable=False
    )
    file_name: Mapped[str] = mapped_column(String, nullable=False)
    file_url: Mapped[str] = mapped_column(String, nullable=False)
    file_type: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    category: Mapped[LoanAuditAttachmentCategory] = mapped_column(
        default=LoanAuditAttachmentCategory.WORKING_FILE,
        server_default="WORKING_FILE",
        nullable=False,
    )
    uploaded_by: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True), ForeignKey("public_users.id"), nullable=True
    )
    uploaded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # -- relationships --
    audit: Mapped["LoanAudit"] = relationship(back_populates="attachments")


class LoanAuditAuditTrail(Base):
    """Immutable change-log entry for a loan audit."""

    __tablename__ = "loan_audit_audit_trail"
    __table_args__ = (
        Index("idx_loan_audit_audit_trail_audit_id", "audit_id"),
        Index("idx_loan_audit_audit_trail_user_id", "user_id"),
        Index("idx_loan_audit_audit_trail_timestamp", "timestamp"),
        Index(
            "idx_loan_audit_audit_trail_status_changes", "old_status", "new_status"
        ),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    audit_id: Mapped[str] = mapped_column(
        String, ForeignKey("loan_audits.id", ondelete="CASCADE"), nullable=False
    )
    user_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", ondelete="CASCADE"),
        nullable=False,
    )
    action: Mapped[str] = mapped_column(String, nullable=False)
    field_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    old_value: Mapped[Optional[dict]] = mapped_column(JSONB, nullable=True)
    new_value: Mapped[Optional[dict]] = mapped_column(JSONB, nullable=True)
    old_status: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    new_status: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    assignment_changes: Mapped[Optional[dict]] = mapped_column(JSONB, nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    timestamp: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    # -- relationships --
    audit: Mapped["LoanAudit"] = relationship(back_populates="audit_trail")


class LoanAuditCycleResponse(Base):
    """Client response to a cycle-level or finding-level loan audit result."""

    __tablename__ = "loan_audit_cycle_responses"
    __table_args__ = (
        Index("idx_loan_audit_cycle_responses_cycle_id", "cycle_id"),
        Index("idx_loan_audit_cycle_responses_finding_id", "finding_id"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    cycle_id: Mapped[str] = mapped_column(
        String, ForeignKey("loan_audit_cycles.id", ondelete="CASCADE"), nullable=False
    )
    finding_id: Mapped[Optional[str]] = mapped_column(
        String, ForeignKey("loan_audit_findings.id", ondelete="SET NULL"), nullable=True
    )
    category: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    response_type: Mapped[LoanAuditClientResponseType] = mapped_column(nullable=False)
    response_text: Mapped[str] = mapped_column(String, nullable=False)
    remediation_plan: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    target_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    acknowledged_by: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True), ForeignKey("public_users.id"), nullable=True
    )
    acknowledged_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    verified_by: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True), ForeignKey("public_users.id"), nullable=True
    )
    verified_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    verification_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # -- relationships --
    cycle: Mapped["LoanAuditCycle"] = relationship(back_populates="responses")
    finding: Mapped[Optional["LoanAuditFinding"]] = relationship(
        back_populates="cycle_responses"
    )


class ClosedLoan(Base):
    """Imported closed-loan record, optionally linked to an audit cycle / audit."""

    __tablename__ = "closed_loans"
    __table_args__ = (
        UniqueConstraint("client_id", "loan_number", name="closed_loans_client_loan_unique"),
        Index("idx_closed_loans_client_id", "client_id"),
        Index("idx_closed_loans_closing_date", "closing_date"),
        Index("idx_closed_loans_audited", "audited"),
        Index("idx_closed_loans_loan_number", "loan_number"),
        Index("idx_closed_loans_audit_cycle_id", "audit_cycle_id"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True), ForeignKey("clients.id", ondelete="CASCADE"), nullable=False
    )
    loan_number: Mapped[str] = mapped_column(String, nullable=False)
    closing_date: Mapped[date] = mapped_column(Date, nullable=False)
    application_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    borrower_names: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    property_address: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    occupancy: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    broker_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    broker_nmls_id: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    lender: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    loan_amount: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(15, 2), nullable=True
    )
    audited: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false", nullable=False
    )
    audit_cycle_id: Mapped[Optional[str]] = mapped_column(
        String,
        ForeignKey("loan_audit_cycles.id", ondelete="SET NULL"),
        nullable=True,
    )
    audit_id: Mapped[Optional[str]] = mapped_column(
        String,
        ForeignKey("loan_audits.id", ondelete="SET NULL"),
        unique=True,
        nullable=True,
    )
    imported_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    imported_by: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True), ForeignKey("public_users.id"), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # -- relationships --
    audit_cycle: Mapped[Optional["LoanAuditCycle"]] = relationship(
        back_populates="closed_loans"
    )
    audit: Mapped[Optional["LoanAudit"]] = relationship(
        back_populates="closed_loan"
    )


__all__ = [
    # Training Audits
    "TrainingAudit",
    "TrainingAuditParticipant",
    "TrainingAuditRecord",
    "TrainingAuditFinding",
    "TrainingAuditDocument",
    "TrainingAuditGovernance",
    # LMS Training
    "LmsTrainingSyncLog",
    "LmsTrainingUser",
    "LmsTrainingCourse",
    "LmsTrainingProgress",
    "LmsTrainingMetrics",
    # Loan Audits
    "LoanAuditCycle",
    "LoanAudit",
    "LoanAuditChecklistItem",
    "LoanAuditFinding",
    "LoanAuditAttachment",
    "LoanAuditAuditTrail",
    "LoanAuditCycleResponse",
    "ClosedLoan",
]
