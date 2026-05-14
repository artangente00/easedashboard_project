"""Cascade Trigger Engine models."""
from __future__ import annotations
from datetime import datetime
from typing import Optional
from uuid import UUID

from sqlalchemy import Boolean, DateTime, ForeignKey, Index, Integer, Text, text
from sqlalchemy.dialects.postgresql import ARRAY, JSONB, UUID as PG_UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base

_PK  = lambda: mapped_column(PG_UUID(as_uuid=True), primary_key=True, server_default=text("gen_random_uuid()"))
_U   = lambda: PG_UUID(as_uuid=True)
_NOW = lambda: mapped_column(DateTime(timezone=True), server_default=text("now()"))


class CascadeTriggerRule(Base):
    __tablename__ = "cascade_trigger_rules"
    __table_args__ = (
        Index("idx_cascade_rules_entity_type", "entity_type"),
        Index("idx_cascade_rules_trigger_on",  "trigger_on"),
        Index("idx_cascade_rules_is_active",   "is_active"),
    )
    id:                   Mapped[UUID]  = _PK()
    entity_type:          Mapped[str]   = mapped_column(Text, nullable=False)
    trigger_on:           Mapped[str]   = mapped_column(Text, nullable=False)
    from_state:           Mapped[Optional[str]] = mapped_column(Text)
    to_state:             Mapped[Optional[str]] = mapped_column(Text)
    field_name:           Mapped[Optional[str]] = mapped_column(Text)
    threshold_days:       Mapped[Optional[int]] = mapped_column(Integer)
    threshold_direction:  Mapped[Optional[str]] = mapped_column(Text, default="before")
    action_type:          Mapped[str]   = mapped_column(Text, nullable=False)
    action_config:        Mapped[dict]  = mapped_column(JSONB, nullable=False, default=dict)
    rule_name:            Mapped[str]   = mapped_column(Text, nullable=False, unique=True)
    description:          Mapped[Optional[str]] = mapped_column(Text)
    is_active:            Mapped[bool]  = mapped_column(Boolean, nullable=False, default=True)
    run_once_per_entity:  Mapped[bool]  = mapped_column(Boolean, nullable=False, default=False)
    priority:             Mapped[int]   = mapped_column(Integer, nullable=False, default=50)
    created_by:           Mapped[Optional[UUID]] = mapped_column(_U())
    created_at:           Mapped[datetime] = _NOW()
    updated_at:           Mapped[datetime] = _NOW()


class CascadeTriggerLog(Base):
    __tablename__ = "cascade_trigger_log"
    __table_args__ = (
        Index("idx_cascade_log_rule_id",   "rule_id"),
        Index("idx_cascade_log_entity",    "entity_type", "entity_id"),
        Index("idx_cascade_log_client_id", "client_id"),
        Index("idx_cascade_log_fired_at",  "fired_at"),
    )
    id:                 Mapped[UUID]  = _PK()
    rule_id:            Mapped[UUID]  = mapped_column(_U(), ForeignKey("cascade_trigger_rules.id"), nullable=False)
    rule_name:          Mapped[str]   = mapped_column(Text, nullable=False)
    entity_type:        Mapped[str]   = mapped_column(Text, nullable=False)
    entity_id:          Mapped[UUID]  = mapped_column(_U(), nullable=False)
    client_id:          Mapped[Optional[UUID]] = mapped_column(_U(), ForeignKey("clients.id", ondelete="SET NULL"))
    triggered_by:       Mapped[str]   = mapped_column(Text, nullable=False, default="system")
    from_state:         Mapped[Optional[str]] = mapped_column(Text)
    to_state:           Mapped[Optional[str]] = mapped_column(Text)
    action_type:        Mapped[str]   = mapped_column(Text, nullable=False)
    outcome:            Mapped[str]   = mapped_column(Text, nullable=False, default="success")
    outcome_detail:     Mapped[Optional[str]] = mapped_column(Text)
    created_entity_ids: Mapped[list]  = mapped_column(ARRAY(_U()), nullable=False, default=list)
    fired_at:           Mapped[datetime] = _NOW()
    duration_ms:        Mapped[Optional[int]] = mapped_column(Integer)


class ObligationPlaybookMap(Base):
    __tablename__ = "obligation_playbook_map"
    __table_args__ = (
        Index("idx_playbook_map_rule_id",    "rule_id"),
        Index("idx_playbook_map_state_code", "state_code"),
    )
    id:               Mapped[UUID]  = _PK()
    rule_id:          Mapped[UUID]  = mapped_column(_U(), ForeignKey("cascade_trigger_rules.id", ondelete="CASCADE"), nullable=False)
    state_code:       Mapped[Optional[str]] = mapped_column(Text)
    license_type:     Mapped[Optional[str]] = mapped_column(Text)
    playbook_id:      Mapped[Optional[UUID]] = mapped_column(_U(), ForeignKey("state_licensing_playbooks.id", ondelete="SET NULL"))
    playbook_name:    Mapped[Optional[str]] = mapped_column(Text)
    obligation_count: Mapped[int]   = mapped_column(Integer, nullable=False, default=0)
    notes:            Mapped[Optional[str]] = mapped_column(Text)
    created_at:       Mapped[datetime] = _NOW()
