# How to Get Your Supabase DATABASE_URL

Follow these steps to get your database connection string for Prisma:

## Step 1: Go to Database Settings

1. Go to your Supabase project: https://app.supabase.com/project/ypkvixtdgvaxjwvjljkg
2. Click **Settings** (gear icon) in the left sidebar
3. Click **Database** under Configuration

## Step 2: Find Connection String

Scroll down to the **Connection string** section. You'll see several options:

### Option A: Connection Pooling (Recommended for Next.js)

**Session mode** (port 6543) - Best for migrations and Prisma:
```
postgresql://postgres.ypkvixtdgvaxjwvjljkg:[YOUR-PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true
```

**Transaction mode** (port 5432) - Alternative:
```
postgresql://postgres.ypkvixtdgvaxjwvjljkg:[YOUR-PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres?pgbouncer=true
```

### Option B: Direct Connection (Not Recommended)

Only use if connection pooling doesn't work:
```
postgresql://postgres:[YOUR-PASSWORD]@db.ypkvixtdgvaxjwvjljkg.supabase.co:5432/postgres
```

## Step 3: Get Your Database Password

If you don't know your database password:

1. In the Database settings page, look for **Database password**
2. If you see "Reset database password", click it
3. Copy the new password (you'll need to save this!)
4. If you already have a password, you'll need to remember it or reset it

## Step 4: Replace Placeholders

In the connection string, replace:
- `[YOUR-PASSWORD]` with your actual database password
- `[REGION]` with your Supabase region (e.g., `us-east-1`, `us-west-1`, etc.)

## Step 5: Add to .env.local

Add the connection string to your `web-app/.env.local` file:

```env
DATABASE_URL="postgresql://postgres.ypkvixtdgvaxjwvjljkg:YOUR_PASSWORD@aws-0-REGION.pooler.supabase.com:6543/postgres?pgbouncer=true"
```

**Important:** 
- Keep the quotes around the connection string
- Don't include spaces
- Make sure the password is correct

## Quick Test

After adding DATABASE_URL, test it:

```bash
cd web-app
npx prisma db pull
```

If it works, you'll see Prisma introspecting your database and generating models!












