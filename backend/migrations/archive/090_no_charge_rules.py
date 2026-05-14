"""090 — No-charge rules table with seed data

Defines the 14 no-charge / comp scenarios for the Elite RA billing engine.
Each rule specifies waiver type, limits, and approval requirements.

Revision ID: 090
Revises: 089
Create Date: 2026-03-21
"""
from alembic import op
from sqlalchemy import text

revision = '090'
down_revision = '089'
branch_labels = None
depends_on = None


def upgrade():
    # Drop zombie table from previous failed deploys — no real data exists
    # CASCADE handles any dependent indexes/constraints
    op.execute(text("""
        DROP TABLE IF EXISTS no_charge_rules CASCADE;
    """))

    op.execute(text("""
        CREATE TABLE no_charge_rules (
            id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            organization_id         UUID,
            billing_code            VARCHAR(30) NOT NULL,
            scenario_name           VARCHAR(100),
            description             TEXT,
            waiver_type             VARCHAR(20),
            max_amount              DECIMAL(10,2),
            frequency_limit         VARCHAR(50),
            approval_required       BOOLEAN DEFAULT FALSE,
            approver_role           VARCHAR(30),
            auto_apply_condition    TEXT,
            is_active               BOOLEAN DEFAULT TRUE,
            created_at              TIMESTAMPTZ DEFAULT NOW(),
            updated_at              TIMESTAMPTZ DEFAULT NOW(),

            CONSTRAINT uq_no_charge_rules_billing_code UNIQUE (organization_id, billing_code)
        );

        CREATE INDEX IF NOT EXISTS idx_no_charge_rules_tenant ON no_charge_rules (organization_id);
        CREATE INDEX IF NOT EXISTS idx_no_charge_rules_active ON no_charge_rules (is_active) WHERE is_active = TRUE;
    """))

    # Seed all 14 no-charge scenarios
    op.execute(text("""
        INSERT INTO no_charge_rules
            (billing_code, scenario_name, description, waiver_type, max_amount, frequency_limit, approval_required, approver_role, auto_apply_condition)
        VALUES
            ('COMP-ERROR',
             'Internal Error Correction',
             'Waive fees when EASE made a filing error that requires correction. Covers both state re-filing fee and service fee.',
             'both', NULL, NULL, FALSE, NULL,
             'Auto-apply when linked to an error ticket or QA flag'),

            ('COMP-REFERRAL',
             'Referral Credit',
             'One-time credit for clients who refer a new paying customer. Applied after referred client completes first paid order.',
             'credit', 100.00, '1x per referral', FALSE, NULL,
             'Auto-apply when referral code is validated and referred client has paid first invoice'),

            ('COMP-BUNDLE-COA',
             'Bundled Change of Agent',
             'Waive EASE service fee for Change of Agent when client is an active RA subscriber. State fee still applies.',
             'service_fee', NULL, NULL, FALSE, NULL,
             'Auto-apply when client has active registered_agent subscription'),

            ('COMP-BUNDLE-COGS',
             'Bundled Certificate of Good Standing',
             'Waive EASE service fee for COGS when ordered alongside an annual report or RA renewal. State fee still applies.',
             'service_fee', NULL, 'When bundled with AR or RA renewal', FALSE, NULL,
             'Auto-apply when COGS is in same order batch as annual_report or registered_agent renewal'),

            ('COMP-BUNDLE-AR',
             'Bundled Annual Report',
             'Reduced or waived EASE fee for annual report filings when client is an active RA subscriber.',
             'service_fee', NULL, NULL, FALSE, NULL,
             'Auto-apply when client has active registered_agent subscription and filing is annual_report'),

            ('STD-ZEROFEE',
             'Zero State Fee Filing',
             'No EASE service fee charged when the state itself charges $0 for the filing. Client pays nothing.',
             'both', NULL, NULL, FALSE, NULL,
             'Auto-apply when state_fee = 0 for the filing type in sos_filings'),

            ('COMP-GOODWILL',
             'Goodwill Gesture',
             'Discretionary credit for client retention, service recovery, or relationship building. Requires manager approval.',
             'credit', 150.00, '1x per client per year', TRUE, 'manager',
             NULL),

            ('COMP-PROMO',
             'Promotional Offer',
             'Time-limited promotional pricing or free filing offers for marketing campaigns.',
             'service_fee', NULL, 'Per campaign terms', TRUE, 'director',
             NULL),

            ('COMP-DISPUTE',
             'Billing Dispute Resolution',
             'Fee waiver or credit issued to resolve a billing dispute. Requires documentation of dispute.',
             'both', NULL, NULL, TRUE, 'manager',
             NULL),

            ('COMP-VOLUME',
             'Volume Discount Override',
             'Manual volume discount applied outside the standard tier structure. For negotiations with large clients.',
             'service_fee', NULL, NULL, TRUE, 'director',
             NULL),

            ('COMP-MIGRATION',
             'Migration Credit',
             'Credit or fee waiver for clients migrating from another RA provider. Covers first-year COA filing.',
             'service_fee', NULL, '1x at onboarding', FALSE, NULL,
             'Auto-apply for first change_of_agent order when client source is migration'),

            ('COMP-ONBOARD',
             'Onboarding Courtesy',
             'Complimentary first filing (e.g., COGS or annual report) as part of new client onboarding.',
             'service_fee', 100.00, '1x at onboarding', FALSE, NULL,
             'Auto-apply for first qualifying order within 90 days of client creation'),

            ('COMP-PILOT',
             'Pilot Program',
             'Free or reduced-cost service during a trial/pilot period for prospective enterprise clients.',
             'both', NULL, 'Per pilot agreement', TRUE, 'director',
             NULL),

            ('COMP-NONPROFIT',
             'Nonprofit Discount',
             'Reduced or waived service fees for registered 501(c)(3) nonprofit organizations.',
             'service_fee', NULL, NULL, FALSE, NULL,
             'Auto-apply when client entity_type is nonprofit and verified 501c3 status')
        ON CONFLICT DO NOTHING;
    """))


def downgrade():
    op.execute(text("DROP TABLE IF EXISTS no_charge_rules CASCADE"))
