"""License Type Mapper — converts NMLS license names to obligation template categories.

NMLS roster CSV license names look like: "FL Mortgage Lender License", "CA-DOC Financing Law License"
Obligation templates use categories like: "Company Mortgage Lender", "Company Other"

This module bridges the two naming systems.
"""
from __future__ import annotations

import re

# Keyword-based fallback mapping: lowercase keyword -> template category suffix
_KEYWORD_MAP = [
    ("mortgage broker/lender/servicer", "Mortgage Broker/Lender/Servicer"),
    ("mortgage lender/servicer", "Mortgage Lender/Servicer"),
    ("mortgage broker/lender", "Mortgage Broker/Lender"),
    ("mortgage broker/processor", "Mortgage Broker/Processor"),
    ("mortgage banker", "Mortgage Banker"),
    ("mortgage broker", "Mortgage Broker"),
    ("mortgage lender", "Mortgage Lender"),
    ("mortgage servicer", "Mortgage Servicer"),
    ("mortgage company", "Mortgage Company"),
    ("mortgage entity", "Mortgage Lender"),       # UT "Mortgage Entity" = Lender
    ("mortgage dual authority", "Mortgage Lender"),  # DC
    ("mortgage originator", "Mortgage Lender"),
    ("mortgage license", "Mortgage Lender"),       # TN generic
    ("residential mortgage", "Mortgage Lender"),
    ("consumer credit", "Consumer Lending"),
    ("consumer lend", "Consumer Lending"),
    ("consumer loan", "Consumer Lending"),
    ("financing law", "Other"),                    # CA-DOC
    ("real estate corporation", "Other"),           # CA-DRE
    ("lender license", "Lending - Other"),
    ("lender name registration", "Lending - Other"),
    ("lender registration", "Lending - Other"),
    ("lending license", "Lending - Other"),
    ("broker license", "Broker - Other"),
    ("loan broker", "Broker - Other"),
    ("independent contractor", "Independent Contractor Loan Processor"),
    ("exempt", "Exempt/Registration"),
    ("registration", "Exempt/Registration"),
]


def nmls_name_to_template_type(nmls_license_name: str, is_mlo: bool = False) -> str:
    """Map an NMLS license name to the obligation_templates.license_type value.

    Args:
        nmls_license_name: e.g. "FL Mortgage Lender License"
        is_mlo: True if this is an MLO/individual license

    Returns:
        Template license_type, e.g. "Company Mortgage Lender" or "MLO"
    """
    if not nmls_license_name:
        return "Company Other" if not is_mlo else "MLO"

    if is_mlo:
        return "MLO"

    name = nmls_license_name.strip()

    # 1. Strip state prefix: "FL ", "CA-DOC ", "SC-BFI ", "TX-SML "
    stripped = re.sub(r'^[A-Z]{2}(-[A-Z]+)?\s+', '', name)

    # 2. Strip trade name / branch suffixes
    stripped = re.sub(r'\s*-?\s*Other Trade Name #\d+.*', '', stripped)
    stripped = re.sub(r'\s+Branch (License|Registration|Office License).*', '', stripped)
    stripped = re.sub(r'\s*\(Branch\).*', '', stripped)
    stripped = stripped.strip().rstrip('-').strip()

    # 3. Keyword matching (case-insensitive, longest match first)
    lower = stripped.lower()
    for keyword, category in _KEYWORD_MAP:
        if keyword in lower:
            return f"Company {category}"

    return "Company Other"


def extract_state_from_nmls_name(nmls_license_name: str) -> str | None:
    """Extract state code from NMLS license name prefix.

    "FL Mortgage Lender License" -> "FL"
    "CA-DOC Financing Law License" -> "CA"
    """
    if not nmls_license_name:
        return None
    m = re.match(r'^([A-Z]{2})(?:-[A-Z]+)?\s+', nmls_license_name)
    return m.group(1) if m else None
