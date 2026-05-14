"""031 — Complaint Tracker: add compliance fields to consumer_complaints

Revision ID: 031
Revises: 030
Create Date: 2026-03-02
"""
from alembic import op
import sqlalchemy as sa

revision = "031"
down_revision = "030"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
        ALTER TABLE consumer_complaints
          ADD COLUMN IF NOT EXISTS borrower_address TEXT,
          ADD COLUMN IF NOT EXISTS response_sent_date TIMESTAMPTZ,
          ADD COLUMN IF NOT EXISTS timeliness_met BOOLEAN DEFAULT FALSE,
          ADD COLUMN IF NOT EXISTS timeliness_ack_met BOOLEAN DEFAULT FALSE,
          ADD COLUMN IF NOT EXISTS consumer_harm_indicator BOOLEAN DEFAULT FALSE,
          ADD COLUMN IF NOT EXISTS udaap_risk_flag BOOLEAN DEFAULT FALSE,
          ADD COLUMN IF NOT EXISTS fair_lending_flag BOOLEAN DEFAULT FALSE,
          ADD COLUMN IF NOT EXISTS escalated_to_regulator BOOLEAN DEFAULT FALSE,
          ADD COLUMN IF NOT EXISTS escalation_date TIMESTAMPTZ,
          ADD COLUMN IF NOT EXISTS repeat_issue_flag BOOLEAN DEFAULT FALSE,
          ADD COLUMN IF NOT EXISTS related_prior_complaint_id TEXT REFERENCES consumer_complaints(id) ON DELETE SET NULL,
          ADD COLUMN IF NOT EXISTS inherent_risk TEXT,
          ADD COLUMN IF NOT EXISTS impact_type TEXT,
          ADD COLUMN IF NOT EXISTS department TEXT,
          ADD COLUMN IF NOT EXISTS resolution_category TEXT,
          ADD COLUMN IF NOT EXISTS corrective_action_type TEXT,
          ADD COLUMN IF NOT EXISTS preventive_action_summary TEXT,
          ADD COLUMN IF NOT EXISTS evidence_location TEXT,
          ADD COLUMN IF NOT EXISTS validation_required BOOLEAN DEFAULT FALSE,
          ADD COLUMN IF NOT EXISTS validation_owner TEXT,
          ADD COLUMN IF NOT EXISTS validation_date TIMESTAMPTZ,
          ADD COLUMN IF NOT EXISTS board_reporting_period TEXT,
          ADD COLUMN IF NOT EXISTS board_visibility BOOLEAN DEFAULT FALSE,
          ADD COLUMN IF NOT EXISTS regulation_citation TEXT,
          ADD COLUMN IF NOT EXISTS master_tracker_item_id TEXT,
          ADD COLUMN IF NOT EXISTS deadline_type TEXT DEFAULT 'Direct',
          ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ
    """)

    op.execute("""
        CREATE INDEX IF NOT EXISTS idx_cc_udaap ON consumer_complaints(udaap_risk_flag);
        CREATE INDEX IF NOT EXISTS idx_cc_consumer_harm ON consumer_complaints(consumer_harm_indicator);
        CREATE INDEX IF NOT EXISTS idx_cc_inherent_risk ON consumer_complaints(inherent_risk);
        CREATE INDEX IF NOT EXISTS idx_cc_department ON consumer_complaints(department);
        CREATE INDEX IF NOT EXISTS idx_cc_board_period ON consumer_complaints(board_reporting_period);
        CREATE INDEX IF NOT EXISTS idx_cc_related ON consumer_complaints(related_prior_complaint_id);
        CREATE INDEX IF NOT EXISTS idx_cc_deadline_type ON consumer_complaints(deadline_type);
        CREATE INDEX IF NOT EXISTS idx_cc_deleted_at ON consumer_complaints(deleted_at);
    """)


def downgrade() -> None:
    cols = [
        "borrower_address", "response_sent_date", "timeliness_met", "timeliness_ack_met",
        "consumer_harm_indicator", "udaap_risk_flag", "fair_lending_flag",
        "escalated_to_regulator", "escalation_date", "repeat_issue_flag",
        "related_prior_complaint_id", "inherent_risk", "impact_type", "department",
        "resolution_category", "corrective_action_type", "preventive_action_summary",
        "evidence_location", "validation_required", "validation_owner", "validation_date",
        "board_reporting_period", "board_visibility", "regulation_citation",
        "master_tracker_item_id", "deadline_type", "deleted_at",
    ]
    for col in cols:
        op.execute(f"ALTER TABLE consumer_complaints DROP COLUMN IF EXISTS {col}")
