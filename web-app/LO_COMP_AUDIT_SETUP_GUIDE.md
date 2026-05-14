# LO Compensation Audit Setup Guide

Complete step-by-step guide to set up and test the LO Compensation Audit module.

---

## Step 1: Run the Database Migration

### What This Does
Creates all the database tables, enums, and relationships needed for LO Comp Audits:
- `lo_comp_audits` - Main audit records
- `lo_comp_audit_loans` - Sampled loans
- `lo_comp_audit_findings` - Findings and recommendations
- `lo_comp_audit_documents` - Uploaded documents
- `lo_comp_comp_events` - Non-loan compensation events
- All required enums (status, variance types, etc.)

### Instructions

1. **Open Supabase SQL Editor**
   - Go to **https://app.supabase.com**
   - Select your project
   - Click **"SQL Editor"** in the left sidebar (or Database → SQL Editor)

2. **Open the Migration File**
   - Navigate to: `web-app/supabase/migrations/031_add_lo_comp_audit_tables.sql`
   - Open it in your code editor

3. **Copy the Entire Migration**
   - Select **ALL** contents (Cmd+A / Ctrl+A)
   - Copy it (Cmd+C / Ctrl+C)

4. **Run in Supabase**
   - In Supabase SQL Editor, click **"New Query"** (if needed)
   - Paste the entire migration SQL (Cmd+V / Ctrl+V)
   - Click **"Run"** button (or press **Cmd+Enter** / **Ctrl+Enter**)

5. **Verify Success** ✅
   - You should see: **"Success. No rows returned"** (this is normal for table creation)
   - No error messages should appear

6. **Verify Tables Were Created**
   
   Run this verification query in Supabase SQL Editor:
   
   ```sql
   -- Verify all LO Comp Audit tables exist
   SELECT 
     table_name,
     '✅ Table exists' as status
   FROM information_schema.tables 
   WHERE table_schema = 'public' 
     AND table_name IN (
       'lo_comp_audits',
       'lo_comp_audit_loans',
       'lo_comp_audit_findings',
       'lo_comp_audit_documents',
       'lo_comp_comp_events'
     )
   ORDER BY table_name;
   ```
   
   **Expected Result**: Should show all 5 tables ✅

7. **Verify Enums Were Created**
   
   ```sql
   -- Verify all enums exist
   SELECT 
     typname as enum_name,
     '✅ Enum exists' as status
   FROM pg_type 
   WHERE typname IN (
     'LoCompAuditStatus',
     'LoCompVarianceType',
     'LoCompVarianceReason',
     'LoCompFindingCategory',
     'LoCompFindingSeverity',
     'LoCompDocumentType',
     'LoCompCompEventType'
   )
   ORDER BY typname;
   ```
   
   **Expected Result**: Should show all 7 enums ✅

---

## Step 2: Generate Prisma Client

### What This Does
Regenerates the Prisma client to include the new LO Comp Audit models, so your application can interact with the new database tables.

### Instructions

1. **Open Terminal**
   - Navigate to your project root
   - Make sure you're in the `web-app` directory

2. **Run Prisma Generate**
   ```bash
   cd web-app
   npx prisma generate
   ```

3. **Verify Success** ✅
   You should see output like:
   ```
   ✔ Generated Prisma Client (v6.x.x) to ./node_modules/@prisma/client
   ```

4. **If You See Errors**
   - Make sure `DATABASE_URL` is set in your `.env.local` file
   - Make sure you've run the migration first (Step 1)
   - Try running: `npm install` first, then `npx prisma generate` again

---

## Step 3: Test the Wizard

### What This Does
Walk through creating a complete LO Comp Audit to verify all functionality works.

### Instructions

1. **Start Your Development Server** (if not already running)
   ```bash
   cd web-app
   npm run dev
   ```

2. **Navigate to a Client**
   - Go to your application (usually `http://localhost:3000`)
   - Navigate to any client's profile
   - Click on the **"LO Comp Audits"** tab

3. **Create a New Audit**
   - Click **"New LO Comp Audit"** button
   - You should see the wizard with 6 steps

4. **Step 1: Audit Setup**
   - Fill in:
     - **Audit Name**: "Q1 2025 LO Comp Audit - Test"
     - **Period Start**: Select a date (e.g., 2025-01-01)
     - **Period End**: Select a date (e.g., 2025-03-31)
     - **Pay Period Label**: "Pay period 01/01/2025 - 03/31/2025"
     - **Lead Auditor**: Select a user from the dropdown
     - **Objective**: (pre-filled, can edit)
     - **Scope Notes**: "Testing the LO Comp Audit wizard"
   - Click **"Continue"**

5. **Step 2: Sample & Loans**
   - Click **"Add Loan"**
   - Fill in:
     - **Loan Number**: "LN-2025-001"
     - **LO Name**: "John Smith"
     - **Expected Comp Amount**: 4500.00
     - **Actual Comp Amount**: 4500.00
     - (Variance should auto-calculate to $0.00)
   - Click **"Add Loan"**
   - Add 1-2 more loans with different LO names
   - Notice the sample summary badges update (LOs / Loans count)
   - Click **"Continue to Compensation Events"**

6. **Step 3: Comp Events**
   - Click **"Add Event"**
   - Fill in:
     - **LO Name**: "John Smith"
     - **Event Date**: Select a date
     - **Description**: "Branch Distribution - Q1 Performance"
     - **Amount**: 1500.00
     - **Event Type**: "BRANCH_DISTRIBUTION"
     - **Variance Reason**: "BRANCH_PROFIT_DISTRIBUTION"
   - Click **"Add Event"**
   - Click **"Save & Continue to Documents"**

7. **Step 4: Documents**
   - Click **"Add Document"**
   - Fill in:
     - **Document Type**: "LO_COMP_PLAN"
     - **Label**: "Standard 150 bps Plan - Effective 01/01/2025"
     - **File Upload**: Select a PDF file (or use URL field)
     - **LO**: (optional - select an LO if specific)
   - Click **"Add Document"**
   - Add another document:
     - **Document Type**: "PAYROLL_REGISTER"
     - **Label**: "Q1 2025 Payroll Register"
   - Notice documents are grouped by category
   - Click **"Save & Continue to Findings"**

8. **Step 5: Findings**
   - Click **"Add Finding"**
   - Fill in:
     - **Category**: "DOCUMENTATION_GAP"
     - **Severity**: "MODERATE"
     - **Title**: "Missing Compensation Plan Documentation"
     - **Description**: "One sampled loan did not have the compensation plan document attached."
     - **Reg Citation**: "12 CFR 1026.36(d)(1)(i)"
     - **Policy Ref**: "Company LO Comp Policy §3.2"
     - **Control Impact**: "Without proper documentation, it is difficult to verify compliance."
     - **Recommendation**: "Ensure all loan files include a copy of the applicable compensation plan."
     - **Related Loan**: (optional - select a loan)
   - Click **"Add Finding"**
   - Notice the summary badges update (Total Findings, by Severity)
   - Click **"Save & Continue to Summary"**

9. **Step 6: Summary**
   - Review the quick stats (LOs, Loans, Events, Findings)
   - Fill in:
     - **Summary Conclusion**: "Overall, the audit found generally compliant practices with some documentation gaps."
     - **Key Recommendations**: "1. Implement automated variance detection\n2. Enhance documentation requirements"
     - **Risk Rating**: "Moderate"
     - **Risk Score**: 65
     - **Internal Notes**: "Client was cooperative during audit."
     - **Client Summary Notes**: "Thank you for your cooperation."
   - Notice the **Finalization Requirements** section - it should show all requirements are met ✅
   - Click **"Save Draft"** to save without finalizing
   - Or click **"Mark as Finalized"** to finalize the audit

10. **Verify Audit Was Created**
    - You should be redirected back to the audits list
    - Your new audit should appear in the table
    - Click **"View"** to see the audit details

### Testing Checklist ✅

- [ ] Can create new audit
- [ ] Can add loans with variance calculation
- [ ] Can add compensation events
- [ ] Can upload documents
- [ ] Can add findings
- [ ] Can save draft
- [ ] Can finalize audit (if requirements met)
- [ ] Audit appears in list view
- [ ] Can view audit details

---

## Step 4: Integrate File Upload with Supabase Storage

### What This Does
Connects the Documents step to actually upload files to Supabase Storage instead of using placeholder URLs.

### Instructions

1. **Create Storage Bucket in Supabase**
   - Go to Supabase Dashboard → **Storage**
   - Click **"New bucket"**
   - Name: `lo-comp-audit-documents`
   - Make it **Private** (not public)
   - Click **"Create bucket"**

2. **Set Up Storage Policies** (Optional but Recommended)
   
   In Supabase SQL Editor, run:
   
   ```sql
   -- Allow authenticated users to upload files
   CREATE POLICY "Allow authenticated uploads"
   ON storage.objects FOR INSERT
   TO authenticated
   WITH CHECK (bucket_id = 'lo-comp-audit-documents');
   
   -- Allow authenticated users to read files
   CREATE POLICY "Allow authenticated reads"
   ON storage.objects FOR SELECT
   TO authenticated
   USING (bucket_id = 'lo-comp-audit-documents');
   
   -- Allow authenticated users to delete their own files
   CREATE POLICY "Allow authenticated deletes"
   ON storage.objects FOR DELETE
   TO authenticated
   USING (bucket_id = 'lo-comp-audit-documents');
   ```

3. **Create Document Upload API Endpoint**
   
   The API endpoint needs to be created. Create this file:
   
   `web-app/app/api/lo-comp-audits/[id]/documents/upload/route.ts`
   
   (See implementation below)

4. **Update Documents Step Component**
   
   Update the `handleFileUpload` function in `LoCompAuditWizard.tsx` to use the new API endpoint.

### Implementation Files

#### Create Upload API Endpoint

Create: `web-app/app/api/lo-comp-audits/[id]/documents/upload/route.ts`

```typescript
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { createAdminClient } from '@/lib/supabase'

/**
 * POST /api/lo-comp-audits/[id]/documents/upload
 * Uploads a document file to Supabase Storage and creates the document record
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: auditId } = await params
    
    // Verify audit exists
    const audit = await prisma.lo_comp_audits.findUnique({
      where: { id: auditId },
    })
    
    if (!audit) {
      return NextResponse.json(
        { error: 'Audit not found' },
        { status: 404 }
      )
    }
    
    // Parse form data
    const formData = await request.formData()
    const file = formData.get('file') as File
    const type = formData.get('type') as string
    const label = formData.get('label') as string
    const loName = formData.get('loName') as string | null
    const notes = formData.get('notes') as string | null
    
    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      )
    }
    
    if (!type || !label) {
      return NextResponse.json(
        { error: 'Type and label are required' },
        { status: 400 }
      )
    }
    
    // Upload to Supabase Storage
    const supabase = createAdminClient()
    const fileName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`
    const filePath = `${auditId}/${fileName}`
    
    const fileBuffer = await file.arrayBuffer()
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('lo-comp-audit-documents')
      .upload(filePath, fileBuffer, {
        contentType: file.type,
        cacheControl: '3600',
      })
    
    if (uploadError) {
      console.error('Storage upload error:', uploadError)
      return NextResponse.json(
        { error: `Failed to upload file: ${uploadError.message}` },
        { status: 500 }
      )
    }
    
    // Get signed URL (valid for 1 year)
    const { data: urlData } = await supabase.storage
      .from('lo-comp-audit-documents')
      .createSignedUrl(filePath, 31536000)
    
    const fileUrl = urlData?.signedUrl || filePath
    
    // Create document record
    const document = await prisma.lo_comp_audit_documents.create({
      data: {
        audit_id: auditId,
        type: type as any,
        label,
        url: fileUrl,
        lo_name: loName || null,
        notes: notes || null,
      },
    })
    
    return NextResponse.json({ document }, { status: 201 })
  } catch (error: any) {
    console.error('Error uploading document:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to upload document' },
      { status: 500 }
    )
  }
}
```

#### Update Documents Step in Wizard

Update the `handleFileUpload` function in `LoCompAuditWizard.tsx`:

Find this function (around line 1500 in DocumentsStep):
```typescript
const handleFileUpload = async (file: File) => {
  setUploading(true)
  try {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('type', newDoc.type || 'OTHER_SUPPORT')
    formData.append('label', newDoc.label || file.name)

    // For now, we'll use a placeholder URL. In production, this would upload to Supabase Storage
    // and return the actual URL
    const url = URL.createObjectURL(file)
    setNewDoc({ ...newDoc, url })
    setUploading(false)
  } catch (error) {
    console.error('Error uploading file:', error)
    setUploading(false)
  }
}
```

Replace with:
```typescript
const handleFileUpload = async (file: File, auditId: string) => {
  setUploading(true)
  try {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('type', newDoc.type || 'OTHER_SUPPORT')
    formData.append('label', newDoc.label || file.name)
    if (newDoc.loName) {
      formData.append('loName', newDoc.loName)
    }
    if (newDoc.notes) {
      formData.append('notes', newDoc.notes)
    }

    const response = await fetch(`/api/lo-comp-audits/${auditId}/documents/upload`, {
      method: 'POST',
      body: formData,
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || 'Failed to upload file')
    }

    const data = await response.json()
    setNewDoc({ ...newDoc, url: data.document.url })
    setUploading(false)
  } catch (error: any) {
    console.error('Error uploading file:', error)
    alert(`Upload failed: ${error.message}`)
    setUploading(false)
  }
}
```

And update the file input onChange to pass the auditId:
```typescript
onChange={(e) => {
  const file = e.target.files?.[0]
  if (file) {
    // You'll need to pass savedAuditId from parent component
    handleFileUpload(file, savedAuditId || 'temp-id')
    if (!newDoc.label) {
      setNewDoc({ ...newDoc, label: file.name })
    }
  }
}}
```

**Note**: You'll need to pass `savedAuditId` from the parent `LoCompAuditWizard` component to the `DocumentsStep` component.

---

## Troubleshooting

### Migration Errors

**"relation already exists"**
- The table might already exist from a previous run
- This is OK - the migration uses `CREATE TABLE IF NOT EXISTS`
- Continue to Step 2

**"type already exists"** (for enums)
- The enum might already exist
- This is OK - the migration checks for existence
- Continue to Step 2

**Foreign key constraint errors**
- Make sure the `clients` and `users` tables exist
- Check that you're using the correct schema (`public`)

### Prisma Generate Errors

**"Cannot find module '@prisma/client'"**
- Run: `npm install`
- Then: `npx prisma generate`

**"DATABASE_URL not set"**
- Check your `.env.local` file
- Make sure `DATABASE_URL` is set to your Supabase connection string

### Upload Errors

**"Bucket not found"**
- Make sure you created the `lo-comp-audit-documents` bucket in Supabase Storage
- Check the bucket name matches exactly

**"Permission denied"**
- Check your storage policies
- Make sure authenticated users have upload/read permissions

---

## Success Checklist ✅

After completing all steps, you should be able to:

- [ ] See "LO Comp Audits" tab in client profile
- [ ] See "LO Comp Audits" in global navigation
- [ ] Create a new audit via the wizard
- [ ] Add loans with automatic variance calculation
- [ ] Add compensation events
- [ ] Upload documents to Supabase Storage
- [ ] Add findings with all details
- [ ] Finalize an audit (when requirements are met)
- [ ] View audits in list view
- [ ] Filter audits by status, date, etc.
- [ ] View audit details

---

## Next Steps (Optional Enhancements)

1. **PDF Export**: Implement PDF report generation for finalized audits
2. **Email Notifications**: Send email when audit is finalized
3. **Audit History**: Track changes to audits over time
4. **Bulk Operations**: Import loans from CSV
5. **Advanced Filtering**: More filter options in list views

---

**Need Help?** If you encounter any issues, check the error messages and refer to the troubleshooting section above.





