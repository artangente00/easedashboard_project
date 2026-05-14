"""060 — Seed cascade trigger rules for license automation.

Registers the core automation rules:
- company_license.created → seed New Application obligations
- company_license.approved → seed Renewal + Ongoing Maintenance obligations
- Plus all existing lifecycle, MLO, examination, and billing rules

Uses ON CONFLICT DO UPDATE to ensure modified rules are updated.

Revision ID: 060
Revises: 059
Create Date: 2026-03-04
"""
from alembic import op
from sqlalchemy import text

revision = '060'
down_revision = '059'
branch_labels = None
depends_on = None


def upgrade():
    conn = op.get_bind()

    # Bypass RLS for seed operations
    conn.execute(text("SET app.is_ease_team = 'true'"))

    rules = [
        # CLIENT LIFECYCLE
        ("client.onboarding.seed_steps", "client", "state_change", None, "onboarding",
         "create_onboarding_steps", '{"template_name": "Standard Client Onboarding"}', True, 10,
         "When a client enters Onboarding, seed the 14-step checklist"),
        ("client.onboarding.log_lifecycle", "client", "state_change", None, "onboarding",
         "create_lifecycle_event", '{"event_type": "Stage Change", "reason": "Client onboarding started"}', False, 20,
         "Log onboarding start to client lifecycle CRM"),
        ("client.active.log_lifecycle", "client", "state_change", "onboarding", "active",
         "create_lifecycle_event", '{"event_type": "Stage Change", "reason": "Client onboarding complete — now active"}', False, 10,
         "Log onboarding completion to CRM"),
        ("client.active.triage_intro_task", "client", "state_change", "onboarding", "active",
         "create_task", '{"title": "Schedule first compliance huddle", "priority": "High", "due_offset_days": 14, "description": "Client has completed onboarding. Schedule initial compliance huddle within 2 weeks."}', True, 20,
         "Create first-huddle task when client goes Active"),
        ("client.at_risk.triage", "client", "state_change", "active", "at_risk",
         "create_triage", '{"priority": "P2", "category": "Client Success", "description": "Client flagged At Risk — review compliance health score and open issues", "queue_name": "Client Success"}', False, 10,
         "Create P2 triage when client is flagged At Risk"),

        # COMPANY LICENSES
        ("company_license.created.seed_new_app", "company_license", "state_change", None, None,
         "seed_playbook", '{"workflow": "New Application"}', True, 5,
         "When a new company license is created, seed New Application obligations"),
        ("company_license.approved.seed_playbook", "company_license", "state_change", "pending", "active",
         "seed_playbook", '{"workflow": "Renewal,Ongoing Maintenance"}', True, 10,
         "When a company license is approved, seed Renewal + Ongoing Maintenance obligations"),
        ("company_license.approved.task", "company_license", "state_change", "pending", "active",
         "create_task", '{"title": "Verify license posted to NMLS — confirm activation", "priority": "Medium", "due_offset_days": 7}', True, 20,
         "Follow-up task: verify NMLS reflects new license"),
        ("company_license.expired.triage", "company_license", "state_change", "active", "expired",
         "create_triage", '{"priority": "P1", "category": "License", "description": "CRITICAL: Company license expired — cannot originate in this state. Immediate renewal required.", "queue_name": "Licensing"}', False, 10,
         "P1 triage when company license expires"),
        ("company_license.expired.update_health", "company_license", "state_change", "active", "expired",
         "update_health_score", '{}', False, 20,
         "Recompute health score immediately when license expires"),
        ("company_license.revoked.triage", "company_license", "state_change", None, "revoked",
         "create_triage", '{"priority": "P1", "category": "Regulatory", "description": "CRITICAL: Company license revoked by regulator. Engage regulatory counsel immediately.", "queue_name": "Regulatory"}', False, 10,
         "P1 triage on license revocation — any prior state"),
        ("company_license.renewed.obligation", "company_license", "state_change", "expired", "active",
         "create_obligation", '{"obligation_type": "Licensing", "title": "Confirm renewed license reflected in NMLS and internal records", "due_offset_days": 5}', False, 10,
         "Post-renewal verification obligation"),

        # MLO LICENSES
        ("mlo_license.expired.triage", "mlo_license", "state_change", "active", "expired",
         "create_triage", '{"priority": "P2", "category": "MLO Licensing", "description": "MLO license expired — LO cannot originate in this state until renewed.", "queue_name": "Licensing"}', False, 10,
         "P2 triage on MLO license expiry"),
        ("mlo_license.suspended.triage", "mlo_license", "state_change", None, "suspended",
         "create_triage", '{"priority": "P1", "category": "Regulatory", "description": "MLO license suspended by regulator. Remove from origination immediately.", "queue_name": "Regulatory"}', False, 10,
         "P1 triage on MLO suspension"),

        # EXAMINATIONS
        ("examination.fieldwork.obligation", "examination", "state_change", "upcoming", "fieldwork_ongoing",
         "create_obligation", '{"obligation_type": "Examination", "title": "Gather and organize exam document production package", "due_offset_days": 3}', True, 10,
         "Create document production obligation when fieldwork begins"),
        ("examination.fieldwork.triage", "examination", "state_change", "upcoming", "fieldwork_ongoing",
         "create_triage", '{"priority": "P2", "category": "Examination", "description": "Regulatory examination fieldwork in progress — active coordination required.", "queue_name": "Regulatory"}', True, 20,
         "P2 triage when exam fieldwork begins"),
        ("examination.response_due.obligation", "examination", "state_change", "fieldwork_ongoing", "response_due",
         "create_obligation", '{"obligation_type": "Examination", "title": "Draft and submit examination response to regulator", "due_offset_days": 30}', True, 10,
         "Create response obligation when fieldwork ends"),
        ("examination.critical.triage", "examination", "state_change", "response_due", "critical",
         "create_triage", '{"priority": "P1", "category": "Examination", "description": "CRITICAL: Exam response overdue or findings escalated. Escalate to senior counsel.", "queue_name": "Regulatory"}', False, 10,
         "P1 triage when exam enters Critical status"),

        # CORRECTIVE ACTIONS
        ("corrective_action.overdue.triage", "corrective_action", "state_change", "In Progress", "Overdue",
         "create_triage", '{"priority": "P2", "category": "Compliance", "description": "Corrective action past due date — escalate and reset timeline.", "queue_name": "Compliance"}', False, 10,
         "P2 triage when corrective action goes Overdue"),

        # BILLING
        ("billing.overdue.triage", "billing_cycle", "state_change", "Invoiced", "Overdue",
         "create_triage", '{"priority": "P2", "category": "Billing", "description": "Client invoice overdue. Contact client and apply 1.5% late fee per MSA.", "queue_name": "Operations"}', False, 10,
         "P2 triage when billing cycle goes Overdue"),

        # ASSESSMENTS
        ("assessment.completed.update_health", "assessment", "state_change", None, "Completed",
         "update_health_score", '{}', False, 10,
         "Recompute health score when any assessment completes"),
    ]

    for r in rules:
        conn.execute(text("""
            INSERT INTO cascade_trigger_rules (
                rule_name, entity_type, trigger_on, from_state, to_state,
                action_type, action_config, run_once_per_entity, priority, description
            ) VALUES (
                :rule_name, :entity_type, :trigger_on, :from_state, :to_state,
                :action_type, CAST(:action_config AS jsonb), :run_once, :priority, :description
            )
            ON CONFLICT (rule_name) DO UPDATE SET
                action_config = EXCLUDED.action_config,
                from_state = EXCLUDED.from_state,
                to_state = EXCLUDED.to_state,
                run_once_per_entity = EXCLUDED.run_once_per_entity,
                priority = EXCLUDED.priority,
                description = EXCLUDED.description
        """), {
            "rule_name": r[0], "entity_type": r[1], "trigger_on": r[2],
            "from_state": r[3], "to_state": r[4],
            "action_type": r[5], "action_config": r[6],
            "run_once": r[7], "priority": r[8], "description": r[9],
        })


def downgrade():
    conn = op.get_bind()
    conn.execute(text("""
        DELETE FROM cascade_trigger_rules
        WHERE rule_name IN (
            'client.onboarding.seed_steps', 'client.onboarding.log_lifecycle',
            'client.active.log_lifecycle', 'client.active.triage_intro_task',
            'client.at_risk.triage', 'company_license.created.seed_new_app',
            'company_license.approved.seed_playbook', 'company_license.approved.task',
            'company_license.expired.triage', 'company_license.expired.update_health',
            'company_license.revoked.triage', 'company_license.renewed.obligation',
            'mlo_license.expired.triage', 'mlo_license.suspended.triage',
            'examination.fieldwork.obligation', 'examination.fieldwork.triage',
            'examination.response_due.obligation', 'examination.critical.triage',
            'corrective_action.overdue.triage', 'billing.overdue.triage',
            'assessment.completed.update_health'
        )
    """))
