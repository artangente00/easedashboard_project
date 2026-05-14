"""State Mapper — bidirectional mapping between 2-letter state codes and full names.

bond_requirements_config uses full names (e.g., "Alabama")
company_licenses.state uses 2-letter codes (e.g., "AL")

Usage:
    from app.services.state_mapper import code_to_name, name_to_code

    code_to_name("AL")  # -> "Alabama"
    name_to_code("Alabama")  # -> "AL"
"""
from __future__ import annotations

STATE_CODE_TO_NAME: dict[str, str] = {
    "AL": "Alabama", "AK": "Alaska", "AZ": "Arizona", "AR": "Arkansas",
    "CA": "California", "CO": "Colorado", "CT": "Connecticut", "DE": "Delaware",
    "DC": "District of Columbia", "FL": "Florida", "GA": "Georgia", "HI": "Hawaii",
    "ID": "Idaho", "IL": "Illinois", "IN": "Indiana", "IA": "Iowa",
    "KS": "Kansas", "KY": "Kentucky", "LA": "Louisiana", "ME": "Maine",
    "MD": "Maryland", "MA": "Massachusetts", "MI": "Michigan", "MN": "Minnesota",
    "MS": "Mississippi", "MO": "Missouri", "MT": "Montana", "NE": "Nebraska",
    "NV": "Nevada", "NH": "New Hampshire", "NJ": "New Jersey", "NM": "New Mexico",
    "NY": "New York", "NC": "North Carolina", "ND": "North Dakota", "OH": "Ohio",
    "OK": "Oklahoma", "OR": "Oregon", "PA": "Pennsylvania", "PR": "Puerto Rico",
    "RI": "Rhode Island", "SC": "South Carolina", "SD": "South Dakota",
    "TN": "Tennessee", "TX": "Texas", "UT": "Utah", "VT": "Vermont",
    "VA": "Virginia", "VI": "Virgin Islands", "WA": "Washington",
    "WV": "West Virginia", "WI": "Wisconsin", "WY": "Wyoming",
    "GU": "Guam", "AS": "American Samoa", "MP": "Northern Mariana Islands",
}

STATE_NAME_TO_CODE: dict[str, str] = {v: k for k, v in STATE_CODE_TO_NAME.items()}

# Lowercase lookup for case-insensitive matching
_NAME_LOWER: dict[str, str] = {v.lower(): k for k, v in STATE_CODE_TO_NAME.items()}


def code_to_name(code: str) -> str | None:
    """Convert 2-letter state code to full name. Returns None if not found."""
    return STATE_CODE_TO_NAME.get(code.upper()) if code else None


def name_to_code(name: str) -> str | None:
    """Convert full state name to 2-letter code. Case-insensitive. Returns None if not found."""
    if not name:
        return None
    return _NAME_LOWER.get(name.strip().lower())
