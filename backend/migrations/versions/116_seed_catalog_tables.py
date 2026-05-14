"""116 — Seed catalog tables (alacarte_pricing, tier_included_services, lo_band_pricing).

The onboarding wizard's catalog endpoint reads these tables on Plan-step
mount, and the SOS-to-UI activation mirror reads tier_included_services
to derive client_services rows. Archived migration 020 populated them,
but baseline.sql (the prod-snapshot squash) captures schema only — not
seed data — so a fresh deploy or DR rebuild ends up with empty catalog
tables and the wizard fails open with "Failed to load pricing catalog".

Idempotent: ON CONFLICT DO UPDATE / DO NOTHING. Safe to re-run.
Production already has these rows from the original 020 migration, so
this is a no-op there. Test DBs and any future fresh-built environment
get the data they need.

Revision ID: 116
Revises: 114
"""
from alembic import op


revision = "116"
down_revision = "114"
branch_labels = None
depends_on = None


def upgrade() -> None:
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

    op.execute("""
        INSERT INTO tier_included_services (tier, service_name) VALUES
            ('Launch', 'Company Licensing'),
            ('Launch', 'MCR / State Filings'),
            ('Launch', 'Loan Audits'),
            ('Launch', 'Compliance Trainings'),
            ('Launch', 'Policies & Procedures'),
            ('Launch', 'Compliance Huddle Biweekly'),
            ('Launch', 'LO Licensing'),
            ('Grow',   'Company Licensing'),
            ('Grow',   'MCR / State Filings'),
            ('Grow',   'Loan Audits'),
            ('Grow',   'Compliance Trainings'),
            ('Grow',   'Policies & Procedures'),
            ('Grow',   'Compliance Huddle Biweekly'),
            ('Grow',   'LO Licensing'),
            ('Grow',   'Exam Support'),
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


def downgrade() -> None:
    # Idempotent seed — downgrade leaves the rows in place rather than
    # blanket-deleting the whole catalog (which would also remove any
    # rows added manually since this migration ran).
    pass
