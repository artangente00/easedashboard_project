"""
Test script for NMLS parser + change detector.
Reads real Imperium CSV exports and prints parse results.

Usage:
    cd backend && python -m app.services.nmls_parser_test
"""

import sys
import os
from pathlib import Path

# Allow running from backend/ directory
sys.path.insert(0, str(Path(__file__).resolve().parents[2]))

from app.services.nmls_parser import NMLSParser, NMLSReportType
from app.services.nmls_change_detector import NMLSChangeDetector, ChangeType

BASE = Path(
    "/Users/chloebrown/Desktop/EASE Dashboard_v2/"
    "EASE Dashboard NMLS Reports/Imperium Lending, LLC (2237880)"
)

FILES = {
    "Company/Branch Roster": "Company:Branch Roster by License Type (Company).csv",
    "Company/Branch Items":  "Company:Branch Active License Items (Company).csv",
    "Individual Roster":     "Individual Roster (Company).csv",
    "Individual Items":      "Individual Active License Items (Company).csv",
}


def main():
    parser = NMLSParser()
    detector = NMLSChangeDetector()
    all_results = {}

    print("=" * 80)
    print("NMLS PARSER TEST — Real Imperium CSVs")
    print("=" * 80)

    for label, filename in FILES.items():
        filepath = BASE / filename
        if not filepath.exists():
            print(f"\n[SKIP] {label}: file not found at {filepath}")
            continue

        file_bytes = filepath.read_bytes()
        result = parser.parse(file_bytes, filename=filename)
        all_results[label] = result

        print(f"\n{'—' * 60}")
        print(f"  {label}")
        print(f"{'—' * 60}")
        print(f"  Report Type:    {result.metadata.report_type.value}")
        print(f"  Company ID:     {result.metadata.nmls_company_id}")
        print(f"  As Of Date:     {result.metadata.as_of_date}")
        print(f"  Report Name:    {result.metadata.report_name_raw}")
        print(f"  Generated Time: {result.metadata.generated_time}")
        print(f"  File Hash:      {result.file_hash[:16]}...")
        print(f"  Total Rows:     {result.total_rows}")
        print(f"  Parse Errors:   {len(result.parse_errors)}")

        if result.parse_errors:
            for err in result.parse_errors[:5]:
                print(f"    ERROR: {err}")

        print(f"\n  First 3 rows:")
        for i, row in enumerate(result.rows[:3]):
            print(f"    [{i}] key: {row.composite_key}")
            print(f"        hash: {row.row_hash[:16]}...")
            # Print a few interesting fields
            data = row.row_data
            preview_fields = list(data.keys())[:6]
            for f in preview_fields:
                print(f"        {f}: {data.get(f)}")

    # Change detection test: simulate diff against "previous" snapshot
    # Use the individual roster — take first half as "previous", full as "current"
    roster_result = all_results.get("Individual Roster")
    if roster_result and roster_result.total_rows > 4:
        print(f"\n{'=' * 80}")
        print("CHANGE DETECTOR TEST — Individual Roster")
        print(f"{'=' * 80}")

        rows = roster_result.rows
        midpoint = len(rows) // 2

        # Previous snapshot = first half of rows
        previous_snapshot = [
            {
                "composite_key": r.composite_key,
                "row_data": r.row_data,
                "row_hash": r.row_hash,
            }
            for r in rows[:midpoint]
        ]

        # Simulate a change in the first previous row
        if previous_snapshot:
            prev = previous_snapshot[0]
            prev["row_hash"] = "fake_old_hash_to_force_change"
            prev["row_data"] = {**prev["row_data"], "License Status": "OLD_VALUE"}

        # Current = all rows (first half overlaps, second half is "new")
        diff = detector.diff(rows, previous_snapshot)

        print(f"  New:       {diff.new_count}")
        print(f"  Changed:   {diff.changed_count}")
        print(f"  Unchanged: {diff.unchanged_count}")
        print(f"  Removed:   {diff.removed_count}")

        # Show a few changes
        for change in diff.changes:
            if change.change_type == ChangeType.NEW:
                continue  # too many to show
            if change.change_type in (ChangeType.CHANGED, ChangeType.REMOVED):
                print(f"\n  [{change.change_type.value.upper()}] {change.composite_key}")
                if change.changed_fields:
                    print(f"    Changed fields: {change.changed_fields}")
                break  # just show one example

        print(f"\n  (Showing 1 example change out of "
              f"{diff.new_count + diff.changed_count + diff.removed_count} total diffs)")

    print(f"\n{'=' * 80}")
    print("DONE")
    print(f"{'=' * 80}")


if __name__ == "__main__":
    main()
