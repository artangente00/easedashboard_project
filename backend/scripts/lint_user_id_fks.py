#!/usr/bin/env python3
"""Lint for a common FK-violation bug in the EASE codebase.

Many tables FK user-id columns (created_by_id, uploaded_by_id, assigned_to_id,
etc.) to public_users(id). The Cognito `sub` is a *different* identifier — it's
stored in public_users.cognito_sub, not used as the PK. Writing the raw sub to
an FK'd column causes ForeignKeyViolationError in prod.

This lint flags direct assignments like:

    values["created_by_id"] = current_user.sub
    {"uploaded_by_id": current_user.sub, ...}

Pass such values through app.core.security.resolve_internal_user_id(db, user)
first. Assignments to `*_sub` columns (e.g. invited_by_sub, actor_sub) are
intentional — those fields *should* hold the Cognito sub — and are ignored.

Exit code: 0 if clean, 1 if hits found.
"""
from __future__ import annotations

import pathlib
import re
import sys

# Column-name suffixes we FK to public_users across the schema. If you add a
# new user-FK column type, extend this list.
FK_SUFFIXES = (
    "_by_id",
    "_by",  # matches `created_by`, `updated_by`
    "assigned_to_id",
    "assignee_id",
    "owner_id",
    "uploaded_by_id",
)

# Columns that are intentionally a Cognito sub (text) — skip.
SUB_COLUMNS = ("invited_by_sub", "actor_sub", "cognito_sub")

# Patterns where `current_user.sub` is assigned to a user-id-looking key.
# Form 1: values["x_by_id"] = current_user.sub
FORM1 = re.compile(
    r'''\[\s*["'](?P<key>[A-Za-z_]+)["']\s*\]\s*=\s*current_user\.sub\b'''
)
# Form 2: "x_by_id": current_user.sub
FORM2 = re.compile(
    r'''["'](?P<key>[A-Za-z_]+)["']\s*:\s*current_user\.sub\b'''
)


def is_fk_column(name: str) -> bool:
    if name in SUB_COLUMNS:
        return False
    # Accept exact matches and suffix matches.
    if any(name == s.lstrip("_") or name.endswith(s) for s in FK_SUFFIXES):
        return True
    return False


def main() -> int:
    root = pathlib.Path(__file__).resolve().parents[1]  # backend/
    app_root = root / "app"
    if not app_root.is_dir():
        print(f"lint: app dir not found at {app_root}", file=sys.stderr)
        return 2

    hits: list[str] = []
    for py_file in app_root.rglob("*.py"):
        try:
            lines = py_file.read_text().splitlines()
        except Exception as e:
            print(f"lint: could not read {py_file}: {e}", file=sys.stderr)
            continue
        for lineno, line in enumerate(lines, start=1):
            for pat in (FORM1, FORM2):
                m = pat.search(line)
                if m and is_fk_column(m.group("key")):
                    rel = py_file.relative_to(root)
                    hits.append(f"{rel}:{lineno}: {m.group('key')} ← current_user.sub")
                    hits.append(f"  {line.strip()}")
                    break

    if hits:
        print("FK-to-public_users columns must not receive current_user.sub directly.")
        print("Use `await resolve_internal_user_id(db, current_user)` instead.\n")
        for h in hits:
            print(h)
        print(f"\nTotal violations: {len([h for h in hits if ':' in h and '←' in h])}")
        return 1

    print("OK: no current_user.sub → FK column assignments found.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
