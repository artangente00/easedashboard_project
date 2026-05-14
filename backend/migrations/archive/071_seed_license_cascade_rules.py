"""Seed cascade rules for license creation → bond/RA/filing auto-creation.

When a company license is created or approved, auto-create:
- Surety bond entries from bond_requirements_config
- Registered agent entries from state_agency_directory
- Filing tracking events from mcr_state_filing_config

Revision ID: 071
"""
from alembic import op
from sqlalchemy import text

revision = "071"
down_revision = "070"
branch_labels = None
depends_on = None


def upgrade():
    conn = op.get_bind()
    conn.execute(text("SET app.is_ease_team = 'true'"))

    rules = [
        # On license CREATION (any initial status) — auto-create bonds, RA, filings
        ("company_license.created.seed_bond", "company_license", "state_change", None, None,
         "create_bond_from_config", '{}', True, 6,
         "When a new company license is created, auto-create surety bond entries from bond_requirements_config"),

        ("company_license.created.seed_ra", "company_license", "state_change", None, None,
         "create_ra_from_config", '{}', True, 7,
         "When a new company license is created, auto-create registered agent entry from state_agency_directory"),

        ("company_license.created.seed_filings", "company_license", "state_change", None, None,
         "create_filing_events_from_config", '{}', True, 8,
         "When a new company license is created, auto-create filing tracking events from mcr_state_filing_config"),

        # On license APPROVAL (pending→active) — ensure bond/RA exist (idempotent via ON CONFLICT)
        ("company_license.approved.seed_bond", "company_license", "state_change", "pending", "active",
         "create_bond_from_config", '{}', True, 11,
         "When a company license is approved, ensure surety bond entries exist"),

        ("company_license.approved.seed_ra", "company_license", "state_change", "pending", "active",
         "create_ra_from_config", '{}', True, 12,
         "When a company license is approved, ensure registered agent entry exists"),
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
            'company_license.created.seed_bond',
            'company_license.created.seed_ra',
            'company_license.created.seed_filings',
            'company_license.approved.seed_bond',
            'company_license.approved.seed_ra'
        )
    """))
