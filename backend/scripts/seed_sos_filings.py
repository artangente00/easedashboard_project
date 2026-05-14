"""ERA-105 — Seed sos_filings from Elite RA Excel workbooks.

Imports ALL filing types into the unified sos_filings table:
  1. Corp Annual Report        (52 jurisdictions)
  2. LLC Annual Report          (52 jurisdictions)
  3. DBA / Trade Name           (52 jurisdictions)
  4. Amendment                  (4-way split × 52)
  5. Change of Agent            (4-way split × 52)
  6. Dissolution                (LLC + Corp × 52)
  7. Withdrawal                 (LLC + Corp × 52)
  8. Certificate of Good Standing (51 jurisdictions)
  9. Miscellaneous Filings      (17 categories)
  10. Territory placeholders     (PR, GU, VI, AS, MP)

Usage:
    python -m scripts.seed_sos_filings --tenant-id <UUID> [--db-url URL]

Sources:
    - Elite_RA_Master_Data_All_States.xlsx  ("Annual Report Rules", "DBA Trade Name Fees")
    - Elite_RA_Additional_Services_Master_Final.xlsx  (Amendment, Change of Agent,
      Dissolution, Withdrawal, Certificate of Good Standing, Miscellaneous Filings,
      Verification Log, Special Handling States)
"""
from __future__ import annotations

import argparse
import logging
import os
import re
import sys
from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation

import openpyxl
import psycopg2
from psycopg2.extras import execute_values

log = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# File paths
# ---------------------------------------------------------------------------
MASTER_XLSX = os.path.expanduser(
    "~/Desktop/EASE Dashboard_v2/Elite Registered Agents/"
    "Elite_RA_Master_Data_All_States.xlsx"
)
ADDITIONAL_XLSX = os.path.expanduser(
    "~/Desktop/EASE Dashboard_v2/Elite Registered Agents/"
    "Elite_RA_Additional_Services_Master_Final.xlsx"
)

# ---------------------------------------------------------------------------
# Jurisdiction lookup
# ---------------------------------------------------------------------------
STATE_CODES: dict[str, str] = {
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
    "Puerto Rico": "PR", "Guam": "GU", "U.S. Virgin Islands": "VI",
    "American Samoa": "AS", "Northern Mariana Islands": "MP",
}
CODE_TO_NAME: dict[str, str] = {v: k for k, v in STATE_CODES.items()}

VALID_FILING_TYPES = {
    "registered_agent", "corp_annual_report", "llc_annual_report",
    "dba_trade_name", "amendment", "change_of_agent", "dissolution",
    "withdrawal", "foreign_qualification", "conversion",
    "reinstatement", "certificate_of_good_standing", "miscellaneous", "other",
}

TERRITORIES = {"PR", "GU", "VI", "AS", "MP"}

# States where Certificate of Good Standing has a different name
CGS_DISPLAY_NAMES: dict[str, str] = {
    "AL": "Certificate of Existence",
    "GA": "Certificate of Existence",
    "ID": "Certificate of Existence",
    "IN": "Certificate of Existence",
    "KY": "Certificate of Existence",
    "MT": "Certificate of Existence",
    "NC": "Certificate of Existence",
    "OR": "Certificate of Existence",
    "SC": "Certificate of Existence",
    "TN": "Certificate of Existence",
    "WA": "Certificate of Existence",
    "CA": "Certificate of Status",
    "FL": "Certificate of Status",
    "MD": "Certificate of Status",
    "WI": "Certificate of Status",
    "CT": "Certificate of Legal Existence",
}

# DBA publication-required states
DBA_PUBLICATION_STATES = {"FL", "MN", "NE", "GA", "AZ", "NY", "PA"}

# DBA county-level states (county_or_locality set)
DBA_COUNTY_STATES = {"CA", "CT", "DE", "MA", "NV", "NC"}

# Change of Agent $0 states
COA_ZERO_FEE_STATES = {"ID", "WA", "VA", "MT", "AR", "IN", "IA", "OR"}

# Dissolution $0 states
DISSOLUTION_ZERO_LLC = {"CA", "GA", "UT"}
DISSOLUTION_ZERO_CORP = {"CA", "GA", "UT", "CT"}

# Withdrawal $0 states
WITHDRAWAL_ZERO_STATES = {"CA", "UT"}


# ---------------------------------------------------------------------------
# Helper: cell coercion
# ---------------------------------------------------------------------------
def _s(v) -> str:
    if v is None:
        return ""
    return str(v).strip()


def _fee(v) -> Decimal | None:
    """Parse a fee cell into Decimal. Handles $-prefixed, 'N/A', 'Varies', ranges."""
    if v is None:
        return None
    s = str(v).strip().replace(",", "")
    if not s or s.upper() in ("N/A", "VARIES", "NONE", ""):
        return None
    # Strip leading $
    s = s.lstrip("$")
    # Handle "X minimum" patterns
    s = re.sub(r"\s*(minimum|min).*", "", s, flags=re.IGNORECASE)
    # Handle range like "$25-$125" — take the lower bound
    if "-" in s and not s.startswith("-"):
        parts = s.split("-")
        s = parts[0].strip().lstrip("$")
    try:
        d = Decimal(s)
        if d < 0:
            return None
        return d
    except (InvalidOperation, ValueError):
        return None


def _parse_fee_details(text: str) -> dict:
    """Parse fee detail text like '$128 Standard filing 5 days (Paper or Online); $216 Expedited 3 days'
    into structured fields: fee_standard, fee_expedited, fee_same_day, processing_days_standard,
    processing_days_expedited, processing_days_same_day, filing methods, fee_notes."""
    result: dict = {
        "fee_standard": None,
        "fee_expedited": None,
        "fee_same_day": None,
        "fee_online": None,
        "processing_days_standard": None,
        "processing_days_expedited": None,
        "processing_days_same_day": None,
        "same_day_available": False,
        "filing_method_online": False,
        "filing_method_paper": False,
        "filing_method_fax": False,
        "fee_notes": text if text else None,
    }
    if not text:
        return result

    text_lower = text.lower()

    # Detect filing methods from the text
    if "online" in text_lower:
        result["filing_method_online"] = True
    if "paper" in text_lower or "mail" in text_lower:
        result["filing_method_paper"] = True
    if "fax" in text_lower:
        result["filing_method_fax"] = True
    if not result["filing_method_online"] and not result["filing_method_paper"]:
        result["filing_method_paper"] = True  # default

    # Split by semicolons to get individual tier entries
    segments = re.split(r"[;]", text)

    for seg in segments:
        seg = seg.strip()
        if not seg:
            continue

        # Extract fee amount
        fee_match = re.search(r"\$\s*([\d,.]+)", seg)
        fee_val = None
        if fee_match:
            try:
                fee_val = Decimal(fee_match.group(1).replace(",", ""))
            except (InvalidOperation, ValueError):
                pass

        # Extract processing days
        days_match = re.search(r"(\d+)\s*(?:business\s+)?days?", seg, re.IGNORECASE)
        days_val = None
        if days_match:
            try:
                days_val = int(days_match.group(1))
            except ValueError:
                pass

        seg_lower = seg.lower()

        if "same day" in seg_lower or "same-day" in seg_lower or "instant" in seg_lower:
            result["fee_same_day"] = fee_val
            result["processing_days_same_day"] = days_val or 0
            result["same_day_available"] = True
        elif "expedited" in seg_lower or "expedite" in seg_lower or "rush" in seg_lower:
            result["fee_expedited"] = fee_val
            result["processing_days_expedited"] = days_val
        elif "24 hr" in seg_lower or "24hr" in seg_lower or "1 hour" in seg_lower:
            result["fee_same_day"] = fee_val
            result["processing_days_same_day"] = days_val or 1
            result["same_day_available"] = True
        elif fee_val is not None and result["fee_standard"] is None:
            result["fee_standard"] = fee_val
            result["processing_days_standard"] = days_val

    return result


def _state_code(name: str) -> str | None:
    """Resolve state name to 2-letter code. Handles variants like 'California | County Level'."""
    name = name.strip()
    # Handle "State | Level" patterns
    if "|" in name:
        name = name.split("|")[0].strip()
    if " (" in name:
        name = name.split(" (")[0].strip()
    return STATE_CODES.get(name)


def _state_name(code: str) -> str:
    return CODE_TO_NAME.get(code, code)


# ---------------------------------------------------------------------------
# Upsert SQL
# ---------------------------------------------------------------------------
UPSERT_SQL = """
INSERT INTO sos_filings (
    tenant_id, state_code, state_name, county_or_locality,
    filing_type, entity_type_applicability, domestic_foreign, display_name,
    fee_standard, fee_expedited, fee_same_day, fee_online, fee_notes,
    processing_days_standard, processing_days_expedited, processing_days_same_day,
    same_day_available,
    filing_method_online, filing_method_paper, filing_method_fax,
    filing_frequency, filing_pattern, fixed_month, fixed_day,
    biennial_parity, grace_period_days, no_filing_required,
    required_forms, filing_agency, agency_url, notes,
    publication_required, is_active, fee_last_verified, verification_source
) VALUES %s
ON CONFLICT (tenant_id, state_code, filing_type,
             entity_type_applicability, domestic_foreign, county_or_locality)
DO UPDATE SET
    state_name              = EXCLUDED.state_name,
    display_name            = EXCLUDED.display_name,
    fee_standard            = EXCLUDED.fee_standard,
    fee_expedited           = EXCLUDED.fee_expedited,
    fee_same_day            = EXCLUDED.fee_same_day,
    fee_online              = EXCLUDED.fee_online,
    fee_notes               = EXCLUDED.fee_notes,
    processing_days_standard  = EXCLUDED.processing_days_standard,
    processing_days_expedited = EXCLUDED.processing_days_expedited,
    processing_days_same_day  = EXCLUDED.processing_days_same_day,
    same_day_available      = EXCLUDED.same_day_available,
    filing_method_online    = EXCLUDED.filing_method_online,
    filing_method_paper     = EXCLUDED.filing_method_paper,
    filing_method_fax       = EXCLUDED.filing_method_fax,
    filing_frequency        = EXCLUDED.filing_frequency,
    filing_pattern          = EXCLUDED.filing_pattern,
    fixed_month             = EXCLUDED.fixed_month,
    fixed_day               = EXCLUDED.fixed_day,
    biennial_parity         = EXCLUDED.biennial_parity,
    grace_period_days       = EXCLUDED.grace_period_days,
    no_filing_required      = EXCLUDED.no_filing_required,
    required_forms          = EXCLUDED.required_forms,
    filing_agency           = EXCLUDED.filing_agency,
    agency_url              = EXCLUDED.agency_url,
    notes                   = EXCLUDED.notes,
    publication_required    = EXCLUDED.publication_required,
    is_active               = EXCLUDED.is_active,
    fee_last_verified       = EXCLUDED.fee_last_verified,
    verification_source     = EXCLUDED.verification_source,
    updated_at              = NOW()
"""

# Template for each row value
ROW_TEMPLATE = (
    "(%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, "
    "%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)"
)


def _make_row(
    tenant_id: str,
    state_code: str,
    filing_type: str,
    entity_type: str,
    domestic_foreign: str,
    *,
    display_name: str | None = None,
    fee_standard: Decimal | None = None,
    fee_expedited: Decimal | None = None,
    fee_same_day: Decimal | None = None,
    fee_online: Decimal | None = None,
    fee_notes: str | None = None,
    processing_days_standard: int | None = None,
    processing_days_expedited: int | None = None,
    processing_days_same_day: int | None = None,
    same_day_available: bool = False,
    filing_method_online: bool = False,
    filing_method_paper: bool = True,
    filing_method_fax: bool = False,
    filing_frequency: str | None = None,
    filing_pattern: str | None = None,
    fixed_month: int | None = None,
    fixed_day: int | None = None,
    biennial_parity: str | None = None,
    grace_period_days: int = 0,
    no_filing_required: bool = False,
    required_forms: str | None = None,
    filing_agency: str = "Secretary of State",
    agency_url: str | None = None,
    notes: str | None = None,
    publication_required: bool = False,
    county_or_locality: str | None = None,
    fee_last_verified: datetime | None = None,
    verification_source: str | None = None,
) -> tuple:
    # Use empty string instead of NULL for county_or_locality so UNIQUE constraint works
    # (PostgreSQL treats NULL != NULL in unique constraints)
    return (
        tenant_id, state_code, _state_name(state_code), county_or_locality or "",
        filing_type, entity_type, domestic_foreign, display_name,
        fee_standard, fee_expedited, fee_same_day, fee_online, fee_notes,
        processing_days_standard, processing_days_expedited, processing_days_same_day,
        same_day_available,
        filing_method_online, filing_method_paper, filing_method_fax,
        filing_frequency, filing_pattern, fixed_month, fixed_day,
        biennial_parity, grace_period_days, no_filing_required,
        required_forms, filing_agency, agency_url, notes,
        publication_required, True, fee_last_verified, verification_source,
    )


# ---------------------------------------------------------------------------
# Annual report pattern / frequency parsing
# ---------------------------------------------------------------------------
def _parse_frequency(raw: str) -> str | None:
    if not raw:
        return None
    low = raw.lower().strip()
    if "biennial" in low:
        return "biennial"
    if "annual" in low:
        return "annual"
    return raw.strip() if raw.strip() else None


def _parse_pattern(raw: str) -> str | None:
    if not raw:
        return None
    low = raw.lower().strip()
    if "anniversary" in low:
        return "anniversary"
    if "fixed" in low:
        return "fixed_date"
    if "fiscal" in low:
        return "fiscal_year_based"
    if "biennial" in low:
        return "biennial"
    return raw.strip() if raw.strip() else None


def _parse_due_month(due_str: str) -> int | None:
    if not due_str:
        return None
    months = {
        "january": 1, "february": 2, "march": 3, "april": 4,
        "may": 5, "june": 6, "july": 7, "august": 8,
        "september": 9, "october": 10, "november": 11, "december": 12,
        "jan": 1, "feb": 2, "mar": 3, "apr": 4,
        "jun": 6, "jul": 7, "aug": 8, "sep": 9, "oct": 10, "nov": 11, "dec": 12,
    }
    low = due_str.lower()
    for name, num in months.items():
        if name in low:
            return num
    # Try parsing a date like "2025-01-02"
    date_match = re.search(r"(\d{4})-(\d{2})-(\d{2})", due_str)
    if date_match:
        return int(date_match.group(2))
    return None


def _parse_due_day(due_str: str) -> int | None:
    if not due_str:
        return None
    # Common patterns: "April 15th", "by the 15th day", "2025-04-15"
    date_match = re.search(r"(\d{4})-(\d{2})-(\d{2})", due_str)
    if date_match:
        return int(date_match.group(3))
    day_match = re.search(r"(\d{1,2})(?:st|nd|rd|th)?\s*(?:day|of|$)", due_str, re.IGNORECASE)
    if day_match:
        d = int(day_match.group(1))
        if 1 <= d <= 31:
            return d
    return None


# ---------------------------------------------------------------------------
# 1 & 2: Annual Reports (Corp + LLC)
# ---------------------------------------------------------------------------
def seed_annual_reports(wb, tenant_id: str) -> list[tuple]:
    ws = wb["Annual Report Rules"]
    rows_out = []

    for row in ws.iter_rows(min_row=2, values_only=True):
        state_name_raw = _s(row[0])
        if not state_name_raw:
            continue
        code = _state_code(state_name_raw)
        if not code:
            log.warning("Unknown state in Annual Report Rules: %s", state_name_raw)
            continue

        # Columns: State, ReportType(LLC), DueDate(LLC), Freq(LLC),
        #          ReportType(Corp), DueDate(Corp), Freq(Corp),
        #          FeeLLCDom, FeeLLCFor, FeeCorpDom, FeeCorpFor,
        #          DueDatePattern, Notes, VerificationStatus, FixesApplied
        llc_type = _s(row[1])
        llc_due = _s(row[2])
        llc_freq_raw = _s(row[3])
        corp_type = _s(row[4])
        corp_due = _s(row[5])
        corp_freq_raw = _s(row[6])
        fee_llc_dom = _fee(row[7])
        fee_llc_for = _fee(row[8])
        fee_corp_dom = _fee(row[9])
        fee_corp_for = _fee(row[10])
        pattern_raw = _s(row[11])
        notes = _s(row[12])
        verification = _s(row[13])

        llc_freq = _parse_frequency(llc_freq_raw)
        corp_freq = _parse_frequency(corp_freq_raw)
        pattern = _parse_pattern(pattern_raw)

        # Special cases
        is_az = code == "AZ"
        is_oh = code == "OH"
        is_mo_llc_no_file = code == "MO"  # MO LLCs have no filing requirement
        is_ok_corp_no_file = code == "OK"  # OK domestic corps have no annual report

        # LLC Annual Report - Domestic
        llc_no_filing = (
            is_az or is_oh
            or is_mo_llc_no_file
            or llc_type.upper() in ("N/A", "")
            or (fee_llc_dom is None and fee_llc_for is None and llc_freq is None)
        )

        llc_display = llc_type if llc_type and llc_type.upper() != "N/A" else "Annual Report"

        rows_out.append(_make_row(
            tenant_id, code, "llc_annual_report", "llc", "domestic",
            display_name=llc_display,
            fee_standard=fee_llc_dom,
            filing_frequency=llc_freq or ("biennial" if code == "CA" else None),
            filing_pattern=pattern,
            fixed_month=_parse_due_month(llc_due),
            fixed_day=_parse_due_day(llc_due),
            no_filing_required=llc_no_filing,
            notes=notes if notes and notes.upper() != "N/A" else None,
            verification_source=f"Elite_RA_Master_Data - Annual Report Rules ({verification})",
        ))

        # LLC Annual Report - Foreign
        rows_out.append(_make_row(
            tenant_id, code, "llc_annual_report", "llc", "foreign",
            display_name=llc_display,
            fee_standard=fee_llc_for,
            filing_frequency=llc_freq or ("biennial" if code == "CA" else None),
            filing_pattern=pattern,
            fixed_month=_parse_due_month(llc_due),
            fixed_day=_parse_due_day(llc_due),
            no_filing_required=llc_no_filing,
            notes=notes if notes and notes.upper() != "N/A" else None,
            verification_source=f"Elite_RA_Master_Data - Annual Report Rules ({verification})",
        ))

        # Corp Annual Report - Domestic
        corp_no_filing = (
            is_oh
            or (is_ok_corp_no_file and corp_type.upper() in ("N/A", ""))
            or (corp_type.upper() in ("N/A", "") and fee_corp_dom is None and corp_freq is None)
        )
        corp_display = corp_type if corp_type and corp_type.upper() != "N/A" else "Annual Report"

        rows_out.append(_make_row(
            tenant_id, code, "corp_annual_report", "corp", "domestic",
            display_name=corp_display,
            fee_standard=fee_corp_dom,
            filing_frequency=corp_freq,
            filing_pattern=pattern,
            fixed_month=_parse_due_month(corp_due),
            fixed_day=_parse_due_day(corp_due),
            no_filing_required=corp_no_filing,
            notes=notes if notes and notes.upper() != "N/A" else None,
            verification_source=f"Elite_RA_Master_Data - Annual Report Rules ({verification})",
        ))

        # Corp Annual Report - Foreign
        rows_out.append(_make_row(
            tenant_id, code, "corp_annual_report", "corp", "foreign",
            display_name=corp_display,
            fee_standard=fee_corp_for,
            filing_frequency=corp_freq,
            filing_pattern=pattern,
            fixed_month=_parse_due_month(corp_due),
            fixed_day=_parse_due_day(corp_due),
            no_filing_required=corp_no_filing,
            notes=notes if notes and notes.upper() != "N/A" else None,
            verification_source=f"Elite_RA_Master_Data - Annual Report Rules ({verification})",
        ))

    log.info("Annual Reports: %d rows prepared", len(rows_out))
    return rows_out


# ---------------------------------------------------------------------------
# 3: DBA / Trade Name
# ---------------------------------------------------------------------------
def seed_dba_trade_name(wb, tenant_id: str) -> list[tuple]:
    ws = wb["DBA Trade Name Fees"]
    rows_out = []

    for row in ws.iter_rows(min_row=2, values_only=True):
        state_name_raw = _s(row[0])
        if not state_name_raw:
            continue
        code = _state_code(state_name_raw)
        if not code:
            log.warning("Unknown state in DBA tab: %s", state_name_raw)
            continue

        filing_level = _s(row[1])  # State, County, City
        fee_raw = _s(row[2])
        form_name = _s(row[3])
        pub_required_raw = _s(row[4])
        dba_allowed = _s(row[5])
        notes = _s(row[6])

        # Skip states that don't allow DBAs
        no_filing = dba_allowed.upper() == "NO"

        fee = _fee(fee_raw)

        # Parse fee for range patterns (e.g. "$25-$125")
        fee_expedited = None
        if fee_raw and "-" in fee_raw.replace("$", "") and fee is not None:
            parts = fee_raw.replace("$", "").split("-")
            if len(parts) == 2:
                try:
                    fee_expedited = Decimal(parts[1].strip().split()[0])
                except (InvalidOperation, ValueError):
                    pass

        pub_required = (
            pub_required_raw.upper() == "YES"
            or code in DBA_PUBLICATION_STATES
        )

        county = None
        if code in DBA_COUNTY_STATES or "county" in filing_level.lower() or "city" in filing_level.lower():
            county = filing_level if filing_level.upper() not in ("STATE", "") else "County Level"

        rows_out.append(_make_row(
            tenant_id, code, "dba_trade_name", "all", "both",
            display_name=form_name or "DBA / Trade Name",
            fee_standard=fee,
            fee_expedited=fee_expedited,
            no_filing_required=no_filing,
            publication_required=pub_required,
            county_or_locality=county,
            notes=notes or None,
            required_forms=form_name or None,
            verification_source="Elite_RA_Master_Data - DBA Trade Name Fees",
        ))

    log.info("DBA Trade Name: %d rows prepared", len(rows_out))
    return rows_out


# ---------------------------------------------------------------------------
# 4-way split helper (Amendment, Change of Agent)
# ---------------------------------------------------------------------------
def _seed_4way_split(
    ws,
    tenant_id: str,
    filing_type: str,
    source_label: str,
) -> list[tuple]:
    """Parse a tab with columns:
    State | LLC Dom Fee | LLC Dom Details | LLC For Fee | LLC For Details |
    Corp Dom Fee | Corp Dom Details | Corp For Fee | Corp For Details
    """
    rows_out = []
    splits = [
        ("llc", "domestic", 1, 2),
        ("llc", "foreign", 3, 4),
        ("corp", "domestic", 5, 6),
        ("corp", "foreign", 7, 8),
    ]

    for row in ws.iter_rows(min_row=2, values_only=True):
        state_name_raw = _s(row[0])
        if not state_name_raw:
            continue
        code = _state_code(state_name_raw)
        if not code:
            log.warning("Unknown state in %s: %s", source_label, state_name_raw)
            continue

        for entity, dom_for, fee_col, detail_col in splits:
            fee_val = _fee(row[fee_col])
            detail_text = _s(row[detail_col])

            # Parse the full detail text for speed tiers & methods
            parsed = _parse_fee_details(detail_text)

            # Use the parsed standard fee if we got one, otherwise fall back to the fee column
            fee_std = parsed["fee_standard"] if parsed["fee_standard"] is not None else fee_val

            # Flag $0 states for change_of_agent
            if filing_type == "change_of_agent" and code in COA_ZERO_FEE_STATES:
                fee_std = Decimal("0")
                if not detail_text:
                    detail_text = "$0 - no charge for agent change"

            rows_out.append(_make_row(
                tenant_id, code, filing_type, entity, dom_for,
                display_name=filing_type.replace("_", " ").title(),
                fee_standard=fee_std,
                fee_expedited=parsed["fee_expedited"],
                fee_same_day=parsed["fee_same_day"],
                fee_notes=parsed["fee_notes"],
                processing_days_standard=parsed["processing_days_standard"],
                processing_days_expedited=parsed["processing_days_expedited"],
                processing_days_same_day=parsed["processing_days_same_day"],
                same_day_available=parsed["same_day_available"],
                filing_method_online=parsed["filing_method_online"],
                filing_method_paper=parsed["filing_method_paper"],
                filing_method_fax=parsed["filing_method_fax"],
                verification_source=f"Elite_RA_Additional_Services - {source_label}",
            ))

    log.info("%s: %d rows prepared", source_label, len(rows_out))
    return rows_out


# ---------------------------------------------------------------------------
# 6 & 7: Dissolution / Withdrawal (2-way: LLC + Corp)
# ---------------------------------------------------------------------------
def _seed_2way_split(
    ws,
    tenant_id: str,
    filing_type: str,
    source_label: str,
    zero_llc_states: set[str] | None = None,
    zero_corp_states: set[str] | None = None,
) -> list[tuple]:
    """Parse a tab with columns:
    State | LLC Fee | LLC Details | Corp Fee | Corp Details
    """
    rows_out = []
    splits = [
        ("llc", "both", 1, 2, zero_llc_states or set()),
        ("corp", "both", 3, 4, zero_corp_states or set()),
    ]

    for row in ws.iter_rows(min_row=2, values_only=True):
        state_name_raw = _s(row[0])
        if not state_name_raw:
            continue
        code = _state_code(state_name_raw)
        if not code:
            log.warning("Unknown state in %s: %s", source_label, state_name_raw)
            continue

        for entity, dom_for, fee_col, detail_col, zero_states in splits:
            fee_val = _fee(row[fee_col])
            detail_text = _s(row[detail_col])
            parsed = _parse_fee_details(detail_text)

            fee_std = parsed["fee_standard"] if parsed["fee_standard"] is not None else fee_val

            if code in zero_states:
                fee_std = Decimal("0")

            rows_out.append(_make_row(
                tenant_id, code, filing_type, entity, dom_for,
                display_name=filing_type.replace("_", " ").title(),
                fee_standard=fee_std,
                fee_expedited=parsed["fee_expedited"],
                fee_same_day=parsed["fee_same_day"],
                fee_notes=parsed["fee_notes"],
                processing_days_standard=parsed["processing_days_standard"],
                processing_days_expedited=parsed["processing_days_expedited"],
                processing_days_same_day=parsed["processing_days_same_day"],
                same_day_available=parsed["same_day_available"],
                filing_method_online=parsed["filing_method_online"],
                filing_method_paper=parsed["filing_method_paper"],
                filing_method_fax=parsed["filing_method_fax"],
                verification_source=f"Elite_RA_Additional_Services - {source_label}",
            ))

    log.info("%s: %d rows prepared", source_label, len(rows_out))
    return rows_out


# ---------------------------------------------------------------------------
# 8: Certificate of Good Standing
# ---------------------------------------------------------------------------
def seed_certificate_of_good_standing(wb, tenant_id: str) -> list[tuple]:
    ws = wb["Certificate of Good Standing"]
    rows_out = []

    for row in ws.iter_rows(min_row=2, values_only=True):
        state_name_raw = _s(row[0])
        if not state_name_raw:
            continue
        code = _state_code(state_name_raw)
        if not code:
            log.warning("Unknown state in CGS tab: %s", state_name_raw)
            continue

        doc_name = _s(row[1])
        fee_std = _fee(row[2])
        fee_exp = _fee(row[3])
        online_avail = _s(row[4]).upper() == "YES"
        portal_url = _s(row[5])
        std_processing = _s(row[6])
        exp_processing = _s(row[7])
        filing_method_raw = _s(row[8])
        notes = _s(row[11])

        # Use the canonical display name mapping
        display = CGS_DISPLAY_NAMES.get(code, "Certificate of Good Standing")
        # If the spreadsheet has a specific name, prefer it
        if doc_name and doc_name not in ("", "N/A"):
            display = doc_name

        # Parse processing days from text
        std_days = None
        exp_days = None
        same_day = False

        days_match = re.search(r"(\d+)", std_processing)
        if days_match:
            std_days = int(days_match.group(1))
        if "immediate" in std_processing.lower() or "instant" in std_processing.lower():
            std_days = 0
            same_day = True

        days_match = re.search(r"(\d+)", exp_processing)
        if days_match:
            exp_days = int(days_match.group(1))
        if "same day" in exp_processing.lower() or "instant" in exp_processing.lower():
            exp_days = 0
            same_day = True

        method_online = online_avail or "online" in filing_method_raw.lower()
        method_paper = "mail" in filing_method_raw.lower() or "paper" in filing_method_raw.lower()
        method_fax = "fax" in filing_method_raw.lower()

        rows_out.append(_make_row(
            tenant_id, code, "certificate_of_good_standing", "all", "both",
            display_name=display,
            fee_standard=fee_std,
            fee_expedited=fee_exp,
            same_day_available=same_day,
            processing_days_standard=std_days,
            processing_days_expedited=exp_days,
            processing_days_same_day=0 if same_day else None,
            filing_method_online=method_online,
            filing_method_paper=method_paper,
            filing_method_fax=method_fax,
            agency_url=portal_url or None,
            notes=notes or None,
            verification_source="Elite_RA_Additional_Services - Certificate of Good Standing",
        ))

    log.info("Certificate of Good Standing: %d rows prepared", len(rows_out))
    return rows_out


# ---------------------------------------------------------------------------
# 9: Miscellaneous Filings
# ---------------------------------------------------------------------------
def seed_miscellaneous(wb, tenant_id: str) -> list[tuple]:
    ws = wb["Miscellaneous Filings"]
    rows_out = []

    # We create template records — one per category, not per state
    for row in ws.iter_rows(min_row=2, values_only=True):
        category = _s(row[0])
        filing_type_name = _s(row[1])
        description = _s(row[2])
        common_states = _s(row[3])
        fee_range = _s(row[4])
        elite_fee = _s(row[5])
        handling = _s(row[6])
        pre_approval = _s(row[7])
        turnaround = _s(row[8])
        notes_raw = _s(row[9])

        if not category:
            continue

        # Parse fee range for a representative standard fee
        fee_std = _fee(fee_range.split("-")[0].strip()) if fee_range and "-" in fee_range else _fee(fee_range)

        notes_text = (
            f"Category: {category} | Type: {filing_type_name}\n"
            f"Description: {description}\n"
            f"Common States: {common_states}\n"
            f"Fee Range: {fee_range} | Elite RA Fee: ${elite_fee}\n"
            f"Handling: {handling}\n"
            f"Pre-Approval: {pre_approval} | Turnaround: {turnaround}"
        )
        if notes_raw:
            notes_text += f"\nNotes: {notes_raw}"

        # Create a template record under state_code 'US' (federal/template)
        rows_out.append(_make_row(
            tenant_id, "US", "miscellaneous", "all", "both",
            display_name=f"{category} - {filing_type_name}",
            fee_standard=fee_std,
            fee_notes=f"Range: {fee_range}" if fee_range else None,
            notes=notes_text,
            county_or_locality=category,  # use county field to differentiate categories
            verification_source="Elite_RA_Additional_Services - Miscellaneous Filings",
        ))

    log.info("Miscellaneous Filings: %d template rows prepared", len(rows_out))
    return rows_out


# ---------------------------------------------------------------------------
# 10: Territories
# ---------------------------------------------------------------------------
def seed_territories(tenant_id: str, dba_rows: list[tuple]) -> list[tuple]:
    """Create placeholder/partial records for territories.
    Puerto Rico may already have DBA data from the spreadsheet.
    """
    rows_out = []
    territory_info = {
        "PR": {"name": "Puerto Rico", "notes": "Partial data available from Elite RA spreadsheets"},
        "GU": {"name": "Guam", "notes": "Research Needed"},
        "VI": {"name": "U.S. Virgin Islands", "notes": "Research Needed"},
        "AS": {"name": "American Samoa", "notes": "Research Needed"},
        "MP": {"name": "Northern Mariana Islands", "notes": "Research Needed"},
    }

    filing_types = [
        "corp_annual_report", "llc_annual_report", "amendment",
        "change_of_agent", "dissolution", "withdrawal",
        "certificate_of_good_standing",
    ]

    # Check which territory+filing combos we already have from spreadsheet parsing
    existing_keys = set()
    for r in dba_rows:
        # tuple position: (tenant_id, state_code, state_name, county, filing_type, entity, dom_for, ...)
        existing_keys.add((r[1], r[4]))  # (state_code, filing_type)

    for code, info in territory_info.items():
        for ft in filing_types:
            if (code, ft) in existing_keys:
                continue

            entity = "all"
            dom_for = "both"
            if ft in ("corp_annual_report",):
                entity = "corp"
            elif ft in ("llc_annual_report",):
                entity = "llc"

            # For 4-way split types, create domestic + foreign
            if ft in ("amendment", "change_of_agent"):
                for ent in ("llc", "corp"):
                    for df in ("domestic", "foreign"):
                        rows_out.append(_make_row(
                            tenant_id, code, ft, ent, df,
                            display_name=ft.replace("_", " ").title(),
                            notes=info["notes"],
                            no_filing_required=False,
                            verification_source="Placeholder - Research Needed",
                        ))
            elif ft in ("dissolution", "withdrawal"):
                for ent in ("llc", "corp"):
                    rows_out.append(_make_row(
                        tenant_id, code, ft, ent, "both",
                        display_name=ft.replace("_", " ").title(),
                        notes=info["notes"],
                        no_filing_required=False,
                        verification_source="Placeholder - Research Needed",
                    ))
            elif ft in ("corp_annual_report",):
                for df in ("domestic", "foreign"):
                    rows_out.append(_make_row(
                        tenant_id, code, ft, "corp", df,
                        display_name="Annual Report",
                        notes=info["notes"],
                        no_filing_required=False,
                        verification_source="Placeholder - Research Needed",
                    ))
            elif ft in ("llc_annual_report",):
                for df in ("domestic", "foreign"):
                    rows_out.append(_make_row(
                        tenant_id, code, ft, "llc", df,
                        display_name="Annual Report",
                        notes=info["notes"],
                        no_filing_required=False,
                        verification_source="Placeholder - Research Needed",
                    ))
            else:
                rows_out.append(_make_row(
                    tenant_id, code, ft, entity, dom_for,
                    display_name=ft.replace("_", " ").title(),
                    notes=info["notes"],
                    no_filing_required=False,
                    verification_source="Placeholder - Research Needed",
                ))

    log.info("Territories: %d placeholder rows prepared", len(rows_out))
    return rows_out


# ---------------------------------------------------------------------------
# Validation
# ---------------------------------------------------------------------------
def validate_rows(rows: list[tuple]) -> tuple[list[tuple], list[str]]:
    valid = []
    errors = []
    all_codes = set(STATE_CODES.values()) | {"US"}

    for i, r in enumerate(rows):
        state_code = r[1]
        filing_type = r[4]
        entity_type = r[5]
        dom_for = r[6]
        fee_std = r[8]
        fee_exp = r[9]
        fee_same = r[10]

        issues = []

        if state_code not in all_codes:
            issues.append(f"Invalid state_code: {state_code}")

        if filing_type not in VALID_FILING_TYPES:
            issues.append(f"Invalid filing_type: {filing_type}")

        if dom_for not in ("domestic", "foreign", "both"):
            issues.append(f"Invalid domestic_foreign: {dom_for}")

        for label, val in [("fee_standard", fee_std), ("fee_expedited", fee_exp), ("fee_same_day", fee_same)]:
            if val is not None and val < 0:
                issues.append(f"Negative {label}: {val}")

        if issues:
            errors.append(f"Row {i}: state={state_code}, type={filing_type} — {'; '.join(issues)}")
        else:
            valid.append(r)

    return valid, errors


# ---------------------------------------------------------------------------
# Main seed function
# ---------------------------------------------------------------------------
def seed(tenant_id: str, db_url: str):
    log.info("Opening workbooks...")

    if not os.path.exists(MASTER_XLSX):
        log.error("Master workbook not found: %s", MASTER_XLSX)
        sys.exit(1)
    if not os.path.exists(ADDITIONAL_XLSX):
        log.error("Additional Services workbook not found: %s", ADDITIONAL_XLSX)
        sys.exit(1)

    wb_master = openpyxl.load_workbook(MASTER_XLSX, read_only=True)
    wb_addl = openpyxl.load_workbook(ADDITIONAL_XLSX, read_only=True)

    all_rows: list[tuple] = []

    # 1 & 2: Annual Reports (Corp + LLC)
    all_rows.extend(seed_annual_reports(wb_master, tenant_id))

    # 3: DBA / Trade Name
    dba_rows = seed_dba_trade_name(wb_master, tenant_id)
    all_rows.extend(dba_rows)

    # 4: Amendment (4-way)
    all_rows.extend(_seed_4way_split(
        wb_addl["Amendment Fees"], tenant_id, "amendment", "Amendment Fees",
    ))

    # 5: Change of Agent (4-way)
    all_rows.extend(_seed_4way_split(
        wb_addl["Change of Agent Fees"], tenant_id, "change_of_agent", "Change of Agent Fees",
    ))

    # 6: Dissolution (2-way)
    all_rows.extend(_seed_2way_split(
        wb_addl["Dissolution Fees"], tenant_id, "dissolution", "Dissolution Fees",
        zero_llc_states=DISSOLUTION_ZERO_LLC,
        zero_corp_states=DISSOLUTION_ZERO_CORP,
    ))

    # 7: Withdrawal (2-way)
    all_rows.extend(_seed_2way_split(
        wb_addl["Withdrawal Fees"], tenant_id, "withdrawal", "Withdrawal Fees",
        zero_llc_states=WITHDRAWAL_ZERO_STATES,
        zero_corp_states=WITHDRAWAL_ZERO_STATES,
    ))

    # 8: Certificate of Good Standing
    all_rows.extend(seed_certificate_of_good_standing(wb_addl, tenant_id))

    # 9: Miscellaneous Filings
    all_rows.extend(seed_miscellaneous(wb_addl, tenant_id))

    # 10: Territories
    all_rows.extend(seed_territories(tenant_id, all_rows))

    wb_master.close()
    wb_addl.close()

    # Validate
    log.info("Validating %d rows...", len(all_rows))
    valid_rows, validation_errors = validate_rows(all_rows)

    if validation_errors:
        log.warning("Validation errors (%d):", len(validation_errors))
        for err in validation_errors[:20]:
            log.warning("  %s", err)
        if len(validation_errors) > 20:
            log.warning("  ... and %d more", len(validation_errors) - 20)

    # Upsert to database
    log.info("Connecting to database...")
    # Convert async URL to sync if needed
    sync_url = db_url.replace("postgresql+asyncpg://", "postgresql://")
    conn = psycopg2.connect(sync_url)
    cur = conn.cursor()

    # Check if 'US' is acceptable as state_code (for misc templates)
    # The sos_filings table uses VARCHAR(2) — 'US' fits
    log.info("Upserting %d valid rows...", len(valid_rows))

    # Count existing rows before
    cur.execute("SELECT COUNT(*) FROM sos_filings WHERE tenant_id = %s", (tenant_id,))
    before_count = cur.fetchone()[0]

    # Batch upsert
    batch_size = 100
    created = 0
    updated = 0

    for i in range(0, len(valid_rows), batch_size):
        batch = valid_rows[i:i + batch_size]
        execute_values(cur, UPSERT_SQL, batch, page_size=batch_size)
        # PostgreSQL doesn't directly distinguish insert vs update in ON CONFLICT
        # We'll compute from before/after counts

    conn.commit()

    # Count after
    cur.execute("SELECT COUNT(*) FROM sos_filings WHERE tenant_id = %s", (tenant_id,))
    after_count = cur.fetchone()[0]

    created = after_count - before_count
    updated = len(valid_rows) - created

    # Breakdown by filing type
    cur.execute("""
        SELECT filing_type, COUNT(*) as cnt
        FROM sos_filings
        WHERE tenant_id = %s
        GROUP BY filing_type
        ORDER BY cnt DESC
    """, (tenant_id,))
    type_counts = {r[0]: r[1] for r in cur.fetchall()}

    # Breakdown by state
    cur.execute("""
        SELECT COUNT(DISTINCT state_code)
        FROM sos_filings
        WHERE tenant_id = %s AND state_code != 'US'
    """, (tenant_id,))
    jurisdiction_count = cur.fetchone()[0]

    cur.close()
    conn.close()

    results = {
        "total_processed": len(all_rows),
        "valid": len(valid_rows),
        "created": created,
        "updated": updated,
        "skipped": len(all_rows) - len(valid_rows),
        "errors": len(validation_errors),
        "total_rows_in_db": after_count,
        "jurisdictions": jurisdiction_count,
        "by_filing_type": type_counts,
    }

    log.info("=" * 60)
    log.info("SEED RESULTS")
    log.info("=" * 60)
    log.info("  Total processed:   %d", results["total_processed"])
    log.info("  Valid rows:        %d", results["valid"])
    log.info("  Created (new):     %d", results["created"])
    log.info("  Updated (upsert):  %d", results["updated"])
    log.info("  Skipped (invalid): %d", results["skipped"])
    log.info("  Validation errors: %d", results["errors"])
    log.info("  Total in DB:       %d", results["total_rows_in_db"])
    log.info("  Jurisdictions:     %d", results["jurisdictions"])
    log.info("  By filing type:")
    for ft, cnt in sorted(type_counts.items()):
        log.info("    %-35s %d", ft, cnt)
    log.info("=" * 60)

    return results


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------
def _override_paths(master: str, additional: str):
    global MASTER_XLSX, ADDITIONAL_XLSX
    MASTER_XLSX = master
    ADDITIONAL_XLSX = additional


def main():
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(message)s",
        datefmt="%H:%M:%S",
    )

    parser = argparse.ArgumentParser(
        description="ERA-105: Seed sos_filings from Elite RA Excel workbooks",
    )
    parser.add_argument(
        "--tenant-id",
        required=True,
        help="UUID of the tenant to seed data for",
    )
    parser.add_argument(
        "--db-url",
        default=os.environ.get("DATABASE_URL", ""),
        help="PostgreSQL connection URL (or set DATABASE_URL env var)",
    )
    parser.add_argument(
        "--master-xlsx",
        default=MASTER_XLSX,
        help="Path to Elite_RA_Master_Data_All_States.xlsx",
    )
    parser.add_argument(
        "--additional-xlsx",
        default=ADDITIONAL_XLSX,
        help="Path to Elite_RA_Additional_Services_Master_Final.xlsx",
    )
    args = parser.parse_args()

    if not args.db_url:
        print("ERROR: Set DATABASE_URL env var or pass --db-url", file=sys.stderr)
        sys.exit(1)

    # Allow overriding paths via CLI args
    _override_paths(args.master_xlsx, args.additional_xlsx)

    seed(args.tenant_id, args.db_url)


if __name__ == "__main__":
    main()
