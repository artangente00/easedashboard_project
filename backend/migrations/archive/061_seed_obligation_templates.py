"""061 — Seed 1,508 obligation templates from Combined_NMLS_Database.xlsx.

Populates obligation_templates with per-state, per-license-type requirements
across 5 workflows (New Application, Renewal, Ongoing Maintenance,
MLO New Application, MLO Renewal) for all 51 states.

Data is loaded from migrations/data/obligation_templates.json.

Revision ID: 061
Revises: 060
Create Date: 2026-03-04
"""
import json
import os

from alembic import op
from sqlalchemy import text

revision = '061'
down_revision = '060'
branch_labels = None
depends_on = None


def upgrade():
    conn = op.get_bind()

    # Bypass RLS for seed operations
    conn.execute(text("SET app.is_ease_team = 'true'"))

    # Load template data from JSON
    data_path = os.path.join(
        os.path.dirname(__file__), '..', 'data', 'obligation_templates.json'
    )
    with open(data_path) as f:
        templates = json.load(f)

    # Upsert in batches
    upserted = 0
    for t in templates:
        conn.execute(text("""
            INSERT INTO obligation_templates (
                state, license_type, workflow, obligation_name, obligation_type,
                description, trigger_type, frequency,
                due_month, due_day, days_before_due_reminder,
                responsible_party, filing_fee, agency_url,
                required_documents, filing_method, priority, depends_on,
                notes, active
            ) VALUES (
                :state, :license_type, :workflow, :obligation_name, :obligation_type,
                :description, :trigger_type, :frequency,
                :due_month, :due_day, :days_before_due_reminder,
                'EASE Team', :filing_fee, :agency_url,
                :required_documents, :filing_method, :priority, :depends_on,
                :notes, true
            )
            ON CONFLICT (state, license_type, workflow, obligation_name)
            DO UPDATE SET
                obligation_type = EXCLUDED.obligation_type,
                description = EXCLUDED.description,
                trigger_type = EXCLUDED.trigger_type,
                frequency = EXCLUDED.frequency,
                due_month = EXCLUDED.due_month,
                due_day = EXCLUDED.due_day,
                days_before_due_reminder = EXCLUDED.days_before_due_reminder,
                filing_fee = EXCLUDED.filing_fee,
                agency_url = EXCLUDED.agency_url,
                required_documents = EXCLUDED.required_documents,
                filing_method = EXCLUDED.filing_method,
                priority = EXCLUDED.priority,
                depends_on = EXCLUDED.depends_on,
                notes = EXCLUDED.notes,
                updated_at = now()
        """), t)
        upserted += 1

    print(f"Seeded {upserted} obligation templates")


def downgrade():
    conn = op.get_bind()
    # Just truncate since we can re-seed anytime
    conn.execute(text("DELETE FROM obligation_templates WHERE active = true"))
