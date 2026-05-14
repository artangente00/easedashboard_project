"""Seed cascade rules for renewal windows (date_threshold) and terminal status changes.

Renewal windows (date_threshold):
- 90 days before expiry → seed Renewal obligations
- 60 days → filing reminder task
- 30 days → P2 triage
- Bond expiry: 60/30 day warnings

Terminal status cascades:
- surrendered/revoked/expired → update bonds, close obligations

Revision ID: 072
"""
from alembic import op
from sqlalchemy import text

revision = "072"
down_revision = "071"
branch_labels = None
depends_on = None


def upgrade():
    conn = op.get_bind()
    conn.execute(text("SET app.is_ease_team = 'true'"))

    # ── Renewal window rules (date_threshold) ──
    date_threshold_rules = [
        # (rule_name, entity_type, action_type, action_config, run_once, priority,
        #  description, field_name, threshold_direction, threshold_days)

        ("company_license.expiry.90d.seed_renewal", "company_license",
         "seed_playbook", '{"workflow": "Renewal"}', True, 10,
         "Seed Renewal workflow obligations 90 days before license expiry",
         "expires_date", "before", 90),

        ("company_license.expiry.60d.filing_reminder", "company_license",
         "create_task",
         '{"title": "Renewal filing deadline approaching — 60 days remaining", "priority": "High", "due_offset_days": 30, "description": "License renewal filing is due within 60 days. Verify application has been submitted and all supporting documents are in order."}',
         True, 10,
         "Create filing reminder task 60 days before license expiry",
         "expires_date", "before", 60),

        ("company_license.expiry.30d.triage", "company_license",
         "create_triage",
         '{"priority": "P2", "category": "License Renewal", "description": "License expires in 30 days — verify renewal application submitted and bond renewed", "queue_name": "Licensing"}',
         False, 10,
         "P2 triage 30 days before license expiry",
         "expires_date", "before", 30),

        ("surety_bond.expiry.60d.renewal_task", "surety_bond",
         "create_task",
         '{"title": "Surety bond expires in 60 days — initiate renewal with provider", "priority": "High", "due_offset_days": 30, "description": "Contact bond provider to initiate renewal process. Verify bond amount still meets state requirements."}',
         True, 10,
         "Create bond renewal task 60 days before expiry",
         "expiration_date", "before", 60),

        ("surety_bond.expiry.30d.triage", "surety_bond",
         "create_triage",
         '{"priority": "P2", "category": "Bond Renewal", "description": "Surety bond expires in 30 days — confirm renewal underway with provider", "queue_name": "Licensing"}',
         False, 10,
         "P2 triage 30 days before bond expiry",
         "expiration_date", "before", 30),
    ]

    for r in date_threshold_rules:
        conn.execute(text("""
            INSERT INTO cascade_trigger_rules (
                rule_name, entity_type, trigger_on, from_state, to_state,
                action_type, action_config, run_once_per_entity, priority, description,
                field_name, threshold_direction, threshold_days
            ) VALUES (
                :rule_name, :entity_type, 'date_threshold', NULL, NULL,
                :action_type, CAST(:action_config AS jsonb), :run_once, :priority, :description,
                :field_name, :threshold_direction, :threshold_days
            )
            ON CONFLICT (rule_name) DO UPDATE SET
                action_config = EXCLUDED.action_config,
                run_once_per_entity = EXCLUDED.run_once_per_entity,
                priority = EXCLUDED.priority,
                description = EXCLUDED.description,
                field_name = EXCLUDED.field_name,
                threshold_direction = EXCLUDED.threshold_direction,
                threshold_days = EXCLUDED.threshold_days
        """), {
            "rule_name": r[0], "entity_type": r[1],
            "action_type": r[2], "action_config": r[3],
            "run_once": r[4], "priority": r[5], "description": r[6],
            "field_name": r[7], "threshold_direction": r[8], "threshold_days": r[9],
        })

    # ── Terminal status cascade rules (state_change) ──
    terminal_rules = [
        ("company_license.surrendered.update_related", "company_license", "state_change",
         "active", "surrendered",
         "update_related_entities",
         '{"bond_action": "set_status_inactive", "obligation_action": "close_open"}',
         False, 5,
         "When license is surrendered, deactivate bonds and close open obligations"),

        ("company_license.revoked.update_related", "company_license", "state_change",
         None, "revoked",
         "update_related_entities",
         '{"bond_action": "set_status_inactive", "obligation_action": "close_open"}',
         False, 5,
         "When license is revoked, deactivate bonds and close open obligations"),

        ("company_license.expired.update_related", "company_license", "state_change",
         "active", "expired",
         "update_related_entities",
         '{"bond_action": "flag_renewal_needed", "obligation_action": "close_open"}',
         False, 5,
         "When license expires, flag bonds for renewal and close obligations"),
    ]

    for r in terminal_rules:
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
            'company_license.expiry.90d.seed_renewal',
            'company_license.expiry.60d.filing_reminder',
            'company_license.expiry.30d.triage',
            'surety_bond.expiry.60d.renewal_task',
            'surety_bond.expiry.30d.triage',
            'company_license.surrendered.update_related',
            'company_license.revoked.update_related',
            'company_license.expired.update_related'
        )
    """))
