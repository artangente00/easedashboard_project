"""Complaint domain models: consumer complaints, complaint audits, and suspicious activity reports."""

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
)
from sqlalchemy.dialects.postgresql import ARRAY, TEXT as PG_TEXT, UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.enums import (
    ComplaintAuditStatus,
    ComplaintChannel,
    ComplaintDocumentType,
    ComplaintEscalationLevel,
    ComplaintFindingCategory,
    ComplaintFindingSeverity,
    ComplaintIssueCategory,
    ComplaintRootCause,
    ComplaintSeverity,
    ComplaintSource,
    ComplaintStatus,
)


# ============================================
# SUSPICIOUS ACTIVITY REPORTS
# ============================================


class SuspiciousActivityReport(Base):
    """Tracks suspicious activity reports (SARs) filed by clients."""

    __tablename__ = "suspicious_activity_reports"
    __table_args__ = (
        Index("idx_suspicious_activity_reports_client_id", "client_id"),
        Index("idx_suspicious_activity_reports_date", "date_of_suspicious_activity"),
        Index("idx_suspicious_activity_reports_status", "sar_status"),
        Index("idx_suspicious_activity_reports_state", "property_state"),
        Index("idx_suspicious_activity_reports_deadline", "sar_deadline"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
    )
    loan_number: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    date_of_suspicious_activity: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False,
    )
    suspect_names: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    property_state: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    reported_by_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("people.id", onupdate="NO ACTION"),
        nullable=True,
    )
    type_of_activity: Mapped[Optional[list[str]]] = mapped_column(
        ARRAY(String), nullable=True,
    )
    amount_involved: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(18, 2), nullable=True,
    )
    narrative_summary: Mapped[str] = mapped_column(Text, nullable=False)
    sar_filed: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false", nullable=False,
    )
    sar_required: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True)
    date_sar_filed: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True,
    )
    sar_id_number: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    sar_filing_confirmation_number: Mapped[Optional[str]] = mapped_column(
        String, nullable=True,
    )
    sar_deadline: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False,
    )
    sar_status: Mapped[str] = mapped_column(String, nullable=False)

    # ── 030 SAR Tracker fields ────────────────────────────────────────
    channel: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    detection_source: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    risk_rating: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    sar_category: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    red_flags: Mapped[Optional[list[str]]] = mapped_column(ARRAY(String), nullable=True)
    investigator_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", ondelete="SET NULL"),
        nullable=True,
    )
    investigation_status: Mapped[Optional[str]] = mapped_column(
        Text, default="open", server_default="open", nullable=True,
    )
    no_filing_rationale: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    co_review_date: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True,
    )
    co_reviewer_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", ondelete="SET NULL"),
        nullable=True,
    )
    second_level_review: Mapped[Optional[bool]] = mapped_column(
        Boolean, default=False, server_default="false", nullable=True,
    )
    second_level_reviewer_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", ondelete="SET NULL"),
        nullable=True,
    )
    second_level_review_date: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True,
    )
    delay_justification: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    narrative_quality_check: Mapped[Optional[bool]] = mapped_column(
        Boolean, default=False, server_default="false", nullable=True,
    )
    five_ws_confirmed: Mapped[Optional[bool]] = mapped_column(
        Boolean, default=False, server_default="false", nullable=True,
    )
    confidentiality_acknowledged: Mapped[Optional[bool]] = mapped_column(
        Boolean, default=False, server_default="false", nullable=True,
    )
    management_notified: Mapped[Optional[bool]] = mapped_column(
        Boolean, default=False, server_default="false", nullable=True,
    )
    management_notified_date: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True,
    )
    board_reporting_period: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    repeat_actor_flag: Mapped[Optional[bool]] = mapped_column(
        Boolean, default=False, server_default="false", nullable=True,
    )
    is_continuing_activity: Mapped[Optional[bool]] = mapped_column(
        Boolean, default=False, server_default="false", nullable=True,
    )
    parent_sar_id: Mapped[Optional[str]] = mapped_column(
        String,
        ForeignKey("suspicious_activity_reports.id", ondelete="SET NULL"),
        nullable=True,
    )
    continuing_activity_period_start: Mapped[Optional[date]] = mapped_column(
        Date, nullable=True,
    )
    continuing_activity_period_end: Mapped[Optional[date]] = mapped_column(
        Date, nullable=True,
    )
    fincen_bsa_id: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    three14a_tie_in: Mapped[Optional[bool]] = mapped_column(
        Boolean, default=False, server_default="false", nullable=True,
    )
    three14a_reference: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    broker_lo_name: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    detection_date: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True,
    )

    created_by_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", onupdate="NO ACTION"),
        nullable=True,
    )
    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=True,
    )
    updated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=True,
    )

    # Relationships — within this file
    documents: Mapped[list["SuspiciousActivityDocument"]] = relationship(
        back_populates="report",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    logs: Mapped[list["SuspiciousActivityLog"]] = relationship(
        back_populates="report",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class SuspiciousActivityDocument(Base):
    """Documents attached to suspicious activity reports."""

    __tablename__ = "suspicious_activity_documents"
    __table_args__ = (
        Index("idx_suspicious_activity_documents_report_id", "report_id"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    report_id: Mapped[str] = mapped_column(
        String,
        ForeignKey("suspicious_activity_reports.id", ondelete="CASCADE"),
        nullable=False,
    )
    file_name: Mapped[str] = mapped_column(String, nullable=False)
    file_url: Mapped[str] = mapped_column(String, nullable=False)
    document_type: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    uploaded_by_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", onupdate="NO ACTION"),
        nullable=True,
    )
    uploaded_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=True,
    )

    # Relationships
    report: Mapped["SuspiciousActivityReport"] = relationship(back_populates="documents")


class SuspiciousActivityLog(Base):
    """Audit log entries for suspicious activity reports."""

    __tablename__ = "suspicious_activity_logs"
    __table_args__ = (
        Index("idx_suspicious_activity_logs_report_id", "report_id"),
        Index("idx_suspicious_activity_logs_timestamp", "timestamp"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    report_id: Mapped[str] = mapped_column(
        String,
        ForeignKey("suspicious_activity_reports.id", ondelete="CASCADE"),
        nullable=False,
    )
    timestamp: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=True,
    )
    user_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", onupdate="NO ACTION"),
        nullable=False,
    )
    action_type: Mapped[str] = mapped_column(String, nullable=False)
    details: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Relationships
    report: Mapped["SuspiciousActivityReport"] = relationship(back_populates="logs")


# ============================================
# CONSUMER COMPLAINTS
# ============================================


class ConsumerComplaint(Base):
    """Tracks consumer complaints filed against clients."""

    __tablename__ = "consumer_complaints"
    __table_args__ = (
        Index("idx_consumer_complaints_client_id", "client_id"),
        Index("idx_consumer_complaints_status", "status"),
        Index("idx_consumer_complaints_date_received", "date_received"),
        Index("idx_consumer_complaints_source_type", "source_type"),
        Index("idx_consumer_complaints_channel_received", "channel_received"),
        Index("idx_consumer_complaints_product_type", "product_type"),
        Index("idx_consumer_complaints_property_state", "property_state"),
        Index("idx_consumer_complaints_resolution_deadline", "resolution_deadline"),
        Index("idx_consumer_complaints_assigned_to_id", "assigned_to_id"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    client_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("clients.id", ondelete="CASCADE"),
        nullable=False,
    )
    borrower_name: Mapped[str] = mapped_column(String, nullable=False)
    relationship_to_company: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    loan_number: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    channel_received: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    source_type: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    date_received: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False,
    )
    date_acknowledged: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True,
    )
    date_resolved: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True,
    )
    ack_deadline: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True,
    )
    resolution_deadline: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True,
    )
    product_type: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    channel_type: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    property_state: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    issue_category: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    issue_subcategory: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    regulator: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    cfpb_case_id: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    assigned_to_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("people.id", onupdate="NO ACTION"),
        nullable=True,
    )
    priority: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    status: Mapped[str] = mapped_column(
        String, default="Open", server_default="Open", nullable=False,
    )
    monetary_relief_amount: Mapped[Optional[Decimal]] = mapped_column(
        Numeric(18, 2), nullable=True,
    )
    non_monetary_relief_description: Mapped[Optional[str]] = mapped_column(
        Text, nullable=True,
    )
    complaint_description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    root_cause: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    corrective_action: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    resolution_summary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    reported_to_management: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false", nullable=False,
    )
    reported_to_board: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false", nullable=False,
    )
    created_by_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", onupdate="NO ACTION"),
        nullable=False,
    )
    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=True,
    )
    updated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=True,
    )

    # Relationships — within this file
    documents: Mapped[list["ConsumerComplaintDocument"]] = relationship(
        back_populates="complaint",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    logs: Mapped[list["ConsumerComplaintLog"]] = relationship(
        back_populates="complaint",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )


class ConsumerComplaintDocument(Base):
    """Documents attached to consumer complaints."""

    __tablename__ = "consumer_complaint_documents"
    __table_args__ = (
        Index("idx_consumer_complaint_documents_complaint_id", "complaint_id"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    complaint_id: Mapped[str] = mapped_column(
        String,
        ForeignKey("consumer_complaints.id", ondelete="CASCADE"),
        nullable=False,
    )
    file_name: Mapped[str] = mapped_column(String, nullable=False)
    file_url: Mapped[str] = mapped_column(String, nullable=False)
    document_type: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    uploaded_by_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", onupdate="NO ACTION"),
        nullable=False,
    )
    uploaded_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=True,
    )

    # Relationships
    complaint: Mapped["ConsumerComplaint"] = relationship(back_populates="documents")


class ConsumerComplaintLog(Base):
    """Audit log entries for consumer complaints."""

    __tablename__ = "consumer_complaint_logs"
    __table_args__ = (
        Index("idx_consumer_complaint_logs_complaint_id", "complaint_id"),
        Index("idx_consumer_complaint_logs_timestamp", "timestamp"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    complaint_id: Mapped[str] = mapped_column(
        String,
        ForeignKey("consumer_complaints.id", ondelete="CASCADE"),
        nullable=False,
    )
    timestamp: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=True,
    )
    user_id: Mapped[UUID] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", onupdate="NO ACTION"),
        nullable=False,
    )
    action_type: Mapped[str] = mapped_column(String, nullable=False)
    details: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Relationships
    complaint: Mapped["ConsumerComplaint"] = relationship(back_populates="logs")


# ============================================
# COMPLAINT AUDITS
# ============================================


class ComplaintAudit(Base):
    """Complaint audit records for client compliance reviews."""

    __tablename__ = "complaint_audits"
    __table_args__ = (
        Index("idx_complaint_audits_client_id", "client_id"),
        Index("idx_complaint_audits_status", "status"),
        Index("idx_complaint_audits_lead_auditor_id", "lead_auditor_id"),
        Index("idx_complaint_audits_finalized_at", "finalized_at"),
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
    period_label: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    scope_summary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    objective: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    status: Mapped[ComplaintAuditStatus] = mapped_column(
        default=ComplaintAuditStatus.DRAFT,
        server_default="DRAFT",
        nullable=False,
    )
    risk_rating: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    risk_score: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    # Metrics
    total_complaints: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    high_risk_complaint_count: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    repeat_actor_complaint_count: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    avg_time_to_resolve_days: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    percent_within_policy_timeline: Mapped[Optional[float]] = mapped_column(Float, nullable=True)

    udaap_flag_count: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    fair_lending_flag_count: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    trend_summary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    hotspot_summary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    metrics_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    lead_auditor_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("public_users.id", onupdate="NO ACTION"),
        nullable=True,
    )

    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=True,
    )
    updated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=True,
    )
    finalized_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True,
    )

    summary_conclusion: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    key_recommendations: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    internal_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    client_summary_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Relationships — within this file
    complaints: Mapped[list["ComplaintAuditItem"]] = relationship(
        back_populates="audit",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    findings: Mapped[list["ComplaintAuditFinding"]] = relationship(
        back_populates="audit",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    documents: Mapped[list["ComplaintAuditDocument"]] = relationship(
        back_populates="audit",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    governance_review: Mapped[Optional["ComplaintAuditGovernance"]] = relationship(
        back_populates="audit",
        cascade="all, delete-orphan",
        passive_deletes=True,
        uselist=False,
    )


class ComplaintAuditItem(Base):
    """Individual complaint items reviewed during a complaint audit."""

    __tablename__ = "complaint_audit_items"
    __table_args__ = (
        Index("idx_complaint_audit_items_audit_id", "audit_id"),
        Index("idx_complaint_audit_items_lo_id", "lo_id"),
        Index("idx_complaint_audit_items_source", "source"),
        Index("idx_complaint_audit_items_severity", "severity"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    audit_id: Mapped[str] = mapped_column(
        String,
        ForeignKey("complaint_audits.id", ondelete="CASCADE"),
        nullable=False,
    )

    complaint_log_id: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    complaint_id: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    received_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    source: Mapped[ComplaintSource] = mapped_column(nullable=False)
    channel: Mapped[Optional[ComplaintChannel]] = mapped_column(nullable=True)

    consumer_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    loan_id: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    loan_number: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    state: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    product_type: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    issue_category: Mapped[ComplaintIssueCategory] = mapped_column(nullable=False)
    issue_subcategory: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    complaint_summary: Mapped[str] = mapped_column(Text, nullable=False)

    investigation_summary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    root_cause_category: Mapped[Optional[ComplaintRootCause]] = mapped_column(nullable=True)
    root_cause_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    resolution_summary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    resolution_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    time_to_resolve_days: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    within_policy_timeline: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True)

    status: Mapped[ComplaintStatus] = mapped_column(
        default=ComplaintStatus.OPEN,
        server_default="OPEN",
        nullable=False,
    )
    escalation_level: Mapped[ComplaintEscalationLevel] = mapped_column(
        default=ComplaintEscalationLevel.NONE,
        server_default="NONE",
        nullable=False,
    )

    severity: Mapped[ComplaintSeverity] = mapped_column(
        default=ComplaintSeverity.LOW,
        server_default="LOW",
        nullable=False,
    )
    udaap_flag: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True)
    fair_lending_flag: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True)

    documentation_complete: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false", nullable=False,
    )
    vendor_involved: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True)
    vendor_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    lo_id: Mapped[Optional[UUID]] = mapped_column(
        PG_UUID(as_uuid=True),
        ForeignKey("people.id", onupdate="NO ACTION"),
        nullable=True,
    )
    lo_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    branch_name: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Note: Prisma schema uses camelCase column names for these fields
    created_at: Mapped[Optional[datetime]] = mapped_column(
        "createdAt",
        DateTime(timezone=True),
        server_default=text("now()"),
        nullable=True,
    )
    updated_at: Mapped[Optional[datetime]] = mapped_column(
        "updatedAt",
        DateTime(timezone=True),
        server_default=text("now()"),
        nullable=True,
    )

    # Relationships
    audit: Mapped["ComplaintAudit"] = relationship(back_populates="complaints")
    findings: Mapped[list["ComplaintAuditFinding"]] = relationship(
        back_populates="complaint_audit_item",
        passive_deletes=True,
    )


class ComplaintAuditFinding(Base):
    """Findings from complaint audit reviews."""

    __tablename__ = "complaint_audit_findings"
    __table_args__ = (
        Index("idx_complaint_audit_findings_audit_id", "audit_id"),
        Index("idx_complaint_audit_findings_item_id", "complaint_audit_item_id"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    audit_id: Mapped[str] = mapped_column(
        String,
        ForeignKey("complaint_audits.id", ondelete="CASCADE"),
        nullable=False,
    )

    category: Mapped[ComplaintFindingCategory] = mapped_column(nullable=False)
    severity: Mapped[ComplaintFindingSeverity] = mapped_column(nullable=False)

    title: Mapped[str] = mapped_column(String, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)

    reg_citation: Mapped[Optional[str]] = mapped_column(String, nullable=True)
    policy_ref: Mapped[Optional[str]] = mapped_column(String, nullable=True)

    control_impact: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    recommendation: Mapped[str] = mapped_column(Text, nullable=False)
    management_response: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    complaint_audit_item_id: Mapped[Optional[str]] = mapped_column(
        String,
        ForeignKey("complaint_audit_items.id", ondelete="SET NULL"),
        nullable=True,
    )

    resolved: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false", nullable=False,
    )
    resolved_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True,
    )

    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=True,
    )
    updated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=True,
    )

    # Relationships
    audit: Mapped["ComplaintAudit"] = relationship(back_populates="findings")
    complaint_audit_item: Mapped[Optional["ComplaintAuditItem"]] = relationship(
        back_populates="findings",
    )


class ComplaintAuditDocument(Base):
    """Documents attached to complaint audits."""

    __tablename__ = "complaint_audit_documents"
    __table_args__ = (
        Index("idx_complaint_audit_documents_audit_id", "audit_id"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    audit_id: Mapped[str] = mapped_column(
        String,
        ForeignKey("complaint_audits.id", ondelete="CASCADE"),
        nullable=False,
    )

    type: Mapped[ComplaintDocumentType] = mapped_column(nullable=False)
    label: Mapped[str] = mapped_column(String, nullable=False)
    url: Mapped[str] = mapped_column(String, nullable=False)

    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=True,
    )
    updated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=True,
    )

    # Relationships
    audit: Mapped["ComplaintAudit"] = relationship(back_populates="documents")


class ComplaintAuditGovernance(Base):
    """Governance review section of a complaint audit (one-to-one with complaint_audits)."""

    __tablename__ = "complaint_audit_governance"
    __table_args__ = (
        Index("idx_complaint_audit_governance_audit_id", "audit_id"),
    )

    id: Mapped[str] = mapped_column(String, primary_key=True)
    audit_id: Mapped[str] = mapped_column(
        String,
        ForeignKey("complaint_audits.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )

    # Complaint policy
    has_complaint_policy: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false", nullable=False,
    )
    complaint_policy_adequate: Mapped[Optional[bool]] = mapped_column(
        Boolean, nullable=True,
    )
    complaint_policy_comments: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Documented procedures
    has_documented_procedures: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false", nullable=False,
    )
    procedures_adequate: Mapped[Optional[bool]] = mapped_column(Boolean, nullable=True)
    procedures_comments: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Centralized log
    has_centralized_log: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false", nullable=False,
    )
    log_completeness_adequate: Mapped[Optional[bool]] = mapped_column(
        Boolean, nullable=True,
    )
    log_comments: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Intake channels
    has_multiple_intake_channels: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false", nullable=False,
    )
    intake_channels_comments: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Response timelines
    has_defined_response_timelines: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false", nullable=False,
    )
    response_timeline_comments: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Escalation process
    has_escalation_process: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false", nullable=False,
    )
    escalation_comments: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Reporting
    mgmt_reporting_in_place: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false", nullable=False,
    )
    board_reporting_in_place: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false", nullable=False,
    )
    reporting_comments: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Trend analysis
    trend_analysis_performed: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false", nullable=False,
    )
    trend_analysis_comments: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Remediation
    remediation_process_documented: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false", nullable=False,
    )
    remediation_comments: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    # Annual review
    program_reviewed_annually: Mapped[bool] = mapped_column(
        Boolean, default=False, server_default="false", nullable=False,
    )
    last_review_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    governance_overall_comments: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    created_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=True,
    )
    updated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), server_default=text("now()"), nullable=True,
    )

    # Relationships
    audit: Mapped["ComplaintAudit"] = relationship(back_populates="governance_review")


__all__ = [
    "SuspiciousActivityReport",
    "SuspiciousActivityDocument",
    "SuspiciousActivityLog",
    "ConsumerComplaint",
    "ConsumerComplaintDocument",
    "ConsumerComplaintLog",
    "ComplaintAudit",
    "ComplaintAuditItem",
    "ComplaintAuditFinding",
    "ComplaintAuditDocument",
    "ComplaintAuditGovernance",
]
