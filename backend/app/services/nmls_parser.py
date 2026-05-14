from __future__ import annotations

"""
NMLS CSV Parser
Handles all 4 NMLS report types. Pure parsing logic — no DB calls, no HTTP calls.

Report types:
  1. Company/Branch Roster by License Type
  2. Company/Branch Active License Items
  3. Individual Roster
  4. Individual Active License Items

All reports share structure:
  Line 1: metadata key:value pairs (unquoted, comma-separated)
  Line 2: column headers (quoted CSV)
  Line 3+: data rows (quoted CSV)
"""

import csv
import hashlib
import io
import json
import re
from dataclasses import dataclass, field
from datetime import date, datetime
from enum import Enum
from typing import Any


class NMLSReportType(str, Enum):
    COMPANY_BRANCH_ROSTER = "company_branch_roster"
    COMPANY_BRANCH_ITEMS = "company_branch_items"
    INDIVIDUAL_ROSTER = "individual_roster"
    INDIVIDUAL_ITEMS = "individual_items"


@dataclass
class NMLSMetadata:
    report_type: NMLSReportType
    nmls_company_id: str
    as_of_date: date | None
    report_name_raw: str
    generated_time: str | None


@dataclass
class NMLSRow:
    composite_key: str
    row_data: dict[str, Any]
    row_hash: str  # SHA-256 of normalized row_data JSON


@dataclass
class ParsedNMLSFile:
    metadata: NMLSMetadata
    file_hash: str  # SHA-256 of entire raw file bytes
    rows: list[NMLSRow]
    total_rows: int
    parse_errors: list[str]


# Mapping from report name substring (in Line 1) to report type
_REPORT_NAME_MAP: dict[str, NMLSReportType] = {
    "Company/Branch Roster by License Type": NMLSReportType.COMPANY_BRANCH_ROSTER,
    "Company/Branch Active License Items": NMLSReportType.COMPANY_BRANCH_ITEMS,
    "Individual Roster": NMLSReportType.INDIVIDUAL_ROSTER,
    "Individual Active License Items": NMLSReportType.INDIVIDUAL_ITEMS,
}

# Composite key field specs per report type.
# Each tuple is (field_name_in_row,) — order matters for the pipe-delimited key.
_COMPOSITE_KEY_FIELDS: dict[NMLSReportType, list[str]] = {
    NMLSReportType.COMPANY_BRANCH_ROSTER: [
        "Company Id", "Branch Id", "State", "License Number",
    ],
    NMLSReportType.COMPANY_BRANCH_ITEMS: [
        "Company ID", "Branch ID", "License Number",
        "License Item Type", "License Item Title",
    ],
    NMLSReportType.INDIVIDUAL_ROSTER: [
        "Individual Id", "License Number",
    ],
    NMLSReportType.INDIVIDUAL_ITEMS: [
        "Individual ID", "License Number",
        "License Item Type", "License Item Title",
    ],
}

# Fallback detection: if Line 1 is ambiguous, use required column names to disambiguate.
_DISTINGUISHING_COLUMNS: dict[NMLSReportType, set[str]] = {
    NMLSReportType.COMPANY_BRANCH_ROSTER: {
        "Company Id", "Branch Id", "Original License Date",
    },
    NMLSReportType.COMPANY_BRANCH_ITEMS: {
        "Company ID", "License Item Type", "License Item Title",
    },
    NMLSReportType.INDIVIDUAL_ROSTER: {
        "Individual Id", "Sponsorship Status", "Worker Classification",
    },
    NMLSReportType.INDIVIDUAL_ITEMS: {
        "Individual ID", "License Item Type", "Individual Email Address",
    },
}


class NMLSParser:
    """Parses NMLS CSV exports into structured data."""

    def parse(self, file_bytes: bytes, filename: str = "") -> ParsedNMLSFile:
        """Parse an NMLS CSV file. Handles BOM, 2-row header, all 4 report types."""
        file_hash = hashlib.sha256(file_bytes).hexdigest()
        parse_errors: list[str] = []

        # Strip UTF-8 BOM if present
        raw = file_bytes
        if raw.startswith(b"\xef\xbb\xbf"):
            raw = raw[3:]

        # NMLS exports are typically UTF-8 but some contain Windows-1252 characters
        # (e.g. smart quotes 0x92). Try UTF-8 first, fall back to cp1252.
        try:
            text = raw.decode("utf-8")
        except UnicodeDecodeError:
            text = raw.decode("cp1252")

        # Split into lines — handle \r\n and \n
        lines = text.replace("\r\n", "\n").replace("\r", "\n").split("\n")

        # Need at least 2 lines (metadata + headers)
        if len(lines) < 2:
            return ParsedNMLSFile(
                metadata=NMLSMetadata(
                    report_type=NMLSReportType.COMPANY_BRANCH_ROSTER,
                    nmls_company_id="",
                    as_of_date=None,
                    report_name_raw="",
                    generated_time=None,
                ),
                file_hash=file_hash,
                rows=[],
                total_rows=0,
                parse_errors=["File has fewer than 2 lines — missing header rows"],
            )

        line1 = lines[0]
        line2 = lines[1]

        # Parse metadata from Line 1
        meta_dict = self._parse_metadata(line1)

        # Parse column headers from Line 2
        headers = self._parse_csv_line(line2)
        if not headers:
            parse_errors.append("Line 2 produced no column headers")

        # Detect report type
        try:
            report_type = self._detect_report_type(line1, headers)
        except ValueError as e:
            parse_errors.append(str(e))
            report_type = NMLSReportType.COMPANY_BRANCH_ROSTER  # fallback

        # Build metadata
        as_of_date = self._parse_date_mdy(meta_dict.get("As Of Date", ""))
        metadata = NMLSMetadata(
            report_type=report_type,
            nmls_company_id=meta_dict.get("Company ID", meta_dict.get("Company Id", "")),
            as_of_date=as_of_date,
            report_name_raw=meta_dict.get("Report Name", ""),
            generated_time=meta_dict.get("Report Generated Time"),
        )

        # Parse data rows (Line 3+)
        rows: list[NMLSRow] = []
        data_lines = lines[2:]
        for line_idx, line in enumerate(data_lines, start=3):
            stripped = line.strip()
            if not stripped:
                continue

            try:
                values = self._parse_csv_line(stripped)
            except Exception as e:
                parse_errors.append(f"Line {line_idx}: CSV parse error: {e}")
                continue

            if len(values) != len(headers):
                # Try to handle: sometimes trailing comma produces extra empty field
                if len(values) == len(headers) + 1 and values[-1] == "":
                    values = values[:-1]
                else:
                    parse_errors.append(
                        f"Line {line_idx}: expected {len(headers)} fields, got {len(values)}"
                    )
                    continue

            row_dict = dict(zip(headers, values))
            normalized = self._normalize_row(row_dict)

            try:
                composite_key = self._compute_composite_key(report_type, row_dict)
            except Exception as e:
                parse_errors.append(f"Line {line_idx}: composite key error: {e}")
                continue

            row_hash = hashlib.sha256(
                json.dumps(normalized, sort_keys=True, separators=(",", ":")).encode("utf-8")
            ).hexdigest()

            rows.append(NMLSRow(
                composite_key=composite_key,
                row_data=normalized,
                row_hash=row_hash,
            ))

        return ParsedNMLSFile(
            metadata=metadata,
            file_hash=file_hash,
            rows=rows,
            total_rows=len(rows),
            parse_errors=parse_errors,
        )

    def _detect_report_type(self, line1: str, line2_headers: list[str]) -> NMLSReportType:
        """Auto-detect report type from Line 1 content and Line 2 column names."""
        # Primary: match by report name in Line 1
        # Check longest matches first to avoid "Individual Roster" matching before
        # "Individual Active License Items"
        for name_fragment in sorted(_REPORT_NAME_MAP.keys(), key=len, reverse=True):
            if name_fragment in line1:
                return _REPORT_NAME_MAP[name_fragment]

        # Fallback: use column names to disambiguate
        header_set = set(line2_headers)
        for report_type, required_cols in _DISTINGUISHING_COLUMNS.items():
            if required_cols.issubset(header_set):
                return report_type

        raise ValueError(
            f"Cannot detect NMLS report type from Line 1 or column headers. "
            f"Line 1: {line1[:120]}..."
        )

    def _parse_metadata(self, line1: str) -> dict[str, str]:
        """
        Parse Line 1 metadata. Format: key:value,key:value,...
        Values may contain colons (e.g. timestamps) but keys never do after the first colon.
        Approach: split by comma, then split each token on first colon only.

        Special handling: "Report Name" value can contain commas, so we need to
        handle the case where the report name value includes commas by recognizing
        that the next known key starts a new pair.
        """
        result: dict[str, str] = {}

        # Known metadata keys that appear in NMLS exports
        known_keys = {
            "Report Name", "Company ID", "Company Id", "Industry Type",
            "City", "State", "Postal Code", "As Of Date",
            "Include Active License Only", "License Item Type",
            "Report Generated Time",
        }

        # Use regex to find key:value pairs where key is a known key
        # Build pattern: (Key1|Key2|...):(.+?)(?=,(?:Key1|Key2|...):|\s*$)
        escaped_keys = [re.escape(k) for k in known_keys]
        key_pattern = "|".join(escaped_keys)
        pattern = rf"({key_pattern}):(.*?)(?=,(?:{key_pattern}):|$)"

        for match in re.finditer(pattern, line1):
            key = match.group(1)
            value = match.group(2).strip()
            result[key] = value

        return result

    def _compute_composite_key(self, report_type: NMLSReportType, row: dict) -> str:
        """Generate deterministic composite key per report type spec."""
        key_fields = _COMPOSITE_KEY_FIELDS[report_type]
        parts = []
        for field_name in key_fields:
            val = row.get(field_name, "")
            # Trim whitespace, use empty string for missing/None
            if val is None:
                val = ""
            parts.append(str(val).strip())
        return "|".join(parts)

    def _normalize_row(self, row: dict) -> dict:
        """Strip whitespace, normalize empty strings to None."""
        normalized = {}
        for key, value in row.items():
            if isinstance(value, str):
                value = value.strip()
                if value == "":
                    value = None
            normalized[key] = value
        return normalized

    def _parse_csv_line(self, line: str) -> list[str]:
        """Parse a single CSV line handling quoted fields with embedded commas."""
        reader = csv.reader(io.StringIO(line))
        for row in reader:
            return row
        return []

    @staticmethod
    def _parse_date_mdy(date_str: str) -> date | None:
        """Parse M/D/YYYY or MM/DD/YYYY date string."""
        if not date_str or not date_str.strip():
            return None
        date_str = date_str.strip()
        try:
            return datetime.strptime(date_str, "%m/%d/%Y").date()
        except ValueError:
            pass
        # Try alternate format
        try:
            return datetime.strptime(date_str, "%m/%d/%y").date()
        except ValueError:
            return None
