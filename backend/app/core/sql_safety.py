"""SQL safety utilities -- column/table name whitelist validation."""
from __future__ import annotations

import re

from fastapi import HTTPException

_IDENTIFIER_RE = re.compile(r'^[a-zA-Z_][a-zA-Z0-9_]*$')

ALLOWED_TABLES = frozenset({
    "bond_requirements_config", "mcr_state_filing_config", "state_agency_directory",
    "obligation_templates", "state_rules", "sos_filings",
    "service_orders", "tasks", "clients", "calendar_events",
    "leads", "lead_notes", "lead_activities", "lead_attachments", "lead_meetings",
    "hr_employees", "hr_pto_balances", "hr_pto_requests", "hr_time_entries",
    "hr_benefits_enrollments", "hr_checklists", "hr_checklist_items",
    "notifications", "saved_views", "loan_audits",
})

BULK_IMPORT_COLUMNS: dict[str, frozenset[str]] = {
    "bond_requirements_config": frozenset({
        "state_name", "license_name", "applies_to", "requirement_type",
        "required_bond_amount", "tier_metric_name", "tier_metric_definition",
        "tier_metric_period", "tier_condition", "filing_method", "renewal_cycle",
        "statute_citation", "notes",
    }),
    "mcr_state_filing_config": frozenset({
        "state_code", "state_name", "license_name", "filing_type",
        "filing_name", "frequency", "due_dates", "filing_method", "filing_url", "notes",
    }),
    "state_agency_directory": frozenset({
        "state_code", "primary_regulatory_agency", "agency_division",
        "agency_phone", "agency_email", "agency_website", "nmls_state_page_url",
        "online_filing_url", "secretary_of_state_website", "sos_business_filing_url",
        "registered_agent_filing_office", "dba_trade_name_filing_office", "notes",
    }),
    "obligation_templates": frozenset({
        "state", "license_type", "workflow", "obligation_name", "obligation_type",
        "frequency", "due_month", "due_day", "days_before_due_reminder", "filing_fee",
        "required_documents", "description", "priority", "depends_on", "active",
    }),
    "state_rules": frozenset({
        "state", "state_abbrev", "llc_no_report", "llc_due_date_pattern", "llc_frequency",
        "llc_fixed_month", "llc_fixed_day", "llc_biennial_parity",
        "llc_dom_fee", "llc_for_fee", "corp_no_report", "corp_due_date_pattern",
        "corp_frequency", "corp_fixed_month", "corp_fixed_day", "corp_biennial_parity",
        "corp_dom_fee", "corp_for_fee", "deadline_notes", "grace_period_days",
        "revenue_based_fee",
    }),
    "sos_filings": frozenset({
        "state_code", "state_name", "county_or_locality", "filing_type",
        "entity_type_applicability", "domestic_foreign", "display_name",
        "fee_standard", "fee_expedited", "fee_same_day", "fee_online", "fee_notes",
        "processing_days_standard", "processing_days_expedited", "processing_days_same_day",
        "same_day_available", "filing_method_online", "filing_method_paper", "filing_method_fax",
        "filing_frequency", "filing_pattern", "fixed_month", "fixed_day", "biennial_parity",
        "grace_period_days", "no_filing_required", "required_forms", "filing_agency",
        "agency_url", "notes", "publication_required", "is_active", "fee_last_verified",
        "verification_source",
    }),
}


def validate_identifier(name: str) -> str:
    """Validate that a string is a safe SQL identifier (letters, digits, underscores)."""
    if not _IDENTIFIER_RE.match(name):
        raise HTTPException(
            status_code=400,
            detail=f"Invalid identifier: {name!r}",
        )
    return name


def validate_column_names(columns: list[str], table: str) -> list[str]:
    """Validate column names against per-table whitelist for bulk import."""
    allowed = BULK_IMPORT_COLUMNS.get(table)
    if allowed is None:
        raise HTTPException(status_code=400, detail=f"Bulk import not supported for table: {table}")

    validated = []
    rejected = []
    for col in columns:
        col_clean = col.strip().lower()
        if col_clean in allowed:
            validated.append(col_clean)
        else:
            rejected.append(col)

    if rejected:
        raise HTTPException(
            status_code=400,
            detail=f"Unknown columns for {table}: {rejected}. Allowed: {sorted(allowed)}",
        )
    return validated
