from __future__ import annotations

"""
NMLS Change Detector — Diff engine for comparing imports.

Compares new parsed rows against a previous snapshot to detect:
  - NEW:       composite_key not in previous snapshot
  - CHANGED:   composite_key exists but row_hash differs
  - UNCHANGED: composite_key exists and row_hash matches
  - REMOVED:   composite_key in previous but not in new import

Pure logic — no DB calls. The caller provides the previous snapshot
as a list of dicts with keys: composite_key, row_data, row_hash.
"""

from dataclasses import dataclass, field
from enum import Enum

from .nmls_parser import NMLSRow


class ChangeType(str, Enum):
    NEW = "new"
    CHANGED = "changed"
    UNCHANGED = "unchanged"
    REMOVED = "removed"


@dataclass
class ChangeResult:
    composite_key: str
    change_type: ChangeType
    current_row: NMLSRow | None      # None for REMOVED
    previous_row_data: dict | None   # None for NEW
    changed_fields: list[str]        # fields that differ (populated for CHANGED only)


@dataclass
class DiffSummary:
    new_count: int
    changed_count: int
    unchanged_count: int
    removed_count: int
    changes: list[ChangeResult]


class NMLSChangeDetector:
    """Compares new NMLS rows against a previous snapshot."""

    def diff(
        self,
        new_rows: list[NMLSRow],
        previous_snapshot: list[dict],
    ) -> DiffSummary:
        """
        Compare new rows against previous snapshot. Returns full diff.

        Args:
            new_rows: Parsed rows from the current import.
            previous_snapshot: List of dicts from DB, each with keys:
                composite_key (str), row_data (dict), row_hash (str).

        Returns:
            DiffSummary with counts and per-row change details.
        """
        # Index previous snapshot by composite_key for O(1) lookup
        prev_by_key: dict[str, dict] = {}
        for entry in previous_snapshot:
            prev_by_key[entry["composite_key"]] = entry

        # Track which previous keys we've seen in the new data
        seen_keys: set[str] = set()

        changes: list[ChangeResult] = []
        new_count = 0
        changed_count = 0
        unchanged_count = 0

        for row in new_rows:
            seen_keys.add(row.composite_key)
            prev = prev_by_key.get(row.composite_key)

            if prev is None:
                # NEW — not in previous snapshot
                changes.append(ChangeResult(
                    composite_key=row.composite_key,
                    change_type=ChangeType.NEW,
                    current_row=row,
                    previous_row_data=None,
                    changed_fields=[],
                ))
                new_count += 1

            elif row.row_hash != prev["row_hash"]:
                # CHANGED — key exists but data differs
                changed_fields = self.get_changed_fields(
                    row.row_data, prev["row_data"]
                )
                changes.append(ChangeResult(
                    composite_key=row.composite_key,
                    change_type=ChangeType.CHANGED,
                    current_row=row,
                    previous_row_data=prev["row_data"],
                    changed_fields=changed_fields,
                ))
                changed_count += 1

            else:
                # UNCHANGED — same hash
                changes.append(ChangeResult(
                    composite_key=row.composite_key,
                    change_type=ChangeType.UNCHANGED,
                    current_row=row,
                    previous_row_data=prev["row_data"],
                    changed_fields=[],
                ))
                unchanged_count += 1

        # REMOVED — in previous but not in new
        removed_count = 0
        for key, prev_entry in prev_by_key.items():
            if key not in seen_keys:
                changes.append(ChangeResult(
                    composite_key=key,
                    change_type=ChangeType.REMOVED,
                    current_row=None,
                    previous_row_data=prev_entry["row_data"],
                    changed_fields=[],
                ))
                removed_count += 1

        return DiffSummary(
            new_count=new_count,
            changed_count=changed_count,
            unchanged_count=unchanged_count,
            removed_count=removed_count,
            changes=changes,
        )

    def get_changed_fields(self, current: dict, previous: dict) -> list[str]:
        """Return list of field names that differ between current and previous row."""
        changed: list[str] = []
        all_keys = set(current.keys()) | set(previous.keys())
        for key in sorted(all_keys):
            cur_val = current.get(key)
            prev_val = previous.get(key)
            if cur_val != prev_val:
                changed.append(key)
        return changed
