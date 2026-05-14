"""
Rich demo seed data for EASE Dashboard.

Idempotent: skips if tasks table already has rows.
Run as ECS task:  python /app/create_demo_seed.py
"""

import os
import asyncio
import uuid
from datetime import date

from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import text


def _date(s):
    """Parse 'YYYY-MM-DD' string to date object, or return None."""
    if not s:
        return None
    y, m, d = s.split("-")
    return date(int(y), int(m), int(d))

DATABASE_URL = os.environ["DATABASE_URL"]


def _cuid():
    """Generate a cuid-like string ID for Project/ProjectTask tables."""
    return f"seed_{uuid.uuid4().hex[:20]}"


async def main():
    engine = create_async_engine(DATABASE_URL, echo=False)
    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with async_session() as session:
        # Each section below has its own idempotency check.

        # ── Look up client UUIDs by name ──────────────────────────────
        print("\n=== Looking up clients ===")
        client_map = {}
        lookups = {
            "first_national": "First National",
            "sunrise": "Sunrise",
            "pacific": "Pacific Coast",
            "heartland": "Heartland",
            "atlantic": "Atlantic",
        }

        for key, search_term in lookups.items():
            result = await session.execute(
                text("SELECT id, name FROM clients WHERE name ILIKE :pat LIMIT 1"),
                {"pat": f"%{search_term}%"},
            )
            row = result.first()
            if row:
                client_map[key] = {"id": str(row[0]), "name": row[1]}
                print(f"  {key}: {row[1]} ({row[0]})")
            else:
                print(f"  WARNING: '{search_term}' not found")

        if not client_map:
            print("ERROR: No clients found. Aborting.")
            await engine.dispose()
            return

        # ══════════════════════════════════════════════════════════════
        #  TASKS  (15 total)
        # ══════════════════════════════════════════════════════════════
        print("\n=== Seeding Tasks ===")
        try:
            result = await session.execute(text(
                "SELECT COUNT(*) FROM tasks WHERE title = 'Complete Q4 MCR Filing'"
            ))
            if (result.scalar() or 0) > 0:
                print("  (already seeded — skipping)")
                raise Exception("SKIP")

            tasks_data = []

            if "first_national" in client_map:
                cid = client_map["first_national"]["id"]
                tasks_data.extend([
                    (cid, "Complete Q4 MCR Filing", "IN_PROGRESS", "HIGH", "2026-03-15"),
                    (cid, "Renew Indiana Company License", "IN_PROGRESS", "URGENT", "2026-03-01"),
                    (cid, "Update BSA/AML Policy", "TODO", "MEDIUM", "2026-04-01"),
                ])

            if "sunrise" in client_map:
                cid = client_map["sunrise"]["id"]
                tasks_data.extend([
                    (cid, "File Q1 2026 MCR", "TODO", "HIGH", "2026-04-15"),
                    (cid, "Annual Compliance Huddle — Q1", "COMPLETED", "MEDIUM", None),
                    (cid, "Review Loan Officer Comp Plan", "IN_PROGRESS", "HIGH", "2026-03-10"),
                ])

            if "pacific" in client_map:
                cid = client_map["pacific"]["id"]
                tasks_data.extend([
                    (cid, "CA License Renewal", "TODO", "HIGH", "2026-11-30"),
                    (cid, "Implement Regulation Z Policy Update", "IN_PROGRESS", "MEDIUM", None),
                    (cid, "Q4 Loan Audit — 15 Files", "COMPLETED", "HIGH", None),
                ])

            if "heartland" in client_map:
                cid = client_map["heartland"]["id"]
                tasks_data.extend([
                    (cid, "URGENT: Renew Expired Indiana License", "IN_PROGRESS", "URGENT", "2026-02-28"),
                    (cid, "File Complaint Response — CFPB Case #2026-001", "TODO", "URGENT", "2026-03-05"),
                ])

            if "atlantic" in client_map:
                cid = client_map["atlantic"]["id"]
                tasks_data.extend([
                    (cid, "Complete Onboarding — Phase 2", "IN_PROGRESS", "HIGH", "2026-03-20"),
                    (cid, "Set Up NMLS Company Account", "COMPLETED", "HIGH", None),
                    (cid, "Draft Compliance Management System", "TODO", "MEDIUM", None),
                    (cid, "Initial Loan File Audit — 2 Files", "TODO", "LOW", None),
                ])

            for (cid, title, status, priority, due) in tasks_data:
                await session.execute(
                    text("""
                        INSERT INTO tasks
                            (id, client_id, title, status, priority, due_date,
                             created_at, updated_at, deleted_at)
                        VALUES
                            (CAST(:id AS UUID), CAST(:cid AS UUID),
                             :title, :status, :priority,
                             :due, NOW(), NOW(), NULL)
                    """),
                    {"id": str(uuid.uuid4()), "cid": cid, "title": title,
                     "status": status, "priority": priority,
                     "due": _date(due)},
                )

            await session.commit()
            print(f"  + {len(tasks_data)} tasks inserted")
        except Exception as e:
            if str(e) != "SKIP":
                await session.rollback()
                print(f"  FAILED — Tasks: {e}")

        # ══════════════════════════════════════════════════════════════
        #  PROJECTS  (5 total)
        # ══════════════════════════════════════════════════════════════
        print("\n=== Seeding Projects ===")
        try:
            # Verify the Project table exists and check columns
            result = await session.execute(text("""
                SELECT column_name FROM information_schema.columns
                WHERE table_name = 'Project' AND table_schema = 'public'
            """))
            proj_cols = {r[0] for r in result.fetchall()}
            print(f"  Project table columns found: {len(proj_cols)}")

            if not proj_cols:
                print("  WARNING: Project table not found — skipping projects")
                raise Exception("SKIP")

            # Idempotency: check if our projects already exist
            result = await session.execute(text(
                """SELECT COUNT(*) FROM "Project" WHERE slug = 'heartland-indiana-license-renewal'"""
            ))
            if (result.scalar() or 0) > 0:
                print("  (already seeded — skipping)")
                raise Exception("SKIP")

            if True:
                projects = []
                if "heartland" in client_map:
                    projects.append({
                        "id": _cuid(),
                        "name": "Heartland — Indiana License Renewal",
                        "slug": "heartland-indiana-license-renewal",
                        "cid": client_map["heartland"]["id"],
                        "cname": client_map["heartland"]["name"],
                        "progress": 30,
                    })
                if "atlantic" in client_map:
                    projects.append({
                        "id": _cuid(),
                        "name": "Atlantic — Full Onboarding",
                        "slug": "atlantic-full-onboarding",
                        "cid": client_map["atlantic"]["id"],
                        "cname": client_map["atlantic"]["name"],
                        "progress": 60,
                    })
                if "pacific" in client_map:
                    projects.append({
                        "id": _cuid(),
                        "name": "Pacific Coast — CA Annual Renewal Package",
                        "slug": "pacific-coast-ca-annual-renewal",
                        "cid": client_map["pacific"]["id"],
                        "cname": client_map["pacific"]["name"],
                        "progress": 10,
                    })
                if "first_national" in client_map:
                    projects.append({
                        "id": _cuid(),
                        "name": "First National — Q4 MCR Filing",
                        "slug": "first-national-q4-mcr-filing",
                        "cid": client_map["first_national"]["id"],
                        "cname": client_map["first_national"]["name"],
                        "progress": 75,
                    })
                if "sunrise" in client_map:
                    projects.append({
                        "id": _cuid(),
                        "name": "Sunrise — Policies & Procedures Package",
                        "slug": "sunrise-policies-procedures-package",
                        "cid": client_map["sunrise"]["id"],
                        "cname": client_map["sunrise"]["name"],
                        "progress": 50,
                    })

                for p in projects:
                    await session.execute(
                        text("""
                            INSERT INTO "Project"
                                (id, name, slug,
                                 "clientId", "clientName",
                                 status, priority,
                                 "progressPercent", "healthStatus",
                                 archived,
                                 "createdAt", "updatedAt")
                            VALUES
                                (:id, :name, :slug,
                                 :cid, :cname,
                                 'IN_PROGRESS', 'HIGH',
                                 :progress, 'ON_TRACK',
                                 false,
                                 NOW(), NOW())
                            ON CONFLICT (slug) DO NOTHING
                        """),
                        p,
                    )

                await session.commit()
                print(f"  + {len(projects)} projects inserted")
        except Exception as e:
            if str(e) != "SKIP":
                await session.rollback()
                print(f"  FAILED — Projects: {e}")

        # ══════════════════════════════════════════════════════════════
        #  MCR FILINGS  (8 total, via mcr_periods → mcr_filings)
        # ══════════════════════════════════════════════════════════════
        print("\n=== Seeding MCR Filings ===")
        try:
            # Check that both tables exist
            result = await session.execute(text("""
                SELECT table_name FROM information_schema.tables
                WHERE table_schema = 'public'
                  AND table_name IN ('mcr_filings', 'mcr_periods')
            """))
            found_tables = {r[0] for r in result.fetchall()}

            if "mcr_filings" not in found_tables or "mcr_periods" not in found_tables:
                print(f"  WARNING: Missing tables — {found_tables}. Skipping.")
                raise Exception("SKIP")

            # Idempotency: check for existing MCR filings
            result = await session.execute(text(
                "SELECT COUNT(*) FROM mcr_filings"
            ))
            if (result.scalar() or 0) > 0:
                print("  (already seeded — skipping)")
                raise Exception("SKIP")

            if True:
                # Quarter metadata: (period_start, period_end, due_date)
                quarter_meta = {
                    (2025, "Q3"): ("2025-07-01", "2025-09-30", "2025-11-14"),
                    (2025, "Q4"): ("2025-10-01", "2025-12-31", "2026-02-14"),
                    (2026, "Q1"): ("2026-01-01", "2026-03-31", "2026-05-15"),
                }

                # (client_key, year, quarter, filing_status, state_code, license_type)
                # NOTE: filingstatus enum uses UPPERCASE values in PostgreSQL
                filing_specs = [
                    ("first_national", 2025, "Q3", "ACCEPTED",
                     "TX", "Mortgage Banker License"),
                    ("first_national", 2025, "Q4", "AWAITING_CLIENT_CONFIRMATION",
                     "TX", "Mortgage Banker License"),
                    ("first_national", 2026, "Q1", "IN_PROGRESS_DATA",
                     "TX", "Mortgage Banker License"),
                    ("sunrise",        2025, "Q3", "ACCEPTED",
                     "FL", "Mortgage Broker License"),
                    ("sunrise",        2025, "Q4", "FILED_PENDING_ACCEPTANCE",
                     "FL", "Mortgage Broker License"),
                    ("pacific",        2025, "Q4", "ACCEPTED",
                     "CA", "Financing Law License"),
                    ("heartland",      2025, "Q4", "IN_PROGRESS_DATA",
                     "OH", "Mortgage Banker License"),
                    ("atlantic",       2025, "Q4", "NOT_STARTED",
                     "NC", "Mortgage Broker License"),
                ]

                filing_count = 0
                for (ckey, year, qtr, fstatus, state, ltype) in filing_specs:
                    if ckey not in client_map:
                        continue

                    cid = client_map[ckey]["id"]
                    ps, pe, dd = quarter_meta[(year, qtr)]

                    # Upsert period (ON CONFLICT returns existing id)
                    result = await session.execute(
                        text("""
                            INSERT INTO mcr_periods
                                (id, client_id, year, quarter,
                                 period_start, period_end, due_date,
                                 created_at, updated_at)
                            VALUES
                                (CAST(:id AS UUID), CAST(:cid AS UUID),
                                 :year, :qtr,
                                 :ps, :pe, :dd, NOW(), NOW())
                            ON CONFLICT (client_id, year, quarter)
                                DO UPDATE SET updated_at = NOW()
                            RETURNING id
                        """),
                        {"id": str(uuid.uuid4()), "cid": cid,
                         "year": year, "qtr": qtr,
                         "ps": _date(ps), "pe": _date(pe), "dd": _date(dd)},
                    )
                    period_id = str(result.scalar())

                    # Determine filed_date for completed filings
                    filed_date = dd if fstatus in (
                        "ACCEPTED", "FILED_PENDING_ACCEPTANCE"
                    ) else None

                    await session.execute(
                        text("""
                            INSERT INTO mcr_filings
                                (id, period_id, client_id,
                                 state_code, license_type, filing_type,
                                 status, due_date, filed_date, is_late,
                                 created_at, updated_at)
                            VALUES
                                (CAST(:id AS UUID),
                                 CAST(:pid AS UUID), CAST(:cid AS UUID),
                                 :state, :ltype, 'Standard MCR',
                                 CAST(:fstatus AS filingstatus),
                                 :dd, :filed,
                                 false, NOW(), NOW())
                        """),
                        {"id": str(uuid.uuid4()), "pid": period_id,
                         "cid": cid, "state": state, "ltype": ltype,
                         "fstatus": fstatus, "dd": _date(dd),
                         "filed": _date(filed_date)},
                    )
                    filing_count += 1

                await session.commit()
                print(f"  + {filing_count} MCR filings inserted (with periods)")
        except Exception as e:
            if str(e) != "SKIP":
                await session.rollback()
                print(f"  FAILED — MCR filings: {e}")

        # ══════════════════════════════════════════════════════════════
        #  TICKETS  (4 more)
        # ══════════════════════════════════════════════════════════════
        print("\n=== Seeding Tickets ===")
        try:
            result = await session.execute(text(
                "SELECT COUNT(*) FROM tickets WHERE subject LIKE '%CFPB Complaint%'"
            ))
            if (result.scalar() or 0) > 0:
                print("  (already seeded — skipping)")
                raise Exception("SKIP")

            tickets_data = []

            if "heartland" in client_map:
                cid = client_map["heartland"]["id"]
                tickets_data.extend([
                    (cid,
                     "CFPB Complaint — Response Required",
                     "CFPB Case #2026-001 received. Client must respond within "
                     "15 business days. Coordinate with outside counsel.",
                     "URGENT", "OPEN", "COMPLIANCE"),
                    (cid,
                     "Indiana License Lapsed — Immediate Action",
                     "Indiana First Lien Mortgage Lending License expired "
                     "01/15/2025. Reinstatement application required.",
                     "URGENT", "OPEN", "LICENSING"),
                ])

            if "sunrise" in client_map:
                tickets_data.append((
                    client_map["sunrise"]["id"],
                    "Q1 Compliance Huddle Scheduling",
                    "Need to schedule quarterly compliance huddle with "
                    "Sunrise Home Lending team for Q1 2026.",
                    "NORMAL", "NEW", "GENERAL",
                ))

            if "first_national" in client_map:
                tickets_data.append((
                    client_map["first_national"]["id"],
                    "Loan Audit Finding — TRID Tolerance Cure Needed",
                    "Q4 loan audit found TRID tolerance violation on file "
                    "#FN-2025-4421. Cure letter required within 60 days.",
                    "HIGH", "OPEN", "AUDIT",
                ))

            for (cid, subject, desc, priority, status, category) in tickets_data:
                await session.execute(
                    text("""
                        INSERT INTO tickets
                            (id, client_id, subject, description,
                             priority, status, category,
                             created_at, updated_at)
                        VALUES
                            (CAST(:id AS UUID), CAST(:cid AS UUID),
                             :subject, :desc,
                             CAST(:priority AS ticketpriority),
                             CAST(:status AS ticketstatus),
                             :category, NOW(), NOW())
                    """),
                    {"id": str(uuid.uuid4()), "cid": cid,
                     "subject": subject, "desc": desc,
                     "priority": priority, "status": status,
                     "category": category},
                )

            await session.commit()
            print(f"  + {len(tickets_data)} tickets inserted")
        except Exception as e:
            if str(e) != "SKIP":
                await session.rollback()
                print(f"  FAILED — Tickets: {e}")

        # ── Dedup tickets (cleanup from partial runs) ─────────────────
        print("\n=== Dedup cleanup ===")
        try:
            result = await session.execute(text("""
                DELETE FROM tickets
                WHERE id NOT IN (
                    SELECT CAST(MIN(CAST(id AS TEXT)) AS UUID)
                    FROM tickets GROUP BY subject
                )
            """))
            deleted = result.rowcount
            if deleted > 0:
                await session.commit()
                print(f"  Removed {deleted} duplicate tickets")
            else:
                print("  No duplicates found")
        except Exception as e:
            await session.rollback()
            print(f"  Dedup skipped: {e}")

        # ── Verification ──────────────────────────────────────────────
        print("\n=== Verification ===")
        for tbl, label in [
            ("tasks", "Tasks"),
            ('"Project"', "Projects"),
            ("mcr_filings", "MCR Filings"),
            ("tickets", "Tickets"),
        ]:
            try:
                result = await session.execute(text(f"SELECT COUNT(*) FROM {tbl}"))
                print(f"  {label}: {result.scalar()} rows")
            except Exception as e:
                print(f"  {label}: error ({e})")

        print("\nDone — demo seed complete!")

    await engine.dispose()


asyncio.run(main())
