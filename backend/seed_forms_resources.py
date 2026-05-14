"""Seed forms_resource_documents with sample compliance documents."""
import asyncio
import os
import uuid
from datetime import datetime

import asyncpg

DOCS = [
    ("POLICIES_PROCEDURES", "Anti-Money Laundering (AML) Policy", "BSA/AML compliance policy template for mortgage companies.", False, "AML_Policy_Template.docx"),
    ("POLICIES_PROCEDURES", "Fair Lending Policy", "Fair lending and ECOA compliance policy.", False, "Fair_Lending_Policy.docx"),
    ("POLICIES_PROCEDURES", "Consumer Complaint Policy", "Procedures for receiving, logging, and resolving consumer complaints.", False, "Consumer_Complaint_Policy.docx"),
    ("LICENSING_NMLS", "NMLS License Renewal Checklist", "State-by-state renewal requirements and checklist.", False, "NMLS_Renewal_Checklist.pdf"),
    ("LICENSING_NMLS", "MLO License Application Guide", "Step-by-step guide for individual MLO license applications.", False, "MLO_Application_Guide.pdf"),
    ("COMPLIANCE_AUDIT_TOOLS", "QC Loan File Audit Checklist", "Quality control checklist for loan file audits.", False, "QC_Audit_Checklist.xlsx"),
    ("COMPLIANCE_AUDIT_TOOLS", "TRID Compliance Checklist", "Loan Estimate and Closing Disclosure tolerance review checklist.", False, "TRID_Compliance_Checklist.xlsx"),
    ("HR_TRAINING_LO_COMP", "SAFE Act CE Requirements by State", "Annual SAFE Act continuing education requirements by state.", False, "SAFE_Act_Training_Summary.pdf"),
    ("MARKETING_ADVERTISING", "Marketing Compliance Review Checklist", "Pre-publication checklist for marketing and advertising materials.", False, "Marketing_Compliance_Checklist.docx"),
    ("BSA_AML_FRAUD", "SAR Filing Procedure", "Internal procedure for Suspicious Activity Report filings.", True, "SAR_Filing_Procedure_INTERNAL.docx"),
    ("COMPANY_GOVERNANCE", "Master Service Agreement Template", "EASE Compliance Advisors MSA template for client onboarding.", True, "MSA_Template_EASE.docx"),
    ("LOAN_OPERATIONS_DISCLOSURES", "ATR/QM Policy Template", "Ability-to-Repay and Qualified Mortgage rule compliance policy.", False, "ATR_QM_Policy.docx"),
    ("STATE_SPECIFIC", "State Licensing Requirements Matrix", "Per-state licensing requirements, fees, and renewal deadlines.", False, "State_Licensing_Matrix.xlsx"),
    ("COMPLIANCE_AUDIT_TOOLS", "Annual Compliance Audit Program", "EASE annual compliance audit program template.", False, "Annual_Compliance_Audit_Program.pdf"),
]


async def main():
    raw = os.environ.get("DATABASE_URL", "")
    db_url = raw.replace("postgresql+asyncpg://", "postgresql://")
    if not db_url:
        raise RuntimeError("DATABASE_URL not set")

    conn = await asyncpg.connect(db_url)

    clients = await conn.fetch("SELECT id FROM clients WHERE deleted_at IS NULL LIMIT 5")
    if not clients:
        print("No clients found")
        await conn.close()
        return

    print(f"Seeding {len(DOCS)} documents for {len(clients)} clients...")
    n = 0
    for client in clients:
        for category, title, description, is_internal, filename in DOCS:
            try:
                await conn.execute(
                    """
                    INSERT INTO forms_resource_documents
                    (id, client_id, title, description, category, status_tag,
                     is_internal, file_url, original_file_name, created_at, updated_at)
                    VALUES ($1, $2, $3, $4, $5, 'APPROVED', $6, $7, $8, now(), now())
                    ON CONFLICT (id) DO NOTHING
                    """,
                    str(uuid.uuid4()),
                    client["id"],
                    title,
                    description,
                    category,
                    is_internal,
                    f"samples/{filename}",
                    filename,
                )
                n += 1
            except Exception as e:
                print(f"  Error: {title} — {e}")

    print(f"Done: inserted {n} records")
    await conn.close()


if __name__ == "__main__":
    asyncio.run(main())
