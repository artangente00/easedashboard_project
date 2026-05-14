# Database Connection Fix - In Progress

## ✅ What Has Been Fixed

1. **DATABASE_URL format updated** - Changed from direct connection to connection pooling format
2. **Backup created** - Your original `.env.local` has been backed up
3. **Format is correct** - Using `pooler.supabase.com:6543` with `?pgbouncer=true`

## ⚠️ What Still Needs to Be Done

The DATABASE_URL has been updated to use connection pooling, but **the region needs to be corrected**. The current URL uses `us-east-1`, but your Supabase project might be in a different region.

### Current DATABASE_URL:
```
DATABASE_URL="postgresql://postgres.ypkvixtdgvaxjwvjljkg:Timkayla53333@aws-0-us-east-1.pooler.supabase.com:6543/postgres?pgbouncer=true"
```

## 🔧 How to Get the Correct Region

### Option 1: Get It From Supabase Dashboard (Recommended)

1. **Open your browser and go to:**
   ```
   https://app.supabase.com/project/ypkvixtdgvaxjwvjljkg/settings/database
   ```

2. **Scroll down to "Connection string" section**

3. **Click the "Connection pooling" tab** (NOT "URI")

4. **Select "Session mode"** (port 6543)

5. **Copy the connection string** - it will look like:
   ```
   postgresql://postgres.ypkvixtdgvaxjwvjljkg:[YOUR-PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true
   ```

6. **Replace `[YOUR-PASSWORD]` with:** `Timkayla53333`

7. **Update your `.env.local` file** with the complete URL

### Option 2: Quick Update Command

Once you know your region (e.g., `us-west-1`), run:

```bash
cd web-app
sed -i.bak "s|@aws-0-[^.]*\.pooler|@aws-0-YOUR_REGION.pooler|" .env.local
```

Replace `YOUR_REGION` with your actual region (e.g., `us-west-1`, `eu-west-1`, etc.)

## 🧪 Test the Connection

After updating the region, test it:

```bash
cd web-app
node scripts/diagnose-500-errors.js
```

You should see:
```
✅ Database connection successful
✅ Can query database
```

## 📋 Summary

- ✅ Connection pooling format: **Correct**
- ✅ Username format: **Correct** (`postgres.ypkvixtdgvaxjwvjljkg`)
- ✅ Port: **Correct** (6543)
- ✅ Password: **Correct** (Timkayla53333)
- ⚠️ Region: **Needs to be updated** (get from Supabase dashboard)

## 🔄 If You Need to Restore the Backup

If something goes wrong, you can restore from backup:

```bash
cd web-app
# List backups
ls -la .env.local.backup*

# Restore (replace timestamp with your backup)
cp .env.local.backup-YYYYMMDD-HHMMSS .env.local
```

## 📚 Additional Resources

- See `GET_CONNECTION_POOLING_URL.md` for detailed instructions
- See `scripts/get-pooling-url.js` for a helper script
- Run `node scripts/diagnose-500-errors.js` to test your connection

