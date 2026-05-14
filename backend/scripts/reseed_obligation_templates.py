"""Re-seed obligation_templates from Combined_NMLS_Database.xlsx.

Run after migration 059 to populate all new columns (workflow, trigger_type,
description, required_documents, filing_method, priority, depends_on).

Usage:
    python -m scripts.reseed_obligation_templates [--xlsx PATH]

Default xlsx: ~/Desktop/NMLS License Requirements/Combined_NMLS_Database.xlsx
"""
from __future__ import annotations

import argparse
import logging
import os
import sys

import openpyxl
import psycopg2

log = logging.getLogger(__name__)

DEFAULT_XLSX = os.path.expanduser(
    "~/Desktop/NMLS License Requirements/Combined_NMLS_Database.xlsx"
)


def _s(v) -> str:
    """Coerce cell value to stripped string."""
    if v is None:
        return ""
    return str(v).strip()


def _f(v) -> float | None:
    """Coerce to float or None."""
    if v is None:
        return None
    try:
        return float(v)
    except (ValueError, TypeError):
        return None


def _obligation_type(name: str) -> str:
    """Map obligation name → type enum."""
    low = name.lower()
    if "renewal" in low:
        return "Renewal"
    if "agent" in low:
        return "RegisteredAgent"
    if "bond" in low:
        return "SuretyBond"
    if "mcr" in low or "call report" in low:
        return "MCRFiling"
    if "financial" in low or "statement" in low:
        return "FinancialStatement"
    if "background" in low or "cbc" in low or "credit report" in low:
        return "BackgroundCheck"
    if "submission" in low or "application" in low:
        return "ApplicationSubmission"
    if "dba" in low or "trade name" in low:
        return "DBARegistration"
    if "report" in low or "annual" in low:
        return "AnnualReport"
    if "pre-license" in low or "education" in low:
        return "PreLicenseEducation"
    if "safe" in low or "test" in low or "exam" in low:
        return "SAFEExam"
    if "continuing" in low or " ce " in low:
        return "ContinuingEducation"
    if "sponsorship" in low:
        return "Sponsorship"
    return "Other"


def _frequency(raw: str) -> str:
    low = raw.lower() if raw else ""
    if "annual" in low:
        return "Annual"
    if "quarter" in low:
        return "Quarterly"
    if "continuous" in low:
        return "Continuous"
    if "one" in low:
        return "OneTime"
    if "month" in low:
        return "Monthly"
    if "biennial" in low:
        return "Biennial"
    if "semi" in low:
        return "SemiAnnual"
    return "OneTime"


def _parse_month(due_rule: str) -> int | None:
    months = {
        "jan": 1, "feb": 2, "mar": 3, "apr": 4, "may": 5, "jun": 6,
        "jul": 7, "aug": 8, "sep": 9, "oct": 10, "nov": 11, "dec": 12,
    }
    if not due_rule:
        return None
    low = due_rule.lower()
    for name, num in months.items():
        if name in low:
            return num
    return None


def _parse_day(due_rule: str) -> int | None:
    if not due_rule:
        return None
    import re
    m = re.search(r"\b(\d{1,2})\b", due_rule)
    if m:
        d = int(m.group(1))
        if 1 <= d <= 31:
            return d
    return None


def reseed(xlsx_path: str, db_url: str):
    wb = openpyxl.load_workbook(xlsx_path, read_only=True)
    ws = wb["Obligation Templates"]

    # Spreadsheet columns (0-indexed):
    # 0: State, 1: License Type, 2: Workflow, 3: Obligation Type,
    # 4: Obligation Description, 5: Trigger, 6: Due Date Rule,
    # 7: Reminder Cadence, 8: Filing Fee, 9: Required Documents,
    # 10: Filing Method, 11: Filing URL, 12: Priority,
    # 13: Is Recurring, 14: Recurrence, 15: Depends On, 16: Notes

    rows = list(ws.iter_rows(min_row=2, values_only=True))
    log.info("Read %d template rows from %s", len(rows), xlsx_path)

    conn = psycopg2.connect(db_url)
    cur = conn.cursor()

    upserted = 0
    skipped = 0

    for row in rows:
        state = _s(row[0])
        license_type = _s(row[1])
        workflow = _s(row[2])
        ob_type_raw = _s(row[3])
        description = _s(row[4])
        trigger_type = _s(row[5])
        due_rule = _s(row[6])
        reminder_raw = _s(row[7])
        filing_fee = _f(row[8])
        required_docs = _s(row[9])
        filing_method = _s(row[10])
        filing_url = _s(row[11])
        priority = _s(row[12]) or "P1"
        recurrence = _s(row[14])
        depends_on = _s(row[15])
        notes = _s(row[16])

        if not state or not license_type or not ob_type_raw:
            skipped += 1
            continue

        ob_name = ob_type_raw
        ob_type = _obligation_type(ob_type_raw)
        frequency = _frequency(recurrence)
        due_month = _parse_month(due_rule)
        due_day = _parse_day(due_rule)

        try:
            days_reminder = int(reminder_raw.split(",")[0]) if reminder_raw else 60
        except (ValueError, IndexError):
            days_reminder = 60

        cur.execute("""
            INSERT INTO obligation_templates (
                state, license_type, workflow, obligation_name, obligation_type,
                description, trigger_type, frequency,
                due_month, due_day, days_before_due_reminder,
                responsible_party, filing_fee, agency_url,
                required_documents, filing_method, priority, depends_on,
                notes, active
            ) VALUES (
                %s, %s, %s, %s, %s,
                %s, %s, %s,
                %s, %s, %s,
                'EASE Team', %s, %s,
                %s, %s, %s, %s,
                %s, true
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
        """, (
            state, license_type, workflow or "New Application", ob_name, ob_type,
            description or None, trigger_type or None, frequency,
            due_month, due_day, days_reminder,
            filing_fee, filing_url or None,
            required_docs or None, filing_method or None, priority, depends_on or None,
            notes or None,
        ))
        upserted += 1

    conn.commit()
    cur.close()
    conn.close()
    log.info("Reseeded obligation_templates: %d upserted, %d skipped", upserted, skipped)


def main():
    logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")
    parser = argparse.ArgumentParser(description="Re-seed obligation_templates")
    parser.add_argument("--xlsx", default=DEFAULT_XLSX, help="Path to Combined_NMLS_Database.xlsx")
    parser.add_argument("--db-url", default=os.environ.get("DATABASE_URL", ""), help="PostgreSQL URL")
    args = parser.parse_args()

    if not args.db_url:
        print("ERROR: Set DATABASE_URL env var or pass --db-url", file=sys.stderr)
        sys.exit(1)

    reseed(args.xlsx, args.db_url)


if __name__ == "__main__":
    main()
