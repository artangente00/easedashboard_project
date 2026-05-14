"""Migration 008 — Module Tables (Phase 5 Core)

Adds the cross-cutting module tables that tie everything together:

  assessments          Unified assessment table (all 8 assessment types)
  assessment_findings  Checklist items / findings within an assessment
  corrective_actions   Cross-cutting remediation (QC, exam, regulatory)
  regulatory_actions   Enforcement actions — C&D, consent orders, MOU
  qc_plans             QC program config per client (above loan_audit_cycles)
  mlo_training_records Individual MLO CE records (separate from LMS tracking)
  client_vendors       Vendor management with proper RLS (replaces Pascal-case Vendor)

Also links existing tables to the Command Center:
  examinations        → obligation_id
  loan_audit_cycles   → qc_plan_id, obligation_id
  compliance_huddle_meetings → obligation_id, meeting_type (huddle | committee)

Revision ID: 008
Revises: 007
Create Date: 2026-02-28
"""
from alembic import op

revision = '008'
down_revision = '007'
branch_labels = None
depends_on = None


def upgrade() -> None:

    # ══════════════════════════════════════════════════════════════════
    # SECTION 1 — UNIFIED ASSESSMENT TABLE
    # ══════════════════════════════════════════════════════════════════

    # The 8 separate audit tables (bsa_audits, bond_audits, etc.) capture
    # granular workflow. This unified table provides the top-level view
    # that the Health Score, obligation engine, and Compliance Command Center
    # query. One row per assessment run per client.
    op.execute("""
        CREATE TABLE IF NOT EXISTS assessments (
            id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id           UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            assessment_type     TEXT NOT NULL,
                                -- BSA Risk Assessment | IT/Cybersecurity Assessment |
                                -- GLBA/IT Security Assessment | Bond Audit |
                                -- Training Audit | MLO Compensation Audit |
                                -- I9 Audit | Compliance Blueprint | Consumer Complaint Program Review |
                                -- Regulatory Action Response
            assessment_name     TEXT NOT NULL,
            status              TEXT NOT NULL DEFAULT 'Scheduled',
                                -- Scheduled | In Progress | Awaiting Client |
                                -- Findings Issued | Complete | Cancelled
            scheduled_date      DATE,
            start_date          DATE,
            completion_date     DATE,
            next_due_date       DATE,
            frequency           TEXT NOT NULL DEFAULT 'Annual',
                                -- Annual | Semi-Annual | Quarterly | One-Time
            assigned_analyst_id UUID,
            overall_result      TEXT,
                                -- Pass | Pass with Findings | Fail | N/A
            risk_rating         TEXT,
                                -- Low | Moderate | High | Critical
            finding_count       INTEGER NOT NULL DEFAULT 0,
            open_findings       INTEGER NOT NULL DEFAULT 0,
            obligation_id       UUID REFERENCES obligations(id) ON DELETE SET NULL,
            -- Polymorphic link to the specific audit table (legacy detail)
            detail_table        TEXT,
            detail_id           UUID,
            notes               TEXT,
            created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
            deleted_at          TIMESTAMPTZ
        );
        CREATE INDEX idx_assessments_client_id       ON assessments(client_id);
        CREATE INDEX idx_assessments_type            ON assessments(assessment_type);
        CREATE INDEX idx_assessments_status          ON assessments(status);
        CREATE INDEX idx_assessments_scheduled_date  ON assessments(scheduled_date);
        CREATE INDEX idx_assessments_obligation_id   ON assessments(obligation_id);
        COMMENT ON TABLE assessments IS
            'Unified top-level view for all 8 assessment types. '
            'The Health Score and obligation engine query this table. '
            'detail_table/detail_id links to the granular legacy audit tables.';
    """)

    # ── assessment_findings ───────────────────────────────────────────
    # Individual findings/items within an assessment. Cross-cutting with
    # corrective_actions — critical findings auto-create corrective actions.
    op.execute("""
        CREATE TABLE IF NOT EXISTS assessment_findings (
            id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            assessment_id   UUID NOT NULL REFERENCES assessments(id) ON DELETE CASCADE,
            client_id       UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            finding_code    TEXT,
            finding_text    TEXT NOT NULL,
            severity        TEXT NOT NULL DEFAULT 'Minor',
                            -- Critical | Major | Minor | Observation
            status          TEXT NOT NULL DEFAULT 'Open',
                            -- Open | In Remediation | Resolved | Waived
            due_date        DATE,
            resolved_date   DATE,
            corrective_action_id UUID,  -- set after corrective_action created
            notes           TEXT,
            created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE INDEX idx_assessment_findings_assessment_id ON assessment_findings(assessment_id);
        CREATE INDEX idx_assessment_findings_client_id     ON assessment_findings(client_id);
        CREATE INDEX idx_assessment_findings_status        ON assessment_findings(status);
    """)

    # ══════════════════════════════════════════════════════════════════
    # SECTION 2 — CORRECTIVE ACTIONS (cross-cutting)
    # ══════════════════════════════════════════════════════════════════

    # Required remediation items. Flows from three sources:
    #   1. QC Findings (Major) — auto-created at finding close
    #   2. Examination Findings — created during Response Due phase
    #   3. Regulatory Actions — enforcement-driven remediation
    # The Examination Readiness health score component tracks open CAs.
    op.execute("""
        CREATE TABLE IF NOT EXISTS corrective_actions (
            id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id           UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            -- Source (polymorphic — one of these will be set)
            source_type         TEXT NOT NULL,
                                -- QC Finding | Exam Finding | Regulatory Action |
                                -- Assessment Finding | Manual
            source_entity_id    UUID,
            title               TEXT NOT NULL,
            description         TEXT,
            priority            TEXT NOT NULL DEFAULT 'Medium',
                                -- Critical | High | Medium | Low
            status              TEXT NOT NULL DEFAULT 'Open',
                                -- Open | In Progress | Awaiting Evidence |
                                -- Submitted for Review | Verified | Closed | Waived
            assigned_to         UUID,
            due_date            DATE,
            completed_date      DATE,
            evidence_required   BOOLEAN NOT NULL DEFAULT true,
            evidence_doc_id     UUID,
            verified_by         UUID,
            verified_at         TIMESTAMPTZ,
            obligation_id       UUID REFERENCES obligations(id) ON DELETE SET NULL,
            notes               TEXT,
            created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
            deleted_at          TIMESTAMPTZ
        );
        CREATE INDEX idx_corrective_actions_client_id   ON corrective_actions(client_id);
        CREATE INDEX idx_corrective_actions_status      ON corrective_actions(status);
        CREATE INDEX idx_corrective_actions_due_date    ON corrective_actions(due_date);
        CREATE INDEX idx_corrective_actions_source_type ON corrective_actions(source_type);
        COMMENT ON TABLE corrective_actions IS
            'Cross-cutting remediation items. Sources: QC findings (Major), '
            'exam findings, regulatory actions, manual. '
            'Open CAs impact the Health Score exam_readiness component (5pct weight).';
    """)

    # ══════════════════════════════════════════════════════════════════
    # SECTION 3 — REGULATORY ACTIONS
    # ══════════════════════════════════════════════════════════════════

    # Enforcement actions issued by state or federal regulators.
    # C&D orders, consent orders, MOU, license conditions, fines.
    # Each regulatory action spawns corrective actions for each requirement.
    op.execute("""
        CREATE TABLE IF NOT EXISTS regulatory_actions (
            id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id           UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            action_type         TEXT NOT NULL,
                                -- Cease & Desist | Consent Order | MOU |
                                -- License Condition | Fine | Informal Agreement |
                                -- Examination Violation | Warning Letter
            issuing_agency      TEXT NOT NULL,
            state               CHAR(2),
            action_date         DATE NOT NULL,
            effective_date      DATE,
            resolution_date     DATE,
            status              TEXT NOT NULL DEFAULT 'Active',
                                -- Active | In Remediation | Resolved | Appealed
            description         TEXT NOT NULL,
            fine_amount         NUMERIC(12,2),
            fine_paid_date      DATE,
            public_record       BOOLEAN NOT NULL DEFAULT false,
            nmls_case_number    TEXT,
            response_due_date   DATE,
            corrective_actions_count INTEGER NOT NULL DEFAULT 0,
            open_ca_count       INTEGER NOT NULL DEFAULT 0,
            obligation_id       UUID REFERENCES obligations(id) ON DELETE SET NULL,
            notes               TEXT,
            created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
            deleted_at          TIMESTAMPTZ
        );
        CREATE INDEX idx_regulatory_actions_client_id ON regulatory_actions(client_id);
        CREATE INDEX idx_regulatory_actions_status    ON regulatory_actions(status);
        CREATE INDEX idx_regulatory_actions_state     ON regulatory_actions(state);
        COMMENT ON TABLE regulatory_actions IS
            'Regulatory enforcement actions. Each spawns corrective_actions records. '
            'Active regulatory actions are a P1 Health Score impact (open_issues 15pct).';
    """)

    # ══════════════════════════════════════════════════════════════════
    # SECTION 4 — QC PROGRAM
    # ══════════════════════════════════════════════════════════════════

    # QC Plan — the program config layer above loan_audit_cycles.
    # One per client. Defines sampling methodology, target rate, cycle cadence.
    # Scale+ tier clients require a formal written QC Plan.
    op.execute("""
        CREATE TABLE IF NOT EXISTS qc_plans (
            id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id               UUID NOT NULL UNIQUE REFERENCES clients(id) ON DELETE CASCADE,
            plan_status             TEXT NOT NULL DEFAULT 'Draft',
                                    -- Draft | Active | Under Review | Archived
            cycle_frequency         TEXT NOT NULL DEFAULT 'Quarterly',
                                    -- Monthly | Quarterly | Semi-Annual
            target_sample_rate      NUMERIC(5,2) NOT NULL DEFAULT 10.00,
                                    -- % of closed loans to review
            min_sample_size         INTEGER NOT NULL DEFAULT 10,
            loan_types_in_scope     TEXT[] NOT NULL DEFAULT '{}',
                                    -- Conventional | FHA | VA | USDA | Non-QM
            reviewer_name           TEXT,
            plan_effective_date     DATE,
            plan_expiration_date    DATE,
            last_updated_by         UUID,
            notes                   TEXT,
            created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE INDEX idx_qc_plans_client_id ON qc_plans(client_id);
        COMMENT ON TABLE qc_plans IS
            'QC program configuration per client. One per client. '
            'Scale+ tier clients require a formal written QC Plan. '
            'Drives qc_audit_cycles scheduling.';
    """)

    # ══════════════════════════════════════════════════════════════════
    # SECTION 5 — MLO TRAINING RECORDS
    # ══════════════════════════════════════════════════════════════════

    # Individual MLO CE records. The SAFE Act requires 8 hours CE annually.
    # Separate from LMS training (which tracks company-wide courses).
    # Critical Oct-Dec window when most CE deadlines fall.
    op.execute("""
        CREATE TABLE IF NOT EXISTS mlo_training_records (
            id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id           UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            mlo_id              TEXT NOT NULL,  -- soft ref to mlo or team_members
            mlo_name            TEXT NOT NULL,
            nmls_id             TEXT,
            training_year       INTEGER NOT NULL,
            ce_hours_required   NUMERIC(4,1) NOT NULL DEFAULT 8.0,
            ce_hours_completed  NUMERIC(4,1) NOT NULL DEFAULT 0.0,
            ce_deadline         DATE,
            ce_status           TEXT NOT NULL DEFAULT 'Not Started',
                                -- Not Started | In Progress | Complete | Deficient | Exempt
            provider            TEXT,
            completion_date     DATE,
            certificate_doc_id  UUID,
            obligation_id       UUID REFERENCES obligations(id) ON DELETE SET NULL,
            notes               TEXT,
            created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
            UNIQUE (client_id, mlo_id, training_year)
        );
        CREATE INDEX idx_mlo_training_client_id ON mlo_training_records(client_id);
        CREATE INDEX idx_mlo_training_year      ON mlo_training_records(training_year);
        CREATE INDEX idx_mlo_training_status    ON mlo_training_records(ce_status);
        COMMENT ON TABLE mlo_training_records IS
            'Per-MLO CE records. SAFE Act requires 8hrs/year. '
            'Critical window Oct-Dec — drives CE Follow-Up work queue. '
            'Deficient MLOs cannot originate until CE complete.';
    """)

    # ══════════════════════════════════════════════════════════════════
    # SECTION 6 — VENDOR MANAGEMENT (proper snake_case with RLS)
    # ══════════════════════════════════════════════════════════════════

    # Replaces the dead Pascal-case Vendor table from the Prisma era.
    # GLBA/FTC Safeguards Rule requires vendor due diligence programs.
    op.execute("""
        CREATE TABLE IF NOT EXISTS client_vendors (
            id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id           UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            vendor_name         TEXT NOT NULL,
            vendor_type         TEXT NOT NULL DEFAULT 'Technology',
                                -- Technology | Appraisal | Title | Legal |
                                -- Compliance | Marketing | HR | Other
            services_provided   TEXT,
            primary_contact     JSONB,
            contract_start_date DATE,
            contract_end_date   DATE,
            contract_value      NUMERIC(12,2),
            renewal_notice_days INTEGER NOT NULL DEFAULT 30,
            due_diligence_status TEXT NOT NULL DEFAULT 'Pending',
                                -- Complete | Pending | Overdue | Waived
            last_review_date    DATE,
            next_review_date    DATE,
            risk_rating         TEXT NOT NULL DEFAULT 'Low',
                                -- Critical | High | Moderate | Low
            is_critical_vendor  BOOLEAN NOT NULL DEFAULT false,
            status              TEXT NOT NULL DEFAULT 'Active',
                                -- Active | Inactive | Under Review | Terminated
            obligation_id       UUID REFERENCES obligations(id) ON DELETE SET NULL,
            notes               TEXT,
            created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
            deleted_at          TIMESTAMPTZ
        );
        CREATE INDEX idx_client_vendors_client_id     ON client_vendors(client_id);
        CREATE INDEX idx_client_vendors_status        ON client_vendors(status);
        CREATE INDEX idx_client_vendors_risk_rating   ON client_vendors(risk_rating);
        CREATE INDEX idx_client_vendors_next_review   ON client_vendors(next_review_date);
        COMMENT ON TABLE client_vendors IS
            'Vendor management with proper RLS. GLBA/FTC Safeguards requires '
            'vendor due diligence programs. Critical vendors get annual review obligations.';
    """)

    # ══════════════════════════════════════════════════════════════════
    # SECTION 7 — EXTEND EXISTING TABLES
    # ══════════════════════════════════════════════════════════════════

    # examinations → add obligation_id
    op.execute("""
        DO $$ BEGIN
            IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name='examinations')
            AND NOT EXISTS (SELECT 1 FROM information_schema.columns
                WHERE table_name='examinations' AND column_name='obligation_id')
            THEN
                ALTER TABLE examinations
                    ADD COLUMN obligation_id UUID REFERENCES obligations(id) ON DELETE SET NULL,
                    ADD COLUMN meeting_type  TEXT NOT NULL DEFAULT 'Examination';
                CREATE INDEX idx_examinations_obligation_id ON examinations(obligation_id);
            END IF;
        END $$;
    """)

    # loan_audit_cycles → add qc_plan_id + obligation_id
    op.execute("""
        DO $$ BEGIN
            IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name='loan_audit_cycles')
            AND NOT EXISTS (SELECT 1 FROM information_schema.columns
                WHERE table_name='loan_audit_cycles' AND column_name='qc_plan_id')
            THEN
                ALTER TABLE loan_audit_cycles
                    ADD COLUMN qc_plan_id    UUID REFERENCES qc_plans(id) ON DELETE SET NULL,
                    ADD COLUMN obligation_id UUID REFERENCES obligations(id) ON DELETE SET NULL;
                CREATE INDEX idx_lac_qc_plan_id    ON loan_audit_cycles(qc_plan_id);
                CREATE INDEX idx_lac_obligation_id ON loan_audit_cycles(obligation_id);
            END IF;
        END $$;
    """)

    # compliance_huddle_meetings → add obligation_id + differentiate huddle vs committee
    op.execute("""
        DO $$ BEGIN
            IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name='compliance_huddle_meetings')
            AND NOT EXISTS (SELECT 1 FROM information_schema.columns
                WHERE table_name='compliance_huddle_meetings' AND column_name='obligation_id')
            THEN
                ALTER TABLE compliance_huddle_meetings
                    ADD COLUMN obligation_id UUID REFERENCES obligations(id) ON DELETE SET NULL,
                    ADD COLUMN meeting_type  TEXT NOT NULL DEFAULT 'Huddle';
                                            -- Huddle | Committee
                CREATE INDEX idx_chm_obligation_id ON compliance_huddle_meetings(obligation_id);
            END IF;
        END $$;
    """)

    # ══════════════════════════════════════════════════════════════════
    # SECTION 8 — RLS POLICIES
    # ══════════════════════════════════════════════════════════════════

    for table in ['assessments', 'assessment_findings', 'corrective_actions',
                  'regulatory_actions', 'qc_plans', 'mlo_training_records',
                  'client_vendors']:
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


def downgrade() -> None:
    # Remove extensions to existing tables
    op.execute("""
        DO $$ BEGIN
            IF EXISTS (SELECT 1 FROM information_schema.columns
                WHERE table_name='examinations' AND column_name='obligation_id')
            THEN
                ALTER TABLE examinations DROP COLUMN IF EXISTS obligation_id,
                                         DROP COLUMN IF EXISTS meeting_type;
            END IF;
        END $$;
    """)

    # Drop RLS and tables
    for table in ['assessments', 'assessment_findings', 'corrective_actions',
                  'regulatory_actions', 'qc_plans', 'mlo_training_records',
                  'client_vendors']:
        op.execute(f"""
            DO $$ BEGIN
                IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name='{table}') THEN
                    DROP POLICY IF EXISTS tenant_isolation ON {table};
                END IF;
            END $$;
        """)

    op.execute("""
        DROP TABLE IF EXISTS client_vendors CASCADE;
        DROP TABLE IF EXISTS mlo_training_records CASCADE;
        DROP TABLE IF EXISTS qc_plans CASCADE;
        DROP TABLE IF EXISTS regulatory_actions CASCADE;
        DROP TABLE IF EXISTS corrective_actions CASCADE;
        DROP TABLE IF EXISTS assessment_findings CASCADE;
        DROP TABLE IF EXISTS assessments CASCADE;
    """)
