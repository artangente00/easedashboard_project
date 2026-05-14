"""064 — Seed unified licensing config tables from EASE_Unified_Licensing_Requirements.xlsx.

Creates 3 new config tables and refreshes obligation_templates:
  - bond_requirements_config   (309 rows — tiered bond amounts per state/license)
  - mcr_state_filing_config    (125 rows — MCR + state-specific filing requirements)
  - state_agency_directory     (52 rows  — agency contacts, URLs, filing offices)
  - obligation_templates       (1,509 rows — refreshed from new spreadsheet)

Revision ID: 064
Revises: 063
Create Date: 2026-03-05
"""
import json
import os

from alembic import op
from sqlalchemy import text

revision = '064'
down_revision = '063'
branch_labels = None
depends_on = None

DATA_DIR = os.path.join(os.path.dirname(__file__), '..', 'data', 'unified_licensing')


def _load(filename):
    with open(os.path.join(DATA_DIR, filename)) as f:
        return json.load(f)


def upgrade():
    conn = op.get_bind()
    conn.execute(text("SET app.is_ease_team = 'true'"))

    # ── 1. Create bond_requirements_config ────────────────────────────────────
    conn.execute(text("""
        CREATE TABLE IF NOT EXISTS bond_requirements_config (
            id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            state_name             TEXT NOT NULL,
            license_name           TEXT NOT NULL,
            applies_to             TEXT,
            requirement_type       TEXT,
            required_bond_amount   NUMERIC(14,2),
            tier_metric_name       TEXT,
            tier_metric_definition TEXT,
            tier_metric_period     TEXT,
            tier_condition         TEXT,
            filing_method          TEXT,
            renewal_cycle          TEXT,
            statute_citation       TEXT,
            notes                  TEXT,
            created_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at             TIMESTAMPTZ NOT NULL DEFAULT now()
        )
    """))
    conn.execute(text("CREATE INDEX IF NOT EXISTS idx_bond_req_config_state ON bond_requirements_config (state_name)"))
    conn.execute(text("CREATE INDEX IF NOT EXISTS idx_bond_req_config_license ON bond_requirements_config (license_name)"))

    rows = _load('bond_requirements.json')
    for r in rows:
        amt = r.get('required_bond_amount')
        if isinstance(amt, str):
            amt = amt.replace('$', '').replace(',', '').strip()
            try:
                amt = float(amt)
            except (ValueError, TypeError):
                amt = None
        conn.execute(text("""
            INSERT INTO bond_requirements_config
                (state_name, license_name, applies_to, requirement_type,
                 required_bond_amount, tier_metric_name, tier_metric_definition,
                 tier_metric_period, tier_condition, filing_method, renewal_cycle,
                 statute_citation, notes)
            VALUES
                (:state_name, :license_name, :applies_to, :requirement_type,
                 :amt, :tier_metric_name, :tier_metric_definition,
                 :tier_metric_period, :tier_condition, :filing_method, :renewal_cycle,
                 :statute_citation, :notes)
        """), {
            "state_name": r.get('state_name'),
            "license_name": r.get('license_name'),
            "applies_to": r.get('applies_to'),
            "requirement_type": r.get('requirement_type'),
            "amt": amt,
            "tier_metric_name": r.get('tier_metric_name'),
            "tier_metric_definition": r.get('tier_metric_definition'),
            "tier_metric_period": r.get('tier_metric_period'),
            "tier_condition": r.get('tier_condition'),
            "filing_method": r.get('filing_method'),
            "renewal_cycle": r.get('renewal_cycle'),
            "statute_citation": r.get('statute_citation'),
            "notes": r.get('notes'),
        })
    print(f"  bond_requirements_config: {len(rows)} rows inserted")

    # ── 2. Create mcr_state_filing_config ─────────────────────────────────────
    conn.execute(text("""
        CREATE TABLE IF NOT EXISTS mcr_state_filing_config (
            id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            state_code      VARCHAR(2) NOT NULL,
            state_name      TEXT,
            license_name    TEXT NOT NULL,
            filing_type     TEXT NOT NULL,
            filing_name     TEXT,
            frequency       TEXT,
            due_dates       TEXT,
            filing_method   TEXT,
            filing_url      TEXT,
            notes           TEXT,
            created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
        )
    """))
    conn.execute(text("CREATE INDEX IF NOT EXISTS idx_mcr_filing_config_state ON mcr_state_filing_config (state_code)"))
    conn.execute(text("CREATE INDEX IF NOT EXISTS idx_mcr_filing_config_type ON mcr_state_filing_config (filing_type)"))

    rows = _load('mcr_state_filings.json')
    for r in rows:
        conn.execute(text("""
            INSERT INTO mcr_state_filing_config
                (state_code, state_name, license_name, filing_type, filing_name,
                 frequency, due_dates, filing_method, filing_url, notes)
            VALUES
                (:state_code, :state_name, :license_name, :filing_type, :filing_name,
                 :frequency, :due_dates, :filing_method, :filing_url, :notes)
        """), {
            "state_code": r.get('state_code'),
            "state_name": r.get('state_name'),
            "license_name": r.get('license_name'),
            "filing_type": r.get('filing_type'),
            "filing_name": r.get('filing_name'),
            "frequency": r.get('frequency'),
            "due_dates": r.get('due_dates'),
            "filing_method": r.get('filing_method'),
            "filing_url": r.get('filing_url'),
            "notes": r.get('notes'),
        })
    print(f"  mcr_state_filing_config: {len(rows)} rows inserted")

    # ── 3. Create state_agency_directory ──────────────────────────────────────
    # Drop the old v1 table from migration 019 (had different column names:
    # "state" instead of "state_code", "primary_agency" instead of "primary_regulatory_agency")
    conn.execute(text("DROP TABLE IF EXISTS state_agency_directory CASCADE"))
    conn.execute(text("""
        CREATE TABLE state_agency_directory (
            id                            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            state_code                    VARCHAR(2) NOT NULL UNIQUE,
            primary_regulatory_agency     TEXT,
            agency_division               TEXT,
            agency_phone                  TEXT,
            agency_email                  TEXT,
            agency_website                TEXT,
            nmls_state_page_url           TEXT,
            online_filing_url             TEXT,
            secretary_of_state_website    TEXT,
            sos_business_filing_url       TEXT,
            registered_agent_filing_office TEXT,
            dba_trade_name_filing_office  TEXT,
            notes                         TEXT,
            created_at                    TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at                    TIMESTAMPTZ NOT NULL DEFAULT now()
        )
    """))
    conn.execute(text("CREATE INDEX IF NOT EXISTS idx_agency_dir_state ON state_agency_directory (state_code)"))

    rows = _load('state_agency_directory.json')
    for r in rows:
        conn.execute(text("""
            INSERT INTO state_agency_directory
                (state_code, primary_regulatory_agency, agency_division, agency_phone,
                 agency_email, agency_website, nmls_state_page_url, online_filing_url,
                 secretary_of_state_website, sos_business_filing_url,
                 registered_agent_filing_office, dba_trade_name_filing_office, notes)
            VALUES
                (:state_code, :primary_regulatory_agency, :agency_division, :agency_phone,
                 :agency_email, :agency_website, :nmls_state_page_url, :online_filing_url,
                 :secretary_of_state_website, :sos_business_filing_url,
                 :registered_agent_filing_office, :dba_trade_name_filing_office, :notes)
            ON CONFLICT (state_code) DO UPDATE SET
                primary_regulatory_agency = EXCLUDED.primary_regulatory_agency,
                agency_division = EXCLUDED.agency_division,
                agency_phone = EXCLUDED.agency_phone,
                agency_email = EXCLUDED.agency_email,
                agency_website = EXCLUDED.agency_website,
                nmls_state_page_url = EXCLUDED.nmls_state_page_url,
                online_filing_url = EXCLUDED.online_filing_url,
                secretary_of_state_website = EXCLUDED.secretary_of_state_website,
                sos_business_filing_url = EXCLUDED.sos_business_filing_url,
                registered_agent_filing_office = EXCLUDED.registered_agent_filing_office,
                dba_trade_name_filing_office = EXCLUDED.dba_trade_name_filing_office,
                notes = EXCLUDED.notes,
                updated_at = now()
        """), {
            "state_code": r.get('state_code'),
            "primary_regulatory_agency": r.get('primary_regulatory_agency'),
            "agency_division": r.get('agency_division'),
            "agency_phone": r.get('agency_phone'),
            "agency_email": r.get('agency_email'),
            "agency_website": r.get('agency_website'),
            "nmls_state_page_url": r.get('nmls_state_page_url'),
            "online_filing_url": r.get('online_filing_url'),
            "secretary_of_state_website": r.get('secretary_of_state_website'),
            "sos_business_filing_url": r.get('sos_business_filing_url'),
            "registered_agent_filing_office": r.get('registered_agent_filing_office'),
            "dba_trade_name_filing_office": r.get('dba_trade_name_filing_office'),
            "notes": r.get('notes'),
        })
    print(f"  state_agency_directory: {len(rows)} rows upserted")

    # ── 4. Refresh obligation_templates with v2 data ─────────────────────────
    # TRUNCATE bypasses RLS and cascades through FKs (obligation_engine_log.template_id)
    conn.execute(text("TRUNCATE obligation_engine_log"))
    conn.execute(text("TRUNCATE obligation_templates CASCADE"))

    rows = _load('obligation_templates_v2.json')
    inserted = 0
    for t in rows:
        fee = t.get('filing_fee')
        if isinstance(fee, str):
            fee = fee.replace('$', '').replace(',', '').strip()
            try:
                fee = float(fee)
            except (ValueError, TypeError):
                fee = None

        # Parse reminder cadence to integer (take first value if comma-separated)
        reminder = t.get('reminder_cadence_days_before')
        if isinstance(reminder, str):
            try:
                reminder = int(reminder.split(',')[0].strip())
            except (ValueError, TypeError):
                reminder = 60
        elif reminder is None:
            reminder = 60

        conn.execute(text("""
            INSERT INTO obligation_templates
                (state, license_type, workflow, obligation_name, obligation_type,
                 description, trigger_type, frequency, filing_fee,
                 days_before_due_reminder, required_documents, filing_method,
                 priority, depends_on, notes, agency_url, active)
            VALUES
                (:state, :license_type, :workflow, :obligation_name, :obligation_type,
                 :description, :trigger_type, :frequency, :filing_fee,
                 :reminder, :required_documents, :filing_method,
                 :priority, :depends_on, :notes, :filing_url, true)
            ON CONFLICT (state, license_type, workflow, obligation_name)
            DO UPDATE SET
                obligation_type = EXCLUDED.obligation_type,
                description = EXCLUDED.description,
                trigger_type = EXCLUDED.trigger_type,
                frequency = EXCLUDED.frequency,
                filing_fee = EXCLUDED.filing_fee,
                days_before_due_reminder = EXCLUDED.days_before_due_reminder,
                required_documents = EXCLUDED.required_documents,
                filing_method = EXCLUDED.filing_method,
                priority = EXCLUDED.priority,
                depends_on = EXCLUDED.depends_on,
                notes = EXCLUDED.notes,
                agency_url = EXCLUDED.agency_url,
                updated_at = now()
        """), {
            "state": t.get('state_code'),
            "license_type": t.get('license_type'),
            "workflow": t.get('workflow'),
            "obligation_name": t.get('obligation_description', '')[:200],
            "obligation_type": t.get('obligation_type'),
            "description": t.get('obligation_description'),
            "trigger_type": t.get('trigger'),
            "frequency": _map_recurrence(t.get('recurrence'), t.get('is_recurring')),
            "filing_fee": fee,
            "reminder": reminder,
            "required_documents": t.get('required_documents'),
            "filing_method": t.get('filing_method'),
            "priority": t.get('priority', 'P1'),
            "depends_on": t.get('depends_on'),
            "notes": t.get('notes'),
            "filing_url": t.get('filing_url'),
        })
        inserted += 1
    print(f"  obligation_templates: {inserted} rows upserted")


def _map_recurrence(recurrence, is_recurring):
    """Map spreadsheet recurrence values to obligation_templates.frequency."""
    if not recurrence:
        return 'OneTime'
    r = str(recurrence).strip()
    mapping = {
        'One-Time': 'OneTime',
        'Annual': 'Annual',
        'Quarterly': 'Quarterly',
        'Monthly': 'Monthly',
        'Semi-Annual': 'SemiAnnual',
        'Continuous': 'Continuous',
        'Biennial': 'Biennial',
    }
    return mapping.get(r, r)


def downgrade():
    conn = op.get_bind()
    conn.execute(text("DROP TABLE IF EXISTS state_agency_directory"))
    conn.execute(text("DROP TABLE IF EXISTS mcr_state_filing_config"))
    conn.execute(text("DROP TABLE IF EXISTS bond_requirements_config"))
    # Note: obligation_templates data rollback would require restoring the old seed,
    # which is not practical. The table structure remains unchanged.
