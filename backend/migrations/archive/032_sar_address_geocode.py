"""032 — SAR Tracker: add suspect_address + geocode columns

Revision ID: 032
Revises: 031
Create Date: 2026-03-02
"""
from alembic import op

revision = "032"
down_revision = "031"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("""
        ALTER TABLE suspicious_activity_reports
          ADD COLUMN IF NOT EXISTS suspect_address TEXT,
          ADD COLUMN IF NOT EXISTS suspect_lat DOUBLE PRECISION,
          ADD COLUMN IF NOT EXISTS suspect_lng DOUBLE PRECISION
    """)
    op.execute("""
        CREATE INDEX IF NOT EXISTS idx_sar_geocoded
          ON suspicious_activity_reports(suspect_lat, suspect_lng)
          WHERE suspect_lat IS NOT NULL
    """)


def downgrade() -> None:
    op.execute("DROP INDEX IF EXISTS idx_sar_geocoded")
    op.execute("""
        ALTER TABLE suspicious_activity_reports
          DROP COLUMN IF EXISTS suspect_address,
          DROP COLUMN IF EXISTS suspect_lat,
          DROP COLUMN IF EXISTS suspect_lng
    """)
