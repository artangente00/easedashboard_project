"""039 — Loan audits: upload model fields

Revision ID: 039
Revises: 038
Create Date: 2026-03-02
"""
from alembic import op

revision = "039"
down_revision = "038"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("ALTER TABLE loan_audits ADD COLUMN IF NOT EXISTS auditor_name TEXT")
    op.execute("ALTER TABLE loan_audits ADD COLUMN IF NOT EXISTS mlo_name TEXT")
    op.execute("ALTER TABLE loan_audits ADD COLUMN IF NOT EXISTS mlo_person_id UUID REFERENCES mlo_persons(id) ON DELETE SET NULL")
    op.execute("ALTER TABLE loan_audits ADD COLUMN IF NOT EXISTS audit_compliance_date DATE")
    op.execute("ALTER TABLE loan_audits ADD COLUMN IF NOT EXISTS report_file_url TEXT")
    op.execute("ALTER TABLE loan_audits ADD COLUMN IF NOT EXISTS report_file_name TEXT")
    op.execute("ALTER TABLE loan_audits ADD COLUMN IF NOT EXISTS upload_date TIMESTAMPTZ DEFAULT now()")
    op.execute("ALTER TABLE loan_audits ADD COLUMN IF NOT EXISTS findings_summary TEXT")
    op.execute("CREATE INDEX IF NOT EXISTS idx_loan_audits_mlo_person ON loan_audits(mlo_person_id)")
    op.execute("CREATE INDEX IF NOT EXISTS idx_loan_audits_compliance_date ON loan_audits(audit_compliance_date)")


def downgrade() -> None:
    for col in ['auditor_name', 'mlo_name', 'mlo_person_id', 'audit_compliance_date',
                'report_file_url', 'report_file_name', 'upload_date', 'findings_summary']:
        op.execute(f"ALTER TABLE loan_audits DROP COLUMN IF EXISTS {col}")
