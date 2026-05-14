# Simple Guide: Get Connection Pooling URL

## The Easiest Way

### Option 1: Get It From Supabase Dashboard (Recommended)

1. **Open this link in your browser:**
   ```
   https://app.supabase.com/project/ypkvixtdgvaxjwvjljkg/settings/database
   ```

2. **Scroll down** until you see "Connection string"

3. **Click the tab that says "Connection pooling"** (not "URI")

4. **Look for "Session mode"** - you'll see a connection string like:
   ```
   postgresql://postgres.ypkvixtdgvaxjwvjljkg:[YOUR-PASSWORD]@aws-0-us-east-1.pooler.supabase.com:6543/postgres?pgbouncer=true
   ```

5. **Click the copy button** (📋) next to it

6. **Replace `[YOUR-PASSWORD]`** with: `Timkayla53333`

7. **Done!** That's your connection pooling URL

---

### Option 2: Can't Find It? Try Common Regions

If you can't access the dashboard or can't find the pooling URL, try these common regions:

**Try this first (most common):**
```
postgresql://postgres.ypkvixtdgvaxjwvjljkg:Timkayla53333@aws-0-us-east-1.pooler.supabase.com:6543/postgres?pgbouncer=true
```

**If that doesn't work, try:**
```
postgresql://postgres.ypkvixtdgvaxjwvjljkg:Timkayla53333@aws-0-us-west-1.pooler.supabase.com:6543/postgres?pgbouncer=true
```

**Or:**
```
postgresql://postgres.ypkvixtdgvaxjwvjljkg:Timkayla53333@aws-0-eu-west-1.pooler.supabase.com:6543/postgres?pgbouncer=true
```

---

## What Makes It "Connection Pooling"?

Compare these two URLs:

**❌ Your Current (Direct Connection):**
```
postgresql://postgres:Timkayla53333@db.ypkvixtdgvaxjwvjljkg.supabase.co:5432/postgres
```
- Has: `db.supabase.co`
- Port: `5432`
- No `?pgbouncer=true`

**✅ What You Need (Connection Pooling):**
```
postgresql://postgres.ypkvixtdgvaxjwvjljkg:Timkayla53333@aws-0-us-east-1.pooler.supabase.com:6543/postgres?pgbouncer=true
```
- Has: `pooler.supabase.com` ← Notice "pooler"
- Port: `6543` ← Different port
- Has: `?pgbouncer=true` ← At the end
- Has: `postgres.ypkvixtdgvaxjwvjljkg` ← Project ref in username

---

## Quick Test

Once you have the URL, test it:

1. **Update your `.env.local` file:**
   - Open: `web-app/.env.local`
   - Find the line: `DATABASE_URL=...`
   - Replace it with your new connection pooling URL

2. **Test it:**
   ```bash
   cd web-app
   node scripts/test-supabase-connection.js
   ```

3. **If it works, you'll see:**
   ```
   ✅ Using Connection Pooling (Recommended for Vercel)
   ```

---

## Still Need Help?

Tell me:
- Can you access the Supabase dashboard?
- What do you see when you go to Settings → Database?
- Or would you like me to help you test different regions?



