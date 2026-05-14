"""Migration 009 — Platform Operations (Phase 6)

The business layer that makes EASE a managed service platform, not just
a compliance database. Tracks the client relationship itself.

  service_agreements       MSA tracking — tier, payment model, billing dates
  agreement_line_items     Per-service billing line items (prepaid, subscription, hourly)
  client_lifecycle_events  Onboarding → Active → At Risk → Churned CRM pipeline
  notification_preferences Per-client alert routing (email, SMS, in-app, Slack)
  proof_of_value_reports   Monthly value reporting — what did EASE do this month?
  billing_cycles           LO band tracking, overage calculation, invoice generation
  client_onboarding_steps  Structured onboarding checklist per client

Revision ID: 009
Revises: 008
Create Date: 2026-02-28
"""
from alembic import op

revision = '009'
down_revision = '008'
branch_labels = None
depends_on = None


def upgrade() -> None:

    # ══════════════════════════════════════════════════════════════════
    # SECTION 1 — SERVICE AGREEMENTS
    # ══════════════════════════════════════════════════════════════════

    # Tracks the MSA and active service arrangement per client.
    # One per client (current agreement). History tracked via
    # client_lifecycle_events when tier changes.
    op.execute("""
        CREATE TABLE IF NOT EXISTS service_agreements (
            id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id               UUID NOT NULL UNIQUE REFERENCES clients(id) ON DELETE CASCADE,
            -- Tier and billing
            tier                    TEXT NOT NULL DEFAULT 'Grow',
                                    -- Launch | Grow | Scale | Thrive | Enterprise | Enterprise Plus
            payment_model           TEXT NOT NULL DEFAULT 'Subscription',
                                    -- Subscription | Prepaid | Hourly | Hybrid
            monthly_base_fee        NUMERIC(10,2) NOT NULL DEFAULT 0,
            hourly_rate             NUMERIC(8,2),
            -- LO band pricing (per schema doc)
            lo_band                 TEXT,
                                    -- 1-9 | 10-25 | 26-50 | 51-100 | 101-250 | 251-500 | 501-750 | 751-1000
            lo_band_monthly_fee     NUMERIC(10,2),
            current_lo_count        INTEGER NOT NULL DEFAULT 0,
            -- Agreement dates
            agreement_start_date    DATE NOT NULL,
            initial_term_months     INTEGER NOT NULL DEFAULT 12,
            auto_renews             BOOLEAN NOT NULL DEFAULT true,
            renewal_notice_days     INTEGER NOT NULL DEFAULT 90,
            next_renewal_date       DATE,
            termination_date        DATE,
            -- Payment terms
            billing_day_of_month    INTEGER NOT NULL DEFAULT 1 CHECK (billing_day_of_month BETWEEN 1 AND 28),
            net_payment_days        INTEGER NOT NULL DEFAULT 30,
            late_fee_pct            NUMERIC(4,2) NOT NULL DEFAULT 1.5,
                                    -- 1.5% per month per MSA
            -- Quarterly tier review
            last_tier_review        DATE,
            next_tier_review        DATE,
            -- Status
            status                  TEXT NOT NULL DEFAULT 'Active',
                                    -- Draft | Active | Pending Renewal | Terminated | Suspended
            signed_by_client        TEXT,
            signed_date             DATE,
            contract_doc_id         UUID,
            notes                   TEXT,
            created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at              TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE INDEX idx_service_agreements_client_id ON service_agreements(client_id);
        CREATE INDEX idx_service_agreements_tier      ON service_agreements(tier);
        CREATE INDEX idx_service_agreements_status    ON service_agreements(status);
        COMMENT ON TABLE service_agreements IS
            'MSA and service arrangement per client. One active row per client. '
            'Tier controls module availability across the platform. '
            'Late payment: 1.5pct/month. 60 days unpaid = material breach.';
    """)

    # Per-service billing line items — tracks prepaid, subscription, and hourly
    op.execute("""
        CREATE TABLE IF NOT EXISTS agreement_line_items (
            id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            agreement_id        UUID NOT NULL REFERENCES service_agreements(id) ON DELETE CASCADE,
            client_id           UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            service_name        TEXT NOT NULL,
            service_code        TEXT,
            billing_type        TEXT NOT NULL DEFAULT 'Subscription',
                                -- Subscription | Prepaid | Hourly | Per-Filing
            unit_price          NUMERIC(10,2) NOT NULL DEFAULT 0,
            quantity            NUMERIC(8,2) NOT NULL DEFAULT 1,
            frequency           TEXT NOT NULL DEFAULT 'Monthly',
                                -- One-Time | Monthly | Quarterly | Annual | Per-Event
            is_active           BOOLEAN NOT NULL DEFAULT true,
            start_date          DATE,
            end_date            DATE,
            notes               TEXT,
            created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE INDEX idx_agreement_line_items_agreement_id ON agreement_line_items(agreement_id);
        CREATE INDEX idx_agreement_line_items_client_id   ON agreement_line_items(client_id);
    """)

    # ══════════════════════════════════════════════════════════════════
    # SECTION 2 — CLIENT LIFECYCLE (CRM PIPELINE)
    # ══════════════════════════════════════════════════════════════════

    # Immutable event log of lifecycle milestones.
    # State machine: Prospect → Onboarding → Active → At Risk → Churned
    # Each state change appends a row — full audit trail.
    op.execute("""
        CREATE TABLE IF NOT EXISTS client_lifecycle_events (
            id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id       UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            event_type      TEXT NOT NULL,
                            -- Stage Change | Tier Change | Contract Signed | Renewal |
                            -- At Risk Flag | Win-Back | Churn | Reactivation |
                            -- Onboarding Milestone | Satisfaction Check
            from_stage      TEXT,
            to_stage        TEXT,
            from_tier       TEXT,
            to_tier         TEXT,
            reason          TEXT,
            recorded_by     UUID,
            event_date      DATE NOT NULL DEFAULT CURRENT_DATE,
            notes           TEXT,
            created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE INDEX idx_lifecycle_events_client_id  ON client_lifecycle_events(client_id);
        CREATE INDEX idx_lifecycle_events_event_type ON client_lifecycle_events(event_type);
        CREATE INDEX idx_lifecycle_events_event_date ON client_lifecycle_events(event_date DESC);
        COMMENT ON TABLE client_lifecycle_events IS
            'Immutable CRM event log. Full audit trail of every stage and tier change. '
            'State machine: Prospect → Onboarding → Active → At Risk → Churned. '
            'Churned is terminal — use Reactivation event to restart.';
    """)

    # ── client_onboarding_steps ───────────────────────────────────────
    # Structured checklist for new client onboarding.
    # Auto-created by the cascade trigger engine when a client is added.
    op.execute("""
        CREATE TABLE IF NOT EXISTS client_onboarding_steps (
            id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id       UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            step_name       TEXT NOT NULL,
            step_category   TEXT NOT NULL DEFAULT 'Setup',
                            -- Setup | Licensing | Compliance | Billing | Training | Handoff
            description     TEXT,
            display_order   INTEGER NOT NULL DEFAULT 0,
            status          TEXT NOT NULL DEFAULT 'Pending',
                            -- Pending | In Progress | Complete | Blocked | Skipped
            assigned_to     UUID,
            due_date        DATE,
            completed_date  DATE,
            completed_by    UUID,
            is_required     BOOLEAN NOT NULL DEFAULT true,
            notes           TEXT,
            created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
        );
        CREATE INDEX idx_onboarding_steps_client_id ON client_onboarding_steps(client_id);
        CREATE INDEX idx_onboarding_steps_status    ON client_onboarding_steps(status);
        COMMENT ON TABLE client_onboarding_steps IS
            'Structured onboarding checklist per client. '
            'Auto-seeded with standard steps when client is created. '
            'Drives the Onboarding Queue work items.';
    """)

    # ══════════════════════════════════════════════════════════════════
    # SECTION 3 — NOTIFICATION PREFERENCES
    # ══════════════════════════════════════════════════════════════════

    # Per-client, per-alert-type routing configuration.
    # Compliance analysts configure how each client wants to receive alerts.
    op.execute("""
        CREATE TABLE IF NOT EXISTS notification_preferences (
            id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id           UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            alert_category      TEXT NOT NULL,
                                -- License Status | Deficiency | Renewal Deadline |
                                -- Health Score Drop | Exam Notice | SAR Deadline |
                                -- Complaint Deadline | CE Deadline | Task Due | Triage Item
            -- Channel routing
            email_enabled       BOOLEAN NOT NULL DEFAULT true,
            email_recipients    TEXT[] NOT NULL DEFAULT '{}',
            sms_enabled         BOOLEAN NOT NULL DEFAULT false,
            sms_recipients      TEXT[] NOT NULL DEFAULT '{}',
            in_app_enabled      BOOLEAN NOT NULL DEFAULT true,
            slack_enabled       BOOLEAN NOT NULL DEFAULT false,
            slack_webhook       TEXT,
            -- Threshold controls
            notify_critical     BOOLEAN NOT NULL DEFAULT true,
            notify_high         BOOLEAN NOT NULL DEFAULT true,
            notify_medium       BOOLEAN NOT NULL DEFAULT true,
            notify_low          BOOLEAN NOT NULL DEFAULT false,
            -- Timing
            advance_days        INTEGER NOT NULL DEFAULT 30,
            digest_mode         BOOLEAN NOT NULL DEFAULT false,
                                -- true = batch into daily digest; false = real-time
            digest_hour         INTEGER DEFAULT 8 CHECK (digest_hour BETWEEN 0 AND 23),
            created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
            UNIQUE (client_id, alert_category)
        );
        CREATE INDEX idx_notification_prefs_client_id ON notification_preferences(client_id);
        COMMENT ON TABLE notification_preferences IS
            'Per-client per-category alert routing. '
            'Compliance managers configure this during onboarding. '
            'Drives the alert delivery pipeline (SQS DELIVER stage).';
    """)

    # ══════════════════════════════════════════════════════════════════
    # SECTION 4 — PROOF OF VALUE REPORTS
    # ══════════════════════════════════════════════════════════════════

    # Monthly report proving EASE's value to the client.
    # "What did EASE do for you this month?" — tasks completed,
    # filings submitted, licenses obtained, issues resolved.
    # Auto-generated by the reporting job, reviewed by compliance manager,
    # then delivered to client contact.
    op.execute("""
        CREATE TABLE IF NOT EXISTS proof_of_value_reports (
            id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id               UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            report_period           TEXT NOT NULL,   -- e.g. "2026-02"
            period_start            DATE NOT NULL,
            period_end              DATE NOT NULL,
            status                  TEXT NOT NULL DEFAULT 'Draft',
                                    -- Draft | Under Review | Approved | Delivered | Archived
            -- Activity metrics (auto-computed)
            licenses_obtained       INTEGER NOT NULL DEFAULT 0,
            licenses_renewed        INTEGER NOT NULL DEFAULT 0,
            filings_submitted       INTEGER NOT NULL DEFAULT 0,
            tasks_completed         INTEGER NOT NULL DEFAULT 0,
            tickets_resolved        INTEGER NOT NULL DEFAULT 0,
            obligations_fulfilled   INTEGER NOT NULL DEFAULT 0,
            assessments_completed   INTEGER NOT NULL DEFAULT 0,
            deficiencies_resolved   INTEGER NOT NULL DEFAULT 0,
            -- Health score
            health_score_start      INTEGER,
            health_score_end        INTEGER,
            health_score_delta      INTEGER,
            -- Narrative
            executive_summary       TEXT,
            highlights              JSONB NOT NULL DEFAULT '[]',
            upcoming_deadlines      JSONB NOT NULL DEFAULT '[]',
            -- Delivery
            prepared_by             UUID,
            reviewed_by             UUID,
            delivered_at            TIMESTAMPTZ,
            delivered_to            TEXT[] NOT NULL DEFAULT '{}',
            s3_path                 TEXT,
            created_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at              TIMESTAMPTZ NOT NULL DEFAULT now(),
            UNIQUE (client_id, report_period)
        );
        CREATE INDEX idx_pov_reports_client_id     ON proof_of_value_reports(client_id);
        CREATE INDEX idx_pov_reports_period        ON proof_of_value_reports(report_period DESC);
        CREATE INDEX idx_pov_reports_status        ON proof_of_value_reports(status);
        COMMENT ON TABLE proof_of_value_reports IS
            'Monthly value reporting. Auto-generated, reviewed, delivered to client. '
            '"What did EASE do for you this month?" — critical for retention. '
            'health_score_delta shows improvement trend over the period.';
    """)

    # ══════════════════════════════════════════════════════════════════
    # SECTION 5 — BILLING CYCLES
    # ══════════════════════════════════════════════════════════════════

    # Monthly billing cycle records. Tracks LO count changes mid-cycle,
    # overage calculation, and invoice status.
    op.execute("""
        CREATE TABLE IF NOT EXISTS billing_cycles (
            id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id           UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            agreement_id        UUID NOT NULL REFERENCES service_agreements(id) ON DELETE CASCADE,
            cycle_period        TEXT NOT NULL,   -- e.g. "2026-02"
            period_start        DATE NOT NULL,
            period_end          DATE NOT NULL,
            -- Subscription fees
            base_fee            NUMERIC(10,2) NOT NULL DEFAULT 0,
            lo_band_fee         NUMERIC(10,2) NOT NULL DEFAULT 0,
            -- LO count tracking (for mid-cycle band changes)
            lo_count_start      INTEGER NOT NULL DEFAULT 0,
            lo_count_end        INTEGER NOT NULL DEFAULT 0,
            lo_count_peak       INTEGER NOT NULL DEFAULT 0,
            -- Hourly billing
            hourly_hours_logged NUMERIC(8,2) NOT NULL DEFAULT 0,
            hourly_amount       NUMERIC(10,2) NOT NULL DEFAULT 0,
            -- Prepaid services this cycle
            prepaid_amount      NUMERIC(10,2) NOT NULL DEFAULT 0,
            -- Totals
            subtotal            NUMERIC(10,2) NOT NULL DEFAULT 0,
            adjustments         NUMERIC(10,2) NOT NULL DEFAULT 0,
            total_due           NUMERIC(10,2) NOT NULL DEFAULT 0,
            -- Status
            status              TEXT NOT NULL DEFAULT 'Open',
                                -- Open | Invoiced | Paid | Overdue | Disputed | Written Off
            invoiced_at         TIMESTAMPTZ,
            due_date            DATE,
            paid_at             TIMESTAMPTZ,
            payment_method      TEXT,
            invoice_doc_id      UUID,
            notes               TEXT,
            created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
            UNIQUE (client_id, cycle_period)
        );
        CREATE INDEX idx_billing_cycles_client_id ON billing_cycles(client_id);
        CREATE INDEX idx_billing_cycles_status    ON billing_cycles(status);
        CREATE INDEX idx_billing_cycles_due_date  ON billing_cycles(due_date);
        COMMENT ON TABLE billing_cycles IS
            'Monthly billing records. LO band is evaluated at peak count per cycle. '
            '60 days unpaid = material breach per MSA — auto-flag in triage. '
            'Hourly work logged separately, billed monthly in arrears.';
    """)

    # ══════════════════════════════════════════════════════════════════
    # SECTION 6 — RLS POLICIES
    # ══════════════════════════════════════════════════════════════════

    # Financial and operational tables — EASE team only (no client portal access)
    ease_only_tables = ['service_agreements', 'agreement_line_items',
                        'billing_cycles', 'proof_of_value_reports']
    for table in ease_only_tables:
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

    # Client-accessible tables — standard RLS
    client_tables = ['client_lifecycle_events', 'client_onboarding_steps',
                     'notification_preferences']
    for table in client_tables:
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

    # ══════════════════════════════════════════════════════════════════
    # SECTION 7 — SEED STANDARD ONBOARDING STEPS TEMPLATE
    # ══════════════════════════════════════════════════════════════════
    # This is a reference table — the actual per-client steps are
    # created by the cascade engine when a client is onboarded.
    # Stored in JSONB on a config table so it's editable without migrations.
    op.execute("""
        CREATE TABLE IF NOT EXISTS onboarding_templates (
            id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            template_name   TEXT NOT NULL UNIQUE,
            steps           JSONB NOT NULL DEFAULT '[]',
            applies_to_tier TEXT[] NOT NULL DEFAULT '{}',
            is_default      BOOLEAN NOT NULL DEFAULT false,
            created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
        );

        -- Seed data in backend/seed_onboarding_template.py

    """)


def downgrade() -> None:
    for table in ['service_agreements', 'agreement_line_items', 'billing_cycles',
                  'proof_of_value_reports', 'client_lifecycle_events',
                  'client_onboarding_steps', 'notification_preferences',
                  'onboarding_templates']:
        op.execute(f"""
            DO $$ BEGIN
                IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name='{table}') THEN
                    DROP POLICY IF EXISTS tenant_isolation ON {table};
                    ALTER TABLE {table} DISABLE ROW LEVEL SECURITY;
                END IF;
            END $$;
        """)

    op.execute("""
        DROP TABLE IF EXISTS onboarding_templates CASCADE;
        DROP TABLE IF EXISTS billing_cycles CASCADE;
        DROP TABLE IF EXISTS proof_of_value_reports CASCADE;
        DROP TABLE IF EXISTS client_onboarding_steps CASCADE;
        DROP TABLE IF EXISTS client_lifecycle_events CASCADE;
        DROP TABLE IF EXISTS notification_preferences CASCADE;
        DROP TABLE IF EXISTS agreement_line_items CASCADE;
        DROP TABLE IF EXISTS service_agreements CASCADE;
    """)
