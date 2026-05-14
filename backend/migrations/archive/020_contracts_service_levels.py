"""020 contracts service levels — client_service_levels + pricing model

Revision ID: 020
Revises: 019
Create Date: 2026-03-01
"""
from alembic import op

revision = '020'
down_revision = '019'
branch_labels = None
depends_on = None


def upgrade():
    # ── 1. Extend clients table ──────────────────────────────────────────────
    op.execute("""
        ALTER TABLE clients
        ADD COLUMN IF NOT EXISTS auto_renew               BOOLEAN      DEFAULT TRUE,
        ADD COLUMN IF NOT EXISTS discount_expires         DATE,
        ADD COLUMN IF NOT EXISTS stripe_customer_id       VARCHAR(255),
        ADD COLUMN IF NOT EXISTS stripe_subscription_id   VARCHAR(255),
        ADD COLUMN IF NOT EXISTS billing_status           VARCHAR(50)  DEFAULT 'active',
        ADD COLUMN IF NOT EXISTS lo_band                  INTEGER,
        ADD COLUMN IF NOT EXISTS lo_band_fee              NUMERIC(8,2) DEFAULT 0,
        ADD COLUMN IF NOT EXISTS preferred_partner_credit NUMERIC(8,2) DEFAULT 0,
        ADD COLUMN IF NOT EXISTS is_legacy_contract       BOOLEAN      DEFAULT FALSE
    """)

    # ── 2. LO-band lookup table ──────────────────────────────────────────────
    op.execute("""
        CREATE TABLE IF NOT EXISTS lo_band_pricing (
            band        INTEGER PRIMARY KEY,
            label       VARCHAR(50) NOT NULL,
            lo_min      INTEGER NOT NULL,
            lo_max      INTEGER,
            monthly_fee NUMERIC(8,2) NOT NULL
        )
    """)

    op.execute("""
        INSERT INTO lo_band_pricing (band, label, lo_min, lo_max, monthly_fee) VALUES
            (1, '1–9 LOs',      1,    9,    10),
            (2, '10–24 LOs',    10,   24,    30),
            (3, '25–50 LOs',    25,   50,    70),
            (4, '51–200 LOs',   51,  200,   150),
            (5, '201–400 LOs',  201, 400,   500),
            (6, '401–750 LOs',  401, 750,   800),
            (7, '751–1000 LOs', 751, 1000, 1300)
        ON CONFLICT (band) DO NOTHING
    """)

    # ── 3. À La Carte pricing catalog ───────────────────────────────────────
    op.execute("""
        CREATE TABLE IF NOT EXISTS alacarte_pricing (
            id                 UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
            service_name       VARCHAR(100) NOT NULL,
            service_category   VARCHAR(50),
            billing_frequency  VARCHAR(20)  NOT NULL DEFAULT 'monthly',
            price_launch_grow  NUMERIC(10,2),
            price_scale        NUMERIC(10,2),
            price_thrive_ent   NUMERIC(10,2),
            price_flat         NUMERIC(10,2),
            notes              TEXT,
            UNIQUE (service_name)
        )
    """)

    op.execute("""
        INSERT INTO alacarte_pricing
            (service_name, service_category, billing_frequency,
             price_launch_grow, price_scale, price_thrive_ent, price_flat)
        VALUES
            ('BSA/AML & OFAC Audit',       'Audits',        'annual',    1500, 2500, 4000, NULL),
            ('IT/GLBA Audit',              'Audits',        'annual',    1000, 1600, 2500, NULL),
            ('Bond Audit',                 'Audits',        'annual',     500, 1000, 1500, NULL),
            ('LO Social Media',            'Compliance',    'monthly',    200,  350,  500, NULL),
            ('Marketing Review',           'Compliance',    'one_time',   400,  400,  400, 400),
            ('Loan File Audit Bundle',     'Audits',        'one_time',   550,  550,  550, 550),
            ('Fndl. Compliance Assessment','Assessments',   'one_time',  2500, 4000, 6500, NULL),
            ('Policies & Procedures',      'Compliance',    'one_time',  1500, 2500, 4000, NULL),
            ('Compliance Trainings',       'Training',      'one_time',   350,  400,  450, NULL),
            ('Complaint Management',       'Compliance',    'monthly',    200,  320,  515, NULL),
            ('Compliance Huddle',          'Compliance',    'monthly',    175,  275,  300, NULL),
            ('Compliance Huddle Biweekly', 'Compliance',    'monthly',    300,  425,  550, NULL),
            ('Exam Support',               'Compliance',    'monthly',    250,  400,  650, NULL),
            ('New Company Licensing',      'Licensing',     'per_unit',   750,  700,  650, NULL),
            ('MCR / State Filings',        'Licensing',     'per_unit',   175,  175,  175, 175)
        ON CONFLICT (service_name) DO UPDATE
            SET billing_frequency  = EXCLUDED.billing_frequency,
                price_launch_grow  = EXCLUDED.price_launch_grow,
                price_scale        = EXCLUDED.price_scale,
                price_thrive_ent   = EXCLUDED.price_thrive_ent,
                price_flat         = EXCLUDED.price_flat
    """)

    # ── 4. Tier inclusion mapping ────────────────────────────────────────────
    # Records which services are INCLUDED (no extra charge) in each tier.
    op.execute("""
        CREATE TABLE IF NOT EXISTS tier_included_services (
            tier         VARCHAR(50)  NOT NULL,
            service_name VARCHAR(100) NOT NULL,
            PRIMARY KEY (tier, service_name)
        )
    """)

    op.execute("""
        INSERT INTO tier_included_services (tier, service_name) VALUES
            -- Launch
            ('Launch', 'Company Licensing'),
            ('Launch', 'MCR / State Filings'),
            ('Launch', 'Loan Audits'),
            ('Launch', 'Compliance Trainings'),
            ('Launch', 'Policies & Procedures'),
            ('Launch', 'Compliance Huddle Biweekly'),
            ('Launch', 'LO Licensing'),
            -- Grow
            ('Grow',   'Company Licensing'),
            ('Grow',   'MCR / State Filings'),
            ('Grow',   'Loan Audits'),
            ('Grow',   'Compliance Trainings'),
            ('Grow',   'Policies & Procedures'),
            ('Grow',   'Compliance Huddle Biweekly'),
            ('Grow',   'LO Licensing'),
            ('Grow',   'Exam Support'),
            -- Scale
            ('Scale',  'Company Licensing'),
            ('Scale',  'MCR / State Filings'),
            ('Scale',  'Loan Audits'),
            ('Scale',  'Compliance Trainings'),
            ('Scale',  'Policies & Procedures'),
            ('Scale',  'Compliance Huddle Biweekly'),
            ('Scale',  'LO Licensing'),
            ('Scale',  'Exam Support'),
            ('Scale',  'Reporting'),
            ('Scale',  'LO Social Media'),
            ('Scale',  'Pipeline Management'),
            -- Thrive
            ('Thrive', 'Company Licensing'),
            ('Thrive', 'MCR / State Filings'),
            ('Thrive', 'Loan Audits'),
            ('Thrive', 'Compliance Trainings'),
            ('Thrive', 'Policies & Procedures'),
            ('Thrive', 'Compliance Huddle Biweekly'),
            ('Thrive', 'LO Licensing'),
            ('Thrive', 'Exam Support'),
            ('Thrive', 'Reporting'),
            ('Thrive', 'LO Social Media'),
            ('Thrive', 'Pipeline Management'),
            ('Thrive', 'BSA/AML & OFAC Audit'),
            ('Thrive', 'Complaint Management'),
            ('Thrive', 'IT/GLBA Audit'),
            ('Thrive', 'Bond Audit'),
            -- Enterprise (same as Thrive +)
            ('Enterprise', 'Company Licensing'),
            ('Enterprise', 'MCR / State Filings'),
            ('Enterprise', 'Loan Audits'),
            ('Enterprise', 'Compliance Trainings'),
            ('Enterprise', 'Policies & Procedures'),
            ('Enterprise', 'Compliance Huddle Biweekly'),
            ('Enterprise', 'LO Licensing'),
            ('Enterprise', 'Exam Support'),
            ('Enterprise', 'Reporting'),
            ('Enterprise', 'LO Social Media'),
            ('Enterprise', 'Pipeline Management'),
            ('Enterprise', 'BSA/AML & OFAC Audit'),
            ('Enterprise', 'Complaint Management'),
            ('Enterprise', 'IT/GLBA Audit'),
            ('Enterprise', 'Bond Audit'),
            -- Enterprise Plus
            ('Enterprise Plus', 'Company Licensing'),
            ('Enterprise Plus', 'MCR / State Filings'),
            ('Enterprise Plus', 'Loan Audits'),
            ('Enterprise Plus', 'Compliance Trainings'),
            ('Enterprise Plus', 'Policies & Procedures'),
            ('Enterprise Plus', 'Compliance Huddle Biweekly'),
            ('Enterprise Plus', 'LO Licensing'),
            ('Enterprise Plus', 'Exam Support'),
            ('Enterprise Plus', 'Reporting'),
            ('Enterprise Plus', 'LO Social Media'),
            ('Enterprise Plus', 'Pipeline Management'),
            ('Enterprise Plus', 'BSA/AML & OFAC Audit'),
            ('Enterprise Plus', 'Complaint Management'),
            ('Enterprise Plus', 'IT/GLBA Audit'),
            ('Enterprise Plus', 'Bond Audit'),
            ('Enterprise Plus', 'SAR Tracker')
        ON CONFLICT (tier, service_name) DO NOTHING
    """)

    # ── 5. client_service_levels table ──────────────────────────────────────
    op.execute("""
        CREATE TABLE IF NOT EXISTS client_service_levels (
            id                  UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id           UUID         NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            service_name        VARCHAR(100) NOT NULL,
            service_category    VARCHAR(50),
            is_contracted       BOOLEAN      NOT NULL DEFAULT FALSE,
            is_performing       BOOLEAN      NOT NULL DEFAULT FALSE,
            contracted_date     DATE,
            billing_frequency   VARCHAR(20)  DEFAULT 'monthly',
            pricing_tier_group  VARCHAR(20),
            unit_price          NUMERIC(10,2) DEFAULT 0,
            quantity            INTEGER       DEFAULT 1,
            line_total          NUMERIC(10,2) GENERATED ALWAYS AS (unit_price * quantity) STORED,
            notes               TEXT,
            created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
            updated_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
            UNIQUE (client_id, service_name)
        )
    """)

    op.execute("""
        CREATE INDEX IF NOT EXISTS idx_client_service_levels_client_id
            ON client_service_levels(client_id)
    """)

    op.execute("ALTER TABLE client_service_levels ENABLE ROW LEVEL SECURITY")

    op.execute("""
        DO $$
        BEGIN
            IF NOT EXISTS (
                SELECT 1 FROM pg_policies
                WHERE tablename = 'client_service_levels'
                  AND policyname = 'csl_tenant_isolation'
            ) THEN
                CREATE POLICY csl_tenant_isolation
                    ON client_service_levels
                    USING (
                        client_id IN (
                            SELECT id FROM clients WHERE deleted_at IS NULL
                        )
                    );
            END IF;
        END$$
    """)

    # ── 6. Seed 22 services for every existing active client ─────────────────
    op.execute("""
        INSERT INTO client_service_levels
            (id, client_id, service_name, service_category,
             is_contracted, is_performing, billing_frequency,
             pricing_tier_group, unit_price, quantity)
        SELECT
            gen_random_uuid(),
            c.id,
            sv.service_name,
            sv.service_category,
            FALSE,
            FALSE,
            COALESCE(ap.billing_frequency, 'monthly'),
            CASE
                WHEN c.service_tier IN ('Launch', 'Grow') THEN 'launch_grow'
                WHEN c.service_tier = 'Scale'             THEN 'scale'
                ELSE                                           'thrive_enterprise'
            END,
            0,
            1
        FROM clients c
        CROSS JOIN (VALUES
            ('Compliance Huddle',          'Compliance'),
            ('Policies & Procedures',      'Compliance'),
            ('Exam Support',               'Compliance'),
            ('Compliance Trainings',       'Training'),
            ('Reporting',                  'Compliance'),
            ('Company Licensing',          'Licensing'),
            ('LO Licensing',               'Licensing'),
            ('Loan Audits',                'Audits'),
            ('Marketing Review',           'Compliance'),
            ('LO Social Media',            'Compliance'),
            ('Pipeline Management',        'Operations'),
            ('BSA/AML & OFAC Audit',       'Audits'),
            ('IT/GLBA Audit',              'Audits'),
            ('Bond Audit',                 'Audits'),
            ('Fndl. Compliance Assessment','Assessments'),
            ('Complaint Management',       'Compliance'),
            ('Elite Registered Agent',     'Operations'),
            ('New Company Licensing',      'Licensing'),
            ('MCR / State Filings',        'Licensing'),
            ('Loan File Audit Bundle',     'Audits'),
            ('Compliance Huddle Biweekly', 'Compliance'),
            ('SAR Tracker',                'Compliance')
        ) AS sv(service_name, service_category)
        LEFT JOIN alacarte_pricing ap ON ap.service_name = sv.service_name
        WHERE c.deleted_at IS NULL
        ON CONFLICT (client_id, service_name) DO NOTHING
    """)

    # ── 7. Auto-seed trigger for new clients ─────────────────────────────────
    op.execute("""
        CREATE OR REPLACE FUNCTION seed_client_service_levels()
        RETURNS TRIGGER AS $$
        BEGIN
            INSERT INTO client_service_levels
                (id, client_id, service_name, service_category,
                 is_contracted, is_performing, billing_frequency, unit_price, quantity)
            SELECT
                gen_random_uuid(),
                NEW.id,
                sv.service_name,
                sv.service_category,
                FALSE, FALSE,
                COALESCE(ap.billing_frequency, 'monthly'),
                0, 1
            FROM (VALUES
                ('Compliance Huddle',          'Compliance'),
                ('Policies & Procedures',      'Compliance'),
                ('Exam Support',               'Compliance'),
                ('Compliance Trainings',       'Training'),
                ('Reporting',                  'Compliance'),
                ('Company Licensing',          'Licensing'),
                ('LO Licensing',               'Licensing'),
                ('Loan Audits',                'Audits'),
                ('Marketing Review',           'Compliance'),
                ('LO Social Media',            'Compliance'),
                ('Pipeline Management',        'Operations'),
                ('BSA/AML & OFAC Audit',       'Audits'),
                ('IT/GLBA Audit',              'Audits'),
                ('Bond Audit',                 'Audits'),
                ('Fndl. Compliance Assessment','Assessments'),
                ('Complaint Management',       'Compliance'),
                ('Elite Registered Agent',     'Operations'),
                ('New Company Licensing',      'Licensing'),
                ('MCR / State Filings',        'Licensing'),
                ('Loan File Audit Bundle',     'Audits'),
                ('Compliance Huddle Biweekly', 'Compliance'),
                ('SAR Tracker',                'Compliance')
            ) AS sv(service_name, service_category)
            LEFT JOIN alacarte_pricing ap ON ap.service_name = sv.service_name
            ON CONFLICT (client_id, service_name) DO NOTHING;
            RETURN NEW;
        END;
        $$ LANGUAGE plpgsql;
    """)

    op.execute("""
        DROP TRIGGER IF EXISTS auto_seed_client_service_levels ON clients;
        CREATE TRIGGER auto_seed_client_service_levels
        AFTER INSERT ON clients
        FOR EACH ROW EXECUTE FUNCTION seed_client_service_levels();
    """)


def downgrade():
    op.execute("DROP TRIGGER IF EXISTS auto_seed_client_service_levels ON clients")
    op.execute("DROP FUNCTION IF EXISTS seed_client_service_levels()")
    op.execute("DROP TABLE IF EXISTS client_service_levels CASCADE")
    op.execute("DROP TABLE IF EXISTS tier_included_services CASCADE")
    op.execute("DROP TABLE IF EXISTS alacarte_pricing CASCADE")
    op.execute("DROP TABLE IF EXISTS lo_band_pricing CASCADE")
    op.execute("""
        ALTER TABLE clients
        DROP COLUMN IF EXISTS auto_renew,
        DROP COLUMN IF EXISTS discount_expires,
        DROP COLUMN IF EXISTS stripe_customer_id,
        DROP COLUMN IF EXISTS stripe_subscription_id,
        DROP COLUMN IF EXISTS billing_status,
        DROP COLUMN IF EXISTS lo_band,
        DROP COLUMN IF EXISTS lo_band_fee,
        DROP COLUMN IF EXISTS preferred_partner_credit,
        DROP COLUMN IF EXISTS is_legacy_contract
    """)
