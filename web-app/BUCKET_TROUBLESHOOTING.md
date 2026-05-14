# Troubleshooting: "Bucket not found" Error

If you're seeing "Bucket not found" even though the bucket exists in the Supabase Dashboard, check these:

## 1. Check Environment Variables

The API needs `SUPABASE_SERVICE_ROLE_KEY` to access storage with admin privileges.

### In your `.env.local` file (local development):
```env
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
```

### To get your Service Role Key:
1. Go to Supabase Dashboard
2. Click **Settings** (gear icon) → **API**
3. Find **"service_role" key** (under "Project API keys")
4. Copy it (it's long, starts with `eyJ...`)
5. Add to `.env.local`

⚠️ **Important**: Never commit the service role key to git!

## 2. Restart Your Development Server

After adding/changing environment variables:
```bash
# Stop your dev server (Ctrl+C)
# Then restart:
npm run dev
```

Environment variables are only loaded when the server starts.

## 3. Verify the Bucket Name

Make sure the bucket name is exactly: `client-documents`
- ✅ Correct: `client-documents`
- ❌ Wrong: `client_documents`, `Client Documents`, `clientDocuments`

## 4. Check Browser Console

1. Open browser DevTools (F12)
2. Go to Console tab
3. Try uploading a file
4. Look for error messages with more details

## 5. Check Server Logs

In your terminal where `npm run dev` is running, look for:
- `Storage upload error:` - This will show the actual error
- `Upload error details:` - Additional debugging info

## 6. Test Direct Bucket Access

Run this in Supabase SQL Editor to verify bucket exists:
```sql
SELECT name, public, file_size_limit 
FROM storage.buckets 
WHERE name = 'client-documents';
```

Should return 1 row.

## Quick Fix Checklist

- [ ] Added `SUPABASE_SERVICE_ROLE_KEY` to `.env.local`
- [ ] Restarted dev server (`npm run dev`)
- [ ] Bucket name is exactly `client-documents`
- [ ] Bucket exists in Supabase Dashboard → Storage
- [ ] 4 policies exist for the bucket
- [ ] Checked browser console for errors
- [ ] Checked server terminal for error details

## Still Not Working?

Share:
1. The error message from browser console
2. The error from server terminal logs
3. Whether `SUPABASE_SERVICE_ROLE_KEY` is set in `.env.local`





