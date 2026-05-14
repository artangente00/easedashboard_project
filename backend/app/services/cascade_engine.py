"""Cascade Trigger Engine

The living brain of the EASE platform. When entity state changes, this
engine fires matching rules from cascade_trigger_rules and creates the
appropriate downstream work (obligations, tasks, triage items, etc.).

Usage (from FastAPI endpoints):
    from app.services.cascade_engine import fire_triggers

    await fire_triggers(
        db=db,
        entity_type="company_license",
        entity_id=license.id,
        client_id=license.client_id,
        old_state="pending",
        new_state="active",
        triggered_by=f"user:{current_user.id}",
    )
"""
from __future__ import annotations

import json
import logging
import time
from datetime import date, timedelta
from typing import Optional
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

log = logging.getLogger(__name__)


# ══════════════════════════════════════════════════════════════════════
# PUBLIC API
# ══════════════════════════════════════════════════════════════════════

async def fire_triggers(
    db: AsyncSession,
    entity_type: str,
    entity_id: UUID,
    client_id: UUID,
    old_state: Optional[str],
    new_state: Optional[str],
    triggered_by: str = "system",
    extra_context: Optional[dict] = None,
) -> list[dict]:
    """Fire all matching cascade rules for a state change."""
    extra_context = extra_context or {}
    rules = await _load_matching_rules(db, entity_type, old_state, new_state)
    if not rules:
        return []

    outcomes = []
    for rule in sorted(rules, key=lambda r: r["priority"]):
        t0 = time.monotonic()
        outcome = await _execute_rule(
            db=db, rule=rule, entity_type=entity_type, entity_id=entity_id,
            client_id=client_id, old_state=old_state, new_state=new_state,
            triggered_by=triggered_by, extra_context=extra_context,
        )
        outcome["duration_ms"] = int((time.monotonic() - t0) * 1000)
        outcomes.append(outcome)
        await _write_log(db, rule, entity_type, entity_id, client_id,
                         old_state, new_state, triggered_by, outcome)

    log.info("cascade_engine: %d rules for %s/%s (%s->%s)",
             len(outcomes), entity_type, entity_id, old_state, new_state)
    return outcomes


async def fire_date_threshold_triggers(
    db: AsyncSession,
    entity_type: str,
    entity_id: UUID,
    client_id: UUID,
    field_name: str,
    field_date: date,
    triggered_by: str = "cron",
    extra_context: Optional[dict] = None,
) -> list[dict]:
    """Fire date-threshold rules. Called by nightly scheduler."""
    extra_context = extra_context or {}
    days_until = (field_date - date.today()).days

    rows = await db.execute(text("""
        SELECT id, rule_name, entity_type, trigger_on, from_state, to_state,
               field_name, threshold_direction, threshold_days, action_type,
               action_config, priority, is_active, run_once_per_entity
        FROM cascade_trigger_rules
        WHERE is_active = true
          AND entity_type = :entity_type
          AND trigger_on = 'date_threshold'
          AND field_name = :field_name
          AND (
            (threshold_direction = 'before' AND threshold_days = :days_until)
            OR (threshold_direction = 'after' AND threshold_days = :days_past)
          )
        ORDER BY priority ASC
        LIMIT 500
    """), {"entity_type": entity_type, "field_name": field_name,
           "days_until": days_until, "days_past": -days_until})
    rules = [dict(r) for r in rows.mappings()]

    outcomes = []
    for rule in rules:
        ctx = {"field_name": field_name, "field_date": str(field_date),
               "days_until": days_until, **extra_context}
        outcome = await _execute_rule(
            db=db, rule=rule, entity_type=entity_type, entity_id=entity_id,
            client_id=client_id, old_state=None, new_state=None,
            triggered_by=triggered_by, extra_context=ctx,
        )
        outcomes.append(outcome)
        await _write_log(db, rule, entity_type, entity_id, client_id,
                         None, None, triggered_by, outcome)
    return outcomes


async def preview_matching_rules(
    db: AsyncSession,
    entity_type: str,
    old_state: Optional[str],
    new_state: Optional[str],
) -> list[dict]:
    """Public API: load matching rules without executing. Used by /cascade/preview."""
    return await _load_matching_rules(db, entity_type, old_state, new_state)


# ══════════════════════════════════════════════════════════════════════
# RULE LOADING
# ══════════════════════════════════════════════════════════════════════

async def _load_matching_rules(db, entity_type, old_state, new_state):
    rows = await db.execute(text("""
        SELECT id, rule_name, entity_type, trigger_on, from_state, to_state,
               field_name, threshold_direction, threshold_days, action_type,
               action_config, priority, is_active, run_once_per_entity
        FROM cascade_trigger_rules
        WHERE is_active = true
          AND entity_type = :entity_type
          AND trigger_on = 'state_change'
          AND (from_state IS NULL OR from_state = :old_state)
          AND (to_state   IS NULL OR to_state   = :new_state)
        ORDER BY priority ASC
        LIMIT 500
    """), {"entity_type": entity_type, "old_state": old_state, "new_state": new_state})
    return [dict(r) for r in rows.mappings()]


# ══════════════════════════════════════════════════════════════════════
# RULE EXECUTION
# ══════════════════════════════════════════════════════════════════════

async def _execute_rule(db, rule, entity_type, entity_id, client_id,
                        old_state, new_state, triggered_by, extra_context):
    action_type = rule["action_type"]
    config = rule["action_config"] if isinstance(rule["action_config"], dict) \
             else json.loads(rule["action_config"] or "{}")

    if rule.get("run_once_per_entity"):
        if await _has_rule_fired(db, rule["id"], entity_id):
            return {"rule_name": rule["rule_name"], "outcome": "skipped",
                    "outcome_detail": "run_once: already fired", "created_entity_ids": []}
    try:
        created_ids, detail = [], ""
        if action_type == "create_task":
            tid = await _create_task(db, client_id, entity_id, entity_type, config, extra_context)
            created_ids.append(tid); detail = f"task:{tid}"

        elif action_type == "create_triage":
            tid = await _create_triage(db, client_id, entity_id, entity_type, config, extra_context)
            created_ids.append(tid); detail = f"triage:{tid}"

        elif action_type == "create_obligation":
            oid = await _create_obligation(db, client_id, entity_id, entity_type, config, extra_context)
            created_ids.append(oid); detail = f"obligation:{oid}"

        elif action_type == "create_onboarding_steps":
            ids = await _create_onboarding_steps(db, client_id, config)
            created_ids.extend(ids); detail = f"onboarding_steps:{len(ids)}"

        elif action_type == "seed_playbook":
            ids = await _seed_playbook_obligations(db, client_id, entity_id, config, extra_context)
            created_ids.extend(ids); detail = f"obligations_from_playbook:{len(ids)}"

        elif action_type == "create_lifecycle_event":
            eid = await _create_lifecycle_event(db, client_id, config, old_state, new_state)
            created_ids.append(eid); detail = f"lifecycle_event:{eid}"

        elif action_type == "update_health_score":
            await _trigger_health_score_update(db, client_id)
            detail = "health_score_update_queued"

        elif action_type == "send_alert":
            detail = f"alert_queued:{config.get('template', 'default')}"

        elif action_type == "create_bond_from_config":
            ids = await _create_bond_from_config(db, client_id, entity_id, entity_type, config, extra_context)
            created_ids.extend(ids); detail = f"bonds_from_config:{len(ids)}"

        elif action_type == "create_ra_from_config":
            ids = await _create_ra_from_config(db, client_id, entity_id, entity_type, config, extra_context)
            created_ids.extend(ids); detail = f"ra_from_config:{len(ids)}"

        elif action_type == "create_filing_events_from_config":
            ids = await _create_filing_events_from_config(db, client_id, entity_id, entity_type, config, extra_context)
            created_ids.extend(ids); detail = f"filing_events_from_config:{len(ids)}"

        elif action_type == "update_related_entities":
            count = await _update_related_entities(db, client_id, entity_id, entity_type, config, extra_context)
            detail = f"related_entities_updated:{count}"

        else:
            return {"rule_name": rule["rule_name"], "outcome": "skipped",
                    "outcome_detail": f"unknown action_type: {action_type}",
                    "created_entity_ids": []}

        return {"rule_name": rule["rule_name"], "outcome": "success",
                "outcome_detail": detail, "created_entity_ids": [str(i) for i in created_ids]}

    except Exception as exc:
        log.exception("cascade_engine rule %s failed: %s", rule["rule_name"], exc)
        return {"rule_name": rule["rule_name"], "outcome": "error",
                "outcome_detail": str(exc), "created_entity_ids": []}


# ══════════════════════════════════════════════════════════════════════
# ACTION IMPLEMENTATIONS
# ══════════════════════════════════════════════════════════════════════

async def _create_task(db, client_id, entity_id, entity_type, config, ctx):
    title = config.get("title", f"Follow-up: {entity_type} state change")
    due_date = None
    if offset := config.get("due_offset_days"):
        due_date = date.today() + timedelta(days=int(offset))
    row = await db.execute(text("""
        INSERT INTO tasks (client_id, title, description, priority, status, due_date,
                           related_entity_type, related_entity_id, created_by_cascade)
        VALUES (:client_id, :title, :description, :priority, 'Open', :due_date,
                :entity_type, :entity_id, true)
        RETURNING id
    """), {"client_id": str(client_id), "title": title,
           "description": config.get("description", ""),
           "priority": config.get("priority", "Medium"), "due_date": due_date,
           "entity_type": entity_type, "entity_id": str(entity_id)})
    return row.scalar_one()


async def _create_triage(db, client_id, entity_id, entity_type, config, ctx):
    description = config.get("description", f"Auto-triggered: {entity_type}")
    queue_row = await db.execute(text("""
        SELECT id FROM work_queues WHERE queue_name = :name OR queue_type = :name LIMIT 1
    """), {"name": config.get("queue_name", "Triage")})
    queue_id = queue_row.scalar_one_or_none()
    row = await db.execute(text("""
        INSERT INTO triage_items (client_id, priority, category, description, status,
                                  related_entity_type, related_entity_id, queue_id, created_by_cascade)
        VALUES (:client_id, :priority, :category, :description, 'Open',
                :entity_type, :entity_id, :queue_id, true)
        RETURNING id
    """), {"client_id": str(client_id), "priority": config.get("priority", "P3"),
           "category": config.get("category", "Compliance"), "description": description,
           "entity_type": entity_type, "entity_id": str(entity_id),
           "queue_id": str(queue_id) if queue_id else None})
    return row.scalar_one()


async def _create_obligation(db, client_id, entity_id, entity_type, config, ctx):
    title = config.get("title", f"Obligation: {entity_type}")
    due_date = None
    if offset := config.get("due_offset_days"):
        due_date = date.today() + timedelta(days=int(offset))
    row = await db.execute(text("""
        INSERT INTO obligations (client_id, obligation_type, title, status, due_date,
                                 is_recurring, recurrence_rule, source_entity_type, source_entity_id)
        VALUES (:client_id, :obligation_type, :title, 'Pending', :due_date,
                :is_recurring, :recurrence_rule, :entity_type, :entity_id)
        RETURNING id
    """), {"client_id": str(client_id), "obligation_type": config.get("obligation_type", "Compliance"),
           "title": title, "due_date": due_date,
           "is_recurring": config.get("recurring", False),
           "recurrence_rule": config.get("recurrence_rule"),
           "entity_type": entity_type, "entity_id": str(entity_id)})
    return row.scalar_one()


async def _create_onboarding_steps(db, client_id, config):
    template_name = config.get("template_name", "Standard Client Onboarding")
    row = await db.execute(text("""
        SELECT steps FROM onboarding_templates WHERE template_name = :name
    """), {"name": template_name})
    steps_raw = row.scalar_one_or_none()
    if not steps_raw:
        log.warning("cascade_engine: onboarding template '%s' not found", template_name)
        return []
    steps = steps_raw if isinstance(steps_raw, list) else json.loads(steps_raw)
    created_ids = []
    for step in steps:
        r = await db.execute(text("""
            INSERT INTO client_onboarding_steps
                (client_id, step_name, step_category, display_order, is_required, status)
            VALUES (:client_id, :step_name, :category, :seq, :required, 'Pending')
            ON CONFLICT DO NOTHING RETURNING id
        """), {"client_id": str(client_id), "step_name": step["step_name"],
               "category": step.get("category", "Setup"), "seq": step.get("seq", 0),
               "required": step.get("required", True)})
        sid = r.scalar_one_or_none()
        if sid:
            created_ids.append(sid)
    return created_ids


async def _seed_playbook_obligations(db, client_id, license_id, config, ctx):
    """Seed obligations for a license using obligation_engine (obligation_templates table)."""
    state_code = ctx.get("state_code") or config.get("state_code")
    license_type = ctx.get("license_type") or config.get("license_type") or ""
    # Workflow from action_config (set in cascade rule), then context, then default
    workflow = config.get("workflow") or ctx.get("workflow") or "New Application"

    if not state_code:
        log.warning("cascade_engine: seed_playbook fired but no state_code in context")
        return []

    try:
        from app.services.obligation_engine import generate_obligations_for_license
        count = await generate_obligations_for_license(
            db=db,
            client_id=client_id,
            license_id=license_id,
            state=state_code,
            license_type=license_type,
            workflow=workflow,
        )
        # Return placeholder list of length count for the audit log detail
        return list(range(count))
    except Exception as exc:
        log.exception("cascade_engine: obligation_engine failed for state=%s: %s", state_code, exc)
        return []


async def _create_lifecycle_event(db, client_id, config, old_state, new_state):
    row = await db.execute(text("""
        INSERT INTO client_lifecycle_events (client_id, event_type, from_stage, to_stage, reason)
        VALUES (:client_id, :event_type, :from_stage, :to_stage, :reason)
        RETURNING id
    """), {"client_id": str(client_id), "event_type": config.get("event_type", "Stage Change"),
           "from_stage": old_state, "to_stage": new_state,
           "reason": config.get("reason", "Automated cascade trigger")})
    return row.scalar_one()


async def _trigger_health_score_update(db, client_id):
    try:
        from app.services.cache import invalidate_health_score
        await invalidate_health_score(str(client_id))
        log.info("cascade_engine: health score cache invalidated for client=%s", client_id)
    except Exception as exc:
        log.warning("cascade_engine: health score invalidation failed: %s", exc)


# ══════════════════════════════════════════════════════════════════════
# CONFIG-DRIVEN CASCADE ACTIONS (Phase 3)
# ══════════════════════════════════════════════════════════════════════

async def _create_bond_from_config(db, client_id, entity_id, entity_type, config, ctx):
    """Auto-create surety bond entries from bond_requirements_config for a license's state."""
    from app.services.state_mapper import code_to_name

    state_code = ctx.get("state_code") or config.get("state_code")
    if not state_code:
        log.warning("cascade_engine: create_bond_from_config — no state_code in context")
        return []

    state_name = code_to_name(state_code)
    if not state_name:
        log.warning("cascade_engine: create_bond_from_config — unknown state code: %s", state_code)
        return []

    # Look up bond requirements for this state
    rows = await db.execute(text("""
        SELECT state_name, license_name, required_bond_amount, requirement_type, renewal_cycle
        FROM bond_requirements_config
        WHERE LOWER(state_name) = LOWER(:state_name)
    """), {"state_name": state_name})
    configs = list(rows.mappings())

    if not configs:
        log.info("cascade_engine: no bond configs for state=%s", state_name)
        return []

    created_ids = []
    license_type = ctx.get("license_type") or ""

    for cfg in configs:
        result = await db.execute(text("""
            INSERT INTO surety_bonds (
                id, client_id, state, license_id, license_name,
                required_amount, status, cascade_source,
                created_at, updated_at
            ) VALUES (
                gen_random_uuid(), :client_id, :state, :license_id, :license_name,
                :required_amount, 'pending', 'auto',
                now(), now()
            )
            ON CONFLICT (client_id, license_id) WHERE deleted_at IS NULL DO NOTHING
            RETURNING id
        """), {
            "client_id": str(client_id),
            "state": state_code,
            "license_id": str(entity_id),
            "license_name": cfg["license_name"] or license_type,
            "required_amount": cfg["required_bond_amount"],
        })
        bond_id = result.scalar_one_or_none()
        if bond_id:
            created_ids.append(bond_id)

    log.info("cascade_engine: created %d bonds for state=%s license=%s",
             len(created_ids), state_code, entity_id)
    return created_ids


async def _create_ra_from_config(db, client_id, entity_id, entity_type, config, ctx):
    """Auto-create registered agent entry from state_agency_directory for a license's state."""
    state_code = ctx.get("state_code") or config.get("state_code")
    if not state_code:
        log.warning("cascade_engine: create_ra_from_config — no state_code in context")
        return []

    # Look up agency directory for this state
    row = await db.execute(text("""
        SELECT state_code, registered_agent_filing_office, secretary_of_state_website
        FROM state_agency_directory
        WHERE state_code = :state_code
        LIMIT 1
    """), {"state_code": state_code})
    agency = row.mappings().first()

    if not agency:
        log.info("cascade_engine: no agency directory for state=%s", state_code)
        return []

    # registered_agents.id is VARCHAR (original schema), not UUID
    result = await db.execute(text("""
        INSERT INTO registered_agents (
            id, client_id, state, provider, status,
            filing_office, sos_website, cascade_source,
            created_at, updated_at
        ) VALUES (
            gen_random_uuid()::text, :client_id, :state, 'To Be Assigned', 'Pending Setup',
            :filing_office, :sos_website, 'auto',
            now(), now()
        )
        ON CONFLICT (client_id, state) WHERE deleted_at IS NULL DO NOTHING
        RETURNING id
    """), {
        "client_id": str(client_id),
        "state": state_code,
        "filing_office": agency.get("registered_agent_filing_office") or "",
        "sos_website": agency.get("secretary_of_state_website") or "",
    })
    ra_id = result.scalar_one_or_none()
    if ra_id:
        log.info("cascade_engine: created RA for state=%s client=%s", state_code, client_id)
        return [ra_id]
    return []


async def _create_filing_events_from_config(db, client_id, entity_id, entity_type, config, ctx):
    """Auto-create filing tracking events from mcr_state_filing_config for a license's state."""
    state_code = ctx.get("state_code") or config.get("state_code")
    if not state_code:
        log.warning("cascade_engine: create_filing_events_from_config — no state_code in context")
        return []

    # Look up filing configs for this state
    rows = await db.execute(text("""
        SELECT filing_name, filing_type, frequency, due_dates, filing_method, notes
        FROM mcr_state_filing_config
        WHERE state_code = :state_code
    """), {"state_code": state_code})
    configs = list(rows.mappings())

    if not configs:
        log.info("cascade_engine: no filing configs for state=%s", state_code)
        return []

    # Get client company name for entity_name column
    client_row = await db.execute(text("""
        SELECT company_name FROM clients WHERE id = :client_id
    """), {"client_id": str(client_id)})
    company_name = client_row.scalar_one_or_none() or "Unknown"

    created_ids = []
    today = date.today()

    for cfg in configs:
        # Compute a reasonable due date from the filing config
        due_date = _parse_filing_due_date(cfg.get("due_dates"), cfg.get("frequency"), today)

        # company_license_events.id is VARCHAR (original schema)
        result = await db.execute(text("""
            INSERT INTO company_license_events (
                id, client_id, license_id, entity_name, jurisdiction,
                event_name, event_type, event_due_date,
                filing_category, status, cascade_source, notes,
                created_at
            ) VALUES (
                gen_random_uuid()::text, :client_id, :license_id, :entity_name, :jurisdiction,
                :event_name, :event_type, :event_due_date,
                :filing_category, 'Incomplete', 'auto', :notes,
                now()
            )
            ON CONFLICT (client_id, license_id, event_name) WHERE status != 'Completed' DO NOTHING
            RETURNING id
        """), {
            "client_id": str(client_id),
            "license_id": str(entity_id),
            "entity_name": company_name,
            "jurisdiction": state_code,
            "event_name": cfg["filing_name"],
            "event_type": cfg["filing_type"] or "State_Specific",
            "event_due_date": due_date,
            "filing_category": cfg["filing_type"] or "State_Specific",
            "notes": cfg.get("notes") or "",
        })
        event_id = result.scalar_one_or_none()
        if event_id:
            created_ids.append(event_id)

    log.info("cascade_engine: created %d filing events for state=%s license=%s",
             len(created_ids), state_code, entity_id)
    return created_ids


def _parse_filing_due_date(due_dates_str: str | None, frequency: str | None, today: date) -> date:
    """Best-effort parse of due_dates field from mcr_state_filing_config.

    Examples: "March 31", "Q1: Mar 31, Q2: Jun 30, ...", "Annually by Dec 31"
    Falls back to 90 days from today if unparsable.
    """
    import re
    if not due_dates_str:
        return today + timedelta(days=90)

    # Try to extract first month+day pattern
    month_map = {
        "jan": 1, "feb": 2, "mar": 3, "apr": 4, "may": 5, "jun": 6,
        "jul": 7, "aug": 8, "sep": 9, "oct": 10, "nov": 11, "dec": 12,
    }
    match = re.search(r'(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*\s+(\d{1,2})', due_dates_str.lower())
    if match:
        month = month_map[match.group(1)]
        day = int(match.group(2))
        try:
            candidate = date(today.year, month, min(day, 28))
            if candidate < today:
                candidate = date(today.year + 1, month, min(day, 28))
            return candidate
        except ValueError:
            pass

    return today + timedelta(days=90)


async def _update_related_entities(db, client_id, entity_id, entity_type, config, ctx):
    """Update bonds, obligations, etc. when a license reaches terminal status."""
    count = 0
    bond_action = config.get("bond_action", "set_status_inactive")
    obligation_action = config.get("obligation_action", "close_open")
    new_state = ctx.get("new_state") or "unknown"

    # Update related bonds
    if bond_action == "set_status_inactive":
        result = await db.execute(text("""
            UPDATE surety_bonds SET status = 'inactive', updated_at = now()
            WHERE license_id = :license_id AND client_id = :client_id
              AND deleted_at IS NULL AND status NOT IN ('inactive', 'cancelled', 'expired')
        """), {"license_id": str(entity_id), "client_id": str(client_id)})
        count += result.rowcount
    elif bond_action == "flag_renewal_needed":
        result = await db.execute(text("""
            UPDATE surety_bonds SET renewal_status = 'Renewal Needed', updated_at = now()
            WHERE license_id = :license_id AND client_id = :client_id
              AND deleted_at IS NULL AND status NOT IN ('inactive', 'cancelled', 'expired')
        """), {"license_id": str(entity_id), "client_id": str(client_id)})
        count += result.rowcount

    # Close open obligations
    if obligation_action == "close_open":
        result = await db.execute(text("""
            UPDATE obligations SET
                compliance_status = 'Cancelled',
                updated_at = now(),
                notes = COALESCE(notes, '') || :close_note
            WHERE license_id = :license_id AND client_id = :client_id
              AND deleted_at IS NULL
              AND compliance_status NOT IN ('Completed', 'Accepted', 'Submitted', 'Filed', 'Cancelled')
        """), {
            "license_id": str(entity_id),
            "client_id": str(client_id),
            "close_note": f"\n[Auto-closed: license {new_state}]",
        })
        count += result.rowcount

    log.info("cascade_engine: updated %d related entities for license=%s (%s)",
             count, entity_id, new_state)
    return count


# ══════════════════════════════════════════════════════════════════════
# HELPERS
# ══════════════════════════════════════════════════════════════════════

async def _has_rule_fired(db, rule_id, entity_id):
    row = await db.execute(text("""
        SELECT 1 FROM cascade_trigger_log
        WHERE rule_id = :rule_id AND entity_id = :entity_id AND outcome = 'success'
        LIMIT 1
    """), {"rule_id": str(rule_id), "entity_id": str(entity_id)})
    return row.scalar_one_or_none() is not None


async def _write_log(db, rule, entity_type, entity_id, client_id,
                     old_state, new_state, triggered_by, outcome):
    try:
        created_ids = [str(i) for i in outcome.get("created_entity_ids", [])]
        await db.execute(text("""
            INSERT INTO cascade_trigger_log (
                rule_id, rule_name, entity_type, entity_id, client_id,
                triggered_by, from_state, to_state, action_type,
                outcome, outcome_detail, created_entity_ids
            ) VALUES (
                :rule_id, :rule_name, :entity_type, :entity_id, :client_id,
                :triggered_by, :from_state, :to_state, :action_type,
                :outcome, :outcome_detail, :created_entity_ids
            )
        """), {"rule_id": str(rule["id"]), "rule_name": rule["rule_name"],
               "entity_type": entity_type, "entity_id": str(entity_id),
               "client_id": str(client_id), "triggered_by": triggered_by,
               "from_state": old_state, "to_state": new_state,
               "action_type": rule["action_type"], "outcome": outcome.get("outcome", "error"),
               "outcome_detail": outcome.get("outcome_detail", ""),
               "created_entity_ids": created_ids})
    except Exception as exc:
        log.error("cascade_engine: audit log write failed: %s", exc)
