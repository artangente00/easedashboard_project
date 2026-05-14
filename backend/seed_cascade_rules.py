"""Seed the cascade trigger rule registry.

Run once after migration 010. Safe to re-run (ON CONFLICT DO NOTHING).
These are the platform's core automation rules.

Rules are grouped by entity_type and ordered by priority (lower = first).
"""
import asyncio, asyncpg, json

import os
DB = os.environ.get("DATABASE_URL", "")
if not DB:
    raise RuntimeError("DATABASE_URL environment variable is required.")

RULES = [
    # ──────────────────────────────────────────────────────────────
    # CLIENT LIFECYCLE
    # ──────────────────────────────────────────────────────────────
    {
        "rule_name":            "client.onboarding.seed_steps",
        "entity_type":          "client",
        "trigger_on":           "state_change",
        "from_state":           None,
        "to_state":             "onboarding",
        "action_type":          "create_onboarding_steps",
        "action_config":        {"template_name": "Standard Client Onboarding"},
        "run_once_per_entity":  True,
        "priority":             10,
        "description":          "When a client enters Onboarding, seed the 14-step checklist",
    },
    {
        "rule_name":            "client.onboarding.log_lifecycle",
        "entity_type":          "client",
        "trigger_on":           "state_change",
        "from_state":           None,
        "to_state":             "onboarding",
        "action_type":          "create_lifecycle_event",
        "action_config":        {"event_type": "Stage Change", "reason": "Client onboarding started"},
        "run_once_per_entity":  False,
        "priority":             20,
        "description":          "Log onboarding start to client lifecycle CRM",
    },
    {
        "rule_name":            "client.active.log_lifecycle",
        "entity_type":          "client",
        "trigger_on":           "state_change",
        "from_state":           "onboarding",
        "to_state":             "active",
        "action_type":          "create_lifecycle_event",
        "action_config":        {"event_type": "Stage Change", "reason": "Client onboarding complete — now active"},
        "run_once_per_entity":  False,
        "priority":             10,
        "description":          "Log onboarding completion to CRM",
    },
    {
        "rule_name":            "client.active.triage_intro_task",
        "entity_type":          "client",
        "trigger_on":           "state_change",
        "from_state":           "onboarding",
        "to_state":             "active",
        "action_type":          "create_task",
        "action_config":        {
            "title":            "Schedule first compliance huddle",
            "priority":         "High",
            "due_offset_days":  14,
            "description":      "Client has completed onboarding. Schedule initial compliance huddle within 2 weeks.",
        },
        "run_once_per_entity":  True,
        "priority":             20,
        "description":          "Create first-huddle task when client goes Active",
    },
    {
        "rule_name":            "client.at_risk.triage",
        "entity_type":          "client",
        "trigger_on":           "state_change",
        "from_state":           "active",
        "to_state":             "at_risk",
        "action_type":          "create_triage",
        "action_config":        {
            "priority":         "P2",
            "category":         "Client Success",
            "description":      "Client flagged At Risk — review compliance health score and open issues",
            "queue_name":       "Client Success",
        },
        "run_once_per_entity":  False,
        "priority":             10,
        "description":          "Create P2 triage when client is flagged At Risk",
    },

    # ──────────────────────────────────────────────────────────────
    # COMPANY LICENSES
    # ──────────────────────────────────────────────────────────────
    {
        "rule_name":            "company_license.created.seed_new_app",
        "entity_type":          "company_license",
        "trigger_on":           "state_change",
        "from_state":           None,
        "to_state":             None,
        "action_type":          "seed_playbook",
        "action_config":        {"workflow": "New Application"},
        "run_once_per_entity":  True,
        "priority":             5,
        "description":          "When a new company license is created, seed New Application obligations",
    },
    {
        "rule_name":            "company_license.approved.seed_playbook",
        "entity_type":          "company_license",
        "trigger_on":           "state_change",
        "from_state":           "pending",
        "to_state":             "active",
        "action_type":          "seed_playbook",
        "action_config":        {"workflow": "Renewal,Ongoing Maintenance"},
        "run_once_per_entity":  True,
        "priority":             10,
        "description":          "When a company license is approved, seed Renewal + Ongoing Maintenance obligations",
    },
    {
        "rule_name":            "company_license.approved.task",
        "entity_type":          "company_license",
        "trigger_on":           "state_change",
        "from_state":           "pending",
        "to_state":             "active",
        "action_type":          "create_task",
        "action_config":        {
            "title":            "Verify license posted to NMLS — confirm activation",
            "priority":         "Medium",
            "due_offset_days":  7,
        },
        "run_once_per_entity":  True,
        "priority":             20,
        "description":          "Follow-up task: verify NMLS reflects new license",
    },
    {
        "rule_name":            "company_license.expired.triage",
        "entity_type":          "company_license",
        "trigger_on":           "state_change",
        "from_state":           "active",
        "to_state":             "expired",
        "action_type":          "create_triage",
        "action_config":        {
            "priority":         "P1",
            "category":         "License",
            "description":      "CRITICAL: Company license expired — cannot originate in this state. Immediate renewal required.",
            "queue_name":       "Licensing",
        },
        "run_once_per_entity":  False,
        "priority":             10,
        "description":          "P1 triage when company license expires",
    },
    {
        "rule_name":            "company_license.expired.update_health",
        "entity_type":          "company_license",
        "trigger_on":           "state_change",
        "from_state":           "active",
        "to_state":             "expired",
        "action_type":          "update_health_score",
        "action_config":        {},
        "run_once_per_entity":  False,
        "priority":             20,
        "description":          "Recompute health score immediately when license expires",
    },
    {
        "rule_name":            "company_license.revoked.triage",
        "entity_type":          "company_license",
        "trigger_on":           "state_change",
        "from_state":           None,
        "to_state":             "revoked",
        "action_type":          "create_triage",
        "action_config":        {
            "priority":         "P1",
            "category":         "Regulatory",
            "description":      "CRITICAL: Company license revoked by regulator. Engage regulatory counsel immediately.",
            "queue_name":       "Regulatory",
        },
        "run_once_per_entity":  False,
        "priority":             10,
        "description":          "P1 triage on license revocation — any prior state",
    },
    {
        "rule_name":            "company_license.renewed.obligation",
        "entity_type":          "company_license",
        "trigger_on":           "state_change",
        "from_state":           "expired",
        "to_state":             "active",
        "action_type":          "create_obligation",
        "action_config":        {
            "obligation_type":  "Licensing",
            "title":            "Confirm renewed license reflected in NMLS and internal records",
            "due_offset_days":  5,
        },
        "run_once_per_entity":  False,
        "priority":             10,
        "description":          "Post-renewal verification obligation",
    },

    # ──────────────────────────────────────────────────────────────
    # MLO LICENSES
    # ──────────────────────────────────────────────────────────────
    {
        "rule_name":            "mlo_license.expired.triage",
        "entity_type":          "mlo_license",
        "trigger_on":           "state_change",
        "from_state":           "active",
        "to_state":             "expired",
        "action_type":          "create_triage",
        "action_config":        {
            "priority":         "P2",
            "category":         "MLO Licensing",
            "description":      "MLO license expired — LO cannot originate in this state until renewed.",
            "queue_name":       "Licensing",
        },
        "run_once_per_entity":  False,
        "priority":             10,
        "description":          "P2 triage on MLO license expiry",
    },
    {
        "rule_name":            "mlo_license.suspended.triage",
        "entity_type":          "mlo_license",
        "trigger_on":           "state_change",
        "from_state":           None,
        "to_state":             "suspended",
        "action_type":          "create_triage",
        "action_config":        {
            "priority":         "P1",
            "category":         "Regulatory",
            "description":      "MLO license suspended by regulator. Remove from origination immediately.",
            "queue_name":       "Regulatory",
        },
        "run_once_per_entity":  False,
        "priority":             10,
        "description":          "P1 triage on MLO suspension",
    },

    # ──────────────────────────────────────────────────────────────
    # EXAMINATIONS
    # ──────────────────────────────────────────────────────────────
    {
        "rule_name":            "examination.fieldwork.obligation",
        "entity_type":          "examination",
        "trigger_on":           "state_change",
        "from_state":           "upcoming",
        "to_state":             "fieldwork_ongoing",
        "action_type":          "create_obligation",
        "action_config":        {
            "obligation_type":  "Examination",
            "title":            "Gather and organize exam document production package",
            "due_offset_days":  3,
        },
        "run_once_per_entity":  True,
        "priority":             10,
        "description":          "Create document production obligation when fieldwork begins",
    },
    {
        "rule_name":            "examination.fieldwork.triage",
        "entity_type":          "examination",
        "trigger_on":           "state_change",
        "from_state":           "upcoming",
        "to_state":             "fieldwork_ongoing",
        "action_type":          "create_triage",
        "action_config":        {
            "priority":         "P2",
            "category":         "Examination",
            "description":      "Regulatory examination fieldwork in progress — active coordination required.",
            "queue_name":       "Regulatory",
        },
        "run_once_per_entity":  True,
        "priority":             20,
        "description":          "P2 triage when exam fieldwork begins",
    },
    {
        "rule_name":            "examination.response_due.obligation",
        "entity_type":          "examination",
        "trigger_on":           "state_change",
        "from_state":           "fieldwork_ongoing",
        "to_state":             "response_due",
        "action_type":          "create_obligation",
        "action_config":        {
            "obligation_type":  "Examination",
            "title":            "Draft and submit examination response to regulator",
            "due_offset_days":  30,
        },
        "run_once_per_entity":  True,
        "priority":             10,
        "description":          "Create response obligation when fieldwork ends",
    },
    {
        "rule_name":            "examination.critical.triage",
        "entity_type":          "examination",
        "trigger_on":           "state_change",
        "from_state":           "response_due",
        "to_state":             "critical",
        "action_type":          "create_triage",
        "action_config":        {
            "priority":         "P1",
            "category":         "Examination",
            "description":      "CRITICAL: Exam response overdue or findings escalated. Escalate to senior counsel.",
            "queue_name":       "Regulatory",
        },
        "run_once_per_entity":  False,
        "priority":             10,
        "description":          "P1 triage when exam enters Critical status",
    },

    # ──────────────────────────────────────────────────────────────
    # CORRECTIVE ACTIONS
    # ──────────────────────────────────────────────────────────────
    {
        "rule_name":            "corrective_action.overdue.triage",
        "entity_type":          "corrective_action",
        "trigger_on":           "state_change",
        "from_state":           "In Progress",
        "to_state":             "Overdue",
        "action_type":          "create_triage",
        "action_config":        {
            "priority":         "P2",
            "category":         "Compliance",
            "description":      "Corrective action past due date — escalate and reset timeline.",
            "queue_name":       "Compliance",
        },
        "run_once_per_entity":  False,
        "priority":             10,
        "description":          "P2 triage when corrective action goes Overdue",
    },

    # ──────────────────────────────────────────────────────────────
    # BILLING
    # ──────────────────────────────────────────────────────────────
    {
        "rule_name":            "billing.overdue.triage",
        "entity_type":          "billing_cycle",
        "trigger_on":           "state_change",
        "from_state":           "Invoiced",
        "to_state":             "Overdue",
        "action_type":          "create_triage",
        "action_config":        {
            "priority":         "P2",
            "category":         "Billing",
            "description":      "Client invoice overdue. Contact client and apply 1.5% late fee per MSA.",
            "queue_name":       "Operations",
        },
        "run_once_per_entity":  False,
        "priority":             10,
        "description":          "P2 triage when billing cycle goes Overdue",
    },

    # ──────────────────────────────────────────────────────────────
    # ASSESSMENTS
    # ──────────────────────────────────────────────────────────────
    {
        "rule_name":            "assessment.completed.update_health",
        "entity_type":          "assessment",
        "trigger_on":           "state_change",
        "from_state":           None,
        "to_state":             "Completed",
        "action_type":          "update_health_score",
        "action_config":        {},
        "run_once_per_entity":  False,
        "priority":             10,
        "description":          "Recompute health score when any assessment completes",
    },
]

async def main():
    conn = await asyncpg.connect(DB)
    # Bypass RLS for seed
    await conn.execute("SET app.is_ease_team = 'true'")

    inserted = 0
    for r in RULES:
        await conn.execute("""
            INSERT INTO cascade_trigger_rules (
                rule_name, entity_type, trigger_on, from_state, to_state,
                action_type, action_config, run_once_per_entity, priority, description
            ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
            ON CONFLICT (rule_name) DO UPDATE SET
                action_config = EXCLUDED.action_config,
                from_state = EXCLUDED.from_state,
                to_state = EXCLUDED.to_state,
                run_once_per_entity = EXCLUDED.run_once_per_entity,
                priority = EXCLUDED.priority,
                description = EXCLUDED.description
        """,
            r["rule_name"], r["entity_type"], r["trigger_on"],
            r.get("from_state"), r.get("to_state"),
            r["action_type"], json.dumps(r["action_config"]),
            r.get("run_once_per_entity", False), r.get("priority", 50),
            r.get("description", ""),
        )
        inserted += 1

    count = await conn.fetchval("SELECT COUNT(*) FROM cascade_trigger_rules")
    print(f"Seeded {inserted} rules ({count} total in table)")
    await conn.close()

asyncio.run(main())
