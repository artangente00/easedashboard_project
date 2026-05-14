"""055 — Compliance Explorer tables + seed data

Creates:
  - state_license_requirements     (91 rows — per-state licensing fees, financial stmts, bonds)
  - state_brick_mortar_requirements (13 states — physical office requirements)
  - state_financial_obligations    (52 rows — renewal/reporting obligations)

Revision ID: 055
Revises: 054
Create Date: 2026-03-03
"""
import json
import pathlib

from alembic import op
from sqlalchemy import text

revision = '055'
down_revision = '054'
branch_labels = None
depends_on = None

SEED_FILE = pathlib.Path(__file__).resolve().parent.parent / "compliance_explorer_seed.json"

# Full state name → 2-letter code
STATE_CODES = {
    "Alabama": "AL", "Alaska": "AK", "Arizona": "AZ", "Arkansas": "AR",
    "California": "CA", "Colorado": "CO", "Connecticut": "CT", "Delaware": "DE",
    "District of Columbia": "DC", "Florida": "FL", "Georgia": "GA", "Hawaii": "HI",
    "Idaho": "ID", "Illinois": "IL", "Indiana": "IN", "Iowa": "IA",
    "Kansas": "KS", "Kentucky": "KY", "Louisiana": "LA", "Maine": "ME",
    "Maryland": "MD", "Massachusetts": "MA", "Michigan": "MI", "Minnesota": "MN",
    "Mississippi": "MS", "Missouri": "MO", "Montana": "MT", "Nebraska": "NE",
    "Nevada": "NV", "New Hampshire": "NH", "New Jersey": "NJ", "New Mexico": "NM",
    "New York": "NY", "North Carolina": "NC", "North Dakota": "ND", "Ohio": "OH",
    "Oklahoma": "OK", "Oregon": "OR", "Pennsylvania": "PA", "Rhode Island": "RI",
    "South Carolina": "SC", "South Dakota": "SD", "Tennessee": "TN", "Texas": "TX",
    "Utah": "UT", "Vermont": "VT", "Virginia": "VA", "Washington": "WA",
    "West Virginia": "WV", "Wisconsin": "WI", "Wyoming": "WY",
    "DC": "DC",
}


def upgrade():
    conn = op.get_bind()

    # ── Drop and recreate tables to handle any partial previous runs ──────
    conn.execute(text("DROP TABLE IF EXISTS state_financial_obligations CASCADE"))
    conn.execute(text("DROP TABLE IF EXISTS state_brick_mortar_requirements CASCADE"))
    conn.execute(text("DROP TABLE IF EXISTS state_license_requirements CASCADE"))

    # ── state_license_requirements ────────────────────────────────────────
    conn.execute(text("""
        CREATE TABLE state_license_requirements (
            id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            state_code                  VARCHAR(2) NOT NULL,
            license_category            VARCHAR(100),
            license_name                VARCHAR(200) NOT NULL,
            state_agency                VARCHAR(200),
            application_fee             VARCHAR(50),
            license_fee                 VARCHAR(50),
            nmls_fee                    VARCHAR(50),
            total_estimated_cost        DECIMAL(10,2),
            net_worth_requirement       TEXT,
            new_app_financial_statement VARCHAR(200),
            annual_financial_statement  VARCHAR(200),
            financial_statement_guidance TEXT,
            mu2_personal_financial_stmt VARCHAR(10),
            surety_bond_required        VARCHAR(10),
            surety_bond_min_amount      VARCHAR(50),
            mcr_required                VARCHAR(10),
            published_processing_days   INTEGER,
            ease_score                  INTEGER,
            first_wave_candidate        VARCHAR(10),
            notes                       TEXT,
            last_verified               TIMESTAMPTZ,
            created_at                  TIMESTAMPTZ DEFAULT NOW(),
            UNIQUE(state_code, license_name)
        );
    """))

    # ── state_brick_mortar_requirements ───────────────────────────────────
    conn.execute(text("""
        CREATE TABLE state_brick_mortar_requirements (
            id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            state_name   VARCHAR(100) NOT NULL,
            requirement  VARCHAR(200),
            full_text    TEXT,
            created_at   TIMESTAMPTZ DEFAULT NOW()
        );
    """))

    # ── state_financial_obligations ───────────────────────────────────────
    conn.execute(text("""
        CREATE TABLE state_financial_obligations (
            id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            state_code         VARCHAR(2),
            license_type       VARCHAR(200),
            workflow           VARCHAR(50),
            description        TEXT,
            trigger            VARCHAR(100),
            due_date_rule      VARCHAR(100),
            required_documents TEXT,
            created_at         TIMESTAMPTZ DEFAULT NOW()
        );
    """))

    # ── Indexes ──────────────────────────────────────────────────────────
    conn.execute(text("CREATE INDEX idx_slr_state_code ON state_license_requirements (state_code)"))
    conn.execute(text("CREATE INDEX idx_sfo_state_code ON state_financial_obligations (state_code)"))

    # ── Seed ─────────────────────────────────────────────────────────────
    with open(SEED_FILE) as f:
        seed = json.load(f)

    # 1) state_license_requirements
    for row in seed.get("company_requirements", []):
        state_code = STATE_CODES.get(row["state"], row["state"][:2].upper())
        conn.execute(text("""
            INSERT INTO state_license_requirements
                (state_code, license_category, license_name, state_agency,
                 application_fee, license_fee, nmls_fee, total_estimated_cost,
                 net_worth_requirement, new_app_financial_statement,
                 annual_financial_statement, financial_statement_guidance,
                 mu2_personal_financial_stmt, surety_bond_required,
                 surety_bond_min_amount, mcr_required,
                 published_processing_days, ease_score, first_wave_candidate,
                 notes)
            VALUES
                (:state_code, :license_category, :license_name, :state_agency,
                 :application_fee, :license_fee, :nmls_fee, :total_estimated_cost,
                 :net_worth_requirement, :new_app_financial_statement,
                 :annual_financial_statement, :financial_statement_guidance,
                 :mu2_personal_financial_stmt, :surety_bond_required,
                 :surety_bond_min_amount, :mcr_required,
                 :published_processing_days, :ease_score, :first_wave_candidate,
                 :notes)
            ON CONFLICT (state_code, license_name) DO NOTHING
        """), {
            "state_code": state_code,
            "license_category": row.get("license_category"),
            "license_name": row["license_name"],
            "state_agency": row.get("state_agency"),
            "application_fee": row.get("application_fee"),
            "license_fee": row.get("license_fee"),
            "nmls_fee": row.get("nmls_fee"),
            "total_estimated_cost": row.get("total_cost"),
            "net_worth_requirement": row.get("net_worth_requirement"),
            "new_app_financial_statement": row.get("new_app_financial_statement"),
            "annual_financial_statement": row.get("annual_financial_statement"),
            "financial_statement_guidance": row.get("financial_statement_guidance"),
            "mu2_personal_financial_stmt": row.get("mu2_personal_financial_statement"),
            "surety_bond_required": row.get("surety_bond_required"),
            "surety_bond_min_amount": row.get("surety_bond_min"),
            "mcr_required": row.get("mcr_required"),
            "published_processing_days": row.get("processing_days"),
            "ease_score": row.get("ease_score"),
            "first_wave_candidate": row.get("first_wave") or None,
            "notes": row.get("notes") or None,
        })

    # 2) state_brick_mortar_requirements (dict keyed by state name)
    for state_name, entries in seed.get("brick_mortar_requirements", {}).items():
        for entry in entries:
            conn.execute(text("""
                INSERT INTO state_brick_mortar_requirements
                    (state_name, requirement, full_text)
                VALUES
                    (:state_name, :requirement, :full_text)
            """), {
                "state_name": state_name,
                "requirement": entry.get("requirement"),
                "full_text": entry.get("text"),
            })

    # 3) state_financial_obligations
    for row in seed.get("financial_obligations", []):
        conn.execute(text("""
            INSERT INTO state_financial_obligations
                (state_code, license_type, workflow, description,
                 trigger, due_date_rule, required_documents)
            VALUES
                (:state_code, :license_type, :workflow, :description,
                 :trigger, :due_date_rule, :required_documents)
        """), {
            "state_code": row.get("state"),
            "license_type": row.get("license_type"),
            "workflow": row.get("workflow"),
            "description": row.get("description"),
            "trigger": row.get("trigger"),
            "due_date_rule": row.get("due_date_rule"),
            "required_documents": row.get("required_documents"),
        })


def downgrade():
    conn = op.get_bind()
    conn.execute(text("DROP TABLE IF EXISTS state_financial_obligations;"))
    conn.execute(text("DROP TABLE IF EXISTS state_brick_mortar_requirements;"))
    conn.execute(text("DROP TABLE IF EXISTS state_license_requirements;"))
