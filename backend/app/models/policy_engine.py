"""Policy Engine models — Phase 2 (Policy Hound fold-in).

policy_templates            Versioned .docx template registry
policy_template_versions    Immutable version records with placeholder/clause maps
questionnaire_questions     Intake questions driving policy generation
questionnaire_responses     Per-client answers (replaces JSONB blob)
company_policies            Generated policy document records (was "revisions")
policy_warning_rules        205 AI-evaluated compliance guardrails
policy_warning_instances    Per-generation Claude evaluation results
cms_index                   Per-client active policy library (CMS module)
"""
from __future__ import annotations

from datetime import date, datetime
from typing import Optional
from uuid import UUID

from sqlalchemy import Boolean, Date, DateTime, ForeignKey, Index, Integer, Numeric, String, Text, UniqueConstraint, text
from sqlalchemy.dialects.postgresql import JSONB, UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class PolicyTemplate(Base):
    __tablename__ = "policy_templates"
    __table_args__ = (
        Index("idx_policy_templates_status", "status"),
        Index("idx_policy_templates_pool", "pool"),
    )
    id:              Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    template_name:   Mapped[str]  = mapped_column(Text, nullable=False)
    template_code:   Mapped[str]  = mapped_column(Text, nullable=False, unique=True)
    pool:            Mapped[str]  = mapped_column(Text, nullable=False, default="both")
    description:     Mapped[Optional[str]] = mapped_column(Text)
    file_name_prefix:Mapped[str]  = mapped_column(Text, nullable=False)
    current_version: Mapped[int]  = mapped_column(Integer, nullable=False, default=1)
    status:          Mapped[str]  = mapped_column(Text, nullable=False, default="draft")
    is_active:       Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at:      Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"))
    updated_at:      Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"))


class PolicyTemplateVersion(Base):
    __tablename__ = "policy_template_versions"
    __table_args__ = (
        UniqueConstraint("template_id", "version_number", name="uq_ptv_template_version"),
        Index("idx_ptv_template_id", "template_id"),
        Index("idx_ptv_status", "status"),
    )
    id:                  Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    template_id:         Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), ForeignKey("policy_templates.id", ondelete="CASCADE"), nullable=False)
    version_number:      Mapped[int]  = mapped_column(Integer, nullable=False)
    s3_path:             Mapped[str]  = mapped_column(Text, nullable=False)
    placeholder_map:     Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    conditional_clauses: Mapped[dict] = mapped_column(JSONB, nullable=False, default=list)
    linked_questions:    Mapped[dict] = mapped_column(JSONB, nullable=False, default=list)
    release_notes:       Mapped[Optional[str]] = mapped_column(Text)
    status:              Mapped[str]  = mapped_column(Text, nullable=False, default="draft")
    uploaded_by:         Mapped[Optional[UUID]] = mapped_column(PG_UUID(as_uuid=True))
    created_at:          Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"))
    updated_at:          Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"))


class QuestionnaireQuestion(Base):
    __tablename__ = "questionnaire_questions"
    __table_args__ = (
        Index("idx_questionnaire_questions_scope", "scope"),
        Index("idx_questionnaire_questions_active", "is_active"),
    )
    id:                  Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    question_text:       Mapped[str]  = mapped_column(Text, nullable=False)
    question_type:       Mapped[str]  = mapped_column(Text, nullable=False, default="text")
    options:             Mapped[Optional[dict]] = mapped_column(JSONB)
    scope:               Mapped[str]  = mapped_column(Text, nullable=False, default="template_specific")
    pool:                Mapped[str]  = mapped_column(Text, nullable=False, default="both")
    template_ids:        Mapped[Optional[dict]] = mapped_column(JSONB)
    display_order:       Mapped[int]  = mapped_column(Integer, nullable=False, default=0)
    is_required:         Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    help_text:           Mapped[Optional[str]] = mapped_column(Text)
    drives_placeholder:  Mapped[Optional[str]] = mapped_column(Text)
    drives_clause_rule:  Mapped[Optional[str]] = mapped_column(Text)
    shared_question_ref: Mapped[Optional[str]] = mapped_column(Text)
    is_active:           Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at:          Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"))
    updated_at:          Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"))


class QuestionnaireResponse(Base):
    __tablename__ = "questionnaire_responses"
    __table_args__ = (
        UniqueConstraint("client_id", "question_id", name="uq_qr_client_question"),
        Index("idx_questionnaire_responses_client_id", "client_id"),
        Index("idx_questionnaire_responses_question_id", "question_id"),
    )
    id:           Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    client_id:    Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), ForeignKey("clients.id", ondelete="CASCADE"), nullable=False)
    question_id:  Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), ForeignKey("questionnaire_questions.id", ondelete="CASCADE"), nullable=False)
    answer:       Mapped[dict] = mapped_column(JSONB, nullable=False)
    answered_by:  Mapped[Optional[UUID]] = mapped_column(PG_UUID(as_uuid=True))
    answered_at:  Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"))
    is_current:   Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at:   Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"))
    updated_at:   Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"))


class CompanyPolicy(Base):
    __tablename__ = "company_policies"
    __table_args__ = (
        Index("idx_company_policies_client_id", "client_id"),
        Index("idx_company_policies_status", "status"),
        Index("idx_company_policies_rev", "client_id", "revision_number"),
    )
    id:                        Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    client_id:                 Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), ForeignKey("clients.id", ondelete="CASCADE"), nullable=False)
    revision_number:           Mapped[int]  = mapped_column(Integer, nullable=False)
    profile_snapshot:          Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    questionnaire_snapshot:    Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    warning_rules_snapshot:    Mapped[dict] = mapped_column(JSONB, nullable=False, default=list)
    template_versions_used:    Mapped[dict] = mapped_column(JSONB, nullable=False, default=list)
    file_manifest:             Mapped[dict] = mapped_column(JSONB, nullable=False, default=list)
    warnings_raised:           Mapped[dict] = mapped_column(JSONB, nullable=False, default=list)
    clause_decisions_snapshot: Mapped[dict] = mapped_column(JSONB, nullable=False, default=list)
    status:                    Mapped[str]  = mapped_column(Text, nullable=False, default="pending")
    triggered_by:              Mapped[Optional[UUID]] = mapped_column(PG_UUID(as_uuid=True))
    approved_by:               Mapped[Optional[UUID]] = mapped_column(PG_UUID(as_uuid=True))
    approved_at:               Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    next_review_date:          Mapped[Optional[date]] = mapped_column(Date)
    notes:                     Mapped[Optional[str]] = mapped_column(Text)
    created_at:                Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"))
    updated_at:                Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"))


class PolicyWarningRule(Base):
    __tablename__ = "policy_warning_rules"
    __table_args__ = (
        Index("idx_warning_rules_active", "is_active"),
        Index("idx_warning_rules_severity", "severity"),
    )
    id:                   Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    rule_name:            Mapped[str]  = mapped_column(Text, nullable=False)
    plain_english_rule:   Mapped[str]  = mapped_column(Text, nullable=False)
    severity:             Mapped[str]  = mapped_column(Text, nullable=False, default="warning")
    applicable_templates: Mapped[dict] = mapped_column(JSONB, nullable=False, default=list)
    message:              Mapped[str]  = mapped_column(Text, nullable=False)
    is_active:            Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    version:              Mapped[int]  = mapped_column(Integer, nullable=False, default=1)
    created_by:           Mapped[Optional[UUID]] = mapped_column(PG_UUID(as_uuid=True))
    updated_by:           Mapped[Optional[UUID]] = mapped_column(PG_UUID(as_uuid=True))
    created_at:           Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"))
    updated_at:           Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"))


class PolicyWarningInstance(Base):
    __tablename__ = "policy_warning_instances"
    __table_args__ = (
        Index("idx_warning_instances_policy_id", "company_policy_id"),
        Index("idx_warning_instances_client_id", "client_id"),
        Index("idx_warning_instances_triggered", "triggered"),
    )
    id:                Mapped[UUID]  = mapped_column(PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    company_policy_id: Mapped[UUID]  = mapped_column(PG_UUID(as_uuid=True), ForeignKey("company_policies.id", ondelete="CASCADE"), nullable=False)
    client_id:         Mapped[UUID]  = mapped_column(PG_UUID(as_uuid=True), ForeignKey("clients.id", ondelete="CASCADE"), nullable=False)
    rule_id:           Mapped[Optional[UUID]] = mapped_column(PG_UUID(as_uuid=True), ForeignKey("policy_warning_rules.id", ondelete="SET NULL"))
    rule_name:         Mapped[str]   = mapped_column(Text, nullable=False)
    severity:          Mapped[str]   = mapped_column(Text, nullable=False)
    message:           Mapped[str]   = mapped_column(Text, nullable=False)
    triggered:         Mapped[bool]  = mapped_column(Boolean, nullable=False)
    reasoning:         Mapped[Optional[str]] = mapped_column(Text)
    confidence:        Mapped[Optional[float]] = mapped_column(Numeric(3, 2))
    acknowledged_by:   Mapped[Optional[UUID]] = mapped_column(PG_UUID(as_uuid=True))
    acknowledged_at:   Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    created_at:        Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"))


class CmsIndex(Base):
    __tablename__ = "cms_index"
    __table_args__ = (
        Index("idx_cms_index_client_id", "client_id"),
        Index("idx_cms_index_status", "status"),
        Index("idx_cms_index_next_review_date", "next_review_date"),
    )
    id:                Mapped[UUID]  = mapped_column(PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    client_id:         Mapped[UUID]  = mapped_column(PG_UUID(as_uuid=True), ForeignKey("clients.id", ondelete="CASCADE"), nullable=False)
    policy_name:       Mapped[str]   = mapped_column(Text, nullable=False)
    template_code:     Mapped[Optional[str]] = mapped_column(Text)
    category:          Mapped[str]   = mapped_column(Text, nullable=False, default="General")
    status:            Mapped[str]   = mapped_column(Text, nullable=False, default="Current")
    current_version:   Mapped[int]   = mapped_column(Integer, nullable=False, default=1)
    effective_date:    Mapped[Optional[date]] = mapped_column(Date)
    next_review_date:  Mapped[Optional[date]] = mapped_column(Date)
    review_frequency:  Mapped[str]   = mapped_column(Text, nullable=False, default="Annual")
    policy_owner:      Mapped[Optional[str]] = mapped_column(Text)
    company_policy_id: Mapped[Optional[UUID]] = mapped_column(PG_UUID(as_uuid=True), ForeignKey("company_policies.id", ondelete="SET NULL"))
    s3_path:           Mapped[Optional[str]] = mapped_column(Text)
    notes:             Mapped[Optional[str]] = mapped_column(Text)
    created_at:        Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"))
    updated_at:        Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"))
    deleted_at:        Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
