#!/usr/bin/env python3
"""Seed script for EASE Dashboard — adds API-expected columns and inserts test data.

The existing database tables were created from SQLAlchemy models which use different
column names than the FastAPI raw-SQL endpoints expect.  This script:
  1. Adds the missing API-facing columns (e.g. company_name, deleted_at) to existing tables.
  2. Creates the `tasks` table (the model uses "ProjectTask" but the API queries "tasks").
  3. Inserts 3 sample clients, 15 licenses, 7 tasks, and 4 tickets.

Run via ECS migrate task or directly where RDS is reachable:
    python seed_data.py
"""

import os
from datetime import date, timedelta
from uuid import uuid4

import psycopg2

DATABASE_URL = os.environ.get("DATABASE_URL", "")
if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL environment variable is required.")


def _add_column(cur, table, column, coltype):
    """Add a column if it doesn't already exist."""
    cur.execute(f"ALTER TABLE {table} ADD COLUMN IF NOT EXISTS {column} {coltype}")


def ensure_schema(cur):
    """Patch existing model-created tables so the API's raw SQL queries work."""

    # ── clients table: model has name/nmls_id/email/phone/address — API expects
    #    company_name / nmls_number / primary_email / primary_phone / address_line1 etc.
    client_cols = [
        ("company_name", "VARCHAR"),
        ("nmls_number", "VARCHAR"),
        ("ein", "VARCHAR"),
        ("primary_email", "VARCHAR"),
        ("primary_phone", "VARCHAR"),
        ("address_line1", "VARCHAR"),
        ("address_line2", "VARCHAR"),
        ("deleted_at", "TIMESTAMPTZ"),
        ("organization_id", "UUID"),
    ]
    for col, ctype in client_cols:
        _add_column(cur, "clients", col, ctype)

    # ── company_licenses table: model has license_name_type/effective_date/expires_date
    #    API expects license_type / issue_date / expiration_date / notes
    license_cols = [
        ("license_type", "VARCHAR"),
        ("issue_date", "DATE"),
        ("expiration_date", "DATE"),
        ("notes", "VARCHAR"),
    ]
    for col, ctype in license_cols:
        _add_column(cur, "company_licenses", col, ctype)

    # ── tickets table: model has owner_user_id, API expects assigned_to_id
    ticket_cols = [
        ("assigned_to_id", "UUID"),
        ("deleted_at", "TIMESTAMPTZ"),
    ]
    for col, ctype in ticket_cols:
        _add_column(cur, "tickets", col, ctype)

    # ── tasks table: model is "ProjectTask" but API queries "tasks"
    cur.execute("""
    CREATE TABLE IF NOT EXISTS tasks (
        id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        client_id       UUID NOT NULL,
        project_id      UUID,
        title           VARCHAR NOT NULL,
        description     TEXT,
        status          VARCHAR DEFAULT 'pending',
        priority        VARCHAR DEFAULT 'medium',
        due_date        DATE,
        assigned_to_id  UUID,
        created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
        deleted_at      TIMESTAMPTZ
    )
    """)

    # Indexes the API WHERE clauses need
    for stmt in [
        "CREATE INDEX IF NOT EXISTS idx_seed_clients_deleted ON clients(deleted_at)",
        "CREATE INDEX IF NOT EXISTS idx_seed_tasks_client ON tasks(client_id)",
        "CREATE INDEX IF NOT EXISTS idx_seed_tasks_deleted ON tasks(deleted_at)",
        "CREATE INDEX IF NOT EXISTS idx_seed_tickets_deleted ON tickets(deleted_at)",
    ]:
        cur.execute(stmt)

    print("[OK] Schema patched — API columns and tasks table ensured.")


# ── Seed data ───────────────────────────────────────────────────────────

CLIENT_ACME_ID = uuid4()
CLIENT_FIRST_NATIONAL_ID = uuid4()
CLIENT_SUMMIT_ID = uuid4()

CLIENTS = [
    {
        "id": CLIENT_ACME_ID,
        "company_name": "Acme Mortgage",
        "name": "Acme Mortgage",
        "nmls_number": "123456",
        "nmls_id": "123456",
        "ein": "12-3456789",
        "primary_email": "ops@acmemortgage.com",
        "email": "ops@acmemortgage.com",
        "primary_phone": "(555) 100-1000",
        "phone": "(555) 100-1000",
        "website": "https://acmemortgage.com",
        "address_line1": "100 Main Street",
        "address": "100 Main Street",
        "city": "Austin",
        "state": "TX",
        "zip_code": "78701",
        "status": "active",
        "audit_status": "Pending",
    },
    {
        "id": CLIENT_FIRST_NATIONAL_ID,
        "company_name": "First National Lending",
        "name": "First National Lending",
        "nmls_number": "654321",
        "nmls_id": "654321",
        "ein": "98-7654321",
        "primary_email": "compliance@firstnationallending.com",
        "email": "compliance@firstnationallending.com",
        "primary_phone": "(555) 200-2000",
        "phone": "(555) 200-2000",
        "website": "https://firstnationallending.com",
        "address_line1": "200 Oak Avenue",
        "address": "200 Oak Avenue",
        "city": "Denver",
        "state": "CO",
        "zip_code": "80202",
        "status": "active",
        "audit_status": "Pending",
    },
    {
        "id": CLIENT_SUMMIT_ID,
        "company_name": "Summit Financial",
        "name": "Summit Financial",
        "nmls_number": "789012",
        "nmls_id": "789012",
        "ein": "45-6789012",
        "primary_email": "admin@summitfinancial.com",
        "email": "admin@summitfinancial.com",
        "primary_phone": "(555) 300-3000",
        "phone": "(555) 300-3000",
        "website": "https://summitfinancial.com",
        "address_line1": "300 Pine Boulevard",
        "address": "300 Pine Boulevard",
        "city": "Charlotte",
        "state": "NC",
        "zip_code": "28202",
        "status": "active",
        "audit_status": "Pending",
    },
]

STATES = ["CA", "TX", "CO", "FL", "NY", "NC", "GA", "AZ", "OH", "IL", "PA", "VA", "WA", "NV", "MA"]


def _build_licenses():
    licenses = []
    for idx, client in enumerate(CLIENTS):
        cid = client["id"]
        for j in range(5):
            st = STATES[(idx * 5 + j) % len(STATES)]
            ltype = "Mortgage Lender" if j % 2 == 0 else "Mortgage Broker"
            licenses.append({
                "id": str(uuid4()),
                "client_id": cid,
                "license_type": ltype,
                "license_name_type": ltype,
                "state": st,
                "license_number": f"ML-{st}-{100000 + idx * 1000 + j}",
                "status": "active" if j < 4 else "pending_renewal",
                "issue_date": date(2023, 1 + (j % 12), 1),
                "effective_date": str(date(2023, 1 + (j % 12), 1)),
                "expiration_date": date(2026, 1 + (j % 12), 1),
                "expires_date": str(date(2026, 1 + (j % 12), 1)),
                "notes": f"State license for {st}",
            })
    return licenses


LICENSES = _build_licenses()

today = date.today()

TASKS = [
    {"id": uuid4(), "client_id": CLIENT_ACME_ID, "title": "Annual NMLS renewal filing",
     "description": "Prepare and submit annual NMLS renewal for Acme Mortgage.",
     "status": "in_progress", "priority": "high", "due_date": today + timedelta(days=14)},
    {"id": uuid4(), "client_id": CLIENT_ACME_ID, "title": "Update surety bond",
     "description": "Renew surety bond expiring next month.",
     "status": "pending", "priority": "medium", "due_date": today + timedelta(days=30)},
    {"id": uuid4(), "client_id": CLIENT_ACME_ID, "title": "Quarterly compliance review",
     "description": "Complete Q1 compliance checklist for Acme.",
     "status": "completed", "priority": "medium", "due_date": today - timedelta(days=5)},
    {"id": uuid4(), "client_id": CLIENT_FIRST_NATIONAL_ID, "title": "New state license application — GA",
     "description": "Submit Georgia mortgage lender license application.",
     "status": "in_progress", "priority": "high", "due_date": today + timedelta(days=21)},
    {"id": uuid4(), "client_id": CLIENT_FIRST_NATIONAL_ID, "title": "MCR filing preparation",
     "description": "Gather data for Mortgage Call Report filing.",
     "status": "pending", "priority": "medium", "due_date": today + timedelta(days=45)},
    {"id": uuid4(), "client_id": CLIENT_SUMMIT_ID, "title": "Policy & procedure manual update",
     "description": "Revise AML/BSA sections of compliance manual.",
     "status": "pending", "priority": "low", "due_date": today + timedelta(days=60)},
    {"id": uuid4(), "client_id": CLIENT_SUMMIT_ID, "title": "State examination response — NC",
     "description": "Draft response to NC Commissioner examination findings.",
     "status": "in_progress", "priority": "high", "due_date": today + timedelta(days=7)},
]

TICKETS = [
    {"id": uuid4(), "client_id": CLIENT_ACME_ID,
     "subject": "Cannot access NMLS portal",
     "description": "Client reports login issues with NMLS portal after password reset.",
     "status": "open", "priority": "high", "category": "access"},
    {"id": uuid4(), "client_id": CLIENT_ACME_ID,
     "subject": "Invoice discrepancy — Q4 billing",
     "description": "Client flagged a $500 discrepancy on Q4 invoice.",
     "status": "open", "priority": "medium", "category": "billing"},
    {"id": uuid4(), "client_id": CLIENT_FIRST_NATIONAL_ID,
     "subject": "Request for compliance training schedule",
     "description": "Client requesting updated training calendar for 2026.",
     "status": "in_progress", "priority": "low", "category": "training"},
    {"id": uuid4(), "client_id": CLIENT_SUMMIT_ID,
     "subject": "Branch license transfer inquiry",
     "description": "Client needs guidance on transferring branch license to new address.",
     "status": "open", "priority": "medium", "category": "licensing"},
]


# ── Insert helper ───────────────────────────────────────────────────────

def _insert_rows(cur, table, rows):
    """Insert rows, skipping on PK conflict. Handles UUID serialization."""
    if not rows:
        return 0
    cols = list(rows[0].keys())
    col_str = ", ".join(cols)
    placeholders = ", ".join(f"%({c})s" for c in cols)
    inserted = 0
    for row in rows:
        params = {}
        for k, v in row.items():
            if hasattr(v, "hex"):  # UUID
                params[k] = str(v)
            else:
                params[k] = v
        try:
            cur.execute(
                f"INSERT INTO {table} ({col_str}) VALUES ({placeholders}) "
                "ON CONFLICT (id) DO NOTHING",
                params,
            )
            inserted += cur.rowcount
        except Exception as exc:
            print(f"  [WARN] {table} insert error: {exc}")
            cur.execute("ROLLBACK TO sp")
    return inserted


def seed():
    print("Connecting to database...")
    conn = psycopg2.connect(DATABASE_URL)
    conn.autocommit = False
    cur = conn.cursor()

    try:
        # Step 1: Patch schema
        ensure_schema(cur)
        conn.commit()

        # Step 2: Insert data (with savepoints for per-row error recovery)
        cur.execute("SAVEPOINT sp")

        n = _insert_rows(cur, "clients", CLIENTS)
        print(f"[OK] Clients: {n} inserted")
        conn.commit()

        cur.execute("SAVEPOINT sp")
        n = _insert_rows(cur, "company_licenses", LICENSES)
        print(f"[OK] Licenses: {n} inserted")
        conn.commit()

        cur.execute("SAVEPOINT sp")
        n = _insert_rows(cur, "tasks", TASKS)
        print(f"[OK] Tasks: {n} inserted")
        conn.commit()

        cur.execute("SAVEPOINT sp")
        n = _insert_rows(cur, "tickets", TICKETS)
        print(f"[OK] Tickets: {n} inserted")
        conn.commit()

        # Step 3: Verify
        print("\n=== Verification ===")
        for tbl in ("clients", "company_licenses", "tasks", "tickets"):
            try:
                cur.execute(f"SELECT count(*) FROM {tbl} WHERE deleted_at IS NULL")
                count = cur.fetchone()[0]
                print(f"  {tbl}: {count} active rows")
            except Exception:
                cur.execute("ROLLBACK TO sp")
                cur.execute(f"SELECT count(*) FROM {tbl}")
                count = cur.fetchone()[0]
                print(f"  {tbl}: {count} total rows (no deleted_at column)")

        print("\n=== Seed complete ===")

    except Exception as exc:
        conn.rollback()
        print(f"\n[FATAL] {exc}")
        raise
    finally:
        cur.close()
        conn.close()


if __name__ == "__main__":
    seed()
