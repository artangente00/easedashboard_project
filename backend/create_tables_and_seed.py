"""
One-time setup: create all tables from SQLAlchemy models, then seed demo data.
Run as ECS task: python /app/create_tables_and_seed.py
"""
import os, asyncio, uuid
from datetime import date
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
from sqlalchemy.orm import sessionmaker
from sqlalchemy import text

DATABASE_URL = os.environ["DATABASE_URL"]


async def main():
    engine = create_async_engine(DATABASE_URL, echo=False)

    print("Creating all tables from models...")
    from app.models import Base
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    print("Tables created.")

    async_session = sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with async_session() as session:
        # Check if already seeded
        result = await session.execute(text("SELECT COUNT(*) FROM clients"))
        count = result.scalar()
        if count > 0:
            print(f"Already seeded ({count} clients). Skipping.")
            await engine.dispose()
            return

        print("Seeding demo data...")

        # --- CLIENTS ---
        clients = [
            {
                "id": str(uuid.uuid4()),
                "name": "First National Mortgage Corp",
                "entity_type": "Mortgage Bank",
                "company_type": "Corporation",
                "state": "TX",
                "nmls_id": "12847",
                "status": "Active",
                "audit_status": "Current",
                "risk_score": 22,
                "onboarding_completion_percent": 100,
                "handles_company_license_renewals": True,
                "handles_registered_agent": True,
                "primary_contact": "John Williams",
                "primary_contact_email": "jwilliams@fnmc.com",
                "phone": "214-555-0100",
            },
            {
                "id": str(uuid.uuid4()),
                "name": "Sunrise Home Lending LLC",
                "entity_type": "Mortgage Broker",
                "company_type": "LLC",
                "state": "FL",
                "nmls_id": "289341",
                "status": "Active",
                "audit_status": "Review",
                "risk_score": 38,
                "onboarding_completion_percent": 100,
                "handles_company_license_renewals": True,
                "handles_registered_agent": False,
                "primary_contact": "Maria Santos",
                "primary_contact_email": "msantos@sunrisehome.com",
                "phone": "305-555-0144",
            },
            {
                "id": str(uuid.uuid4()),
                "name": "Pacific Coast Funding Inc",
                "entity_type": "Correspondent Lender",
                "company_type": "Corporation",
                "state": "CA",
                "nmls_id": "445821",
                "status": "Active",
                "audit_status": "Current",
                "risk_score": 9,
                "onboarding_completion_percent": 100,
                "handles_company_license_renewals": True,
                "handles_registered_agent": True,
                "primary_contact": "Kevin Park",
                "primary_contact_email": "kpark@pacificcoastfunding.com",
                "phone": "415-555-0188",
            },
            {
                "id": str(uuid.uuid4()),
                "name": "Heartland Mortgage Solutions",
                "entity_type": "Mortgage Bank",
                "company_type": "LLC",
                "state": "OH",
                "nmls_id": "178234",
                "status": "Active",
                "audit_status": "Critical",
                "risk_score": 65,
                "onboarding_completion_percent": 100,
                "handles_company_license_renewals": True,
                "handles_registered_agent": True,
                "primary_contact": "Sandra Mitchell",
                "primary_contact_email": "smitchell@heartlandmortgage.com",
                "phone": "614-555-0122",
            },
            {
                "id": str(uuid.uuid4()),
                "name": "Atlantic Residential Lending",
                "entity_type": "Mortgage Broker",
                "company_type": "LLC",
                "state": "NC",
                "nmls_id": "334109",
                "status": "Active",
                "audit_status": "Pending",
                "risk_score": 0,
                "onboarding_completion_percent": 60,
                "handles_company_license_renewals": False,
                "handles_registered_agent": False,
                "primary_contact": "Robert Hayes",
                "primary_contact_email": "rhayes@atlanticresidential.com",
                "phone": "704-555-0166",
            },
        ]

        for c in clients:
            await session.execute(text("""
                INSERT INTO clients (
                    id, name, entity_type, company_type, state, nmls_id,
                    risk_score, onboarding_completion_percent,
                    handles_company_license_renewals, handles_registered_agent,
                    primary_contact, primary_contact_email, phone,
                    is_active, created_at, updated_at
                ) VALUES (
                    CAST(:id AS UUID), :name, :entity_type, :company_type, :state, :nmls_id,
                    :risk_score, :onboarding_completion_percent,
                    :handles_company_license_renewals, :handles_registered_agent,
                    :primary_contact, :primary_contact_email, :phone,
                    true, NOW(), NOW()
                ) ON CONFLICT (id) DO NOTHING
            """), c)
        await session.commit()
        print(f"  + {len(clients)} clients")

        # --- COMPANY LICENSES ---
        # Schema: id(str), client_id(UUID), state, license_name_type, license_number,
        #         status, effective_date(str), expires_date(str), ease_ra(bool),
        #         renewal_status, ra_owner, ra_status, ra_due, dbas, risk

        def lic(client_idx, state, lname, lnum, status, eff, exp, ease_ra=True,
                ra_status=None, renewal=None, risk="Low", dbas=0):
            return {
                "id": str(uuid.uuid4()),
                "client_id": clients[client_idx]["id"],
                "state": state,
                "license_name_type": lname,
                "license_number": lnum,
                "status": status,
                "effective_date": eff,
                "expires_date": exp,
                "ease_ra": ease_ra,
                "ra_status": ra_status or ("Active" if ease_ra else "None"),
                "ra_owner": "EASE Compliance Advisors" if ease_ra else None,
                "renewal_status": renewal or ("Current" if status == "Active" else status),
                "risk": risk,
                "dbas": dbas,
            }

        licenses = [
            # First National Mortgage Corp (TX)
            lic(0, "TX", "Mortgage Banker License", "TX-MLA-12847", "Active", "2019-01-15", "2025-12-31", dbas=2),
            lic(0, "FL", "Mortgage Lender License", "FL-OFR-12847", "Active", "2020-03-01", "2025-12-31", dbas=1),
            lic(0, "CO", "Mortgage Company Registration", "CO-DORA-12847", "Pending", "2024-11-15", None, ease_ra=False, ra_status="Pending"),
            lic(0, "GA", "Mortgage Lender License", "GA-DBF-12847", "Active", "2021-06-01", "2025-06-30",
                risk="Medium"),  # expiring soon-ish

            # Sunrise Home Lending (FL)
            lic(1, "FL", "Mortgage Broker License", "FL-OFR-289341", "Active", "2018-04-01", "2025-12-31", ease_ra=False, ra_status="External"),
            lic(1, "GA", "Mortgage Broker License", "GA-DBF-289341", "Active", "2022-01-01", "2025-12-31", ease_ra=False, ra_status="External"),
            lic(1, "AL", "Mortgage Broker License", "AL-SBC-289341", "Pending", "2024-12-01", None, ease_ra=False, ra_status="None"),

            # Pacific Coast Funding (CA)
            lic(2, "CA", "Financing Law License", "CA-DFPI-445821", "Active", "2015-07-01", "2025-12-31", dbas=3),
            lic(2, "OR", "Mortgage Banker License", "OR-DFCS-445821", "Active", "2017-09-01", "2025-12-31"),
            lic(2, "WA", "Consumer Loan Company License", "WA-DFI-445821", "Active", "2017-09-01", "2025-12-31"),
            lic(2, "NV", "Mortgage Banker License", "NV-MBIA-445821", "Active", "2019-02-01", "2025-06-30",
                risk="Medium"),

            # Heartland Mortgage Solutions (OH) — has critical expired license
            lic(3, "OH", "Mortgage Banker License", "OH-ODFI-178234", "Active", "2016-05-01", "2025-12-31"),
            lic(3, "KY", "Mortgage Banker License", "KY-DFI-178234", "Active", "2019-08-01", "2025-12-31"),
            lic(3, "IN", "First Lien Mortgage Lending License", "IN-DFI-178234",
                "Expired", "2020-03-01", "2025-01-15", risk="Critical",
                renewal="Expired - Immediate Action Required"),

            # Atlantic Residential (NC) — onboarding
            lic(4, "NC", "Mortgage Broker License", "NC-NCCOB-334109", "Active", "2023-01-01", "2025-12-31", ease_ra=False),
        ]

        for lic_data in licenses:
            await session.execute(text("""
                INSERT INTO company_licenses (
                    id, client_id, state, license_name_type, license_number,
                    status, effective_date, expires_date, ease_ra,
                    renewal_status, ra_owner, ra_status, ra_due, dbas, risk,
                    created_at, updated_at
                ) VALUES (
                    :id, CAST(:client_id AS UUID), :state, :license_name_type, :license_number,
                    :status, :effective_date, :expires_date, :ease_ra,
                    :renewal_status, :ra_owner, :ra_status, NULL, :dbas, :risk,
                    NOW(), NOW()
                ) ON CONFLICT (id) DO NOTHING
            """), lic_data)
        await session.commit()
        print(f"  + {len(licenses)} company licenses")

        # --- TICKETS ---
        # --- TICKETS (use correct enum values: URGENT/HIGH/NORMAL, OPEN/NEW) ---
        tickets_data = [
            (clients[3]["id"], "Indiana License Renewal - URGENT",
             "Our Indiana mortgage license expired 01/15. What is the fastest path to reinstatement?",
             "URGENT", "OPEN", "LICENSING"),
            (clients[0]["id"], "Q4 MCR Data Submission - Extension Request",
             "Can we request a 2-week extension on the Q4 MCR loan-level data? We had a system migration.",
             "HIGH", "OPEN", "COMPLIANCE"),
            (clients[1]["id"], "Alabama License Application Status Update",
             "It has been 45 days since we submitted the AL application. Any update from the state?",
             "NORMAL", "PENDING_INTERNAL", "LICENSING"),
            (clients[2]["id"], "Registered Agent Change - California DFPI",
             "We need to update our registered agent on file with CA DFPI. Please advise on process.",
             "NORMAL", "OPEN", "LICENSING"),
        ]

        for (client_id, subject, desc, priority, status, category) in tickets_data:
            await session.execute(text("""
                INSERT INTO tickets (id, client_id, subject, description, priority, status, category, created_at, updated_at)
                VALUES (CAST(:id AS UUID), CAST(:client_id AS UUID), :subject, :description,
                        CAST(:priority AS ticketpriority), CAST(:status AS ticketstatus),
                        :category, NOW(), NOW())
                ON CONFLICT (id) DO NOTHING
            """), {
                "id": str(uuid.uuid4()), "client_id": client_id,
                "subject": subject, "description": desc,
                "priority": priority, "status": status, "category": category,
            })
        await session.commit()
        print(f"  + {len(tickets_data)} tickets")

        # --- PUBLIC USER (Tim) ---
        await session.execute(text("""
            INSERT INTO public_users (id, username, email, role, first_name, last_name, created_at, updated_at)
            VALUES (CAST(:id AS UUID), :username, :email, :role, :first_name, :last_name, NOW(), NOW())
            ON CONFLICT (email) DO UPDATE SET role = EXCLUDED.role
        """), {
            "id": str(uuid.uuid4()),
            "username": "tpfund",
            "email": "tpfund@easeca.com",
            "role": "super_admin",
            "first_name": "Tim",
            "last_name": "Fund",
        })
        await session.commit()
        print("  + Tim's user record (super_admin)")

        print("\n✅ Demo data seeded successfully!")

    await engine.dispose()


asyncio.run(main())
