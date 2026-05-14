# Storage Setup - Complete! ✅

Your Supabase Storage is fully configured and ready to use.

## Current Status

✅ **Bucket Created**: `bsa-audit-attachments`
✅ **Policies Configured**: 4 policies active
✅ **File Size Limit**: 50 MB (default)
✅ **MIME Types**: Any (all file types allowed)

## What's Ready

### Storage Functions (`lib/storage.ts`)
All utility functions are ready:
- `uploadAuditAttachment()` - Upload files
- `getFileUrl()` - Get signed URLs for viewing
- `listAuditFiles()` - List files for an audit
- `listRiskFactorFiles()` - List files for a risk factor
- `deleteFile()` - Delete individual files
- `deleteAuditFiles()` - Delete all files for an audit

### Integration Points

The BSA Risk Assessment component already has file upload UI ready at:
- `components/tools/BSARiskAssessmentView.tsx` (lines 8687-8706)

Currently it stores files in local state. You can now integrate it with Supabase Storage.

## Quick Usage Example

```typescript
import { uploadAuditAttachment, getFileUrl } from '@/lib/storage'

// Upload a file when user selects it
const handleFileUpload = async (file: File, auditId: string, riskFactorId: string) => {
  const filePath = await uploadAuditAttachment({
    file,
    auditId,
    riskFactorId,
  })
  
  if (filePath) {
    // Save metadata to database
    await supabase.from('bsa_audit_attachments').insert({
      audit_id: auditId,
      risk_factor_id: riskFactorId,
      file_name: file.name,
      file_path: filePath,
      file_size: file.size,
      file_type: file.type,
    })
    
    console.log('File uploaded successfully:', filePath)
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

## File Organization

Files are organized in this structure:
```
bsa-audit-attachments/
  {audit_id}/
    {risk_factor_id}/
      filename.pdf
      screenshot.png
```

## Next Steps (Optional)

1. **Integrate with BSA Component**: Connect the existing file upload UI to use `uploadAuditAttachment()`
2. **Save Metadata**: When files upload, save to `bsa_audit_attachments` table
3. **Display Files**: Show uploaded files in the risk factor UI
4. **Add Delete**: Allow users to delete uploaded files

## All Three Options Complete! 🎉

✅ **Option A**: ClientContext migrated to Supabase  
✅ **Option B**: Prisma setup complete  
✅ **Option C**: Storage setup complete  

Everything is ready to go!












