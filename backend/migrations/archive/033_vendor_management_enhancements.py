"""033 — Vendor Management: enhanced fields + VendorIncident table

Revision ID: 033
Revises: 032
Create Date: 2026-03-02
"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import ARRAY, JSONB

revision = "033"
down_revision = "032"
branch_labels = None
depends_on = None


def upgrade() -> None:
    # ── Vendor profile additions ──────────────────────────────────────────────
    op.execute("""
        ALTER TABLE "Vendor"
          ADD COLUMN IF NOT EXISTS website TEXT,
          ADD COLUMN IF NOT EXISTS primary_contact_name TEXT,
          ADD COLUMN IF NOT EXISTS primary_contact_email TEXT,
          ADD COLUMN IF NOT EXISTS primary_contact_phone TEXT,
          ADD COLUMN IF NOT EXISTS address TEXT,
          ADD COLUMN IF NOT EXISTS ein_fein TEXT,
          ADD COLUMN IF NOT EXISTS business_type TEXT,
          ADD COLUMN IF NOT EXISTS data_types_shared TEXT[] DEFAULT '{}',
          ADD COLUMN IF NOT EXISTS sub_processors TEXT,
          ADD COLUMN IF NOT EXISTS regulatory_licenses TEXT,
          ADD COLUMN IF NOT EXISTS date_onboarded DATE,
          ADD COLUMN IF NOT EXISTS inherent_risk_score INTEGER CHECK (inherent_risk_score BETWEEN 1 AND 10),
          ADD COLUMN IF NOT EXISTS residual_risk_score INTEGER CHECK (residual_risk_score BETWEEN 1 AND 10),
          ADD COLUMN IF NOT EXISTS risk_score_rationale TEXT,
          ADD COLUMN IF NOT EXISTS annual_review_due_date DATE,
          ADD COLUMN IF NOT EXISTS annual_review_completed_date DATE,
          ADD COLUMN IF NOT EXISTS board_reported BOOLEAN DEFAULT FALSE,
          ADD COLUMN IF NOT EXISTS board_report_period TEXT,
          ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ
    """)

    # ── VendorContract additions ──────────────────────────────────────────────
    op.execute("""
        ALTER TABLE "VendorContract"
          ADD COLUMN IF NOT EXISTS contract_type TEXT DEFAULT 'MSA',
          ADD COLUMN IF NOT EXISTS compliance_provisions JSONB DEFAULT '{}',
          ADD COLUMN IF NOT EXISTS right_to_audit BOOLEAN DEFAULT FALSE,
          ADD COLUMN IF NOT EXISTS breach_notification_required BOOLEAN DEFAULT FALSE,
          ADD COLUMN IF NOT EXISTS governing_law_state TEXT,
          ADD COLUMN IF NOT EXISTS data_return_terms TEXT,
          ADD COLUMN IF NOT EXISTS termination_notice_days INTEGER
    """)

    # ── VendorDueDiligence additions ──────────────────────────────────────────
    op.execute("""
        ALTER TABLE "VendorDueDiligence"
          ADD COLUMN IF NOT EXISTS expiry_date DATE,
          ADD COLUMN IF NOT EXISTS requested_date DATE,
          ADD COLUMN IF NOT EXISTS reviewer TEXT
    """)

    # ── New: VendorIncident table ─────────────────────────────────────────────
    op.execute("""
        CREATE TABLE IF NOT EXISTS "VendorIncident" (
          id TEXT PRIMARY KEY,
          "vendorId" TEXT NOT NULL REFERENCES "Vendor"(id) ON DELETE CASCADE,
          date_reported TIMESTAMPTZ NOT NULL DEFAULT now(),
          incident_type TEXT NOT NULL,
          description TEXT NOT NULL,
          consumer_impact BOOLEAN DEFAULT FALSE,
          consumers_affected_count INTEGER,
          notified_regulators BOOLEAN DEFAULT FALSE,
          regulator_notified TEXT,
          notification_date TIMESTAMPTZ,
          resolution_date TIMESTAMPTZ,
          root_cause TEXT,
          corrective_action TEXT,
          status TEXT DEFAULT 'open',
          severity TEXT DEFAULT 'Medium',
          created_by_id TEXT,
          created_at TIMESTAMPTZ DEFAULT now(),
          updated_at TIMESTAMPTZ DEFAULT now()
        )
    """)

    # ── Indexes ───────────────────────────────────────────────────────────────
    op.execute("""
        CREATE INDEX IF NOT EXISTS idx_vendor_annual_review
            ON "Vendor"(annual_review_due_date)
    """)
    op.execute("""
        CREATE INDEX IF NOT EXISTS idx_vendor_deleted
            ON "Vendor"(deleted_at)
    """)
    op.execute("""
        CREATE INDEX IF NOT EXISTS idx_vendor_incident_vendor_id
            ON "VendorIncident"("vendorId")
    """)
    op.execute("""
        CREATE INDEX IF NOT EXISTS idx_vendor_incident_status
            ON "VendorIncident"(status)
    """)
    op.execute("""
        CREATE INDEX IF NOT EXISTS idx_vendor_dd_expiry
            ON "VendorDueDiligence"(expiry_date)
    """)


def downgrade() -> None:
    op.execute('DROP TABLE IF EXISTS "VendorIncident"')

    for col in [
        "website", "primary_contact_name", "primary_contact_email",
        "primary_contact_phone", "address", "ein_fein", "business_type",
        "data_types_shared", "sub_processors", "regulatory_licenses",
        "date_onboarded", "inherent_risk_score", "residual_risk_score",
        "risk_score_rationale", "annual_review_due_date",
        "annual_review_completed_date", "board_reported",
        "board_report_period", "deleted_at",
    ]:
        op.execute(f'ALTER TABLE "Vendor" DROP COLUMN IF EXISTS {col}')

    for col in [
        "contract_type", "compliance_provisions", "right_to_audit",
        "breach_notification_required", "governing_law_state",
        "data_return_terms", "termination_notice_days",
    ]:
        op.execute(f'ALTER TABLE "VendorContract" DROP COLUMN IF EXISTS {col}')

    for col in ["expiry_date", "requested_date", "reviewer"]:
        op.execute(f'ALTER TABLE "VendorDueDiligence" DROP COLUMN IF EXISTS {col}')
