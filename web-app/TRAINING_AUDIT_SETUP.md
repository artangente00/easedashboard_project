# Training Audit Module - Setup Guide

## Overview

The Training Audit module provides comprehensive tracking and auditing of regulatory compliance training programs. It evaluates training adequacy for AML/BSA, GLBA, Fair Lending, TRID, SAFE Act, LO Comp, and other required trainings to ensure they are examinable and defensible.

## Database Setup

### 1. Run Migration

Execute the migration file to create all necessary tables:

```sql
-- Run in Supabase SQL Editor or via Prisma
-- File: supabase/migrations/032_add_training_audit_tables.sql
```

Or via Prisma:
```bash
cd web-app
npx prisma migrate dev
```

### 2. Generate Prisma Client

After running the migration, regenerate the Prisma client:

```bash
npx prisma generate
```

## Seed Data

To create example Training Audit data for testing:

```bash
cd web-app
npx tsx scripts/seed-training-audit.ts
```

**Prerequisites:**
- Database must be migrated
- At least one active client must exist
- At least one internal user must exist

The seed script will create:
- 1 finalized Training Audit
- 5 participants (various roles)
- 35 training records (with some missing trainings)
- 3 findings (including high-risk exceptions)
- 4 document records
- Complete governance review

## Storage Setup

The Training Audit module uses Supabase Storage for document uploads. Ensure you have a storage bucket configured:

**Bucket Name:** `training-audit-documents`

If the bucket doesn't exist, create it in Supabase Dashboard:
1. Go to Storage
2. Create new bucket: `training-audit-documents`
3. Set to private (or configure RLS policies as needed)

## Navigation

### Client-Level Access
- Navigate to any Client Profile
- Click the **"Training Audits"** tab
- View all audits for that client or create a new one

### Global Access
- Click **"Training Audits"** in the left navigation menu
- View all Training Audits across all clients
- Filter by client, status, risk rating, lead auditor, and date range

## Creating a Training Audit

1. Navigate to a Client Profile → Training Audits tab
2. Click **"New Training Audit"**
3. Follow the 7-step wizard:

   **Step 1: Audit Setup**
   - Enter audit name, period dates, lead auditor
   - Define scope and objective

   **Step 2: Participants**
   - Add participants (people in scope)
   - Can link to existing Person records or add manually
   - Track role, department, location, states covered

   **Step 3: Training Records**
   - Add training records for each participant
   - Track training name, category, frequency, status
   - Monitor completion dates, scores, exceptions
   - View completion rates by category

   **Step 4: Governance Review**
   - Review training policy adequacy
   - Assess annual training plan coverage
   - Evaluate role-based training matrix
   - Review LMS/tracking system usage
   - Assess escalation processes

   **Step 5: Documents & Evidence**
   - Upload training-related documents
   - Organize by document type
   - Required: Training Policy, Annual Training Plan or Role Matrix

   **Step 6: Findings & Recommendations**
   - Document audit findings
   - Categorize by severity (Low, Moderate, High, Critical)
   - Link findings to specific participants if applicable
   - Track management responses

   **Step 7: Summary & Finalize**
   - Review summary metrics
   - Enter summary conclusion and recommendations
   - Set risk rating and score
   - Download PDF report
   - Finalize audit (with validation)

## Finalization Requirements

Before an audit can be finalized, the system validates:

✅ At least one participant added
✅ At least one training record added
✅ Training Policy document uploaded
✅ Annual Training Plan OR Role Training Matrix uploaded
✅ Overall completion rate calculated

If any requirement is missing, finalization is blocked with clear error messages.

## PDF Export

The PDF export feature generates a comprehensive report including:

- Cover page with client and audit information
- Executive summary with key metrics
- Summary conclusion
- Key recommendations
- Completion metrics by category
- Findings & recommendations (with severity indicators)
- Participants summary table
- Management responses (if provided)

**To export:**
1. Navigate to Summary & Finalize step
2. Click **"Download Report (PDF)"**
3. PDF will be generated and downloaded automatically

## API Endpoints

### Client-Level
- `GET /api/clients/[id]/training-audits` - List audits for a client
- `POST /api/clients/[id]/training-audits` - Create new audit

### Audit Management
- `GET /api/training-audits/[id]` - Get audit details
- `PUT /api/training-audits/[id]` - Update audit
- `DELETE /api/training-audits/[id]` - Delete audit (DRAFT only)

### Participants
- `GET /api/training-audits/[id]/participants` - List participants
- `POST /api/training-audits/[id]/participants` - Add participant
- `PUT /api/training-audits/[id]/participants/[participantId]` - Update participant
- `DELETE /api/training-audits/[id]/participants/[participantId]` - Delete participant

### Training Records
- `GET /api/training-audits/[id]/records` - List records (with filters)
- `POST /api/training-audits/[id]/records` - Add record
- `PUT /api/training-audits/[id]/records/[recordId]` - Update record
- `DELETE /api/training-audits/[id]/records/[recordId]` - Delete record

### Findings
- `GET /api/training-audits/[id]/findings` - List findings
- `POST /api/training-audits/[id]/findings` - Add finding
- `PUT /api/training-audits/[id]/findings/[findingId]` - Update finding
- `DELETE /api/training-audits/[id]/findings/[findingId]` - Delete finding

### Documents
- `GET /api/training-audits/[id]/documents` - List documents
- `POST /api/training-audits/[id]/documents/upload` - Upload document (multipart/form-data)
- `PUT /api/training-audits/[id]/documents/[documentId]` - Update document
- `DELETE /api/training-audits/[id]/documents/[documentId]` - Delete document

### Governance
- `GET /api/training-audits/[id]/governance` - Get governance review
- `PUT /api/training-audits/[id]/governance` - Update governance review

### Global
- `GET /api/training-audits` - List all audits (with filters)

## Training Categories

The system supports the following training categories:

- **AML_BSA** - Anti-Money Laundering / Bank Secrecy Act
- **GLBA_PRIVACY** - Gramm-Leach-Bliley Act Privacy
- **CYBERSECURITY** - Cybersecurity training
- **CODE_OF_CONDUCT** - Code of Conduct
- **SAFE_ACT** - SAFE Act training
- **TILA_REG_Z** - Truth in Lending Act / Regulation Z
- **LO_COMP_RULE** - Loan Originator Compensation Rule
- **RESPA_REG_X** - Real Estate Settlement Procedures Act / Regulation X
- **TRID** - TILA-RESPA Integrated Disclosures
- **FAIR_LENDING** - Fair Lending
- **ECOA_REG_B** - Equal Credit Opportunity Act / Regulation B
- **HMDA** - Home Mortgage Disclosure Act
- **UDAAP** - Unfair, Deceptive, or Abusive Acts or Practices
- **RED_FLAGS_FRAUD** - Red Flags / Fraud Prevention
- **QC_QA** - Quality Control / Quality Assurance
- **STATE_SPECIFIC** - State-specific training requirements
- **GENERAL_COMPLIANCE** - General compliance training
- **OTHER** - Other training types

## High-Risk Training Categories

The following categories are considered "high-risk" and missing or incomplete trainings in these categories will be flagged:

- AML_BSA
- GLBA_PRIVACY
- FAIR_LENDING
- SAFE_ACT
- TRID

## Status Flow

Training Audits follow this status progression:

1. **DRAFT** - Initial creation, can be edited freely
2. **IN_PROGRESS** - Audit is actively being worked on
3. **FINAL_REVIEW** - Audit is ready for final review
4. **FINALIZED** - Audit is complete and locked (read-only for clients)

## Permissions

- **Internal Users (EASE team)**: Full create/edit/finalize access
- **Clients**: Read-only access to FINALIZED audits only

## Troubleshooting

### Documents Not Uploading
- Verify Supabase Storage bucket `training-audit-documents` exists
- Check storage bucket permissions
- Verify `SUPABASE_SERVICE_ROLE_KEY` is set in environment variables

### Seed Script Fails
- Ensure database is migrated
- Verify at least one client exists: `SELECT * FROM clients LIMIT 1;`
- Verify at least one user exists: `SELECT * FROM users WHERE role != 'CLIENT' LIMIT 1;`

### PDF Export Not Working
- Ensure `jspdf` and `html2canvas` are installed: `npm install jspdf html2canvas`
- Check browser console for errors
- Try a different browser if issues persist

## Next Steps

After setup:
1. Run the seed script to create example data
2. Navigate to a client and view the Training Audits tab
3. Create a new audit and walk through the wizard
4. Test PDF export functionality
5. Review the global Training Audits page

For questions or issues, refer to the main project documentation or contact the development team.





