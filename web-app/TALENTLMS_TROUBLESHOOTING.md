# TalentLMS 500 Error - Troubleshooting Guide

## Common Causes of 500 Error

### 1. Environment Variables Not Set Correctly

**Check**: Your `.env.local` file should have REAL values, not placeholders:

```env
# ❌ WRONG (placeholders):
TALENTLMS_DOMAIN=yourcompany.talentlms.com
TALENTLMS_API_KEY=your_api_key_here

# ✅ CORRECT (actual values):
TALENTLMS_DOMAIN=acme.talentlms.com
TALENTLMS_API_KEY=abc123xyz789...
```

**Fix**:
1. Open `web-app/.env.local`
2. Replace `yourcompany.talentlms.com` with your actual TalentLMS domain
3. Replace `your_api_key_here` with your actual API key
4. **Restart your dev server** (Ctrl+C, then `npm run dev`)

### 2. Database Migration Not Run

**Check**: The `talentlms_branch_id` column might not exist in the `clients` table.

**Fix**: Run migration 064 in Supabase SQL Editor:
1. Go to Supabase Dashboard → SQL Editor
2. Open `web-app/supabase/migrations/064_add_client_talentlms_branch.sql`
3. Copy and run the SQL

**Verify migration**:
```sql
SELECT column_name 
FROM information_schema.columns 
WHERE table_name = 'clients' 
  AND column_name = 'talentlms_branch_id';
```
Should return 1 row.

### 3. Prisma Client Not Regenerated

**Fix**: Regenerate Prisma client:
```bash
cd web-app
npx prisma generate
```

### 4. Server Not Restarted After Changes

**Fix**: Always restart your dev server after:
- Changing `.env.local`
- Running migrations
- Regenerating Prisma client

```bash
# Stop server (Ctrl+C)
# Then restart:
npm run dev
```

## Step-by-Step Debugging

### Step 1: Check Server Logs

Look at your terminal where `npm run dev` is running. You should see detailed error messages like:
```
TalentLMS API error: [error details]
Error stack: [stack trace]
```

### Step 2: Verify Environment Variables

Check if Next.js is reading your env vars:
1. Add temporary logging to the API route (or check server logs)
2. The error should show if `domain` or `apiKey` is undefined

### Step 3: Test Database Connection

Verify the Prisma query works:
```sql
-- Run in Supabase SQL Editor
SELECT id, name, talentlms_branch_id 
FROM clients 
WHERE id = '58cdc10e-c133-4bd8-8d8f-93ce840f2103';
```

### Step 4: Test TalentLMS Connection

If you have the correct credentials, test them directly:
```bash
# Using curl (replace with your actual values)
curl -u "YOUR_API_KEY:" \
  https://yourcompany.talentlms.com/api/v1/siteinfo
```

## Quick Fix Checklist

- [ ] Environment variables have REAL values (not placeholders)
- [ ] Dev server restarted after changing `.env.local`
- [ ] Migration 064 has been run
- [ ] Prisma client regenerated (`npx prisma generate`)
- [ ] Check server terminal for detailed error messages

## Still Getting 500 Error?

1. **Check server terminal** - Look for the detailed error message
2. **Check browser console** - Look for the error details in the response
3. **Verify credentials** - Make sure your TalentLMS API key is valid
4. **Check database** - Ensure migration was run successfully

## Need More Help?

Share the error message from your server terminal (where `npm run dev` is running) - it will have more details than the browser console.


