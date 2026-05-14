"""Pydantic schemas for Requirements Config CRUD operations.

Used by backend/app/api/v1/endpoints/requirements_config.py for
POST/PUT/DELETE on bond_requirements_config, mcr_state_filing_config,
state_agency_directory, and obligation_templates.
"""
from __future__ import annotations

from typing import Optional

from pydantic import BaseModel


# ── Bond Requirements Config ─────────────────────────────────────────

class BondConfigCreate(BaseModel):
    state_name: str
    license_name: str
    applies_to: Optional[str] = None
    requirement_type: Optional[str] = None
    required_bond_amount: Optional[float] = None
    tier_metric_name: Optional[str] = None
    tier_metric_definition: Optional[str] = None
    tier_metric_period: Optional[str] = None
    tier_condition: Optional[str] = None
    filing_method: Optional[str] = None
    renewal_cycle: Optional[str] = None
    statute_citation: Optional[str] = None
    notes: Optional[str] = None


class BondConfigUpdate(BaseModel):
    state_name: Optional[str] = None
    license_name: Optional[str] = None
    applies_to: Optional[str] = None
    requirement_type: Optional[str] = None
    required_bond_amount: Optional[float] = None
    tier_metric_name: Optional[str] = None
    tier_metric_definition: Optional[str] = None
    tier_metric_period: Optional[str] = None
    tier_condition: Optional[str] = None
    filing_method: Optional[str] = None
    renewal_cycle: Optional[str] = None
    statute_citation: Optional[str] = None
    notes: Optional[str] = None


# ── MCR / State Filing Config ────────────────────────────────────────

class FilingConfigCreate(BaseModel):
    state_code: str
    state_name: str
    license_name: str
    filing_type: str
    filing_name: str
    frequency: Optional[str] = None
    due_dates: Optional[str] = None
    filing_method: Optional[str] = None
    filing_url: Optional[str] = None
    notes: Optional[str] = None


class FilingConfigUpdate(BaseModel):
    state_code: Optional[str] = None
    state_name: Optional[str] = None
    license_name: Optional[str] = None
    filing_type: Optional[str] = None
    filing_name: Optional[str] = None
    frequency: Optional[str] = None
    due_dates: Optional[str] = None
    filing_method: Optional[str] = None
    filing_url: Optional[str] = None
    notes: Optional[str] = None


# ── State Agency Directory ───────────────────────────────────────────

class AgencyDirectoryCreate(BaseModel):
    state_code: str
    primary_regulatory_agency: Optional[str] = None
    agency_division: Optional[str] = None
    agency_phone: Optional[str] = None
    agency_email: Optional[str] = None
    agency_website: Optional[str] = None
    nmls_state_page_url: Optional[str] = None
    online_filing_url: Optional[str] = None
    secretary_of_state_website: Optional[str] = None
    sos_business_filing_url: Optional[str] = None
    registered_agent_filing_office: Optional[str] = None
    dba_trade_name_filing_office: Optional[str] = None
    notes: Optional[str] = None


class AgencyDirectoryUpdate(BaseModel):
    state_code: Optional[str] = None
    primary_regulatory_agency: Optional[str] = None
    agency_division: Optional[str] = None
    agency_phone: Optional[str] = None
    agency_email: Optional[str] = None
    agency_website: Optional[str] = None
    nmls_state_page_url: Optional[str] = None
    online_filing_url: Optional[str] = None
    secretary_of_state_website: Optional[str] = None
    sos_business_filing_url: Optional[str] = None
    registered_agent_filing_office: Optional[str] = None
    dba_trade_name_filing_office: Optional[str] = None
    notes: Optional[str] = None


# ── Obligation Templates ─────────────────────────────────────────────

class ObligationTemplateCreate(BaseModel):
    state: str
    license_type: str
    workflow: str
    obligation_name: str
    obligation_type: str
    frequency: Optional[str] = None
    due_month: Optional[int] = None
    due_day: Optional[int] = None
    days_before_due_reminder: Optional[int] = None
    filing_fee: Optional[float] = None
    required_documents: Optional[str] = None
    description: Optional[str] = None
    priority: Optional[str] = "P1"
    depends_on: Optional[str] = None
    active: bool = True


class ObligationTemplateUpdate(BaseModel):
    state: Optional[str] = None
    license_type: Optional[str] = None
    workflow: Optional[str] = None
    obligation_name: Optional[str] = None
    obligation_type: Optional[str] = None
    frequency: Optional[str] = None
    due_month: Optional[int] = None
    due_day: Optional[int] = None
    days_before_due_reminder: Optional[int] = None
    filing_fee: Optional[float] = None
    required_documents: Optional[str] = None
    description: Optional[str] = None
    priority: Optional[str] = None
    depends_on: Optional[str] = None
    active: Optional[bool] = None


# ── SoS Annual Filings (state_rules table) ──────────────────────────

class SosAnnualFilingCreate(BaseModel):
    state: str
    state_abbrev: str
    llc_no_report: bool = False
    llc_due_date_pattern: Optional[str] = None
    llc_frequency: Optional[str] = None
    llc_fixed_month: Optional[int] = None
    llc_fixed_day: Optional[int] = None
    llc_biennial_parity: Optional[str] = None
    llc_dom_fee: Optional[float] = None
    llc_for_fee: Optional[float] = None
    corp_no_report: bool = False
    corp_due_date_pattern: Optional[str] = None
    corp_frequency: Optional[str] = None
    corp_fixed_month: Optional[int] = None
    corp_fixed_day: Optional[int] = None
    corp_biennial_parity: Optional[str] = None
    corp_dom_fee: Optional[float] = None
    corp_for_fee: Optional[float] = None
    deadline_notes: Optional[str] = None
    grace_period_days: Optional[int] = 0
    revenue_based_fee: bool = False
    notes: Optional[str] = None


class SosAnnualFilingUpdate(BaseModel):
    state: Optional[str] = None
    state_abbrev: Optional[str] = None
    llc_no_report: Optional[bool] = None
    llc_due_date_pattern: Optional[str] = None
    llc_frequency: Optional[str] = None
    llc_fixed_month: Optional[int] = None
    llc_fixed_day: Optional[int] = None
    llc_biennial_parity: Optional[str] = None
    llc_dom_fee: Optional[float] = None
    llc_for_fee: Optional[float] = None
    corp_no_report: Optional[bool] = None
    corp_due_date_pattern: Optional[str] = None
    corp_frequency: Optional[str] = None
    corp_fixed_month: Optional[int] = None
    corp_fixed_day: Optional[int] = None
    corp_biennial_parity: Optional[str] = None
    corp_dom_fee: Optional[float] = None
    corp_for_fee: Optional[float] = None
    deadline_notes: Optional[str] = None
    grace_period_days: Optional[int] = None
    revenue_based_fee: Optional[bool] = None
    notes: Optional[str] = None
