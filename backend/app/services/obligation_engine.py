"""Obligation Engine — auto-generate obligations from obligation_templates.

Called by cascade_engine when action_type='seed_playbook' fires.
Uses license_type_mapper to convert NMLS license names to template categories.
"""
from __future__ import annotations

import logging
from datetime import date
from typing import Optional
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.services.license_type_mapper import nmls_name_to_template_type

log = logging.getLogger(__name__)


async def generate_obligations_for_license(
    db: AsyncSession,
    client_id: UUID,
    license_id: UUID,
    state: str,
    license_type: str,
    workflow: str = "New Application",
) -> int:
    """Generate obligations for a license from obligation_templates.

    Args:
        workflow: Comma-separated workflows to seed, e.g. "New Application"
                  or "Renewal,Ongoing Maintenance"

    Returns number of obligations upserted.
    """
    # Map NMLS license name to template license_type
    mapped_type = nmls_name_to_template_type(license_type)

    # Support comma-separated workflows
    workflows = [w.strip() for w in workflow.split(",") if w.strip()]
    if not workflows:
        workflows = ["New Application"]

    # Check if workflow column exists (backward compat pre-migration 059)
    col_check = await db.execute(text("""
        SELECT EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_name = 'obligation_templates' AND column_name = 'workflow'
        )
    """))
    has_workflow_col = col_check.scalar_one()

    total_count = 0

    for wf in workflows:
        # Fetch matching templates
        if has_workflow_col:
            rows = await db.execute(text("""
                SELECT
                    id,
                    obligation_name,
                    obligation_type,
                    frequency,
                    due_month,
                    due_day,
                    days_before_due_reminder,
                    filing_fee,
                    COALESCE(description, '') as description,
                    COALESCE(required_documents, '') as required_documents,
                    COALESCE(priority, 'P1') as priority,
                    COALESCE(depends_on, '') as depends_on
                FROM obligation_templates
                WHERE state = :state
                  AND license_type = :ltype
                  AND workflow = :workflow
                  AND active = true
                ORDER BY priority ASC, obligation_name ASC
            """), {"state": state, "ltype": mapped_type, "workflow": wf})
        else:
            rows = await db.execute(text("""
                SELECT
                    id,
                    obligation_name,
                    obligation_type,
                    frequency,
                    due_month,
                    due_day,
                    days_before_due_reminder,
                    filing_fee,
                    '' as description,
                    '' as required_documents,
                    'P1' as priority,
                    '' as depends_on
                FROM obligation_templates
                WHERE state = :state
                  AND license_type = :ltype
                  AND active = true
            """), {"state": state, "ltype": mapped_type})

        templates = list(rows.mappings())

        if not templates:
            log.info(
                "obligation_engine: no templates for state=%s type=%s (mapped from %s) workflow=%s",
                state, mapped_type, license_type, wf,
            )
            continue

        today = date.today()

        for tmpl in templates:
            # Compute due_date
            due_date: Optional[date] = None
            if tmpl["due_month"] and tmpl["due_day"]:
                year = today.year
                try:
                    candidate = date(year, tmpl["due_month"], tmpl["due_day"])
                    if candidate < today:
                        candidate = date(year + 1, tmpl["due_month"], tmpl["due_day"])
                    due_date = candidate
                except ValueError:
                    due_date = None

            result = await db.execute(text("""
                INSERT INTO obligations (
                    client_id,
                    license_id,
                    state,
                    obligation_type,
                    obligation_name,
                    frequency,
                    due_date,
                    cost,
                    responsible_party,
                    compliance_status,
                    trigger_type,
                    source,
                    advance_warning_days,
                    auto_generate_tasks
                ) VALUES (
                    :client_id,
                    :license_id,
                    :state,
                    :obligation_type,
                    :obligation_name,
                    :frequency,
                    :due_date,
                    :cost,
                    :responsible_party,
                    'Not Started',
                    'Calendar',
                    'CascadeEngine',
                    :advance_warning_days,
                    true
                )
                ON CONFLICT (client_id, license_id, obligation_name)
                WHERE deleted_at IS NULL DO NOTHING
                RETURNING id
            """), {
                "client_id":           str(client_id),
                "license_id":          str(license_id),
                "state":               state,
                "obligation_type":     tmpl["obligation_type"],
                "obligation_name":     f"{tmpl['obligation_name']} ({wf})",
                "frequency":           tmpl["frequency"],
                "due_date":            due_date,
                "cost":                float(tmpl["filing_fee"]) if tmpl["filing_fee"] else None,
                "responsible_party":   "EASE Team",
                "advance_warning_days": tmpl["days_before_due_reminder"] or 60,
            })
            obligation_id = result.scalar_one_or_none()

            if obligation_id:
                total_count += 1
                try:
                    await db.execute(text("""
                        INSERT INTO obligation_engine_log (
                            client_id, license_id, template_id, obligation_id,
                            trigger_event, obligations_generated, status
                        ) VALUES (
                            :client_id, :license_id, :template_id, :obligation_id,
                            :trigger_event, 1, 'success'
                        )
                    """), {
                        "client_id":     str(client_id),
                        "license_id":    str(license_id),
                        "template_id":   str(tmpl["id"]),
                        "obligation_id": str(obligation_id),
                        "trigger_event": f"seed_{wf.lower().replace(' ', '_')}",
                    })
                except Exception as exc:
                    log.warning("obligation_engine: log write failed: %s", exc)

    log.info(
        "obligation_engine: generated %d obligations for client=%s license=%s state=%s type=%s workflows=%s",
        total_count, client_id, license_id, state, mapped_type, workflows,
    )
    return total_count
