"""Cascade Preview — dry-run endpoint to preview what cascade rules would fire.

Shows what bonds, registered agents, filing events, and obligations WOULD be
created for a given license creation or status change — without executing anything.

Usage:
    POST /cascade/preview
    Body: { "state_code": "FL", "license_type": "FL Mortgage Lender License" }
"""
from __future__ import annotations

import json
import logging
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import CurrentUser
from app.core.tenant import set_tenant_context_team
from app.services.cascade_engine import preview_matching_rules
from app.services.state_mapper import code_to_name
from app.services.license_type_mapper import nmls_name_to_template_type

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/cascade", tags=["cascade"])


class CascadePreviewRequest(BaseModel):
    entity_type: str = "company_license"
    old_state: Optional[str] = None
    new_state: Optional[str] = "pending"
    state_code: Optional[str] = None
    license_type: Optional[str] = None
    client_id: Optional[UUID] = None


@router.post("/preview")
async def preview_cascade(
    body: CascadePreviewRequest,
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_team),
):
    """Preview what cascade rules would fire — read-only, no execution."""
    rules = await preview_matching_rules(
        db=db,
        entity_type=body.entity_type,
        old_state=body.old_state,
        new_state=body.new_state,
    )

    previews = []
    summary = {"obligations": 0, "bonds": 0, "ra": 0, "filings": 0, "tasks": 0, "triage": 0}

    for rule in sorted(rules, key=lambda r: r["priority"]):
        config = rule["action_config"] if isinstance(rule["action_config"], dict) \
                 else json.loads(rule["action_config"] or "{}")
        action_type = rule["action_type"]

        preview_data = {
            "rule_name": rule["rule_name"],
            "action_type": action_type,
            "description": rule.get("description", ""),
            "priority": rule["priority"],
            "run_once": rule.get("run_once_per_entity", False),
            "preview": {},
        }

        if action_type == "seed_playbook" and body.state_code:
            preview_data["preview"] = await _preview_obligations(
                db, body.state_code, body.license_type, config
            )
            summary["obligations"] += preview_data["preview"].get("template_count", 0)

        elif action_type == "create_bond_from_config" and body.state_code:
            preview_data["preview"] = await _preview_bonds(db, body.state_code)
            summary["bonds"] += preview_data["preview"].get("bond_count", 0)

        elif action_type == "create_ra_from_config" and body.state_code:
            preview_data["preview"] = await _preview_ra(db, body.state_code)
            summary["ra"] += preview_data["preview"].get("ra_count", 0)

        elif action_type == "create_filing_events_from_config" and body.state_code:
            preview_data["preview"] = await _preview_filings(db, body.state_code)
            summary["filings"] += preview_data["preview"].get("filing_count", 0)

        elif action_type == "create_task":
            preview_data["preview"] = {
                "task_title": config.get("title", ""),
                "priority": config.get("priority", "Medium"),
            }
            summary["tasks"] += 1

        elif action_type == "create_triage":
            preview_data["preview"] = {
                "triage_category": config.get("category", ""),
                "priority": config.get("priority", "P3"),
            }
            summary["triage"] += 1

        elif action_type == "create_obligation":
            preview_data["preview"] = {
                "obligation_title": config.get("title", ""),
                "obligation_type": config.get("obligation_type", ""),
            }
            summary["obligations"] += 1

        elif action_type == "update_related_entities":
            preview_data["preview"] = {
                "bond_action": config.get("bond_action", ""),
                "obligation_action": config.get("obligation_action", ""),
            }

        previews.append(preview_data)

    # If client_id provided, check for existing entities
    existing = {}
    if body.client_id and body.state_code:
        existing = await _check_existing(db, body.client_id, body.state_code)

    return {
        "rules_that_would_fire": previews,
        "total_rules": len(previews),
        "entities_to_create": summary,
        "existing_entities": existing,
    }


async def _preview_obligations(db, state_code: str, license_type: str | None, config: dict) -> dict:
    """Count obligation templates that would be seeded."""
    workflow = config.get("workflow", "New Application")
    mapped_type = nmls_name_to_template_type(license_type or "") if license_type else ""

    workflows = [w.strip() for w in workflow.split(",") if w.strip()]
    total = 0
    samples = []

    for wf in workflows:
        rows = await db.execute(text("""
            SELECT obligation_name, obligation_type, frequency
            FROM obligation_templates
            WHERE state = :state AND license_type = :ltype AND workflow = :workflow AND active = true
            ORDER BY priority ASC, obligation_name ASC
            LIMIT 5
        """), {"state": state_code, "ltype": mapped_type, "workflow": wf})
        templates = list(rows.mappings())

        count_row = await db.execute(text("""
            SELECT COUNT(*) FROM obligation_templates
            WHERE state = :state AND license_type = :ltype AND workflow = :workflow AND active = true
        """), {"state": state_code, "ltype": mapped_type, "workflow": wf})
        count = count_row.scalar_one()
        total += count

        for t in templates:
            samples.append(f"{t['obligation_name']} ({wf})")

    return {"template_count": total, "workflow": workflow, "mapped_license_type": mapped_type, "samples": samples}


async def _preview_bonds(db, state_code: str) -> dict:
    """Show bond requirements for a state."""
    state_name = code_to_name(state_code) or state_code
    rows = await db.execute(text("""
        SELECT license_name, required_bond_amount, requirement_type
        FROM bond_requirements_config
        WHERE LOWER(state_name) = LOWER(:state_name)
        ORDER BY license_name
    """), {"state_name": state_name})
    bonds = [dict(r) for r in rows.mappings()]
    return {"bond_count": len(bonds), "bonds": bonds}


async def _preview_ra(db, state_code: str) -> dict:
    """Show agency directory entry for a state."""
    row = await db.execute(text("""
        SELECT state_code, registered_agent_filing_office, secretary_of_state_website,
               primary_regulatory_agency
        FROM state_agency_directory
        WHERE state_code = :state_code
    """), {"state_code": state_code})
    agency = row.mappings().first()
    if agency:
        return {"ra_count": 1, "agency": dict(agency)}
    return {"ra_count": 0, "agency": None}


async def _preview_filings(db, state_code: str) -> dict:
    """Show filing configs for a state."""
    rows = await db.execute(text("""
        SELECT filing_name, filing_type, frequency, due_dates
        FROM mcr_state_filing_config
        WHERE state_code = :state_code
        ORDER BY filing_type, filing_name
    """), {"state_code": state_code})
    filings = [dict(r) for r in rows.mappings()]
    return {"filing_count": len(filings), "filings": filings}


async def _check_existing(db, client_id: UUID, state_code: str) -> dict:
    """Check what entities already exist for this client + state."""
    bonds = await db.execute(text("""
        SELECT COUNT(*) FROM surety_bonds
        WHERE client_id = :cid AND state = :state AND deleted_at IS NULL
    """), {"cid": str(client_id), "state": state_code})

    ra = await db.execute(text("""
        SELECT COUNT(*) FROM registered_agents
        WHERE client_id = :cid AND state = :state AND deleted_at IS NULL
    """), {"cid": str(client_id), "state": state_code})

    filings = await db.execute(text("""
        SELECT COUNT(*) FROM company_license_events
        WHERE client_id = :cid AND jurisdiction = :state AND status != 'Completed'
    """), {"cid": str(client_id), "state": state_code})

    return {
        "bonds": bonds.scalar_one(),
        "registered_agents": ra.scalar_one(),
        "open_filings": filings.scalar_one(),
    }
