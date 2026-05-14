"""Migration 010 — Cascade Trigger Engine

The logic layer. Rules stored in the database, evaluated by the Python
cascade engine when entity state changes. No code deploys needed to add
new trigger rules.

Architecture:
  cascade_trigger_rules    DB-driven rule definitions (what triggers what)
  cascade_trigger_log      Immutable audit log of every trigger execution
  obligation_playbook_map  Links trigger outcomes to playbook templates

How it works:
  1. An entity changes state (license approved, client onboarded, exam notice received)
  2. FastAPI calls cascade_engine.fire_triggers(entity_type, entity_id, old_state, new_state)
  3. Engine queries cascade_trigger_rules for matching rules
  4. For each rule: creates obligations, tasks, triage items, onboarding steps, or alerts
  5. Every action logged to cascade_trigger_log (immutable, never deleted)

Rule examples:
  - company_license: pending → active  → seed state playbook obligations
  - clients: onboarding → active       → create 14 onboarding steps + first huddle
  - examinations: upcoming → fieldwork → create response obligations, high-priority triage
  - mlo_training_records: ce_status = Overdue → create P1 triage + notify manager
  - billing_cycles: status = Overdue + days_past_due >= 60 → flag material breach

Revision ID: 010
Revises: 009
Create Date: 2026-02-28
"""
from alembic import op

revision = '010'
down_revision = '009'
branch_labels = None
depends_on = None


def upgrade() -> None:

    # ══════════════════════════════════════════════════════════════════
    # TABLE 1 — CASCADE TRIGGER RULES
    # The rule registry. Each row is one trigger definition.
    # ══════════════════════════════════════════════════════════════════
    op.execute("""
        CREATE TABLE IF NOT EXISTS cascade_trigger_rules (
            id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),

            -- What to watch
            entity_type         TEXT NOT NULL,
                                -- company_license | mlo_license | client | examination |
                                -- corrective_action | billing_cycle | assessment |
                                -- regulatory_action | mlo_training_record | filing
            trigger_on          TEXT NOT NULL,
                                -- state_change | field_change | date_threshold | manual
            from_state          TEXT,   -- null = any state (for date_threshold triggers)
            to_state            TEXT,   -- null = any transition
            field_name          TEXT,   -- for field_change triggers (e.g. "expiry_date")
            threshold_days      INTEGER,-- for date_threshold triggers (e.g. 30 days before)
            threshold_direction TEXT DEFAULT 'before',
                                -- before | after | equals

            -- What to create
            action_type         TEXT NOT NULL,
                                -- create_obligation | create_task | create_triage |
                                -- create_onboarding_steps | create_assessment |
                                -- send_alert | update_health_score | seed_playbook
            action_config       JSONB NOT NULL DEFAULT '{}',
                                -- Flexible payload per action_type. Examples:
                                -- create_task: {title, priority, due_offset_days, assigned_role}
                                -- create_triage: {priority, category, description_template}
                                -- create_obligation: {obligation_type, title, due_offset_days, recurring}
                                -- seed_playbook: {playbook_name, state_code}
                                -- send_alert: {template, channels, recipients_role}

            -- Rule metadata
            rule_name           TEXT NOT NULL,
            description         TEXT,
            is_active           BOOLEAN NOT NULL DEFAULT true,
            run_once_per_entity BOOLEAN NOT NULL DEFAULT false,
                                -- true = only fires once per entity lifetime (e.g. onboarding steps)
            priority            INTEGER NOT NULL DEFAULT 50,
                                -- lower = runs first when multiple rules match same trigger
            created_by          UUID,
            created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE INDEX idx_cascade_rules_entity_type ON cascade_trigger_rules(entity_type);
        CREATE INDEX idx_cascade_rules_trigger_on  ON cascade_trigger_rules(trigger_on);
        CREATE INDEX idx_cascade_rules_is_active   ON cascade_trigger_rules(is_active);
        CREATE UNIQUE INDEX idx_cascade_rules_name ON cascade_trigger_rules(rule_name);
        COMMENT ON TABLE cascade_trigger_rules IS
            'DB-driven trigger rule registry. No code deploy needed to add rules. '
            'Evaluated by cascade_engine.py on every entity state change. '
            'run_once_per_entity prevents duplicate onboarding steps / playbooks.';
    """)

    # ══════════════════════════════════════════════════════════════════
    # TABLE 2 — CASCADE TRIGGER LOG
    # Immutable audit trail. Every trigger execution recorded here.
    # ══════════════════════════════════════════════════════════════════
    op.execute("""
        CREATE TABLE IF NOT EXISTS cascade_trigger_log (
            id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rule_id             UUID NOT NULL REFERENCES cascade_trigger_rules(id),
            rule_name           TEXT NOT NULL,  -- denormalized for log readability

            -- What fired it
            entity_type         TEXT NOT NULL,
            entity_id           UUID NOT NULL,
            client_id           UUID REFERENCES clients(id) ON DELETE SET NULL,
            triggered_by        TEXT NOT NULL DEFAULT 'system',
                                -- system | user:<user_id> | cron | api

            -- What happened
            from_state          TEXT,
            to_state            TEXT,
            action_type         TEXT NOT NULL,
            outcome             TEXT NOT NULL DEFAULT 'success',
                                -- success | skipped | error
            outcome_detail      TEXT,
                                -- what was created (e.g. "task:uuid" "obligation:uuid") or error msg
            created_entity_ids  UUID[] NOT NULL DEFAULT '{}',
                                -- IDs of any rows created by this trigger execution

            -- Timing
            fired_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
            duration_ms         INTEGER
        );
        CREATE INDEX idx_cascade_log_rule_id     ON cascade_trigger_log(rule_id);
        CREATE INDEX idx_cascade_log_entity      ON cascade_trigger_log(entity_type, entity_id);
        CREATE INDEX idx_cascade_log_client_id   ON cascade_trigger_log(client_id);
        CREATE INDEX idx_cascade_log_fired_at    ON cascade_trigger_log(fired_at DESC);
        CREATE INDEX idx_cascade_log_outcome     ON cascade_trigger_log(outcome);
        COMMENT ON TABLE cascade_trigger_log IS
            'Immutable audit trail of every cascade trigger execution. '
            'Never delete rows. Used for debugging, SOC 2 audit trails, '
            'and detecting when run_once_per_entity rules have already fired.';
    """)

    # ══════════════════════════════════════════════════════════════════
    # TABLE 3 — OBLIGATION PLAYBOOK MAP
    # Links cascade rule outcomes to specific playbook templates.
    # When a license is approved in state X, which playbook applies?
    # ══════════════════════════════════════════════════════════════════
    op.execute("""
        CREATE TABLE IF NOT EXISTS obligation_playbook_map (
            id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rule_id             UUID NOT NULL REFERENCES cascade_trigger_rules(id) ON DELETE CASCADE,
            state_code          TEXT,   -- null = applies to all states
            license_type        TEXT,   -- null = applies to all license types
            playbook_id         UUID REFERENCES state_licensing_playbooks(id) ON DELETE SET NULL,
            playbook_name       TEXT,   -- fallback if playbook_id null (match by name)
            obligation_count    INTEGER NOT NULL DEFAULT 0,
                                -- how many obligations this playbook seeds (informational)
            notes               TEXT,
            created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE INDEX idx_playbook_map_rule_id    ON obligation_playbook_map(rule_id);
        CREATE INDEX idx_playbook_map_state_code ON obligation_playbook_map(state_code);
        COMMENT ON TABLE obligation_playbook_map IS
            'Maps state+license_type combinations to playbook templates. '
            'Used by the seed_playbook cascade action to find the right '
            'playbook when a license is approved in a given state.';
    """)


    # ══════════════════════════════════════════════════════════════════
    # EXTEND EXISTING TABLES for cascade engine metadata
    # ══════════════════════════════════════════════════════════════════
    for tbl, col, typedef in [
        ('tasks',       'related_entity_type',  'TEXT'),
        ('tasks',       'related_entity_id',    'UUID'),
        ('tasks',       'created_by_cascade',   'BOOLEAN NOT NULL DEFAULT false'),
        ('triage_items','related_entity_type',  'TEXT'),
        ('triage_items','related_entity_id',    'UUID'),
        ('triage_items','queue_id',             'UUID'),
        ('triage_items','created_by_cascade',   'BOOLEAN NOT NULL DEFAULT false'),
        ('obligations', 'source_entity_type',   'TEXT'),
        ('obligations', 'source_entity_id',     'UUID'),
        ('obligations', 'playbook_id',          'UUID'),
    ]:
        sql = (
            "DO $$ BEGIN "
            "IF NOT EXISTS ("
            "  SELECT 1 FROM information_schema.columns "
            "  WHERE table_name='" + tbl + "' AND column_name='" + col + "'"
            ") THEN "
            "  ALTER TABLE " + tbl + " ADD COLUMN " + col + " " + typedef + "; "
            "END IF; "
            "END $$;"
        )
        op.execute(sql)

    # ══════════════════════════════════════════════════════════════════
    # SECTION 4 — SEED THE RULE REGISTRY
    # Core rules that drive the platform. Stored in DB so EASE admins
    # can toggle, tune, and add rules without code deploys.
    # ══════════════════════════════════════════════════════════════════

    # Rules are seeded via Python seed script (009 taught us to keep
    # seed data with JSONB/arrays out of op.execute to avoid SQLAlchemy
    # bind parameter false-positives).

    # ══════════════════════════════════════════════════════════════════
    # SECTION 5 — RLS
    # cascade_trigger_rules = EASE team only (platform config)
    # cascade_trigger_log = EASE team only (internal audit trail)
    # obligation_playbook_map = EASE team only
    # ══════════════════════════════════════════════════════════════════
    for table in ['cascade_trigger_rules', 'cascade_trigger_log', 'obligation_playbook_map']:
        op.execute(f"""
            DO $$ BEGIN
                IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name='{table}') THEN
                    ALTER TABLE {table} ENABLE ROW LEVEL SECURITY;
                    ALTER TABLE {table} FORCE ROW LEVEL SECURITY;
                    DROP POLICY IF EXISTS tenant_isolation ON {table};
                    CREATE POLICY tenant_isolation ON {table}
                        USING (current_setting('app.is_ease_team', true) = 'true');
                END IF;
            END $$;
        """)


def downgrade() -> None:
    for table in ['obligation_playbook_map', 'cascade_trigger_log', 'cascade_trigger_rules']:
        op.execute(f"""
            DO $$ BEGIN
                IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name='{table}') THEN
                    DROP POLICY IF EXISTS tenant_isolation ON {table};
                    ALTER TABLE {table} DISABLE ROW LEVEL SECURITY;
                END IF;
            END $$;
        """)
    op.execute("""
        DROP TABLE IF EXISTS obligation_playbook_map CASCADE;
        DROP TABLE IF EXISTS cascade_trigger_log CASCADE;
        DROP TABLE IF EXISTS cascade_trigger_rules CASCADE;
    """)
