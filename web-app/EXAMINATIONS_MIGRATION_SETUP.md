# Examinations Database Migration Setup

This guide will help you migrate the examinations system from localStorage to the database.

## Step 0: Set Up Storage Bucket (NEW - Recommended)

### Create the Examinations Documents Bucket

1. Go to **Supabase Dashboard → Storage**
2. Click **"New bucket"**
3. Configure:
   - **Name**: `examinations-documents`
   - **Public bucket**: ❌ **UNCHECKED** (Private bucket)
   - **File size limit**: 50 MB (or your preference)
   - **Allowed MIME types**: Leave empty (allows all types)
4. Click **"Create bucket"**

### Set Up Storage Policies

After creating the bucket, run the policies in Supabase SQL Editor:

1. Open **SQL Editor** in Supabase Dashboard
2. Open the file: `web-app/supabase/storage/examinations-documents-setup.sql`
3. Copy **ALL** the SQL content
4. Paste into the SQL Editor
5. Click **"Run"**

You should see: **"Success. No rows returned"** (this is normal).

### Verify Bucket Setup

Run this verification query in SQL Editor:

```sql
-- Verify bucket exists
SELECT 
  name,
  CASE 
    WHEN EXISTS (SELECT 1 FROM storage.buckets WHERE name = 'examinations-documents')
    THEN '✅ Bucket exists'
    ELSE '❌ Bucket missing'
  END as status
FROM storage.buckets
WHERE name = 'examinations-documents';

-- Verify policies exist
SELECT 
  COUNT(*) as policy_count,
  CASE 
    WHEN COUNT(*) = 4 THEN '✅ All 4 policies exist'
    ELSE '⚠️ Only ' || COUNT(*) || ' policies found (expected 4)'
  END as status
FROM pg_policies
WHERE schemaname = 'storage'
  AND tablename = 'objects'
  AND policyname LIKE '%examinations-documents%';
```

You should see:
- ✅ Bucket exists
- ✅ All 4 policies exist

## Step 1: Run Database Migration

### Using Supabase SQL Editor (Recommended)

1. Go to **https://app.supabase.com**
2. Select your project
3. Click on **"SQL Editor"** in the left sidebar
4. Click **"New Query"** button (top right)
5. Open the file: `web-app/supabase/migrations/043_add_examinations_tables.sql`
6. Copy **ALL** the SQL content (Cmd+A / Ctrl+A, then Cmd+C / Ctrl+C)
7. Paste into the SQL Editor
8. Click **"Run"** (or press Cmd+Enter / Ctrl+Enter)

You should see: **"Success. No rows returned"** (this is normal for table creation).

### Verify Migration Success

Run this in Supabase SQL Editor to verify:

```sql
-- Verify all examination tables exist
SELECT 
  table_name,
  '✅ Table exists' as status
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name IN (
    'examinations',
    'exam_milestones',
    'exam_findings',
    'exam_remediations',
    'exam_remediation_documents',
    'exam_attachments'
  )
ORDER BY table_name;
```

You should see all 6 tables listed.

## Step 2: Regenerate Prisma Client

After the migration, regenerate the Prisma client:

```bash
cd web-app
npx prisma generate
```

You should see:
```
✔ Generated Prisma Client (v6.x.x) to ./node_modules/@prisma/client
```

## Step 3: Migrate Existing localStorage Data (Optional)

If you have existing examination data in localStorage, you can migrate it to the database:

1. Open your browser's Developer Console (F12)
2. Navigate to the Examinations page for a client
3. Run this script in the console:

```javascript
// Migration script - run in browser console
(async () => {
  const clientId = 'YOUR_CLIENT_ID'; // Replace with actual client ID
  const stored = localStorage.getItem(`exams_${clientId}`);
  
  if (!stored) {
    console.log('No exams found in localStorage for this client');
    return;
  }
  
  try {
    const exams = JSON.parse(stored);
    console.log(`Found ${exams.length} exams to migrate`);
    
    for (const exam of exams) {
      // Create exam via API
      const response = await fetch(`/api/clients/${clientId}/examinations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: exam.name,
          states: exam.states,
          regulator: exam.regulator,
          examType: exam.examType,
          status: exam.status,
          risk: exam.risk,
          startDate: exam.startDate,
          targetEndDate: exam.targetEndDate,
          nextDeadline: exam.nextDeadline,
          nextDeadlineDescription: exam.nextDeadlineDescription,
          easeOwnerId: exam.easeOwnerId,
          easeOwnerName: exam.easeOwnerName,
          clientContactName: exam.clientContactName,
          clientContactEmail: exam.clientContactEmail,
          clientContactPhone: exam.clientContactPhone,
          notes: exam.notes
        })
      });
      
      if (!response.ok) {
        const error = await response.json();
        console.error(`Failed to migrate exam "${exam.name}":`, error);
        continue;
      }
      
      const created = await response.json();
      console.log(`✅ Migrated exam: ${exam.name} (ID: ${created.id})`);
      
      // Migrate milestones
      if (exam.milestones && exam.milestones.length > 0) {
        for (const milestone of exam.milestones) {
          await fetch(`/api/clients/${clientId}/examinations/${created.id}/milestones`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: milestone.name,
              dueDate: milestone.dueDate,
              description: milestone.description,
              completed: milestone.completed,
              completedDate: milestone.completedDate
            })
          });
        }
      }
      
      // Migrate findings
      if (exam.findings && exam.findings.length > 0) {
        for (const finding of exam.findings) {
          await fetch(`/api/clients/${clientId}/examinations/${created.id}/findings`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              title: finding.title,
              description: finding.description,
              severity: finding.severity,
              status: finding.status,
              identifiedDate: finding.identifiedDate,
              dueDate: finding.dueDate,
              remediationNotes: finding.remediationNotes
            })
          });
        }
      }
      
      // Migrate remediations (after findings are created)
      if (exam.remediations && exam.remediations.length > 0) {
        // First, get all findings for this exam to map old IDs to new IDs
        const findingsResponse = await fetch(`/api/clients/${clientId}/examinations/${created.id}`);
        const examData = await findingsResponse.json();
        
        for (const remediation of exam.remediations) {
          // Find the corresponding finding ID if it exists
          let findingId = null;
          if (remediation.findingId) {
            // Note: This assumes finding order is preserved, which may not be accurate
            // You may need to match by title or other unique identifier
            const matchingFinding = examData.findings.find((f: any) => 
              f.title === exam.findings.find((oldF: any) => oldF.id === remediation.findingId)?.title
            );
            findingId = matchingFinding?.id || null;
          }
          
          await fetch(`/api/clients/${clientId}/examinations/${created.id}/remediations`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              findingId: findingId,
              title: remediation.title,
              description: remediation.description,
              status: remediation.status,
              dueDate: remediation.dueDate,
              completedDate: remediation.completedDate,
              assignedTo: remediation.assignedTo,
              notes: remediation.notes,
              documents: remediation.documents || []
            })
          });
        }
      }
      
      // Note: Attachments will need to be re-uploaded as they are stored in Supabase Storage
      // The file URLs from localStorage (blob URLs) cannot be migrated
    }
    
    console.log('✅ Migration complete!');
    console.log('⚠️ Note: Attachments need to be re-uploaded as they were stored as blob URLs');
  } catch (error) {
    console.error('Migration error:', error);
  }
})();
```

**Important Notes:**
- Replace `YOUR_CLIENT_ID` with the actual client ID
- Attachments stored as blob URLs cannot be migrated - they need to be re-uploaded
- Remediation-to-finding links may need manual verification after migration

## Step 4: Restart Your Development Server

```bash
cd web-app
# Stop your server (Ctrl+C if needed)
npm run dev
```

## Step 5: Test the Application

1. Navigate to any client in your application
2. Go to the **"Examinations"** service
3. You should now see:
   - All examinations loaded from the database
   - Ability to create new examinations
   - Full CRUD operations for milestones, findings, and remediations
   - Document uploads stored in Supabase Storage

## What Changed

- **Storage**: Examinations are now stored in PostgreSQL database instead of localStorage
- **Attachments**: Files are stored in Supabase Storage with persistent URLs
- **API**: All operations now go through REST API endpoints
- **Persistence**: Data persists across browser sessions and devices

## Troubleshooting

**"Table already exists" error:**
- The tables might already exist
- Check if they exist: `SELECT * FROM examinations LIMIT 1;`
- If they exist, skip to Step 2 (regenerate Prisma client)

**"Enum already exists" error:**
- The enums might already exist
- This is OK, the table creation will still work
- Continue with Step 2

**"Prisma client not initialized" error:**
- Make sure you ran `npx prisma generate`
- Make sure you restarted the dev server
- Check that `DATABASE_URL` is set in `.env.local`

**API errors:**
- Check browser console for error messages
- Verify the API endpoints are accessible
- Check server logs for detailed error information

