"""Compliance Command Center models — Phase 1 Core.

These are the orchestration-layer tables that make EASE a living platform:
  control_persons          MU2 officers/directors/owners
  dba_teams                Virtual branches operating under a DBA name
  dba_registration_records Per-state DBA registration tracking
  licensing_programs       One per client — master licensing engagement record
  state_licensing_playbooks DB-driven workflow templates (configuration, not code)
  obligations              THE core table — proactive recurring requirements per license
  obligation_fulfillments  Audit trail of compliance history
  work_queues              Named prioritized task lists (8 standard queues)
  triage_items             Real-time feed of system events needing human decisions
  state_license_requirements 103 license types x 51 jurisdictions reference data
  state_setup_costs        LLC/entity setup costs per state reference data
  health_score_snapshots   Historical snapshots for trend line computation
  bond_requirements_config Tiered bond amounts per state/license (309 rows)
  mcr_state_filing_config  MCR + state-specific filing requirements (125 rows)
  state_agency_directory   Agency contacts, URLs, filing offices (52 rows)
"""
from __future__ import annotations

from datetime import date, datetime
from typing import Optional
from uuid import UUID

from sqlalchemy import (
    Boolean, Date, DateTime, Float, ForeignKey, Index, Integer,
    Numeric, String, Text, UniqueConstraint, text,
)
from sqlalchemy.dialects.postgresql import ARRAY, JSONB, UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


# ── MU2 Control Persons ───────────────────────────────────────────────────────

class ControlPerson(Base):
    __tablename__ = "control_persons"
    __table_args__ = (
        Index("idx_control_persons_client_id", "client_id"),
    )

    id:                      Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, server_default=text("uuid_generate_v4()"))
    client_id:               Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), ForeignKey("clients.id", ondelete="CASCADE"), nullable=False)
    person_name:             Mapped[str]  = mapped_column(Text, nullable=False)
    nmls_id:                 Mapped[Optional[str]] = mapped_column(Text)
    title:                   Mapped[Optional[str]] = mapped_column(Text)
    ownership_pct:           Mapped[Optional[float]] = mapped_column(Numeric(5, 2))
    role_type:               Mapped[str]  = mapped_column(Text, nullable=False, default="Officer")
    background_check_status: Mapped[str]  = mapped_column(Text, nullable=False, default="Pending")
    credit_report_date:      Mapped[Optional[date]] = mapped_column(Date)
    status:                  Mapped[str]  = mapped_column(Text, nullable=False, default="Active")
    notes:                   Mapped[Optional[str]] = mapped_column(Text)
    created_at:              Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"))
    updated_at:              Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"))
    deleted_at:              Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))


# ── DBA Teams (Virtual Branches) ──────────────────────────────────────────────

class DbaTeam(Base):
    __tablename__ = "dba_teams"
    __table_args__ = (
        Index("idx_dba_teams_client_id", "client_id"),
    )

    id:                   Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, server_default=text("uuid_generate_v4()"))
    client_id:            Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), ForeignKey("clients.id", ondelete="CASCADE"), nullable=False)
    team_name:            Mapped[str]  = mapped_column(Text, nullable=False)
    dba_name:             Mapped[str]  = mapped_column(Text, nullable=False)
    address:              Mapped[Optional[dict]] = mapped_column(JSONB)
    is_physical_location: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    mlo_count:            Mapped[int]  = mapped_column(Integer, nullable=False, default=0)
    states_required:      Mapped[list] = mapped_column(ARRAY(Text), nullable=False, default=list)
    states_registered:    Mapped[list] = mapped_column(ARRAY(Text), nullable=False, default=list)
    states_gap:           Mapped[list] = mapped_column(ARRAY(Text), nullable=False, default=list)
    registration_health:  Mapped[str]  = mapped_column(Text, nullable=False, default="Unknown")
    status:               Mapped[str]  = mapped_column(Text, nullable=False, default="Active")
    created_at:           Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"))
    updated_at:           Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"))
    deleted_at:           Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))


class DbaRegistrationRecord(Base):
    __tablename__ = "dba_registration_records"
    __table_args__ = (
        UniqueConstraint("dba_team_id", "state", name="uq_dba_reg_team_state"),
        Index("idx_dba_reg_client_id", "client_id"),
        Index("idx_dba_reg_team_id", "dba_team_id"),
        Index("idx_dba_reg_state", "state"),
    )

    id:                        Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, server_default=text("uuid_generate_v4()"))
    dba_team_id:               Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), ForeignKey("dba_teams.id", ondelete="CASCADE"), nullable=False)
    client_id:                 Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), ForeignKey("clients.id", ondelete="CASCADE"), nullable=False)
    state:                     Mapped[str]  = mapped_column(String(2), nullable=False)
    dba_name_as_registered:    Mapped[Optional[str]] = mapped_column(Text)
    registration_status:       Mapped[str]  = mapped_column(Text, nullable=False, default="Not Registered")
    registration_date:         Mapped[Optional[date]] = mapped_column(Date)
    expiration_date:           Mapped[Optional[date]] = mapped_column(Date)
    registration_number:       Mapped[Optional[str]] = mapped_column(Text)
    registered_agent_required: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    notes:                     Mapped[Optional[str]] = mapped_column(Text)
    created_at:                Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"))
    updated_at:                Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"))
    deleted_at:                Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))


# ── Licensing Program ─────────────────────────────────────────────────────────

class LicensingProgram(Base):
    __tablename__ = "licensing_programs"
    __table_args__ = (
        Index("idx_licensing_programs_client_id", "client_id"),
    )

    id:                     Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, server_default=text("uuid_generate_v4()"))
    client_id:              Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), ForeignKey("clients.id", ondelete="CASCADE"), nullable=False, unique=True)
    target_states:          Mapped[list] = mapped_column(ARRAY(Text), nullable=False, default=list)
    active_states:          Mapped[list] = mapped_column(ARRAY(Text), nullable=False, default=list)
    pending_states:         Mapped[list] = mapped_column(ARRAY(Text), nullable=False, default=list)
    program_status:         Mapped[str]  = mapped_column(Text, nullable=False, default="Onboarding")
    service_tier:           Mapped[Optional[str]] = mapped_column(Text)
    licensing_health:       Mapped[int]  = mapped_column(Integer, nullable=False, default=0)
    total_licenses:         Mapped[int]  = mapped_column(Integer, nullable=False, default=0)
    open_obligations:       Mapped[int]  = mapped_column(Integer, nullable=False, default=0)
    next_critical_deadline: Mapped[Optional[date]] = mapped_column(Date)
    renewal_window_open:    Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    last_program_review:    Mapped[Optional[date]] = mapped_column(Date)
    assigned_analyst_id:    Mapped[Optional[UUID]] = mapped_column(PG_UUID(as_uuid=True), ForeignKey("public_users.id", ondelete="SET NULL"))
    notes:                  Mapped[Optional[str]] = mapped_column(Text)
    created_at:             Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"))
    updated_at:             Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"))


# ── State Licensing Playbooks (THE secret sauce) ──────────────────────────────

class StateLicensingPlaybook(Base):
    __tablename__ = "state_licensing_playbooks"
    __table_args__ = (
        UniqueConstraint("state", "license_type", "entity_level", "order_type", "version",
                         name="uq_playbook_state_type_level_order_version"),
        Index("idx_playbooks_state", "state"),
        Index("idx_playbooks_status", "status"),
        Index("idx_playbooks_entity_level", "entity_level"),
    )

    id:                   Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, server_default=text("uuid_generate_v4()"))
    state:                Mapped[str]  = mapped_column(String(2), nullable=False)
    license_type:         Mapped[str]  = mapped_column(Text, nullable=False)
    entity_level:         Mapped[str]  = mapped_column(Text, nullable=False, default="Company")
    order_type:           Mapped[str]  = mapped_column(Text, nullable=False, default="New Application")
    playbook_name:        Mapped[str]  = mapped_column(Text, nullable=False)
    steps:                Mapped[dict] = mapped_column(JSONB, nullable=False, default=list)
    obligations_template: Mapped[dict] = mapped_column(JSONB, nullable=False, default=list)
    estimated_total_days: Mapped[Optional[int]] = mapped_column(Integer)
    estimated_total_cost: Mapped[Optional[float]] = mapped_column(Numeric(10, 2))
    prerequisites:        Mapped[list] = mapped_column(ARRAY(Text), nullable=False, default=list)
    version:              Mapped[int]  = mapped_column(Integer, nullable=False, default=1)
    status:               Mapped[str]  = mapped_column(Text, nullable=False, default="Active")
    notes:                Mapped[Optional[str]] = mapped_column(Text)
    last_updated:         Mapped[Optional[date]] = mapped_column(Date)
    created_at:           Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"))
    updated_at:           Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"))


# ── Obligations (THE core table) ──────────────────────────────────────────────

class Obligation(Base):
    __tablename__ = "obligations"
    __table_args__ = (
        Index("idx_obligations_client_id", "client_id"),
        Index("idx_obligations_license_id", "license_id"),
        Index("idx_obligations_compliance_status", "compliance_status"),
        Index("idx_obligations_due_date", "due_date"),
        Index("idx_obligations_trigger_type", "trigger_type"),
    )

    id:                  Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, server_default=text("uuid_generate_v4()"))
    client_id:           Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), ForeignKey("clients.id", ondelete="CASCADE"), nullable=False)
    license_id:          Mapped[Optional[str]] = mapped_column(Text)   # soft ref — company_licenses.id is VARCHAR
    licensing_order_id:  Mapped[Optional[str]] = mapped_column(Text)   # soft ref
    state:               Mapped[Optional[str]] = mapped_column(String(2))
    obligation_type:     Mapped[str] = mapped_column(Text, nullable=False)
    obligation_name:     Mapped[str] = mapped_column(Text, nullable=False)
    description:         Mapped[Optional[str]] = mapped_column(Text)
    frequency:           Mapped[str] = mapped_column(Text, nullable=False, default="Annual")
    due_date:            Mapped[Optional[date]] = mapped_column(Date)
    due_date_rule:       Mapped[Optional[str]] = mapped_column(Text)
    advance_warning_days: Mapped[int] = mapped_column(Integer, nullable=False, default=30)
    cost:                Mapped[Optional[float]] = mapped_column(Numeric(10, 2))
    responsible_party:   Mapped[str] = mapped_column(Text, nullable=False, default="EASE")
    evidence_required:   Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    compliance_status:   Mapped[str] = mapped_column(Text, nullable=False, default="Not Started")
    last_fulfilled_date: Mapped[Optional[date]] = mapped_column(Date)
    next_action_date:    Mapped[Optional[date]] = mapped_column(Date)
    auto_generate_tasks: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    trigger_type:        Mapped[str] = mapped_column(Text, nullable=False, default="Calendar")
    source:              Mapped[str] = mapped_column(Text, nullable=False, default="Manual")
    entity_type:         Mapped[Optional[str]] = mapped_column(Text)
    entity_id:           Mapped[Optional[UUID]] = mapped_column(PG_UUID(as_uuid=True))
    notes:               Mapped[Optional[str]] = mapped_column(Text)
    created_at:          Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"))
    updated_at:          Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"))
    deleted_at:          Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))


class ObligationFulfillment(Base):
    __tablename__ = "obligation_fulfillments"
    __table_args__ = (
        Index("idx_fulfillments_obligation_id", "obligation_id"),
        Index("idx_fulfillments_client_id", "client_id"),
    )

    id:               Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, server_default=text("uuid_generate_v4()"))
    obligation_id:    Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), ForeignKey("obligations.id", ondelete="CASCADE"), nullable=False)
    client_id:        Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), ForeignKey("clients.id", ondelete="CASCADE"), nullable=False)
    fulfillment_date: Mapped[date] = mapped_column(Date, nullable=False)
    fulfilled_by:     Mapped[Optional[UUID]] = mapped_column(PG_UUID(as_uuid=True), ForeignKey("public_users.id", ondelete="SET NULL"))
    evidence_doc_id:  Mapped[Optional[UUID]] = mapped_column(PG_UUID(as_uuid=True))
    notes:            Mapped[Optional[str]] = mapped_column(Text)
    period:           Mapped[Optional[str]] = mapped_column(Text)
    next_due_date:    Mapped[Optional[date]] = mapped_column(Date)
    created_at:       Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"))


# ── Work Queues ───────────────────────────────────────────────────────────────

class WorkQueue(Base):
    __tablename__ = "work_queues"

    id:                     Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, server_default=text("uuid_generate_v4()"))
    queue_name:             Mapped[str]  = mapped_column(Text, nullable=False, unique=True)
    queue_type:             Mapped[str]  = mapped_column(Text, nullable=False, default="General")
    description:            Mapped[Optional[str]] = mapped_column(Text)
    task_filter:            Mapped[dict] = mapped_column(JSONB, nullable=False, default=dict)
    priority_sort:          Mapped[str]  = mapped_column(Text, nullable=False, default="due_date")
    default_assignees:      Mapped[list] = mapped_column(ARRAY(PG_UUID(as_uuid=True)), nullable=False, default=list)
    assignment_mode:        Mapped[str]  = mapped_column(Text, nullable=False, default="Claim")
    sla_target_hours:       Mapped[Optional[int]] = mapped_column(Integer)
    escalation_after_hours: Mapped[Optional[int]] = mapped_column(Integer)
    active:                 Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at:             Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"))
    updated_at:             Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"))


# ── Triage Items (Analyst Morning Inbox) ──────────────────────────────────────

class TriageItem(Base):
    __tablename__ = "triage_items"
    __table_args__ = (
        Index("idx_triage_items_client_id", "client_id"),
        Index("idx_triage_items_status", "status"),
        Index("idx_triage_items_severity", "severity"),
    )

    id:                 Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, server_default=text("uuid_generate_v4()"))
    client_id:          Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), ForeignKey("clients.id", ondelete="CASCADE"), nullable=False)
    source_type:        Mapped[str]  = mapped_column(Text, nullable=False)
    source_entity_type: Mapped[Optional[str]] = mapped_column(Text)
    source_entity_id:   Mapped[Optional[UUID]] = mapped_column(PG_UUID(as_uuid=True))
    title:              Mapped[str]  = mapped_column(Text, nullable=False)
    detail:             Mapped[Optional[str]] = mapped_column(Text)
    severity:           Mapped[str]  = mapped_column(Text, nullable=False, default="Medium")
    suggested_action:   Mapped[Optional[str]] = mapped_column(Text)
    suggested_queue_id: Mapped[Optional[UUID]] = mapped_column(PG_UUID(as_uuid=True), ForeignKey("work_queues.id", ondelete="SET NULL"))
    status:             Mapped[str]  = mapped_column(Text, nullable=False, default="New")
    actioned_as:        Mapped[Optional[str]] = mapped_column(Text)
    actioned_task_id:   Mapped[Optional[UUID]] = mapped_column(PG_UUID(as_uuid=True))
    actioned_by:        Mapped[Optional[UUID]] = mapped_column(PG_UUID(as_uuid=True), ForeignKey("public_users.id", ondelete="SET NULL"))
    actioned_at:        Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True))
    created_at:         Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"))


# ── Reference Data Tables ─────────────────────────────────────────────────────

class StateLicenseRequirement(Base):
    __tablename__ = "state_license_requirements"
    __table_args__ = (
        UniqueConstraint("state", "license_name", "entity_level", name="uq_slr_state_name_level"),
        Index("idx_state_lic_req_state", "state"),
        Index("idx_state_lic_req_entity_level", "entity_level"),
    )

    id:                              Mapped[UUID] = mapped_column(PG_UUID(as_uuid=True), primary_key=True, server_default=text("uuid_generate_v4()"))
    state:                           Mapped[str]  = mapped_column(String(2), nullable=False)
    license_name:                    Mapped[str]  = mapped_column(Text, nullable=False)
    license_type:                    Mapped[str]  = mapped_column(Text, nullable=False, default="Broker")
    entity_level:                    Mapped[str]  = mapped_column(Text, nullable=False, default="Company")
    application_cost:                Mapped[float] = mapped_column(Numeric(10, 2), nullable=False, default=0)
    renewal_cost:                    Mapped[float] = mapped_column(Numeric(10, 2), nullable=False, default=0)
    surety_bond:                     Mapped[float] = mapped_column(Numeric(12, 2), nullable=False, default=0)
    net_worth_req:                   Mapped[float] = mapped_column(Numeric(12, 2), nullable=False, default=0)
    requirements_count:              Mapped[int]  = mapped_column(Integer, nullable=False, default=0)
    avg_review_days:                 Mapped[int]  = mapped_column(Integer, nullable=False, default=60)
    ease_score:                      Mapped[int]  = mapped_column(Integer, nullable=False, default=5)
    first_wave:                      Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    renewal_window:                  Mapped[Optional[dict]] = mapped_column(JSONB)
    renewal_deadline:                Mapped[Optional[str]] = mapped_column(Text)
    requires_registered_agent:       Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    requires_physical_office:        Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    requires_qualifying_individual:  Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    notes:                           Mapped[Optional[str]] = mapped_column(Text)
    last_verified:                   Mapped[Optional[date]] = mapped_column(Date)
    created_at:                      Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"))
    updated_at:                      Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"))


class StateSetupCost(Base):
    __tablename__ = "state_setup_costs"
    __table_args__ = (
        Index("idx_state_setup_costs_state", "state"),
    )

    id:              Mapped[UUID]           = mapped_column(PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    state:           Mapped[str]            = mapped_column(String(100), nullable=False, unique=True)
    dba_fee:         Mapped[Optional[float]] = mapped_column(Float)
    dba_total:       Mapped[Optional[float]] = mapped_column(Float)
    llc_dom:         Mapped[Optional[float]] = mapped_column(Float)
    llc_for:         Mapped[Optional[float]] = mapped_column(Float)
    llc_dom_annual:  Mapped[Optional[float]] = mapped_column(Float)
    llc_for_annual:  Mapped[Optional[float]] = mapped_column(Float)
    corp_dom:        Mapped[Optional[float]] = mapped_column(Float)
    corp_for:        Mapped[Optional[float]] = mapped_column(Float)
    corp_dom_annual: Mapped[Optional[float]] = mapped_column(Float)
    corp_for_annual: Mapped[Optional[float]] = mapped_column(Float)
    llc_dom_total:   Mapped[Optional[float]] = mapped_column(Float)
    llc_for_total:   Mapped[Optional[float]] = mapped_column(Float)
    corp_dom_total:  Mapped[Optional[float]] = mapped_column(Float)
    corp_for_total:  Mapped[Optional[float]] = mapped_column(Float)
    updated_at:      Mapped[datetime]        = mapped_column(DateTime(timezone=True), server_default=text("now()"))


# ── Health Score Snapshots ────────────────────────────────────────────────────

class HealthScoreSnapshot(Base):
    __tablename__ = "health_score_snapshots"
    __table_args__ = (
        UniqueConstraint("client_id", "snapshot_date", name="uq_health_snapshot_client_date"),
        Index("idx_health_snapshots_client_id", "client_id"),
        Index("idx_health_snapshots_date", "snapshot_date"),
    )

    id:                Mapped[UUID]  = mapped_column(PG_UUID(as_uuid=True), primary_key=True, server_default=text("uuid_generate_v4()"))
    client_id:         Mapped[UUID]  = mapped_column(PG_UUID(as_uuid=True), ForeignKey("clients.id", ondelete="CASCADE"), nullable=False)
    snapshot_date:     Mapped[date]  = mapped_column(Date, nullable=False)
    overall_score:     Mapped[int]   = mapped_column(Integer, nullable=False)
    license_score:     Mapped[int]   = mapped_column(Integer, nullable=False, default=0)
    filings_score:     Mapped[int]   = mapped_column(Integer, nullable=False, default=0)
    audit_score:       Mapped[int]   = mapped_column(Integer, nullable=False, default=0)
    issues_score:      Mapped[int]   = mapped_column(Integer, nullable=False, default=0)
    training_score:    Mapped[int]   = mapped_column(Integer, nullable=False, default=0)
    exam_score:        Mapped[int]   = mapped_column(Integer, nullable=False, default=0)
    open_obligations:  Mapped[int]   = mapped_column(Integer, nullable=False, default=0)
    open_deficiencies: Mapped[int]   = mapped_column(Integer, nullable=False, default=0)
    active_licenses:   Mapped[int]   = mapped_column(Integer, nullable=False, default=0)
    overdue_filings:   Mapped[int]   = mapped_column(Integer, nullable=False, default=0)
    detail:            Mapped[Optional[dict]] = mapped_column(JSONB)
    created_at:        Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=text("now()"))


# ── Requirements Config Tables (Licensing Engine v4) ─────────────────────────

class BondRequirementsConfig(Base):
    """Tiered surety bond requirements per state/license type.
    Seeded from EASE_Unified_Licensing_Requirements.xlsx → Bond_Requirements sheet.
    309 rows covering 111 state/license combos, 61 of which are multi-tiered.
    """
    __tablename__ = "bond_requirements_config"
    __table_args__ = (
        Index("idx_bond_req_config_state", "state_name"),
        Index("idx_bond_req_config_license", "license_name"),
    )

    id:                    Mapped[UUID]            = mapped_column(PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    state_name:            Mapped[str]             = mapped_column(Text, nullable=False)
    license_name:          Mapped[str]             = mapped_column(Text, nullable=False)
    applies_to:            Mapped[Optional[str]]   = mapped_column(Text)                  # Company or Branch
    requirement_type:      Mapped[Optional[str]]   = mapped_column(Text)                  # Fixed or Tiered
    required_bond_amount:  Mapped[Optional[float]] = mapped_column(Numeric(14, 2))
    tier_metric_name:      Mapped[Optional[str]]   = mapped_column(Text)                  # e.g. LoanVolume
    tier_metric_definition:Mapped[Optional[str]]   = mapped_column(Text)
    tier_metric_period:    Mapped[Optional[str]]   = mapped_column(Text)                  # e.g. Prior Calendar Year
    tier_condition:        Mapped[Optional[str]]   = mapped_column(Text)                  # e.g. < $25,000,000
    filing_method:         Mapped[Optional[str]]   = mapped_column(Text)                  # NMLS, State Portal
    renewal_cycle:         Mapped[Optional[str]]   = mapped_column(Text)                  # Calendar, Annual
    statute_citation:      Mapped[Optional[str]]   = mapped_column(Text)
    notes:                 Mapped[Optional[str]]   = mapped_column(Text)
    created_at:            Mapped[datetime]         = mapped_column(DateTime(timezone=True), server_default=text("now()"))
    updated_at:            Mapped[datetime]         = mapped_column(DateTime(timezone=True), server_default=text("now()"))


class MCRStateFilingConfig(Base):
    """MCR and state-specific filing requirements per state/license type.
    Seeded from EASE_Unified_Licensing_Requirements.xlsx → MCR_State_Filings sheet.
    125 rows: 86 MCR + 38 State_Specific filings.
    """
    __tablename__ = "mcr_state_filing_config"
    __table_args__ = (
        Index("idx_mcr_filing_config_state", "state_code"),
        Index("idx_mcr_filing_config_type", "filing_type"),
    )

    id:              Mapped[UUID]            = mapped_column(PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    state_code:      Mapped[str]             = mapped_column(String(2), nullable=False)
    state_name:      Mapped[Optional[str]]   = mapped_column(Text)
    license_name:    Mapped[str]             = mapped_column(Text, nullable=False)
    filing_type:     Mapped[str]             = mapped_column(Text, nullable=False)         # MCR or State_Specific
    filing_name:     Mapped[Optional[str]]   = mapped_column(Text)
    frequency:       Mapped[Optional[str]]   = mapped_column(Text)                         # Quarterly, Annual, Semi-Annual, Monthly
    due_dates:       Mapped[Optional[str]]   = mapped_column(Text)
    filing_method:   Mapped[Optional[str]]   = mapped_column(Text)                         # NMLS, State Portal
    filing_url:      Mapped[Optional[str]]   = mapped_column(Text)
    notes:           Mapped[Optional[str]]   = mapped_column(Text)
    created_at:      Mapped[datetime]         = mapped_column(DateTime(timezone=True), server_default=text("now()"))
    updated_at:      Mapped[datetime]         = mapped_column(DateTime(timezone=True), server_default=text("now()"))


class StateAgencyDirectory(Base):
    """Regulatory agency contacts and filing URLs per state.
    Seeded from EASE_Unified_Licensing_Requirements.xlsx → State_Agency_Directory sheet.
    52 rows (50 states + DC + PR).
    """
    __tablename__ = "state_agency_directory"
    __table_args__ = (
        UniqueConstraint("state_code", name="uq_agency_dir_state"),
        Index("idx_agency_dir_state", "state_code"),
    )

    id:                          Mapped[UUID]            = mapped_column(PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
    state_code:                  Mapped[str]             = mapped_column(String(2), nullable=False)
    primary_regulatory_agency:   Mapped[Optional[str]]   = mapped_column(Text)
    agency_division:             Mapped[Optional[str]]   = mapped_column(Text)
    agency_phone:                Mapped[Optional[str]]   = mapped_column(Text)
    agency_email:                Mapped[Optional[str]]   = mapped_column(Text)
    agency_website:              Mapped[Optional[str]]   = mapped_column(Text)
    nmls_state_page_url:         Mapped[Optional[str]]   = mapped_column(Text)
    online_filing_url:           Mapped[Optional[str]]   = mapped_column(Text)
    secretary_of_state_website:  Mapped[Optional[str]]   = mapped_column(Text)
    sos_business_filing_url:     Mapped[Optional[str]]   = mapped_column(Text)
    registered_agent_filing_office: Mapped[Optional[str]] = mapped_column(Text)
    dba_trade_name_filing_office:   Mapped[Optional[str]] = mapped_column(Text)
    notes:                       Mapped[Optional[str]]   = mapped_column(Text)
    created_at:                  Mapped[datetime]         = mapped_column(DateTime(timezone=True), server_default=text("now()"))
    updated_at:                  Mapped[datetime]         = mapped_column(DateTime(timezone=True), server_default=text("now()"))
