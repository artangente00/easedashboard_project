"""092 — Data migration: state_rules → sos_filings

Copies existing state_rules data into the new sos_filings table:
- Each state_rules row produces up to 2 sos_filings rows (LLC + Corp)
- Maps LLC columns → filing_type='llc_annual_report', entity_type='llc'
- Maps Corp columns → filing_type='corp_annual_report', entity_type='corporation'
- DBA rules → filing_type='dba_trade_name', entity_type='all'
- Does NOT drop state_rules — marks it deprecated via table comment.

Expected: 51 state_rules rows → ~153 sos_filings rows (LLC + Corp + DBA per state)

Revision ID: 092
Revises: 091
Create Date: 2026-03-21
"""
from alembic import op
from sqlalchemy import text

revision = '092'
down_revision = '091'
branch_labels = None
depends_on = None


def upgrade():
    conn = op.get_bind()

    # ── A) Migrate LLC annual report rows ─────────────────────────────
    conn.execute(text("""
        INSERT INTO sos_filings (
            state_code, state_name, filing_type, entity_type_applicability,
            domestic_foreign, fee_standard, fee_notes,
            filing_frequency, filing_pattern, fixed_month, fixed_day,
            biennial_parity, grace_period_days, no_filing_required, notes
        )
        SELECT
            state_abbrev,
            state,
            'llc_annual_report',
            'llc',
            'both',
            llc_dom_fee,
            CASE WHEN llc_for_fee IS DISTINCT FROM llc_dom_fee
                 THEN 'Domestic: $' || COALESCE(llc_dom_fee::text, 'N/A')
                      || ' | Foreign: $' || COALESCE(llc_for_fee::text, 'N/A')
                 ELSE NULL
            END,
            llc_frequency,
            llc_due_date_pattern,
            llc_fixed_month,
            llc_fixed_day,
            CASE WHEN llc_biennial_parity IN ('even', 'odd') THEN llc_biennial_parity
                 ELSE NULL END,
            COALESCE(grace_period_days, 0),
            llc_no_report,
            deadline_notes
        FROM state_rules
        WHERE deleted_at IS NULL
        ON CONFLICT DO NOTHING
    """))

    # ── B) Migrate Corp annual report rows ────────────────────────────
    conn.execute(text("""
        INSERT INTO sos_filings (
            state_code, state_name, filing_type, entity_type_applicability,
            domestic_foreign, fee_standard, fee_notes,
            filing_frequency, filing_pattern, fixed_month, fixed_day,
            biennial_parity, grace_period_days, no_filing_required, notes
        )
        SELECT
            state_abbrev,
            state,
            'corp_annual_report',
            'corporation',
            'both',
            corp_dom_fee,
            CASE WHEN corp_for_fee IS DISTINCT FROM corp_dom_fee
                 THEN 'Domestic: $' || COALESCE(corp_dom_fee::text, 'N/A')
                      || ' | Foreign: $' || COALESCE(corp_for_fee::text, 'N/A')
                 ELSE NULL
            END,
            corp_frequency,
            corp_due_date_pattern,
            corp_fixed_month,
            corp_fixed_day,
            CASE WHEN corp_biennial_parity IN ('even', 'odd') THEN corp_biennial_parity
                 ELSE NULL END,
            COALESCE(grace_period_days, 0),
            corp_no_report,
            deadline_notes
        FROM state_rules
        WHERE deleted_at IS NULL
        ON CONFLICT DO NOTHING
    """))

    # ── C) Migrate DBA rows (one per state where DBA is allowed) ──────
    conn.execute(text("""
        INSERT INTO sos_filings (
            state_code, state_name, filing_type, entity_type_applicability,
            domestic_foreign, fee_standard, fee_notes,
            filing_frequency, filing_pattern,
            publication_required, notes
        )
        SELECT
            state_abbrev,
            state,
            'dba_trade_name',
            'all',
            'both',
            dba_fee,
            dba_fee_raw,
            CASE WHEN dba_renewal_years IS NOT NULL
                 THEN dba_renewal_years || '-year'
                 ELSE 'one_time' END,
            'fixed_date',
            COALESCE(dba_publication_required, FALSE),
            CONCAT_WS(E'\n',
                CASE WHEN dba_form_name IS NOT NULL THEN 'Form: ' || dba_form_name ELSE NULL END,
                CASE WHEN dba_filing_level IS NOT NULL THEN 'Filing level: ' || dba_filing_level ELSE NULL END,
                dba_notes
            )
        FROM state_rules
        WHERE deleted_at IS NULL
          AND dba_allowed = TRUE
        ON CONFLICT DO NOTHING
    """))

    # ── D) Log row counts for verification ────────────────────────────
    llc_count = conn.execute(text(
        "SELECT COUNT(*) FROM sos_filings WHERE filing_type = 'llc_annual_report'"
    )).scalar()
    corp_count = conn.execute(text(
        "SELECT COUNT(*) FROM sos_filings WHERE filing_type = 'corp_annual_report'"
    )).scalar()
    dba_count = conn.execute(text(
        "SELECT COUNT(*) FROM sos_filings WHERE filing_type = 'dba_trade_name'"
    )).scalar()
    total = conn.execute(text("SELECT COUNT(*) FROM sos_filings")).scalar()
    source = conn.execute(text(
        "SELECT COUNT(*) FROM state_rules WHERE deleted_at IS NULL"
    )).scalar()

    print(f"\n=== Data Migration Results ===")
    print(f"Source state_rules rows: {source}")
    print(f"LLC annual report rows:  {llc_count}")
    print(f"Corp annual report rows: {corp_count}")
    print(f"DBA trade name rows:     {dba_count}")
    print(f"Total sos_filings rows:  {total}")
    print(f"==============================\n")

    # ── E) Mark state_rules as deprecated ─────────────────────────────
    conn.execute(text("""
        COMMENT ON TABLE state_rules IS
            'DEPRECATED — replaced by sos_filings (migration 092). '
            'Retained for backwards compatibility. Do not add new data here. '
            'All new reads should use sos_filings instead.';
    """))


def downgrade():
    # Remove migrated rows from sos_filings (only the auto-migrated ones)
    op.execute(text("""
        DELETE FROM sos_filings
        WHERE filing_type IN ('llc_annual_report', 'corp_annual_report', 'dba_trade_name')
          AND tenant_id IS NULL
    """))
    op.execute(text("""
        COMMENT ON TABLE state_rules IS NULL
    """))
