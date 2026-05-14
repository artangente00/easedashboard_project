# Quick Fix for 500 Errors

## The Problem
Your `DATABASE_URL` is using a **direct connection** which doesn't work in serverless environments.

**Current (broken):**
```
postgresql://postgres:Timkayla53333@db.ypkvixtdgvaxjwvjljkg.supabase.co:5432/postgres
```

## The Fix (2 Minutes)

### Option 1: Use the Helper Script
```bash
cd web-app
./scripts/fix-database-url.sh
```
This will show you exactly what to change.

### Option 2: Manual Fix

1. **Get your connection pooling URL:**
   - Visit: https://app.supabase.com/project/ypkvixtdgvaxjwvjljkg/settings/database
   - Click **"Connection pooling"** tab
   - Select **"Session mode"** (port 6543)
   - Copy the connection string

2. **Update `.env.local`:**
   ```bash
   # Replace [YOUR-PASSWORD] with: Timkayla53333
   # Replace [REGION] with your region (e.g., us-east-1)
   ```
   
   The new URL should be:
   ```
   postgresql://postgres.ypkvixtdgvaxjwvjljkg:Timkayla53333@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true
   ```

3. **Test it:**
   ```bash
   node scripts/diagnose-500-errors.js
   ```
   Should show: `✅ Database connection successful`

4. **Restart your dev server:**
   ```bash
   # Stop server (Ctrl+C), then:
   npm run dev
   ```

## Verify It Works

1. Visit: http://localhost:3001/api/health
   - Should return: `{"database": true, "databaseUrlFormat": "pooling"}`

2. Try saving services in the UI
   - No more 500 errors! ✅

## Common Regions
- `us-east-1` (most common)
- `us-west-1`
- `eu-west-1`
- `ap-southeast-1`

If you're not sure, check your Supabase project settings or try each one.

## Need More Help?
See `FIX_500_ERRORS.md` for detailed troubleshooting.


