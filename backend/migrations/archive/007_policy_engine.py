"""Migration 007 — Policy Engine (Phase 2: Fold in Policy Hound)

Brings the Policy Hound engine into the unified EASE database:

  policy_templates         Versioned .docx template files (was Policy Hound 'templates')
  policy_template_versions Immutable version records with placeholder/clause maps
  questionnaire_questions  Per-template intake questions (drives_placeholder, drives_clause_rule)
  questionnaire_responses  Per-client per-question answers — replaces JSONB blob
  company_policies         Generated policy document records (was Policy Hound 'revisions')
  policy_warning_rules     205 AI-evaluated compliance guardrails
  policy_warning_instances Per-generation warning results (new — needed for audit trail)
  cms_index                Policy library per client — the CMS module backbone

Also fixes RLS variable naming consistency:
  All policies now use BOTH app.current_client_id AND app.current_tenant_ids
  (The 006 policies used only current_client_id; other tables used current_tenant_ids)

Revision ID: 007
Revises: 006
Create Date: 2026-02-28
"""
from alembic import op

revision = '007'
down_revision = '006'
branch_labels = None
depends_on = None


def upgrade() -> None:

    # ══════════════════════════════════════════════════════════════════
    # SECTION 1 — POLICY TEMPLATE SYSTEM
    # ══════════════════════════════════════════════════════════════════

    # ── policy_templates ──────────────────────────────────────────────
    # Versioned policy templates. Pool = broker | correspondent_lender | both.
    # Each template maps to one or more generated policy documents.
    op.execute("""
        CREATE TABLE IF NOT EXISTS policy_templates (
            id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            template_name   TEXT NOT NULL,
            template_code   TEXT NOT NULL UNIQUE,
            pool            TEXT NOT NULL DEFAULT 'both',
                            -- broker | correspondent_lender | both
            description     TEXT,
            file_name_prefix TEXT NOT NULL,
            current_version INTEGER NOT NULL DEFAULT 1,
            status          TEXT NOT NULL DEFAULT 'draft',
                            -- active | draft | retired
            is_active       BOOLEAN NOT NULL DEFAULT true,
            created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE INDEX idx_policy_templates_status ON policy_templates(status);
        CREATE INDEX idx_policy_templates_pool   ON policy_templates(pool);
        COMMENT ON TABLE policy_templates IS
            'Policy Hound template registry. Each row = one policy type '
            '(e.g. BSA/AML, Fair Lending, QC). Versioned via policy_template_versions.';
    """)

    # ── policy_template_versions ──────────────────────────────────────
    # Immutable. Each upload creates a new version. Rendering uses
    # the active version for a template at generation time.
    # s3_path points to the .docx Jinja2 template file.
    # placeholder_map: {placeholder_name → question_code}
    # conditional_clauses: [{clause_id, condition_expression, content_if_true}]
    op.execute("""
        CREATE TABLE IF NOT EXISTS policy_template_versions (
            id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            template_id         UUID NOT NULL REFERENCES policy_templates(id) ON DELETE CASCADE,
            version_number      INTEGER NOT NULL,
            s3_path             TEXT NOT NULL,
            placeholder_map     JSONB NOT NULL DEFAULT '{}',
            conditional_clauses JSONB NOT NULL DEFAULT '[]',
            linked_questions    JSONB NOT NULL DEFAULT '[]',
            release_notes       TEXT,
            status              TEXT NOT NULL DEFAULT 'draft',
                                -- draft | active | retired
            uploaded_by         UUID,
            created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
            UNIQUE (template_id, version_number)
        );
        CREATE INDEX idx_ptv_template_id ON policy_template_versions(template_id);
        CREATE INDEX idx_ptv_status      ON policy_template_versions(status);
        COMMENT ON TABLE policy_template_versions IS
            'Immutable version records for each template. '
            's3_path = .docx Jinja2 template. Never delete — archive only.';
    """)

    # ── questionnaire_questions ───────────────────────────────────────
    # The intake questionnaire that drives policy generation.
    # drives_placeholder: which .docx {{variable}} this answer fills
    # drives_clause_rule: Jinja2 expression controlling conditional clauses
    # shared_question_ref: cross-template shared question code (SQ-001, etc.)
    op.execute("""
        CREATE TABLE IF NOT EXISTS questionnaire_questions (
            id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            question_text       TEXT NOT NULL,
            question_type       TEXT NOT NULL DEFAULT 'text',
                                -- text | single_select | multi_select | boolean | number | date
            options             JSONB,
            scope               TEXT NOT NULL DEFAULT 'template_specific',
                                -- shared | template_specific
            pool                TEXT NOT NULL DEFAULT 'both',
                                -- correspondent_lender | broker | both
            template_ids        JSONB,
            display_order       INTEGER NOT NULL DEFAULT 0,
            is_required         BOOLEAN NOT NULL DEFAULT false,
            help_text           TEXT,
            drives_placeholder  TEXT,
            drives_clause_rule  TEXT,
            shared_question_ref TEXT,
            is_active           BOOLEAN NOT NULL DEFAULT true,
            created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE INDEX idx_questionnaire_questions_scope  ON questionnaire_questions(scope);
        CREATE INDEX idx_questionnaire_questions_active ON questionnaire_questions(is_active);
        COMMENT ON TABLE questionnaire_questions IS
            'Questionnaire that drives policy generation. '
            'drives_placeholder maps answers to .docx template variables. '
            'drives_clause_rule controls conditional clause inclusion.';
    """)

    # ══════════════════════════════════════════════════════════════════
    # SECTION 2 — PER-CLIENT POLICY DATA
    # ══════════════════════════════════════════════════════════════════

    # ── questionnaire_responses ───────────────────────────────────────
    # Replaces the JSONB blob on client_profiles.questionnaire_responses.
    # One row per client per question. Queryable, historical, auditable.
    # revision_id links a response to the exact generation run that used it.
    op.execute("""
        CREATE TABLE IF NOT EXISTS questionnaire_responses (
            id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id       UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            question_id     UUID NOT NULL REFERENCES questionnaire_questions(id) ON DELETE CASCADE,
            answer          JSONB NOT NULL,
            answered_by     UUID,
            answered_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
            is_current      BOOLEAN NOT NULL DEFAULT true,
            created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
            UNIQUE (client_id, question_id)
        );
        CREATE INDEX idx_questionnaire_responses_client_id   ON questionnaire_responses(client_id);
        CREATE INDEX idx_questionnaire_responses_question_id ON questionnaire_responses(question_id);
        COMMENT ON TABLE questionnaire_responses IS
            'Per-client questionnaire answers. Replaces JSONB blob. '
            'Queryable: "which clients answered X this way?" '
            'Historical: is_current=false when superseded.';
    """)

    # ── company_policies ──────────────────────────────────────────────
    # A generated policy package for a client. Immutable snapshot record.
    # Was Policy Hound "revisions". Renamed for clarity in EASE context.
    # file_manifest: [{template_code, s3_path, version_number, file_name}]
    # warnings_raised: [{rule_name, severity, message, triggered, reasoning}]
    op.execute("""
        CREATE TABLE IF NOT EXISTS company_policies (
            id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id                   UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            revision_number             INTEGER NOT NULL,
            profile_snapshot            JSONB NOT NULL DEFAULT '{}',
            questionnaire_snapshot      JSONB NOT NULL DEFAULT '{}',
            warning_rules_snapshot      JSONB NOT NULL DEFAULT '[]',
            template_versions_used      JSONB NOT NULL DEFAULT '[]',
            file_manifest               JSONB NOT NULL DEFAULT '[]',
            warnings_raised             JSONB NOT NULL DEFAULT '[]',
            clause_decisions_snapshot   JSONB NOT NULL DEFAULT '[]',
            status                      TEXT NOT NULL DEFAULT 'pending',
                                        -- pending | generating | complete | failed | approved | archived
            triggered_by                UUID,
            approved_by                 UUID,
            approved_at                 TIMESTAMPTZ,
            next_review_date            DATE,
            notes                       TEXT,
            created_at                  TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at                  TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE INDEX idx_company_policies_client_id ON company_policies(client_id);
        CREATE INDEX idx_company_policies_status    ON company_policies(status);
        CREATE INDEX idx_company_policies_rev       ON company_policies(client_id, revision_number);
        COMMENT ON TABLE company_policies IS
            'Immutable policy generation records. Each row = one generation run. '
            'file_manifest has S3 paths to generated .docx files. '
            'warnings_raised is the Claude evaluation result snapshot.';
    """)

    # ── policy_warning_rules ──────────────────────────────────────────
    # 205 AI-evaluated compliance guardrails. Written in plain English.
    # Claude evaluates each active rule against client data at generation time.
    # CRITICAL: cache evaluation results in Redis keyed on
    #   (rule_id, questionnaire_hash) to avoid re-evaluating unchanged answers.
    op.execute("""
        CREATE TABLE IF NOT EXISTS policy_warning_rules (
            id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            rule_name             TEXT NOT NULL,
            plain_english_rule    TEXT NOT NULL,
            severity              TEXT NOT NULL DEFAULT 'warning',
                                  -- info | warning | critical
            applicable_templates  JSONB NOT NULL DEFAULT '[]',
            message               TEXT NOT NULL,
            is_active             BOOLEAN NOT NULL DEFAULT false,
            version               INTEGER NOT NULL DEFAULT 1,
            created_by            UUID,
            updated_by            UUID,
            created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE INDEX idx_warning_rules_active   ON policy_warning_rules(is_active);
        CREATE INDEX idx_warning_rules_severity ON policy_warning_rules(severity);
        COMMENT ON TABLE policy_warning_rules IS
            '205 freeform compliance guardrails evaluated by Claude at generation time. '
            'No deployment needed to add/edit rules — toggle is_active to enable. '
            'Cache evaluation results: (rule_id, questionnaire_hash) in Redis.';
    """)

    # ── policy_warning_instances ──────────────────────────────────────
    # Per-generation warning results. The audit trail for "why did this
    # policy get flagged?" Links warning rules to specific generation runs.
    op.execute("""
        CREATE TABLE IF NOT EXISTS policy_warning_instances (
            id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            company_policy_id   UUID NOT NULL REFERENCES company_policies(id) ON DELETE CASCADE,
            client_id           UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            rule_id             UUID REFERENCES policy_warning_rules(id) ON DELETE SET NULL,
            rule_name           TEXT NOT NULL,
            severity            TEXT NOT NULL,
            message             TEXT NOT NULL,
            triggered           BOOLEAN NOT NULL,
            reasoning           TEXT,
            confidence          NUMERIC(3,2),
            acknowledged_by     UUID,
            acknowledged_at     TIMESTAMPTZ,
            created_at          TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE INDEX idx_warning_instances_policy_id  ON policy_warning_instances(company_policy_id);
        CREATE INDEX idx_warning_instances_client_id  ON policy_warning_instances(client_id);
        CREATE INDEX idx_warning_instances_triggered  ON policy_warning_instances(triggered);
        COMMENT ON TABLE policy_warning_instances IS
            'Per-generation Claude evaluation results. '
            'Audit trail: "why was this policy flagged?" '
            'triggered=true means the rule condition was met and the warning fired.';
    """)

    # ── cms_index ─────────────────────────────────────────────────────
    # Per-client CMS (Compliance Management System) policy library.
    # One row per policy document in the client's active policy set.
    # Tracks review cycles, expiration, owner, and links to company_policies.
    op.execute("""
        CREATE TABLE IF NOT EXISTS cms_index (
            id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id           UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            policy_name         TEXT NOT NULL,
            template_code       TEXT,
            category            TEXT NOT NULL DEFAULT 'General',
                                -- BSA/AML | Fair Lending | QC | Privacy | HR | IT Security |
                                -- Complaint Management | Marketing | Vendor Management |
                                -- TRID/Disclosure | General
            status              TEXT NOT NULL DEFAULT 'Current',
                                -- Current | Due for Review | Overdue | Draft | Archived
            current_version     INTEGER NOT NULL DEFAULT 1,
            effective_date      DATE,
            next_review_date    DATE,
            review_frequency    TEXT NOT NULL DEFAULT 'Annual',
                                -- Annual | Semi-Annual | Quarterly | As-Needed
            policy_owner        TEXT,
            company_policy_id   UUID REFERENCES company_policies(id) ON DELETE SET NULL,
            s3_path             TEXT,
            notes               TEXT,
            created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
            deleted_at          TIMESTAMPTZ
        );
        CREATE INDEX idx_cms_index_client_id        ON cms_index(client_id);
        CREATE INDEX idx_cms_index_status           ON cms_index(status);
        CREATE INDEX idx_cms_index_next_review_date ON cms_index(next_review_date);
        COMMENT ON TABLE cms_index IS
            'Per-client policy library — the CMS module backbone. '
            'One row per active policy. Drives review cycle obligations and '
            'the compliance health score policy component.';
    """)

    # ══════════════════════════════════════════════════════════════════
    # SECTION 3 — RLS POLICIES
    # ══════════════════════════════════════════════════════════════════

    # Client-scoped tables — RLS using consistent variable names
    for table in ['questionnaire_responses', 'company_policies',
                  'policy_warning_instances', 'cms_index']:
        op.execute(f"""
            DO $$ BEGIN
                IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name='{table}') THEN
                    ALTER TABLE {table} ENABLE ROW LEVEL SECURITY;
                    ALTER TABLE {table} FORCE ROW LEVEL SECURITY;
                    DROP POLICY IF EXISTS tenant_isolation ON {table};
                    CREATE POLICY tenant_isolation ON {table}
                        USING (
                            current_setting('app.is_ease_team', true) = 'true'
                            OR client_id::text = ANY(
                                string_to_array(
                                    NULLIF(current_setting('app.current_tenant_ids', true), ''), ','
                                )
                            )
                            OR client_id::text = current_setting('app.current_client_id', true)
                        );
                END IF;
            END $$;
        """)

    # ── Fix 006 RLS policies to also accept current_tenant_ids ────────
    # Migration 006 only checked current_client_id. Normalize to accept both.
    for table in ['control_persons', 'dba_teams', 'dba_registration_records',
                  'licensing_programs', 'obligations', 'obligation_fulfillments',
                  'triage_items', 'health_score_snapshots']:
        op.execute(f"""
            DO $$ BEGIN
                IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name='{table}') THEN
                    DROP POLICY IF EXISTS tenant_isolation ON {table};
                    CREATE POLICY tenant_isolation ON {table}
                        USING (
                            current_setting('app.is_ease_team', true) = 'true'
                            OR client_id::text = ANY(
                                string_to_array(
                                    NULLIF(current_setting('app.current_tenant_ids', true), ''), ','
                                )
                            )
                            OR client_id::text = current_setting('app.current_client_id', true)
                        );
                END IF;
            END $$;
        """)

    # Reference tables — no RLS (platform-wide, no client_id)
    # policy_templates, policy_template_versions, questionnaire_questions,
    # policy_warning_rules are global reference data readable by all auth'd users


def downgrade() -> None:
    for table in ['questionnaire_responses', 'company_policies',
                  'policy_warning_instances', 'cms_index']:
        op.execute(f"""
            DO $$ BEGIN
                IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name='{table}') THEN
                    DROP POLICY IF EXISTS tenant_isolation ON {table};
                    ALTER TABLE {table} DISABLE ROW LEVEL SECURITY;
                END IF;
            END $$;
        """)

    op.execute("""
        DROP TABLE IF EXISTS cms_index CASCADE;
        DROP TABLE IF EXISTS policy_warning_instances CASCADE;
        DROP TABLE IF EXISTS policy_warning_rules CASCADE;
        DROP TABLE IF EXISTS company_policies CASCADE;
        DROP TABLE IF EXISTS questionnaire_responses CASCADE;
        DROP TABLE IF EXISTS questionnaire_questions CASCADE;
        DROP TABLE IF EXISTS policy_template_versions CASCADE;
        DROP TABLE IF EXISTS policy_templates CASCADE;
    """)
