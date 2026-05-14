# Troubleshoot Document Upload Error

Since the `client-documents` bucket already exists, the issue is likely one of these:

## Quick Checks

### 1. Verify Storage Policies Are Set Up

Run this in Supabase SQL Editor to check if policies exist:

```sql
SELECT 
  policyname as "Policy Name",
  cmd as "Operation"
FROM pg_policies
WHERE schemaname = 'storage'
  AND tablename = 'objects'
  AND policyname LIKE '%client-documents%'
ORDER BY policyname;
```

**Expected Result:** You should see 4 policies:
- Allow authenticated uploads to client-documents
- Allow authenticated reads from client-documents
- Allow authenticated deletes from client-documents
- Allow authenticated updates to client-documents

**If policies are missing:**
1. Go to SQL Editor in Supabase
2. Copy the SQL from `web-app/supabase/storage/client-documents-setup.sql` (lines 27-61)
3. Run it to create the policies

### 2. Check SUPABASE_SERVICE_ROLE_KEY

The service role key should bypass RLS. Check if it's set:

1. Open `.env.local` in the `web-app` folder
2. Look for: `SUPABASE_SERVICE_ROLE_KEY=...`
3. If missing, add it:
   - Get it from: Supabase Dashboard → Settings → API → service_role key
   - Add to `.env.local`: `SUPABASE_SERVICE_ROLE_KEY=your_key_here`
4. **Restart your dev server** (`npm run dev`)

### 3. Check Server Terminal for Specific Error

When you try to upload, check the terminal where `npm run dev` is running. Look for:
- `❌ Storage upload error:`
- `❌ Upload error details:`

The error message will tell you exactly what's wrong.

## Common Issues

### Issue: "Permission denied" or "RLS policy violation"
**Fix:** The service role key should bypass RLS. If you see this:
1. Verify `SUPABASE_SERVICE_ROLE_KEY` is set correctly
2. Make sure you restarted the server after adding it
3. Check the key is the `service_role` key (not `anon` key)

### Issue: "Bucket not found" (even though it exists)
**Fix:** 
1. Double-check bucket name is exactly `client-documents` (lowercase, hyphen)
2. Make sure you're in the correct Supabase project
3. Check bucket exists in: Storage → Buckets

### Issue: Generic "Failed to upload" error
**Fix:**
1. Check server terminal for the actual error
2. Verify environment variables are set
3. Try uploading a small test file first

## Test Upload

After fixing the issue, try uploading again. The improved error messages should now show exactly what's wrong if it still fails.





