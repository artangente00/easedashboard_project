"""019 — Licensing database seed: state requirements, agency directory, obligation templates

Revision ID: 019
Revises: 016
Create Date: 2026-03-01
"""
from __future__ import annotations

import logging
import re
from pathlib import Path

from alembic import op
import sqlalchemy as sa

log = logging.getLogger(__name__)

revision = "019"
down_revision = "016"
branch_labels = None
depends_on = None

XLSX_PATH = Path(
    "/Users/chloebrown/Desktop/EASE Dashboard_v2/"
    "Licensing Project copy/EASE_Mortgage_Licensing_Database.xlsx"
)


# ── helpers ───────────────────────────────────────────────────────────────────

def _s(cell) -> str:
    return str(cell).strip() if cell is not None else ""


def _f(cell) -> float:
    if cell is None:
        return 0.0
    if isinstance(cell, (int, float)):
        return float(cell)
    s = re.sub(r"[$,=]", "", str(cell)).strip()
    try:
        return float(s)
    except (ValueError, TypeError):
        return 0.0


def _b(cell) -> bool:
    if cell is None:
        return False
    if isinstance(cell, bool):
        return cell
    return str(cell).strip().lower() in ("yes", "y", "true", "1")


def _parse_month(name: str) -> "int | None":
    months = {
        "jan": 1, "feb": 2, "mar": 3, "apr": 4,
        "may": 5, "jun": 6, "jul": 7, "aug": 8,
        "sep": 9, "oct": 10, "nov": 11, "dec": 12,
    }
    m = re.match(r"([A-Za-z]{3})", name.strip())
    if m:
        return months.get(m.group(1).lower())
    return None


def _parse_day(name: str) -> "int | None":
    m = re.match(r"[A-Za-z]{3}\s+(\d{1,2})", name.strip())
    if m:
        return int(m.group(1))
    return None


def _obligation_type(name: str) -> str:
    n = name.lower()
    if "renewal" in n:
        return "Renewal"
    if "agent" in n:
        return "RegisteredAgent"
    if "bond" in n:
        return "SuretyBond"
    if "mcr" in n or "call report" in n:
        return "MCRFiling"
    if "financial" in n or "statement" in n:
        return "FinancialStatement"
    if "background" in n or "cbc" in n:
        return "BackgroundCheck"
    if "submission" in n or "application" in n:
        return "ApplicationSubmission"
    if "dba" in n or "trade name" in n:
        return "DBARegistration"
    if "report" in n or "annual" in n:
        return "AnnualReport"
    return "Other"


def _frequency(raw: str) -> str:
    mapping = {
        "Annual": "Annual",
        "Quarterly": "Quarterly",
        "Continuous": "Continuous",
        "One-Time": "OneTime",
        "One Time": "OneTime",
        "Monthly": "Monthly",
        "Biennial": "Biennial",
        "Semi-Annual": "SemiAnnual",
    }
    return mapping.get(raw.strip() if raw else "", "Annual")


def _insert_slr_batch(conn, batch):
    conn.execute(sa.text("""
        INSERT INTO state_license_requirements (
            state, state_full_name, entity_type, workflow, license_category,
            license_name, statute_reference, application_fee, license_fee,
            nmls_processing_fee, total_est_cost, surety_bond_required, bond_min_amount,
            esb_allowed, esb_required, net_worth_requirement,
            financial_statement_new_app, financial_statement_annual,
            mu2_credit_direct, mu2_credit_qi, mu2_credit_indirect,
            mu2_cbc_direct, mu2_cbc_indirect, mu2_cbc_qi,
            mcr_required, mu1_required, mu2_required, mu3_required,
            renewal_window_start, renewal_window_end, late_renewal_allowed,
            late_renewal_deadline, renewal_fee, fs_deadline,
            mcr_filing_deadlines, notes
        ) VALUES (
            :state, :state_full_name, :entity_type, :workflow, :license_category,
            :license_name, :statute_reference, :application_fee, :license_fee,
            :nmls_processing_fee, :total_est_cost, :surety_bond_required, :bond_min_amount,
            :esb_allowed, :esb_required, :net_worth_requirement,
            :financial_statement_new_app, :financial_statement_annual,
            :mu2_credit_direct, :mu2_credit_qi, :mu2_credit_indirect,
            :mu2_cbc_direct, :mu2_cbc_indirect, :mu2_cbc_qi,
            :mcr_required, :mu1_required, :mu2_required, :mu3_required,
            :renewal_window_start, :renewal_window_end, :late_renewal_allowed,
            :late_renewal_deadline, :renewal_fee, :fs_deadline,
            :mcr_filing_deadlines, :notes
        )
        ON CONFLICT (state, entity_type, workflow, license_name) DO NOTHING
    """), batch)


def _insert_ob_batch(conn, batch):
    conn.execute(sa.text("""
        INSERT INTO obligation_templates (
            state, license_type, obligation_name, obligation_type, frequency,
            due_month, due_day, days_before_due_reminder, responsible_party,
            filing_fee, agency_url, notes, active
        ) VALUES (
            :state, :license_type, :obligation_name, :obligation_type, :frequency,
            :due_month, :due_day, :days_before_due_reminder, :responsible_party,
            :filing_fee, :agency_url, :notes, :active
        )
        ON CONFLICT (state, license_type, obligation_name) DO NOTHING
    """), batch)


def upgrade():
    conn = op.get_bind()

    # 1. Create state_license_requirements
    # Drop first to handle partially-created table from failed migration runs
    conn.execute(sa.text("DROP TABLE IF EXISTS state_license_requirements CASCADE"))
    conn.execute(sa.text("""
        CREATE TABLE state_license_requirements (
            id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            state                       VARCHAR(2) NOT NULL,
            state_full_name             VARCHAR(100),
            entity_type                 VARCHAR(20) NOT NULL DEFAULT 'company',
            workflow                    VARCHAR(30) NOT NULL DEFAULT 'new_application',
            license_category            VARCHAR(100),
            license_name                VARCHAR(255) NOT NULL,
            statute_reference           VARCHAR(255),
            application_fee             NUMERIC(10,2),
            license_fee                 NUMERIC(10,2),
            nmls_processing_fee         NUMERIC(10,2),
            total_est_cost              NUMERIC(10,2),
            surety_bond_required        BOOLEAN DEFAULT FALSE,
            bond_min_amount             NUMERIC(12,2),
            esb_allowed                 BOOLEAN DEFAULT FALSE,
            esb_required                BOOLEAN DEFAULT FALSE,
            net_worth_requirement       TEXT,
            financial_statement_new_app TEXT,
            financial_statement_annual  TEXT,
            mu2_credit_direct           BOOLEAN DEFAULT FALSE,
            mu2_credit_qi               BOOLEAN DEFAULT FALSE,
            mu2_credit_indirect         BOOLEAN DEFAULT FALSE,
            mu2_cbc_direct              TEXT,
            mu2_cbc_indirect            TEXT,
            mu2_cbc_qi                  TEXT,
            mcr_required                BOOLEAN DEFAULT FALSE,
            mu1_required                BOOLEAN DEFAULT FALSE,
            mu2_required                BOOLEAN DEFAULT FALSE,
            mu3_required                BOOLEAN DEFAULT FALSE,
            renewal_window_start        VARCHAR(20),
            renewal_window_end          VARCHAR(20),
            late_renewal_allowed        BOOLEAN DEFAULT FALSE,
            late_renewal_deadline       VARCHAR(50),
            renewal_fee                 NUMERIC(10,2),
            fs_deadline                 VARCHAR(50),
            mcr_filing_deadlines        TEXT,
            notes                       TEXT,
            created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
            UNIQUE(state, entity_type, workflow, license_name)
        )
    """))
    conn.execute(sa.text(
        "CREATE INDEX IF NOT EXISTS idx_slr_state ON state_license_requirements(state)"
    ))
    conn.execute(sa.text(
        "CREATE INDEX IF NOT EXISTS idx_slr_entity_workflow "
        "ON state_license_requirements(entity_type, workflow)"
    ))

    # 2. Create state_agency_directory
    conn.execute(sa.text("DROP TABLE IF EXISTS state_agency_directory CASCADE"))
    conn.execute(sa.text("""
        CREATE TABLE state_agency_directory (
            id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            state                   VARCHAR(2) NOT NULL UNIQUE,
            state_full_name         VARCHAR(100),
            primary_agency          TEXT,
            agency_division         TEXT,
            agency_phone            VARCHAR(50),
            agency_email            VARCHAR(255),
            agency_website          TEXT,
            nmls_state_page_url     TEXT,
            online_filing_url       TEXT,
            sos_website             TEXT,
            sos_business_filing_url TEXT,
            registered_agent_office TEXT,
            dba_filing_office       TEXT,
            notes                   TEXT,
            created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
    """))

    if not XLSX_PATH.exists():
        log.warning("019: XLSX not found at %s — skipping seed", XLSX_PATH)
        _seed_cascade_rule(conn)
        return

    import openpyxl
    wb = openpyxl.load_workbook(str(XLSX_PATH), read_only=True, data_only=True)

    # 3. Seed state_agency_directory
    ws_agency = wb["State Agency Directory"]
    agency_rows = list(ws_agency.iter_rows(values_only=True))
    batch = []
    for row in agency_rows[1:]:
        if not row[0]:
            continue
        batch.append({
            "state":                   _s(row[0]),
            "primary_agency":          _s(row[1]) or None,
            "agency_division":         _s(row[2]) or None,
            "agency_phone":            _s(row[3]) or None,
            "agency_email":            _s(row[4]) or None,
            "agency_website":          _s(row[5]) or None,
            "nmls_state_page_url":     _s(row[6]) or None,
            "online_filing_url":       _s(row[7]) or None,
            "sos_website":             _s(row[8]) or None,
            "sos_business_filing_url": _s(row[9]) or None,
            "registered_agent_office": _s(row[10]) or None,
            "dba_filing_office":       _s(row[11]) or None,
            "notes":                   _s(row[12]) or None,
        })
        if len(batch) >= 50:
            conn.execute(sa.text("""
                INSERT INTO state_agency_directory
                    (state, primary_agency, agency_division, agency_phone,
                     agency_email, agency_website, nmls_state_page_url, online_filing_url,
                     sos_website, sos_business_filing_url, registered_agent_office,
                     dba_filing_office, notes)
                VALUES
                    (:state, :primary_agency, :agency_division, :agency_phone,
                     :agency_email, :agency_website, :nmls_state_page_url, :online_filing_url,
                     :sos_website, :sos_business_filing_url, :registered_agent_office,
                     :dba_filing_office, :notes)
                ON CONFLICT (state) DO NOTHING
            """), batch)
            batch = []
    if batch:
        conn.execute(sa.text("""
            INSERT INTO state_agency_directory
                (state, primary_agency, agency_division, agency_phone,
                 agency_email, agency_website, nmls_state_page_url, online_filing_url,
                 sos_website, sos_business_filing_url, registered_agent_office,
                 dba_filing_office, notes)
            VALUES
                (:state, :primary_agency, :agency_division, :agency_phone,
                 :agency_email, :agency_website, :nmls_state_page_url, :online_filing_url,
                 :sos_website, :sos_business_filing_url, :registered_agent_office,
                 :dba_filing_office, :notes)
            ON CONFLICT (state) DO NOTHING
        """), batch)

    # 4. Build renewal lookup
    ws_ren = wb["Co. Renewal"]
    ren_rows = list(ws_ren.iter_rows(values_only=True))
    renewal_lookup = {}
    for row in ren_rows[1:]:
        if not row[0] or not row[3]:
            continue
        key = (_s(row[0]), _s(row[3]))
        renewal_lookup[key] = {
            "renewal_fee":           _f(row[4]) or None,
            "renewal_window_start":  _s(row[7]) or None,
            "renewal_window_end":    _s(row[8]) or None,
            "late_renewal_allowed":  _b(row[9]),
            "late_renewal_deadline": _s(row[10]) or None,
            "fs_deadline":           _s(row[16]) or None,
            "mcr_filing_deadlines":  _s(row[19]) or None,
        }

    # 5. Seed state_license_requirements from Co. New Application
    ws_new = wb["Co. New Application"]
    new_rows = list(ws_new.iter_rows(values_only=True))
    batch = []
    for row in new_rows[1:]:
        if not row[0] or not row[6]:
            continue
        state = _s(row[0])
        license_name = _s(row[6])
        ren = renewal_lookup.get((state, license_name), {})
        batch.append({
            "state":                   state,
            "state_full_name":         _s(row[1]) or None,
            "entity_type":             "company",
            "workflow":                "new_application",
            "license_category":        _s(row[5]) or None,
            "license_name":            license_name,
            "statute_reference":       _s(row[7]) or None,
            "application_fee":         _f(row[8]) or None,
            "license_fee":             _f(row[9]) or None,
            "nmls_processing_fee":     _f(row[10]) or None,
            "total_est_cost":          _f(row[11]) or None,
            "surety_bond_required":    _b(row[12]),
            "bond_min_amount":         _f(row[13]) or None,
            "esb_allowed":             _b(row[14]),
            "esb_required":            _b(row[15]),
            "net_worth_requirement":   _s(row[16]) or None,
            "financial_statement_new_app": _s(row[17]) or None,
            "financial_statement_annual":  _s(row[18]) or None,
            "mu2_credit_direct":       _b(row[20]),
            "mu2_credit_qi":           _b(row[21]),
            "mu2_credit_indirect":     _b(row[22]),
            "mu2_cbc_direct":          _s(row[23]) or None,
            "mu2_cbc_indirect":        _s(row[24]) or None,
            "mu2_cbc_qi":              _s(row[25]) or None,
            "mcr_required":            _b(row[27]),
            "mu1_required":            _b(row[28]),
            "mu2_required":            _b(row[29]),
            "mu3_required":            _b(row[30]),
            "renewal_window_start":    ren.get("renewal_window_start"),
            "renewal_window_end":      ren.get("renewal_window_end"),
            "late_renewal_allowed":    ren.get("late_renewal_allowed", False),
            "late_renewal_deadline":   ren.get("late_renewal_deadline"),
            "renewal_fee":             ren.get("renewal_fee"),
            "fs_deadline":             ren.get("fs_deadline"),
            "mcr_filing_deadlines":    ren.get("mcr_filing_deadlines"),
            "notes":                   _s(row[34]) or None,
        })
        if len(batch) >= 50:
            _insert_slr_batch(conn, batch)
            batch = []
    if batch:
        _insert_slr_batch(conn, batch)

    # 6. Seed obligation_templates
    ws_ob = wb["Obligation Templates"]
    ob_rows = list(ws_ob.iter_rows(values_only=True))
    batch = []
    for row in ob_rows[1:]:
        if not row[0] or not row[1] or not row[3]:
            continue
        ob_name = _s(row[3])
        reminder_raw = _s(row[7])
        try:
            days_reminder = int(reminder_raw.split(",")[0]) if reminder_raw else 60
        except (ValueError, IndexError):
            days_reminder = 60

        due_rule = _s(row[6])
        due_month = _parse_month(due_rule)
        due_day = _parse_day(due_rule)

        batch.append({
            "state":                     _s(row[0]),
            "license_type":              _s(row[1]),
            "obligation_name":           ob_name,
            "obligation_type":           _obligation_type(ob_name),
            "frequency":                 _frequency(_s(row[14])),
            "due_month":                 due_month,
            "due_day":                   due_day,
            "days_before_due_reminder":  days_reminder,
            "responsible_party":         "EASE Team",
            "filing_fee":                _f(row[8]),
            "agency_url":                _s(row[11]) or None,
            "notes":                     _s(row[16]) or None,
            "active":                    True,
        })
        if len(batch) >= 50:
            _insert_ob_batch(conn, batch)
            batch = []
    if batch:
        _insert_ob_batch(conn, batch)

    _seed_cascade_rule(conn)
    log.info("019: licensing database seed complete")


def _seed_cascade_rule(conn):
    conn.execute(sa.text("""
        INSERT INTO cascade_trigger_rules
            (entity_type, trigger_on, from_state, to_state, action_type,
             rule_name, is_active, action_config, priority)
        VALUES
            ('company_license', 'state_change', 'pending', 'active',
             'seed_playbook', 'license_approved_seed_obligations', true,
             '{"playbook": "state_obligations"}'::jsonb, 10)
        ON CONFLICT DO NOTHING
    """))


def downgrade():
    conn = op.get_bind()
    conn.execute(sa.text("DELETE FROM obligation_templates WHERE responsible_party = 'EASE Team'"))
    conn.execute(sa.text("DROP TABLE IF EXISTS state_license_requirements CASCADE"))
    conn.execute(sa.text("DROP TABLE IF EXISTS state_agency_directory CASCADE"))
    conn.execute(sa.text(
        "DELETE FROM cascade_trigger_rules WHERE rule_name = 'license_approved_seed_obligations'"
    ))
