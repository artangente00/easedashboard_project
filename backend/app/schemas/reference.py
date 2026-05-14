"""Pydantic schemas for the Mortgage License Explorer reference endpoints."""
from __future__ import annotations

from typing import List, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict


# ── License Requirements ──────────────────────────────────────────────────────

class LicenseRequirementResponse(BaseModel):
    id: UUID
    state: str
    license_name: str
    license_type: str
    total_cost: float
    bond_amount: str
    bond_cost: str
    net_worth: str
    bg_check: bool
    experience: str
    num_requirements: int
    review_time: int
    ease_score: float
    first_wave: bool
    notes: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


class LicenseRequirementStats(BaseModel):
    total_licenses: int
    total_states: int
    avg_cost: float
    min_cost: float
    max_cost: float
    avg_ease: float
    first_wave_count: int
    cheapest_state: Optional[str] = None
    most_expensive_state: Optional[str] = None
    easiest_state: Optional[str] = None


# ── State Setup Costs ─────────────────────────────────────────────────────────

class StateSetupCostResponse(BaseModel):
    id: UUID
    state: str
    dba_fee: Optional[float] = None
    dba_total: Optional[float] = None
    llc_dom: Optional[float] = None
    llc_for: Optional[float] = None
    llc_dom_annual: Optional[float] = None
    llc_for_annual: Optional[float] = None
    corp_dom: Optional[float] = None
    corp_for: Optional[float] = None
    corp_dom_annual: Optional[float] = None
    corp_for_annual: Optional[float] = None
    llc_dom_total: Optional[float] = None
    llc_for_total: Optional[float] = None
    corp_dom_total: Optional[float] = None
    corp_for_total: Optional[float] = None

    model_config = ConfigDict(from_attributes=True)


# ── MLO Costs ─────────────────────────────────────────────────────────────────

class MloCostResponse(BaseModel):
    id: UUID
    state: str
    app_fee: float
    lic_fee: float
    nmls_fee: float
    sponsor_nmls: float
    sponsor_fee: float
    credit_cost: float
    bg_cost: float
    total_initial: float
    total_all_in: float
    notes: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)


# ── Report Generator ──────────────────────────────────────────────────────────

class ReportRequest(BaseModel):
    states: List[str]
    entity_type: str = "LLC"
    include_mlo: bool = False
    home_state: str = ""
    client_name: str = ""
    ease_fee: float = 650.0
    comp_licenses: int = 5
    mlo_count: int = 0
    dba_names: Optional[List[str]] = None


class ReportLicenseRow(BaseModel):
    state: str
    license_name: str
    license_type: str
    license_cost: float
    bond_amount: str
    bond_cost_estimate: float
    is_domestic: bool
    reg_fee: float
    dba_fee: float
    ease_score: float
    first_wave: bool


class ReportMloRow(BaseModel):
    state: str
    app_fee: float
    lic_fee: float
    nmls_fee: float
    sponsor_fee: float
    credit_bg: float
    per_mlo: float


class ReportSummary(BaseModel):
    client_name: str
    total_states: int
    total_licenses: int
    billable_licenses: int
    total_ease_fee: float
    total_license_cost: float
    total_bond_cost: float
    total_registration: float
    total_dba: float
    total_ra: float
    total_mlo: float
    grand_total: float
    license_rows: List[ReportLicenseRow]
    mlo_rows: List[ReportMloRow]
