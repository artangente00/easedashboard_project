"""030 — SAR Tracker: add 30 compliance fields to suspicious_activity_reports

Revision ID: 030
Revises: 029
Create Date: 2026-03-02
"""
from alembic import op
import sqlalchemy as sa  # noqa: F401

revision = "030"
down_revision = "029"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
        ALTER TABLE suspicious_activity_reports
          ADD COLUMN IF NOT EXISTS channel TEXT,
          ADD COLUMN IF NOT EXISTS detection_source TEXT,
          ADD COLUMN IF NOT EXISTS risk_rating TEXT,
          ADD COLUMN IF NOT EXISTS sar_category TEXT,
          ADD COLUMN IF NOT EXISTS red_flags TEXT[],
          ADD COLUMN IF NOT EXISTS investigator_id UUID REFERENCES public_users(id) ON DELETE SET NULL,
          ADD COLUMN IF NOT EXISTS investigation_status TEXT DEFAULT 'open',
          ADD COLUMN IF NOT EXISTS no_filing_rationale TEXT,
          ADD COLUMN IF NOT EXISTS co_review_date TIMESTAMPTZ,
          ADD COLUMN IF NOT EXISTS co_reviewer_id UUID REFERENCES public_users(id) ON DELETE SET NULL,
          ADD COLUMN IF NOT EXISTS second_level_review BOOLEAN DEFAULT FALSE,
          ADD COLUMN IF NOT EXISTS second_level_reviewer_id UUID REFERENCES public_users(id) ON DELETE SET NULL,
          ADD COLUMN IF NOT EXISTS second_level_review_date TIMESTAMPTZ,
          ADD COLUMN IF NOT EXISTS delay_justification TEXT,
          ADD COLUMN IF NOT EXISTS narrative_quality_check BOOLEAN DEFAULT FALSE,
          ADD COLUMN IF NOT EXISTS five_ws_confirmed BOOLEAN DEFAULT FALSE,
          ADD COLUMN IF NOT EXISTS confidentiality_acknowledged BOOLEAN DEFAULT FALSE,
          ADD COLUMN IF NOT EXISTS management_notified BOOLEAN DEFAULT FALSE,
          ADD COLUMN IF NOT EXISTS management_notified_date TIMESTAMPTZ,
          ADD COLUMN IF NOT EXISTS board_reporting_period TEXT,
          ADD COLUMN IF NOT EXISTS repeat_actor_flag BOOLEAN DEFAULT FALSE,
          ADD COLUMN IF NOT EXISTS is_continuing_activity BOOLEAN DEFAULT FALSE,
          ADD COLUMN IF NOT EXISTS parent_sar_id TEXT REFERENCES suspicious_activity_reports(id) ON DELETE SET NULL,
          ADD COLUMN IF NOT EXISTS continuing_activity_period_start DATE,
          ADD COLUMN IF NOT EXISTS continuing_activity_period_end DATE,
          ADD COLUMN IF NOT EXISTS fincen_bsa_id TEXT,
          ADD COLUMN IF NOT EXISTS three14a_tie_in BOOLEAN DEFAULT FALSE,
          ADD COLUMN IF NOT EXISTS three14a_reference TEXT,
          ADD COLUMN IF NOT EXISTS broker_lo_name TEXT,
          ADD COLUMN IF NOT EXISTS detection_date TIMESTAMPTZ
    """)

    # Indexes for common query patterns
    op.execute("""
        CREATE INDEX IF NOT EXISTS idx_sar_investigator
            ON suspicious_activity_reports(investigator_id);
        CREATE INDEX IF NOT EXISTS idx_sar_risk_rating
            ON suspicious_activity_reports(risk_rating);
        CREATE INDEX IF NOT EXISTS idx_sar_category
            ON suspicious_activity_reports(sar_category);
        CREATE INDEX IF NOT EXISTS idx_sar_investigation_status
            ON suspicious_activity_reports(investigation_status);
        CREATE INDEX IF NOT EXISTS idx_sar_parent
            ON suspicious_activity_reports(parent_sar_id);
        CREATE INDEX IF NOT EXISTS idx_sar_board_period
            ON suspicious_activity_reports(board_reporting_period);
    """)


def downgrade() -> None:
    # Drop indexes first
    op.execute("""
        DROP INDEX IF EXISTS idx_sar_investigator;
        DROP INDEX IF EXISTS idx_sar_risk_rating;
        DROP INDEX IF EXISTS idx_sar_category;
        DROP INDEX IF EXISTS idx_sar_investigation_status;
        DROP INDEX IF EXISTS idx_sar_parent;
        DROP INDEX IF EXISTS idx_sar_board_period;
    """)

    cols = [
        "channel", "detection_source", "risk_rating", "sar_category", "red_flags",
        "investigator_id", "investigation_status", "no_filing_rationale",
        "co_review_date", "co_reviewer_id", "second_level_review",
        "second_level_reviewer_id", "second_level_review_date", "delay_justification",
        "narrative_quality_check", "five_ws_confirmed", "confidentiality_acknowledged",
        "management_notified", "management_notified_date", "board_reporting_period",
        "repeat_actor_flag", "is_continuing_activity", "parent_sar_id",
        "continuing_activity_period_start", "continuing_activity_period_end",
        "fincen_bsa_id", "three14a_tie_in", "three14a_reference",
        "broker_lo_name", "detection_date",
    ]
    for col in cols:
        op.execute(
            f"ALTER TABLE suspicious_activity_reports DROP COLUMN IF EXISTS {col}"  # noqa: S608
        )
