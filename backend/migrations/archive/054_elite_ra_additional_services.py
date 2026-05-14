"""054 — Elite RA additional services tables + seed data

Creates:
  - additional_service_rules  (624 rows — Amendment, CoA, Dissolution, Withdrawal)
  - cogs_rules                (51 rows — Certificate of Good Standing per state)
  - misc_filing_rules         (17 rows — Reinstatement, Conversion, Merger, etc.)
  - no_charge_rules           (14 rows — comps, bundles, volume discounts)
  - service_order             (new table for service order tracking)

Revision ID: 054
Revises: 053
Create Date: 2026-03-03
"""
import json
import pathlib

from alembic import op
from sqlalchemy import text

revision = '054'
down_revision = '053'
branch_labels = None
depends_on = None

SEED_FILE = pathlib.Path(__file__).resolve().parent.parent / "elite_ra_seed_final.json"


def upgrade():
    conn = op.get_bind()

    # ── additional_service_rules ────────────────────────────────────────
    conn.execute(text("""
        CREATE TABLE IF NOT EXISTS additional_service_rules (
            id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            state_code          VARCHAR(2) NOT NULL,
            service_type        VARCHAR(30) NOT NULL,
            entity_type         VARCHAR(10) NOT NULL,
            domestic_foreign    VARCHAR(10) NOT NULL,
            standard_fee        DECIMAL(10,2),
            expedited_fee       DECIMAL(10,2),
            same_day_fee        DECIMAL(10,2),
            standard_days       INTEGER,
            expedited_days      INTEGER,
            same_day_available  BOOLEAN DEFAULT FALSE,
            online_available    BOOLEAN DEFAULT FALSE,
            paper_available     BOOLEAN DEFAULT TRUE,
            raw_fee_details     TEXT,
            fee_last_verified   TIMESTAMPTZ,
            notes               TEXT,
            created_at          TIMESTAMPTZ DEFAULT NOW(),
            UNIQUE(state_code, service_type, entity_type, domestic_foreign)
        );
    """))

    # ── cogs_rules ──────────────────────────────────────────────────────
    conn.execute(text("""
        CREATE TABLE IF NOT EXISTS cogs_rules (
            id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            state_code            VARCHAR(2) NOT NULL UNIQUE,
            document_name         VARCHAR(100) NOT NULL,
            standard_fee          DECIMAL(10,2),
            expedited_fee         DECIMAL(10,2),
            online_available      BOOLEAN DEFAULT FALSE,
            portal_url            TEXT,
            standard_processing   VARCHAR(50),
            expedited_processing  VARCHAR(50),
            created_at            TIMESTAMPTZ DEFAULT NOW()
        );
    """))

    # ── misc_filing_rules ───────────────────────────────────────────────
    conn.execute(text("""
        CREATE TABLE IF NOT EXISTS misc_filing_rules (
            id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            category                VARCHAR(50),
            filing_type             VARCHAR(100) NOT NULL UNIQUE,
            description             TEXT,
            common_states           TEXT,
            state_fee_range         TEXT,
            service_fee             DECIMAL(10,2),
            handling_instructions   TEXT,
            requires_pre_approval   BOOLEAN DEFAULT FALSE,
            turnaround_time         VARCHAR(50),
            created_at              TIMESTAMPTZ DEFAULT NOW()
        );
    """))

    # ── no_charge_rules ─────────────────────────────────────────────────
    conn.execute(text("""
        CREATE TABLE IF NOT EXISTS no_charge_rules (
            id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            scenario_category     VARCHAR(50),
            scenario_description  TEXT NOT NULL,
            waive_service_fee     BOOLEAN DEFAULT FALSE,
            waive_state_fee       BOOLEAN DEFAULT FALSE,
            approval_required     BOOLEAN DEFAULT FALSE,
            approval_authority    VARCHAR(50),
            conditions            TEXT,
            billing_code          VARCHAR(30),
            created_at            TIMESTAMPTZ DEFAULT NOW()
        );
    """))

    # ── service_order ───────────────────────────────────────────────────
    conn.execute(text("""
        CREATE TABLE IF NOT EXISTS service_order (
            id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id             UUID NOT NULL,
            service_type          VARCHAR(50) NOT NULL,
            entity_type           VARCHAR(10),
            state_code            VARCHAR(2),
            filing_type           VARCHAR(100),
            domestic_foreign      VARCHAR(10) DEFAULT 'DOMESTIC',
            speed_tier            VARCHAR(15) DEFAULT 'STANDARD',
            state_fee             DECIMAL(10,2),
            service_fee           DECIMAL(10,2),
            total_fee             DECIMAL(10,2),
            billing_code          VARCHAR(30),
            pre_approval_required BOOLEAN DEFAULT FALSE,
            pre_approval_status   VARCHAR(20) DEFAULT 'not_required',
            pre_approval_notes    TEXT,
            notes                 TEXT,
            status                VARCHAR(30) DEFAULT 'DRAFT',
            created_by            UUID,
            created_at            TIMESTAMPTZ DEFAULT NOW(),
            updated_at            TIMESTAMPTZ DEFAULT NOW()
        );
    """))

    conn.execute(text("""
        CREATE INDEX IF NOT EXISTS idx_service_order_client_id
            ON service_order (client_id);
        CREATE INDEX IF NOT EXISTS idx_service_order_status
            ON service_order (status);
        CREATE INDEX IF NOT EXISTS idx_service_order_pre_approval
            ON service_order (pre_approval_status)
            WHERE pre_approval_status = 'pending';
    """))

    # ── Seed data ───────────────────────────────────────────────────────
    with open(SEED_FILE) as f:
        seed = json.load(f)

    # --- additional_service_rules (624 rows) ---
    for row in seed["service_rules"]:
        conn.execute(text("""
            INSERT INTO additional_service_rules
                (state_code, service_type, entity_type, domestic_foreign, standard_fee)
            VALUES
                (:state_code, :service_type, :entity_type, :domestic_foreign, :standard_fee)
            ON CONFLICT (state_code, service_type, entity_type, domestic_foreign) DO NOTHING
        """), {
            "state_code": row["state_code"],
            "service_type": row["service_type"],
            "entity_type": row["entity_type"],
            "domestic_foreign": row["domestic_foreign"],
            "standard_fee": row.get("standard_fee"),
        })

    # --- cogs_rules (51 rows) ---
    for row in seed["cogs_rules"]:
        conn.execute(text("""
            INSERT INTO cogs_rules
                (state_code, document_name, standard_fee, expedited_fee,
                 online_available, portal_url, standard_processing, expedited_processing)
            VALUES
                (:state_code, :document_name, :standard_fee, :expedited_fee,
                 :online_available, :portal_url, :standard_processing, :expedited_processing)
            ON CONFLICT (state_code) DO NOTHING
        """), {
            "state_code": row["state_code"],
            "document_name": row["document_name"],
            "standard_fee": row.get("standard_fee"),
            "expedited_fee": row.get("expedited_fee"),
            "online_available": row.get("online_available", False),
            "portal_url": row.get("portal_url"),
            "standard_processing": row.get("standard_processing"),
            "expedited_processing": row.get("expedited_processing"),
        })

    # --- misc_filing_rules (17 rows) ---
    for row in seed["misc_rules"]:
        conn.execute(text("""
            INSERT INTO misc_filing_rules
                (category, filing_type, description, common_states,
                 state_fee_range, service_fee, handling_instructions,
                 requires_pre_approval, turnaround_time)
            VALUES
                (:category, :filing_type, :description, :common_states,
                 :state_fee_range, :service_fee, :handling_instructions,
                 :requires_pre_approval, :turnaround_time)
            ON CONFLICT (filing_type) DO NOTHING
        """), {
            "category": row.get("category"),
            "filing_type": row["filing_type"],
            "description": row.get("description"),
            "common_states": row.get("common_states"),
            "state_fee_range": row.get("state_fee_range"),
            "service_fee": row.get("service_fee"),
            "handling_instructions": row.get("handling_instructions"),
            "requires_pre_approval": row.get("requires_pre_approval", False),
            "turnaround_time": row.get("turnaround_time"),
        })

    # --- no_charge_rules (14 rows) ---
    for row in seed["nocharge_rules"]:
        conn.execute(text("""
            INSERT INTO no_charge_rules
                (scenario_category, scenario_description, waive_service_fee,
                 waive_state_fee, approval_required, approval_authority,
                 conditions, billing_code)
            VALUES
                (:scenario_category, :scenario_description, :waive_service_fee,
                 :waive_state_fee, :approval_required, :approval_authority,
                 :conditions, :billing_code)
        """), {
            "scenario_category": row.get("scenario_category"),
            "scenario_description": row["scenario_description"],
            "waive_service_fee": row.get("waive_service_fee", False),
            "waive_state_fee": row.get("waive_state_fee", False),
            "approval_required": row.get("approval_required", False),
            "approval_authority": row.get("approval_authority"),
            "conditions": row.get("conditions"),
            "billing_code": row.get("billing_code"),
        })


def downgrade():
    conn = op.get_bind()
    conn.execute(text("DROP TABLE IF EXISTS service_order;"))
    conn.execute(text("DROP TABLE IF EXISTS no_charge_rules;"))
    conn.execute(text("DROP TABLE IF EXISTS misc_filing_rules;"))
    conn.execute(text("DROP TABLE IF EXISTS cogs_rules;"))
    conn.execute(text("DROP TABLE IF EXISTS additional_service_rules;"))
