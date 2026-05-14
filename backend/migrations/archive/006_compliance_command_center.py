"""Migration 006 — Compliance Command Center (Phase 1 Core)

Adds the orchestration layer that makes EASE a living platform:
  - control_persons        (MU2 — missing entity)
  - dba_teams              (virtual branches)
  - dba_registration_records (per-state DBA gap tracking)
  - licensing_programs     (one per client — master engagement record)
  - state_licensing_playbooks (DB-driven workflow templates)
  - obligations            (THE core table — proactive recurring requirements)
  - obligation_fulfillments (audit trail of compliance history)
  - work_queues            (named prioritized task lists, 8 standard queues seeded)
  - triage_items           (real-time feed of system events needing decisions)
  - state_license_requirements (103 license types x 51 jurisdictions ref data)
  - state_setup_costs      (LLC/entity setup costs per state ref data)
  - health_score_snapshots (historical snapshots for trend lines)

Extends:
  - company_license_orders → program_id, playbook_id, entity_level, cost tracking
  - company_licenses       → nmls_license_id, entity_type/id, bond/net_worth amounts
  - tasks                  → work_queue_id, trigger_type, module, obligation_id

Revision ID: 006
Revises: 005
Create Date: 2026-02-28
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import JSONB, UUID

revision = '006'
down_revision = '005'
branch_labels = None
depends_on = None


def upgrade() -> None:

    # ══════════════════════════════════════════════════════════════════
    # SECTION 1 — NEW CORE ENTITY TABLES
    # ══════════════════════════════════════════════════════════════════

    # ── control_persons (MU2) ─────────────────────────────────────────
    op.execute("""
        CREATE TABLE IF NOT EXISTS control_persons (
            id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id               UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            person_name             TEXT NOT NULL,
            nmls_id                 TEXT,
            title                   TEXT,
            ownership_pct           NUMERIC(5,2),
            role_type               TEXT NOT NULL DEFAULT 'Officer',
            background_check_status TEXT NOT NULL DEFAULT 'Pending',
            credit_report_date      DATE,
            status                  TEXT NOT NULL DEFAULT 'Active',
            notes                   TEXT,
            created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
            deleted_at              TIMESTAMPTZ
        );
        CREATE INDEX idx_control_persons_client_id ON control_persons(client_id);
    """)

    # ── dba_teams ─────────────────────────────────────────────────────
    op.execute("""
        CREATE TABLE IF NOT EXISTS dba_teams (
            id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id               UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            team_name               TEXT NOT NULL,
            dba_name                TEXT NOT NULL,
            address                 JSONB,
            is_physical_location    BOOLEAN NOT NULL DEFAULT false,
            mlo_count               INTEGER NOT NULL DEFAULT 0,
            states_required         TEXT[] NOT NULL DEFAULT '{}',
            states_registered       TEXT[] NOT NULL DEFAULT '{}',
            states_gap              TEXT[] NOT NULL DEFAULT '{}',
            registration_health     TEXT NOT NULL DEFAULT 'Unknown',
            status                  TEXT NOT NULL DEFAULT 'Active',
            created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
            deleted_at              TIMESTAMPTZ
        );
        CREATE INDEX idx_dba_teams_client_id ON dba_teams(client_id);
    """)

    # ── dba_registration_records ──────────────────────────────────────
    op.execute("""
        CREATE TABLE IF NOT EXISTS dba_registration_records (
            id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            dba_team_id                 UUID NOT NULL REFERENCES dba_teams(id) ON DELETE CASCADE,
            client_id                   UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            state                       CHAR(2) NOT NULL,
            dba_name_as_registered      TEXT,
            registration_status         TEXT NOT NULL DEFAULT 'Not Registered',
            registration_date           DATE,
            expiration_date             DATE,
            registration_number         TEXT,
            registered_agent_required   BOOLEAN NOT NULL DEFAULT false,
            notes                       TEXT,
            created_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
            deleted_at                  TIMESTAMPTZ,
            UNIQUE (dba_team_id, state)
        );
        CREATE INDEX idx_dba_reg_client_id ON dba_registration_records(client_id);
        CREATE INDEX idx_dba_reg_team_id   ON dba_registration_records(dba_team_id);
        CREATE INDEX idx_dba_reg_state     ON dba_registration_records(state);
    """)

    # ══════════════════════════════════════════════════════════════════
    # SECTION 2 — COMPLIANCE COMMAND CENTER TABLES
    # ══════════════════════════════════════════════════════════════════

    # ── licensing_programs (one per client) ───────────────────────────
    op.execute("""
        CREATE TABLE IF NOT EXISTS licensing_programs (
            id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id               UUID NOT NULL UNIQUE REFERENCES clients(id) ON DELETE CASCADE,
            target_states           TEXT[] NOT NULL DEFAULT '{}',
            active_states           TEXT[] NOT NULL DEFAULT '{}',
            pending_states          TEXT[] NOT NULL DEFAULT '{}',
            program_status          TEXT NOT NULL DEFAULT 'Onboarding',
            service_tier            TEXT,
            licensing_health        INTEGER NOT NULL DEFAULT 0 CHECK (licensing_health BETWEEN 0 AND 100),
            total_licenses          INTEGER NOT NULL DEFAULT 0,
            open_obligations        INTEGER NOT NULL DEFAULT 0,
            next_critical_deadline  DATE,
            renewal_window_open     BOOLEAN NOT NULL DEFAULT false,
            last_program_review     DATE,
            assigned_analyst_id     UUID REFERENCES public_users(id) ON DELETE SET NULL,
            notes                   TEXT,
            created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE INDEX idx_licensing_programs_client_id ON licensing_programs(client_id);
    """)

    # ── state_licensing_playbooks ─────────────────────────────────────
    # DB-driven workflow templates. THE secret sauce.
    # A Licensing Order instantiates the matching Playbook → auto-generates
    # obligations, tasks, and milestones. Configuration, not hardcoded logic.
    op.execute("""
        CREATE TABLE IF NOT EXISTS state_licensing_playbooks (
            id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            state                   CHAR(2) NOT NULL,
            license_type            TEXT NOT NULL,
            entity_level            TEXT NOT NULL DEFAULT 'Company',
            order_type              TEXT NOT NULL DEFAULT 'New Application',
            playbook_name           TEXT NOT NULL,
            steps                   JSONB NOT NULL DEFAULT '[]',
            obligations_template    JSONB NOT NULL DEFAULT '[]',
            estimated_total_days    INTEGER,
            estimated_total_cost    NUMERIC(10,2),
            prerequisites           TEXT[] NOT NULL DEFAULT '{}',
            version                 INTEGER NOT NULL DEFAULT 1,
            status                  TEXT NOT NULL DEFAULT 'Active',
            notes                   TEXT,
            last_updated            DATE,
            created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
            UNIQUE (state, license_type, entity_level, order_type, version)
        );
        CREATE INDEX idx_playbooks_state        ON state_licensing_playbooks(state);
        CREATE INDEX idx_playbooks_status       ON state_licensing_playbooks(status);
        CREATE INDEX idx_playbooks_entity_level ON state_licensing_playbooks(entity_level);
    """)

    # ── obligations (THE core table) ──────────────────────────────────
    op.execute("""
        CREATE TABLE IF NOT EXISTS obligations (
            id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id               UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            license_id              TEXT,   -- logical ref to company_licenses.id (VARCHAR PK — no FK constraint)
            licensing_order_id      TEXT,   -- logical ref to company_license_orders.id
            state                   CHAR(2),
            obligation_type         TEXT NOT NULL,
            obligation_name         TEXT NOT NULL,
            description             TEXT,
            frequency               TEXT NOT NULL DEFAULT 'Annual',
            due_date                DATE,
            due_date_rule           TEXT,
            advance_warning_days    INTEGER NOT NULL DEFAULT 30,
            cost                    NUMERIC(10,2),
            responsible_party       TEXT NOT NULL DEFAULT 'EASE',
            evidence_required       BOOLEAN NOT NULL DEFAULT false,
            compliance_status       TEXT NOT NULL DEFAULT 'Not Started',
            last_fulfilled_date     DATE,
            next_action_date        DATE,
            auto_generate_tasks     BOOLEAN NOT NULL DEFAULT true,
            trigger_type            TEXT NOT NULL DEFAULT 'Calendar',
            source                  TEXT NOT NULL DEFAULT 'Manual',
            entity_type             TEXT,
            entity_id               UUID,
            notes                   TEXT,
            created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
            deleted_at              TIMESTAMPTZ
        );
        CREATE INDEX idx_obligations_client_id         ON obligations(client_id);
        CREATE INDEX idx_obligations_license_id        ON obligations(license_id);
        CREATE INDEX idx_obligations_compliance_status ON obligations(compliance_status);
        CREATE INDEX idx_obligations_due_date          ON obligations(due_date);
        CREATE INDEX idx_obligations_trigger_type      ON obligations(trigger_type);
    """)

    # ── obligation_fulfillments ───────────────────────────────────────
    op.execute("""
        CREATE TABLE IF NOT EXISTS obligation_fulfillments (
            id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            obligation_id   UUID NOT NULL REFERENCES obligations(id) ON DELETE CASCADE,
            client_id       UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            fulfillment_date DATE NOT NULL,
            fulfilled_by    UUID REFERENCES public_users(id) ON DELETE SET NULL,
            evidence_doc_id UUID,
            notes           TEXT,
            period          TEXT,
            next_due_date   DATE,
            created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE INDEX idx_fulfillments_obligation_id ON obligation_fulfillments(obligation_id);
        CREATE INDEX idx_fulfillments_client_id     ON obligation_fulfillments(client_id);
    """)

    # ══════════════════════════════════════════════════════════════════
    # SECTION 3 — WORK MANAGEMENT TABLES
    # ══════════════════════════════════════════════════════════════════

    # ── work_queues ───────────────────────────────────────────────────
    op.execute("""
        CREATE TABLE IF NOT EXISTS work_queues (
            id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            queue_name              TEXT NOT NULL UNIQUE,
            queue_type              TEXT NOT NULL DEFAULT 'General',
            description             TEXT,
            task_filter             JSONB NOT NULL DEFAULT '{}',
            priority_sort           TEXT NOT NULL DEFAULT 'due_date',
            default_assignees       UUID[] NOT NULL DEFAULT '{}',
            assignment_mode         TEXT NOT NULL DEFAULT 'Claim',
            sla_target_hours        INTEGER,
            escalation_after_hours  INTEGER,
            active                  BOOLEAN NOT NULL DEFAULT true,
            created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
        );
    """)

    # ── triage_items ──────────────────────────────────────────────────
    op.execute("""
        CREATE TABLE IF NOT EXISTS triage_items (
            id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id           UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            source_type         TEXT NOT NULL,
            source_entity_type  TEXT,
            source_entity_id    UUID,
            title               TEXT NOT NULL,
            detail              TEXT,
            severity            TEXT NOT NULL DEFAULT 'Medium',
            suggested_action    TEXT,
            suggested_queue_id  UUID REFERENCES work_queues(id) ON DELETE SET NULL,
            status              TEXT NOT NULL DEFAULT 'New',
            actioned_as         TEXT,
            actioned_task_id    UUID,
            actioned_by         UUID REFERENCES public_users(id) ON DELETE SET NULL,
            actioned_at         TIMESTAMPTZ,
            created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE INDEX idx_triage_items_client_id ON triage_items(client_id);
        CREATE INDEX idx_triage_items_status    ON triage_items(status);
        CREATE INDEX idx_triage_items_severity  ON triage_items(severity);
    """)

    # ══════════════════════════════════════════════════════════════════
    # SECTION 4 — REFERENCE DATA TABLES
    # ══════════════════════════════════════════════════════════════════

    # ── state_license_requirements ────────────────────────────────────
    op.execute("""
        CREATE TABLE IF NOT EXISTS state_license_requirements (
            id                              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            state                           CHAR(2) NOT NULL,
            license_name                    TEXT NOT NULL,
            license_type                    TEXT NOT NULL DEFAULT 'Broker',
            entity_level                    TEXT NOT NULL DEFAULT 'Company',
            application_cost                NUMERIC(10,2) NOT NULL DEFAULT 0,
            renewal_cost                    NUMERIC(10,2) NOT NULL DEFAULT 0,
            surety_bond                     NUMERIC(12,2) NOT NULL DEFAULT 0,
            net_worth_req                   NUMERIC(12,2) NOT NULL DEFAULT 0,
            requirements_count              INTEGER NOT NULL DEFAULT 0,
            avg_review_days                 INTEGER NOT NULL DEFAULT 60,
            ease_score                      INTEGER NOT NULL DEFAULT 5 CHECK (ease_score BETWEEN 1 AND 10),
            first_wave                      BOOLEAN NOT NULL DEFAULT false,
            renewal_window                  JSONB,
            renewal_deadline                TEXT,
            requires_registered_agent       BOOLEAN NOT NULL DEFAULT false,
            requires_physical_office        BOOLEAN NOT NULL DEFAULT false,
            requires_qualifying_individual  BOOLEAN NOT NULL DEFAULT false,
            notes                           TEXT,
            last_verified                   DATE,
            created_at                      TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at                      TIMESTAMPTZ NOT NULL DEFAULT now(),
            UNIQUE (state, license_name, entity_level)
        );
        CREATE INDEX idx_state_lic_req_state        ON state_license_requirements(state);
        CREATE INDEX idx_state_lic_req_entity_level ON state_license_requirements(entity_level);
    """)

    # ── state_setup_costs ─────────────────────────────────────────────
    op.execute("""
        CREATE TABLE IF NOT EXISTS state_setup_costs (
            id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            state                   CHAR(2) NOT NULL UNIQUE,
            dba_fee                 NUMERIC(10,2) NOT NULL DEFAULT 0,
            dba_plus_ra             NUMERIC(10,2) NOT NULL DEFAULT 0,
            domestic_registration   NUMERIC(10,2) NOT NULL DEFAULT 0,
            foreign_registration    NUMERIC(10,2) NOT NULL DEFAULT 0,
            sos_annual_report_fee   NUMERIC(10,2) NOT NULL DEFAULT 0,
            notes                   TEXT,
            last_verified           DATE,
            created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
        );
    """)

    # ── health_score_snapshots ────────────────────────────────────────
    op.execute("""
        CREATE TABLE IF NOT EXISTS health_score_snapshots (
            id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id           UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            snapshot_date       DATE NOT NULL,
            overall_score       INTEGER NOT NULL CHECK (overall_score BETWEEN 0 AND 100),
            license_score       INTEGER NOT NULL DEFAULT 0,
            filings_score       INTEGER NOT NULL DEFAULT 0,
            audit_score         INTEGER NOT NULL DEFAULT 0,
            issues_score        INTEGER NOT NULL DEFAULT 0,
            training_score      INTEGER NOT NULL DEFAULT 0,
            exam_score          INTEGER NOT NULL DEFAULT 0,
            open_obligations    INTEGER NOT NULL DEFAULT 0,
            open_deficiencies   INTEGER NOT NULL DEFAULT 0,
            active_licenses     INTEGER NOT NULL DEFAULT 0,
            overdue_filings     INTEGER NOT NULL DEFAULT 0,
            detail              JSONB,
            created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
            UNIQUE (client_id, snapshot_date)
        );
        CREATE INDEX idx_health_snapshots_client_id ON health_score_snapshots(client_id);
        CREATE INDEX idx_health_snapshots_date      ON health_score_snapshots(snapshot_date DESC);
    """)

    # ══════════════════════════════════════════════════════════════════
    # SECTION 5 — EXTEND EXISTING TABLES
    # ══════════════════════════════════════════════════════════════════

    op.execute("""
        DO $$ BEGIN
            IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                WHERE table_name='company_license_orders' AND column_name='program_id')
            THEN
                ALTER TABLE company_license_orders
                    ADD COLUMN program_id               UUID,   -- soft ref to licensing_programs.id
                    ADD COLUMN playbook_id              UUID,   -- soft ref to state_licensing_playbooks.id
                    ADD COLUMN entity_level             TEXT NOT NULL DEFAULT 'Company',
                    ADD COLUMN scope_description        TEXT,
                    ADD COLUMN estimated_cost           NUMERIC(10,2),
                    ADD COLUMN actual_cost              NUMERIC(10,2),
                    ADD COLUMN estimated_timeline_days  INTEGER,
                    ADD COLUMN submitted_date           DATE,
                    ADD COLUMN approved_date            DATE;
                CREATE INDEX idx_clo_program_id ON company_license_orders(program_id);
            END IF;
        END $$;
    """)

    op.execute("""
        DO $$ BEGIN
            IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                WHERE table_name='company_licenses' AND column_name='nmls_license_id')
            THEN
                ALTER TABLE company_licenses
                    ADD COLUMN nmls_license_id      TEXT,
                    ADD COLUMN entity_type          TEXT NOT NULL DEFAULT 'Company',
                    ADD COLUMN entity_id            UUID,
                    ADD COLUMN original_issue_date  DATE,
                    ADD COLUMN surety_bond_amount   NUMERIC(12,2),
                    ADD COLUMN net_worth_req        NUMERIC(12,2),
                    ADD COLUMN last_checked         TIMESTAMPTZ;
                CREATE INDEX idx_company_licenses_entity ON company_licenses(entity_type, entity_id);
            END IF;
        END $$;
    """)

    # Add work queue + obligation linkage to tasks if table exists
    op.execute("""
        DO $$ BEGIN
            IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name='tasks')
            AND NOT EXISTS (SELECT 1 FROM information_schema.columns
                WHERE table_name='tasks' AND column_name='work_queue_id')
            THEN
                ALTER TABLE tasks
                    ADD COLUMN work_queue_id UUID REFERENCES work_queues(id) ON DELETE SET NULL,
                    ADD COLUMN trigger_type  TEXT NOT NULL DEFAULT 'Manual',
                    ADD COLUMN module        TEXT,
                    ADD COLUMN obligation_id UUID REFERENCES obligations(id) ON DELETE SET NULL;
                CREATE INDEX idx_tasks_work_queue_id ON tasks(work_queue_id);
                CREATE INDEX idx_tasks_obligation_id ON tasks(obligation_id);
            END IF;
        END $$;
    """)

    # ══════════════════════════════════════════════════════════════════
    # SECTION 6 — RLS POLICIES ON NEW CLIENT-SCOPED TABLES
    # ══════════════════════════════════════════════════════════════════

    for table in ['control_persons', 'dba_teams', 'dba_registration_records',
                  'licensing_programs', 'obligations', 'obligation_fulfillments',
                  'triage_items', 'health_score_snapshots']:
        op.execute(f"""
            DO $$ BEGIN
                IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name='{table}') THEN
                    ALTER TABLE {table} ENABLE ROW LEVEL SECURITY;
                    ALTER TABLE {table} FORCE ROW LEVEL SECURITY;
                    DROP POLICY IF EXISTS tenant_isolation ON {table};
                    CREATE POLICY tenant_isolation ON {table}
                        USING (
                            current_setting('app.is_ease_team', true) = 'true'
                            OR client_id::text = current_setting('app.current_client_id', true)
                        );
                END IF;
            END $$;
        """)

    # ══════════════════════════════════════════════════════════════════
    # SECTION 7 — SEED STANDARD WORK QUEUES
    # ══════════════════════════════════════════════════════════════════

    op.execute("""
        INSERT INTO work_queues
            (queue_name, queue_type, description, task_filter,
             priority_sort, assignment_mode, sla_target_hours, escalation_after_hours)
        VALUES
        ('Deficiency Resolution', 'Licensing',
         'NMLS deficiencies requiring analyst action. P1 items auto-escalate.',
         '{"trigger_type":"Event","source":"NMLS Import"}',
         'priority', 'Claim', 4, 24),
        ('Filing Queue', 'Filing',
         'MCR filings, state filings, Secretary of State filings.',
         '{"trigger_type":"Calendar","module":"Filing"}',
         'due_date', 'Auto-Assign', 24, 48),
        ('Renewal Queue', 'Licensing',
         'License renewal processing — 90-day advance trigger.',
         '{"trigger_type":"Calendar","module":"Company Licensing"}',
         'due_date', 'Auto-Assign', 48, 72),
        ('Ticket Queue', 'Ticket',
         'Client-submitted support tickets. Manager routes.',
         '{"module":"Support Ticket"}',
         'sla_time_remaining', 'Manager-Assign', 4, 8),
        ('DBA Registration Queue', 'DBA',
         'DBA registration gap remediation tasks.',
         '{"module":"DBA Registration"}',
         'priority', 'Claim', 48, 72),
        ('Policy Review Queue', 'Policy',
         '12-month policy review cycle tasks.',
         '{"trigger_type":"Cycle","module":"Policies & Procedures"}',
         'due_date', 'Auto-Assign', 72, 96),
        ('CE Follow-Up Queue', 'Training',
         'MLO continuing education follow-up. Critical Oct–Dec.',
         '{"trigger_type":"Calendar","module":"MLO Training"}',
         'due_date', 'Claim', 24, 48),
        ('Onboarding Queue', 'Compliance',
         'Client onboarding workflow steps. Manager routes.',
         '{"module":"Client Onboarding"}',
         'due_date', 'Manager-Assign', 24, 48)
        ON CONFLICT (queue_name) DO NOTHING;
    """)


def downgrade() -> None:
    op.execute("""
        DELETE FROM work_queues WHERE queue_name IN (
            'Deficiency Resolution','Filing Queue','Renewal Queue',
            'Ticket Queue','DBA Registration Queue','Policy Review Queue',
            'CE Follow-Up Queue','Onboarding Queue'
        );
    """)

    for table in ['control_persons','dba_teams','dba_registration_records',
                  'licensing_programs','obligations','obligation_fulfillments',
                  'triage_items','health_score_snapshots']:
        op.execute(f"""
            DO $$ BEGIN
                IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name='{table}') THEN
                    DROP POLICY IF EXISTS tenant_isolation ON {table};
                    ALTER TABLE {table} DISABLE ROW LEVEL SECURITY;
                END IF;
            END $$;
        """)

    op.execute("""
        DO $$ BEGIN
            IF EXISTS (SELECT 1 FROM information_schema.columns
                WHERE table_name='company_license_orders' AND column_name='program_id')
            THEN
                ALTER TABLE company_license_orders
                    DROP COLUMN IF EXISTS program_id,
                    DROP COLUMN IF EXISTS playbook_id,
                    DROP COLUMN IF EXISTS entity_level,
                    DROP COLUMN IF EXISTS scope_description,
                    DROP COLUMN IF EXISTS estimated_cost,
                    DROP COLUMN IF EXISTS actual_cost,
                    DROP COLUMN IF EXISTS estimated_timeline_days,
                    DROP COLUMN IF EXISTS submitted_date,
                    DROP COLUMN IF EXISTS approved_date;
            END IF;
        END $$;
    """)

    op.execute("""
        DROP TABLE IF EXISTS health_score_snapshots CASCADE;
        DROP TABLE IF EXISTS state_setup_costs CASCADE;
        DROP TABLE IF EXISTS state_license_requirements CASCADE;
        DROP TABLE IF EXISTS triage_items CASCADE;
        DROP TABLE IF EXISTS work_queues CASCADE;
        DROP TABLE IF EXISTS obligation_fulfillments CASCADE;
        DROP TABLE IF EXISTS obligations CASCADE;
        DROP TABLE IF EXISTS state_licensing_playbooks CASCADE;
        DROP TABLE IF EXISTS licensing_programs CASCADE;
        DROP TABLE IF EXISTS dba_registration_records CASCADE;
        DROP TABLE IF EXISTS dba_teams CASCADE;
        DROP TABLE IF EXISTS control_persons CASCADE;
    """)
