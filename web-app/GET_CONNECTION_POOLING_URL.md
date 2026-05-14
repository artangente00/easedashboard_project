# How to Get Your Connection Pooling URL

## Quick Steps

1. **Sign in to Supabase:**
   - Go to: https://app.supabase.com/project/ypkvixtdgvaxjwvjljkg
   - Sign in with your account

2. **Navigate to Database Settings:**
   - Click **Settings** (gear icon) in left sidebar
   - Click **Database** under Configuration

3. **Find Connection Pooling:**
   - Scroll down to **Connection string** section
   - Click the **Connection pooling** tab (not "URI" or "JDBC")
   - Select **Session mode** (port 6543) - This is the one you need!

4. **Copy the Connection String:**
   - It will look like:
     ```
     postgresql://postgres.ypkvixtdgvaxjwvjljkg:[YOUR-PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true
     ```
   - Click the **copy button** or select and copy the entire string
   - Replace `[YOUR-PASSWORD]` with: `Timkayla53333`

5. **Update Your .env.local:**
   - Replace the current `DATABASE_URL` with the connection pooling URL
   - Make sure it has `?pgbouncer=true` at the end
   - Make sure it uses port `6543` (not 5432)

## What It Should Look Like

Your updated `DATABASE_URL` should be:

```env
DATABASE_URL="postgresql://postgres.ypkvixtdgvaxjwvjljkg:Timkayla53333@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true"
```

**Key differences from your current URL:**
- ✅ Uses `postgres.ypkvixtdgvaxjwvjljkg` (with project ref)
- ✅ Uses `pooler.supabase.com` (not `db.supabase.co`)
- ✅ Uses port `6543` (not 5432)
- ✅ Has `?pgbouncer=true` at the end

## Common Regions

If you need to construct it manually, common regions are:
- `us-east-1` (US East - N. Virginia)
- `us-west-1` (US West - N. California)
- `eu-west-1` (Europe - Ireland)
- `ap-southeast-1` (Asia Pacific - Singapore)

## After Updating

Test the connection:
```bash
cd web-app
npx dotenv-cli -e .env.local -- npx prisma db pull
```

If you don't have `dotenv-cli`:
```bash
npm install -g dotenv-cli
```

Or manually load it:
```bash
export $(cat .env.local | xargs) && npx prisma db pull
```



