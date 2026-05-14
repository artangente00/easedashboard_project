"""022 — Seed NMLS pipeline reference data.

Seeds:
  - nmls_status_mapping       (15 known NMLS status → EASE status mappings)
  - license_item_type_config  (37 known License Item Types from real client data)

All inserts use ON CONFLICT DO NOTHING for idempotency.

Revision ID: 022
Revises: 021
Create Date: 2026-03-01
"""
from alembic import op
import sqlalchemy as sa

revision = '022'
down_revision = '021'
branch_labels = None
depends_on = None


def upgrade():
    conn = op.get_bind()

    # ══════════════════════════════════════════════════════════════════
    # SEED 1 — nmls_status_mapping (15 known statuses)
    # ══════════════════════════════════════════════════════════════════

    conn.execute(sa.text("""
        INSERT INTO nmls_status_mapping
            (id, nmls_status_raw, ease_status, triggers_obligation, obligation_trigger_type,
             priority, creates_alert, is_active_status, is_terminal_status)
        VALUES
            (gen_random_uuid(), 'Approved', 'active',
             TRUE, 'license_granted', 'P3', FALSE, TRUE, FALSE),

            (gen_random_uuid(), 'Approved-Active', 'active',
             TRUE, 'license_granted', 'P3', FALSE, TRUE, FALSE),

            (gen_random_uuid(), 'Approved-Inactive', 'inactive',
             FALSE, NULL, 'P3', FALSE, FALSE, FALSE),

            (gen_random_uuid(), 'Terminated - Expired', 'expired',
             TRUE, 'renewal_required', 'P2', TRUE, FALSE, FALSE),

            (gen_random_uuid(), 'Terminated - Failed to Renew', 'expired',
             TRUE, 'renewal_required', 'P2', TRUE, FALSE, FALSE),

            (gen_random_uuid(), 'Surrendered', 'surrendered',
             FALSE, NULL, 'P2', TRUE, FALSE, TRUE),

            (gen_random_uuid(), 'Revoked', 'revoked',
             FALSE, NULL, 'P1', TRUE, FALSE, TRUE),

            (gen_random_uuid(), 'Suspended', 'suspended',
             FALSE, NULL, 'P1', TRUE, FALSE, FALSE),

            (gen_random_uuid(), 'Pending', 'pending',
             FALSE, NULL, 'P3', FALSE, FALSE, FALSE),

            (gen_random_uuid(), 'Pending-Deficiency', 'pending_deficiency',
             TRUE, 'deficiency_response', 'P2', TRUE, FALSE, FALSE),

            (gen_random_uuid(), 'Withdrawn', 'withdrawn',
             FALSE, NULL, 'P3', FALSE, FALSE, TRUE),

            (gen_random_uuid(), 'Denied', 'denied',
             FALSE, NULL, 'P1', TRUE, FALSE, TRUE),

            (gen_random_uuid(), 'Inactive', 'inactive',
             FALSE, NULL, 'P3', FALSE, FALSE, FALSE),

            (gen_random_uuid(), 'Amended', 'active',
             FALSE, NULL, 'P3', FALSE, TRUE, FALSE),

            (gen_random_uuid(), 'Conditionally Approved', 'conditionally_approved',
             FALSE, NULL, 'P2', TRUE, FALSE, FALSE)

        ON CONFLICT (nmls_status_raw) DO NOTHING;
    """))

    # ══════════════════════════════════════════════════════════════════
    # SEED 2 — license_item_type_config (37 types)
    # ══════════════════════════════════════════════════════════════════

    conn.execute(sa.text("""
        INSERT INTO license_item_type_config
            (id, item_type, display_name, category, priority,
             auto_create_task, task_title_template, sla_days,
             requires_title_triage, creates_alert, is_active, is_auto_created)
        VALUES
            -- 1. CE Required
            (gen_random_uuid(),
             'Continuing Education Required', 'Continuing Education Required',
             'ce_required', 'P2', TRUE, 'Complete CE: {item_title}', 90,
             FALSE, FALSE, TRUE, FALSE),

            -- 2. Custom License Item
            (gen_random_uuid(),
             'Custom License Item', 'Custom License Item',
             'jurisdiction_requirement', 'P3', TRUE, NULL, 30,
             TRUE, FALSE, TRUE, FALSE),

            -- 3. Background Check
            (gen_random_uuid(),
             'Background Check', 'Background Check',
             'background_check', 'P2', TRUE, NULL, 14,
             FALSE, FALSE, TRUE, FALSE),

            -- 4. Credit Report
            (gen_random_uuid(),
             'Credit Report', 'Credit Report',
             'background_check', 'P2', TRUE, NULL, 14,
             FALSE, FALSE, TRUE, FALSE),

            -- 5. Net Worth/Surety Bond/Capital Requirement
            (gen_random_uuid(),
             'Net Worth/Surety Bond/Capital Requirement', 'Net Worth/Surety Bond/Capital Requirement',
             'financial', 'P2', TRUE, NULL, 30,
             FALSE, FALSE, TRUE, FALSE),

            -- 6. Registered Agent / Registered Office
            (gen_random_uuid(),
             'Registered Agent / Registered Office', 'Registered Agent / Registered Office',
             'jurisdiction_requirement', 'P2', TRUE, NULL, 30,
             FALSE, FALSE, TRUE, FALSE),

            -- 7. State Licensing Fee
            (gen_random_uuid(),
             'State Licensing Fee', 'State Licensing Fee',
             'financial', 'P2', TRUE, NULL, 14,
             FALSE, FALSE, TRUE, FALSE),

            -- 8. Application/Renewal Form
            (gen_random_uuid(),
             'Application/Renewal Form', 'Application/Renewal Form',
             'document_request', 'P2', TRUE, NULL, 14,
             FALSE, FALSE, TRUE, FALSE),

            -- 9. Identity Verification
            (gen_random_uuid(),
             'Identity Verification', 'Identity Verification',
             'document_request', 'P2', TRUE, NULL, 14,
             FALSE, FALSE, TRUE, FALSE),

            -- 10. Business Plan
            (gen_random_uuid(),
             'Business Plan', 'Business Plan',
             'document_request', 'P3', TRUE, NULL, 30,
             FALSE, FALSE, TRUE, FALSE),

            -- 11. Formation Documents
            (gen_random_uuid(),
             'Formation Documents', 'Formation Documents',
             'document_request', 'P2', TRUE, NULL, 21,
             FALSE, FALSE, TRUE, FALSE),

            -- 12. Financial Statements
            (gen_random_uuid(),
             'Financial Statements', 'Financial Statements',
             'financial', 'P2', TRUE, NULL, 30,
             FALSE, FALSE, TRUE, FALSE),

            -- 13. Qualifying Individual
            (gen_random_uuid(),
             'Qualifying Individual', 'Qualifying Individual',
             'jurisdiction_requirement', 'P1', TRUE, NULL, 14,
             FALSE, FALSE, TRUE, FALSE),

            -- 14. Employment Verification
            (gen_random_uuid(),
             'Employment Verification', 'Employment Verification',
             'document_request', 'P2', TRUE, NULL, 14,
             FALSE, FALSE, TRUE, FALSE),

            -- 15. Disclosure Questions
            (gen_random_uuid(),
             'Disclosure Questions', 'Disclosure Questions',
             'document_request', 'P2', TRUE, NULL, 14,
             FALSE, FALSE, TRUE, FALSE),

            -- 16. Trade Name Registration (DBA)
            (gen_random_uuid(),
             'Trade Name Registration (DBA)', 'Trade Name Registration (DBA)',
             'jurisdiction_requirement', 'P2', TRUE, NULL, 30,
             FALSE, FALSE, TRUE, FALSE),

            -- 17. Secretary of State Registration
            (gen_random_uuid(),
             'Secretary of State Registration', 'Secretary of State Registration',
             'jurisdiction_requirement', 'P2', TRUE, NULL, 30,
             FALSE, FALSE, TRUE, FALSE),

            -- 18. ACH Authorization
            (gen_random_uuid(),
             'ACH Authorization', 'ACH Authorization',
             'financial', 'P1', TRUE, NULL, 7,
             FALSE, FALSE, TRUE, FALSE),

            -- 19. Surety Bond
            (gen_random_uuid(),
             'Surety Bond', 'Surety Bond',
             'financial', 'P1', TRUE, NULL, 14,
             FALSE, FALSE, TRUE, FALSE),

            -- 20. Bank Account Information
            (gen_random_uuid(),
             'Bank Account Information', 'Bank Account Information',
             'financial', 'P2', TRUE, NULL, 14,
             FALSE, FALSE, TRUE, FALSE),

            -- 21. MU1 Filing
            (gen_random_uuid(),
             'MU1 Filing', 'MU1 Filing',
             'jurisdiction_requirement', 'P2', TRUE, NULL, 14,
             FALSE, FALSE, TRUE, FALSE),

            -- 22. MU2 Filing
            (gen_random_uuid(),
             'MU2 Filing', 'MU2 Filing',
             'jurisdiction_requirement', 'P2', TRUE, NULL, 14,
             FALSE, FALSE, TRUE, FALSE),

            -- 23. MU3 Filing
            (gen_random_uuid(),
             'MU3 Filing', 'MU3 Filing',
             'jurisdiction_requirement', 'P2', TRUE, NULL, 14,
             FALSE, FALSE, TRUE, FALSE),

            -- 24. MU4 Filing
            (gen_random_uuid(),
             'MU4 Filing', 'MU4 Filing',
             'jurisdiction_requirement', 'P2', TRUE, NULL, 14,
             FALSE, FALSE, TRUE, FALSE),

            -- 25. Amended MU1
            (gen_random_uuid(),
             'Amended MU1', 'Amended MU1',
             'jurisdiction_requirement', 'P2', TRUE, NULL, 14,
             FALSE, FALSE, TRUE, FALSE),

            -- 26. Amended MU2
            (gen_random_uuid(),
             'Amended MU2', 'Amended MU2',
             'jurisdiction_requirement', 'P2', TRUE, NULL, 14,
             FALSE, FALSE, TRUE, FALSE),

            -- 27. MCR Filing
            (gen_random_uuid(),
             'MCR Filing', 'MCR Filing',
             'jurisdiction_requirement', 'P2', TRUE, NULL, 30,
             FALSE, FALSE, TRUE, FALSE),

            -- 28. Annual Report
            (gen_random_uuid(),
             'Annual Report', 'Annual Report',
             'jurisdiction_requirement', 'P2', TRUE, NULL, 30,
             FALSE, FALSE, TRUE, FALSE),

            -- 29. Mortgage Call Report
            (gen_random_uuid(),
             'Mortgage Call Report', 'Mortgage Call Report',
             'jurisdiction_requirement', 'P2', TRUE, NULL, 30,
             FALSE, FALSE, TRUE, FALSE),

            -- 30. Examination Response
            (gen_random_uuid(),
             'Examination Response', 'Examination Response',
             'deficiency', 'P1', TRUE, 'Respond to Exam: {item_title}', 14,
             FALSE, FALSE, TRUE, FALSE),

            -- 31. Notice of Intent to Deny (creates_alert=TRUE)
            (gen_random_uuid(),
             'Notice of Intent to Deny', 'Notice of Intent to Deny',
             'deficiency', 'P1', TRUE, NULL, 7,
             FALSE, TRUE, TRUE, FALSE),

            -- 32. Deficiency Response
            (gen_random_uuid(),
             'Deficiency Response', 'Deficiency Response',
             'deficiency', 'P1', TRUE, NULL, 14,
             FALSE, FALSE, TRUE, FALSE),

            -- 33. Cease and Desist (creates_alert=TRUE)
            (gen_random_uuid(),
             'Cease and Desist', 'Cease and Desist',
             'deficiency', 'P1', TRUE, NULL, 3,
             FALSE, TRUE, TRUE, FALSE),

            -- 34. Consent Order (creates_alert=TRUE)
            (gen_random_uuid(),
             'Consent Order', 'Consent Order',
             'deficiency', 'P1', TRUE, NULL, 7,
             FALSE, TRUE, TRUE, FALSE),

            -- 35. Civil Money Penalty (creates_alert=TRUE)
            (gen_random_uuid(),
             'Civil Money Penalty', 'Civil Money Penalty',
             'deficiency', 'P1', TRUE, NULL, 7,
             FALSE, TRUE, TRUE, FALSE),

            -- 36. Voluntary Compliance Agreement
            (gen_random_uuid(),
             'Voluntary Compliance Agreement', 'Voluntary Compliance Agreement',
             'deficiency', 'P2', TRUE, NULL, 14,
             FALSE, FALSE, TRUE, FALSE),

            -- 37. Electronic Submission
            (gen_random_uuid(),
             'Electronic Submission', 'Electronic Submission',
             'jurisdiction_requirement', 'P3', TRUE, NULL, 30,
             FALSE, FALSE, TRUE, FALSE)

        ON CONFLICT (item_type) DO NOTHING;
    """))


def downgrade():
    conn = op.get_bind()

    conn.execute(sa.text("""
        DELETE FROM license_item_type_config
        WHERE item_type IN (
            'Continuing Education Required',
            'Custom License Item',
            'Background Check',
            'Credit Report',
            'Net Worth/Surety Bond/Capital Requirement',
            'Registered Agent / Registered Office',
            'State Licensing Fee',
            'Application/Renewal Form',
            'Identity Verification',
            'Business Plan',
            'Formation Documents',
            'Financial Statements',
            'Qualifying Individual',
            'Employment Verification',
            'Disclosure Questions',
            'Trade Name Registration (DBA)',
            'Secretary of State Registration',
            'ACH Authorization',
            'Surety Bond',
            'Bank Account Information',
            'MU1 Filing',
            'MU2 Filing',
            'MU3 Filing',
            'MU4 Filing',
            'Amended MU1',
            'Amended MU2',
            'MCR Filing',
            'Annual Report',
            'Mortgage Call Report',
            'Examination Response',
            'Notice of Intent to Deny',
            'Deficiency Response',
            'Cease and Desist',
            'Consent Order',
            'Civil Money Penalty',
            'Voluntary Compliance Agreement',
            'Electronic Submission'
        );
    """))

    conn.execute(sa.text("""
        DELETE FROM nmls_status_mapping
        WHERE nmls_status_raw IN (
            'Approved',
            'Approved-Active',
            'Approved-Inactive',
            'Terminated - Expired',
            'Terminated - Failed to Renew',
            'Surrendered',
            'Revoked',
            'Suspended',
            'Pending',
            'Pending-Deficiency',
            'Withdrawn',
            'Denied',
            'Inactive',
            'Amended',
            'Conditionally Approved'
        );
    """))
