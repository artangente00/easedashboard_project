# Storage Setup - Ready! ✅

Storage infrastructure is now ready for file attachments in your BSA Risk Assessment module.

## What's Been Prepared

### ✅ Storage Utility Functions (`lib/storage.ts`)
Complete set of helper functions for file operations:
- `uploadAuditAttachment()` - Upload files for risk factors
- `getFileUrl()` - Get signed URLs for viewing/downloading
- `listAuditFiles()` - List all files for an audit
- `listRiskFactorFiles()` - List files for a specific risk factor
- `deleteFile()` - Delete individual files
- `deleteAuditFiles()` - Delete all files for an audit (cleanup)

### ✅ Storage Policies SQL (`supabase/storage/storage_policies.sql`)
Ready-to-run SQL policies that allow:
- Upload files
- View/download files
- Delete files
- Update file metadata

**Note**: Currently configured for `anon` access (since you're using anon key). When you implement Supabase Auth, update policies to use `authenticated` role.

### ✅ Documentation
- `STORAGE_SETUP_STEPS.md` - Step-by-step setup guide
- `supabase/storage/STORAGE_SETUP.md` - Detailed storage guide

## What You Need to Do

### Step 1: Create the Storage Bucket

1. Go to Supabase Dashboard: https://app.supabase.com/project/ypkvixtdgvaxjwvjljkg
2. Click **Storage** in left sidebar
3. Click **New bucket** (top right)
4. Configure:
   - **Name**: `bsa-audit-attachments`
   - **Public bucket**: ❌ **Unchecked** (Private)
   - **File size limit**: `10` MB (or your preference)
   - **Allowed MIME types**: Leave empty (allows all types)
5. Click **Create bucket**

### Step 2: Run Storage Policies

1. Go to **SQL Editor** in Supabase
2. Click **New Query**
3. Open: `web-app/supabase/storage/storage_policies.sql`
4. Copy **ALL** contents
5. Paste into SQL Editor
6. Click **Run**

You should see 4 policies created successfully.

### Step 3: Verify Setup

1. Go to **Storage** → **buckets**
2. Click on `bsa-audit-attachments`
3. Go to **Policies** tab
4. You should see 4 policies listed

## File Organization Structure

Files will be organized like this:

```
bsa-audit-attachments/
  {audit_id}/
    {risk_factor_id}/
      filename.pdf
      screenshot.png
      document.docx
```

Example:
```
bsa-audit-attachments/
  abc-123-audit-001/
    prod-agency/
      compliance-report.pdf
      screenshot-2024.png
    geo-location/
      map-data.xlsx
```

## Usage Example

Once the bucket is created, you can use it in your code:

```typescript
import { uploadAuditAttachment, getFileUrl } from '@/lib/storage'

// Upload a file
const handleFileUpload = async (file: File, auditId: string, riskFactorId: string) => {
  const filePath = await uploadAuditAttachment({
    file,
    auditId,
    riskFactorId,
  })
  
  if (filePath) {
    console.log('File uploaded:', filePath)
    // Save filePath to bsa_audit_attachments table
  }
}

// Get URL to view/download
const viewFile = async (filePath: string) => {
  const url = await getFileUrl(filePath, 3600) // 1 hour expiry
  if (url) {
    window.open(url, '_blank')
  }
}
```

## Integration Points

The storage utilities are ready to integrate with:

1. **BSA Risk Assessment Component** (`components/tools/BSARiskAssessmentView.tsx`)
   - Add file upload UI for each risk factor
   - Display list of attachments
   - Allow viewing/downloading files
   - Allow deleting files

2. **Database Table** (`bsa_audit_attachments`)
   - Already created in your Supabase database
   - Stores metadata about uploaded files
   - Links files to audits and risk factors

## Security Notes

- ✅ Bucket is **private** - files not publicly accessible
- ✅ Policies control access (currently anon, update to authenticated when auth is implemented)
- ✅ File size limit prevents abuse
- ⚠️ Consider adding virus scanning for production
- ⚠️ Update policies to use `authenticated` role when implementing Supabase Auth

## Next Steps After Setup

1. **Test Upload**: Try uploading a test file through Supabase Storage UI
2. **Integrate UI**: Add file upload components to BSA Risk Assessment
3. **Save Metadata**: When files are uploaded, save metadata to `bsa_audit_attachments` table
4. **Display Files**: Show uploaded files in the risk factor UI
5. **Cleanup**: Implement cleanup when audits are deleted

## Troubleshooting

**"Bucket not found" error**
- Make sure you created the bucket with exact name: `bsa-audit-attachments`
- Check bucket name spelling

**"Policy already exists" error**
- Policies may already exist, that's okay
- You can drop and recreate if needed

**"Permission denied" error**
- Make sure you ran the storage policies SQL
- Check that policies are visible in Storage → Policies tab

## You're All Set! 🎉

Once you create the bucket and run the policies, storage will be fully functional!












