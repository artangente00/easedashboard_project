# Fix 500 Internal Server Errors

## Root Cause Identified ✅

The 500 errors are caused by **database connection failures**. Your `DATABASE_URL` is using a **direct connection** instead of **connection pooling**, which doesn't work reliably in serverless environments.

### Current Issue:
```
Can't reach database server at `db.ypkvixtdgvaxjwvjljkg.supabase.co:5432`
```

## Solution: Switch to Connection Pooling

### Step 1: Get Your Connection Pooling URL

1. Go to Supabase Dashboard:
   - https://app.supabase.com/project/ypkvixtdgvaxjwvjljkg/settings/database

2. Scroll to **"Connection string"** section

3. Click the **"Connection pooling"** tab (NOT "URI")

4. Select **"Session mode"** (port 6543)

5. Copy the connection string - it should look like:
   ```
   postgresql://postgres.ypkvixtdgvaxjwvjljkg:[YOUR-PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true
   ```

6. Replace `[YOUR-PASSWORD]` with your actual database password

### Step 2: Update Your .env.local File

Open `web-app/.env.local` and update the `DATABASE_URL`:

```env
# ❌ OLD (Direct connection - doesn't work)
# DATABASE_URL="postgresql://postgres:[PASSWORD]@db.ypkvixtdgvaxjwvjljkg.supabase.co:5432/postgres"

# ✅ NEW (Connection pooling - works everywhere)
DATABASE_URL="postgresql://postgres.ypkvixtdgvaxjwvjljkg:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true"
```

**Key differences:**
- Uses `pooler.supabase.com` (not `db.supabase.co`)
- Port `6543` (not `5432`)
- Has `?pgbouncer=true` at the end
- Username includes project ref: `postgres.ypkvixtdgvaxjwvjljkg`

### Step 3: Test the Connection

Run the diagnostic script:
```bash
cd web-app
node scripts/diagnose-500-errors.js
```

You should see:
```
✅ Database connection successful
✅ Can query database
```

### Step 4: Restart Your Development Server

```bash
# Stop your current server (Ctrl+C)
# Then restart:
cd web-app
npm run dev
```

### Step 5: Test the API

1. Visit: http://localhost:3001/api/health
   - Should return: `{"database": true, ...}`

2. Try saving services again - the 500 errors should be resolved

## For Vercel Deployment

If you're deploying to Vercel, make sure to:

1. Go to Vercel Dashboard → Your Project → Settings → Environment Variables

2. Update `DATABASE_URL` with the connection pooling URL

3. Make sure it's enabled for:
   - ✅ Production
   - ✅ Preview
   - ✅ Development

4. Redeploy your application

## Verification

After updating, you can verify it's working:

1. **Health Check:**
   ```bash
   curl http://localhost:3001/api/health
   ```
   Should return: `{"database": true, "databaseUrlFormat": "pooling", ...}`

2. **Test Services API:**
   - Try toggling services in the UI
   - Check browser console - no more 500 errors
   - Check server logs - no connection errors

## Common Issues

### Issue: "Still can't connect after switching to pooling"

**Solutions:**
1. Verify your database password is correct
2. Check your Supabase project is active (not paused)
3. Try Transaction mode (port 5432) instead of Session mode:
   ```
   postgresql://postgres.ypkvixtdgvaxjwvjljkg:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres?pgbouncer=true
   ```

### Issue: "Authentication failed"

**Solution:**
1. Go to Supabase Dashboard → Settings → Database
2. Reset your database password if needed
3. Update `DATABASE_URL` with the new password

### Issue: "Wrong region"

**Solution:**
1. Check your Supabase project region
2. Common regions: `us-east-1`, `us-west-1`, `eu-west-1`, `ap-southeast-1`
3. Update the region in your connection string

## What Was Fixed

✅ **Route params consistency** - Updated `/api/clients/[id]/route.ts` to use async params pattern  
✅ **Enhanced error logging** - Added detailed error logging to help diagnose issues  
✅ **Database connection** - Identified and documented the connection pooling requirement  

## Still Having Issues?

1. Check server logs for specific error messages
2. Run the diagnostic script: `node scripts/diagnose-500-errors.js`
3. Verify all environment variables are set correctly
4. Check Supabase dashboard for any service issues


