from __future__ import annotations

from datetime import date, datetime
from typing import Any, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class LicenseBase(BaseModel):
    state: Optional[str] = None
    license_name_type: Optional[str] = None
    license_number: Optional[str] = None
    status: Optional[str] = "active"
    effective_date: Optional[date] = None
    expires_date: Optional[date] = None
    notes: Optional[str] = None
    ease_ra: Optional[str] = None
    renewal_status: Optional[str] = None
    ra_owner: Optional[str] = None
    ra_status: Optional[str] = None
    ra_due: Optional[str] = None
    dbas: Optional[str] = None
    risk: Optional[str] = None
    registered_agent_name: Optional[str] = None
    registered_agent_state: Optional[str] = None
    surety_bond_amount: Optional[Any] = None
    surety_bond_expiry: Optional[Any] = None
    surety_bond_company: Optional[str] = None
    assigned_to: Optional[Any] = None
    renewal_fee: Optional[Any] = None
    application_date: Optional[Any] = None
    approved_date: Optional[Any] = None


class LicenseCreate(LicenseBase):
    pass


class LicenseUpdate(BaseModel):
    state: Optional[str] = None
    license_name_type: Optional[str] = None
    license_number: Optional[str] = None
    status: Optional[str] = None
    effective_date: Optional[date] = None
    expires_date: Optional[date] = None
    notes: Optional[str] = None
    ease_ra: Optional[str] = None
    renewal_status: Optional[str] = None
    ra_owner: Optional[str] = None
    ra_status: Optional[str] = None
    ra_due: Optional[str] = None
    dbas: Optional[str] = None
    risk: Optional[str] = None
    registered_agent_name: Optional[str] = None
    registered_agent_state: Optional[str] = None
    surety_bond_amount: Optional[Any] = None
    surety_bond_expiry: Optional[Any] = None
    surety_bond_company: Optional[str] = None
    assigned_to: Optional[Any] = None
    renewal_fee: Optional[Any] = None
    application_date: Optional[Any] = None
    approved_date: Optional[Any] = None


class LicenseResponse(BaseModel):
    """Full license response — includes all NMLS-enriched columns."""
    id: Any  # UUID returned as-is
    client_id: Any
    state: Optional[str] = None
    license_name_type: Optional[str] = None
    license_number: Optional[str] = None
    status: Optional[str] = None
    effective_date: Optional[Any] = None
    expires_date: Optional[Any] = None
    ease_ra: Optional[str] = None
    renewal_status: Optional[str] = None
    ra_owner: Optional[str] = None
    ra_status: Optional[str] = None
    ra_due: Optional[Any] = None
    dbas: Optional[str] = None
    risk: Optional[str] = None
    notes: Optional[str] = None
    created_at: Optional[Any] = None
    updated_at: Optional[Any] = None

    # NMLS-enriched columns (migration 048)
    nmls_company_id: Optional[str] = None
    branch_id_nmls: Optional[str] = None
    company_name: Optional[str] = None
    street: Optional[str] = None
    city: Optional[str] = None
    address_state: Optional[str] = None
    country: Optional[str] = None
    postal_code: Optional[str] = None
    company_contact_name: Optional[str] = None
    company_contact_phone: Optional[str] = None
    company_contact_email: Optional[str] = None
    complaint_contact_name: Optional[str] = None
    complaint_contact_phone: Optional[str] = None
    complaint_contact_email: Optional[str] = None
    industry_type: Optional[str] = None
    license_status_date: Optional[Any] = None
    original_license_date: Optional[Any] = None
    renewed_through_year: Optional[Any] = None
    report_as_of_date: Optional[Any] = None
    report_generated_at: Optional[Any] = None
    import_log_id: Optional[Any] = None
    last_import_at: Optional[Any] = None
    registered_agent_name: Optional[str] = None

    # Assignment
    assigned_to: Optional[Any] = None
    surety_bond_amount: Optional[Any] = None
    surety_bond_expiry: Optional[Any] = None
    surety_bond_company: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)
