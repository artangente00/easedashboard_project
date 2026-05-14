# Client Documents Migration Steps

You need to run the database migration and regenerate Prisma client. Follow these steps:

## Step 1: Run Database Migration

### Option A: Using Supabase SQL Editor (Recommended)

1. Go to Supabase Dashboard → **SQL Editor**
2. Click **"New query"**
3. Open the file: `web-app/supabase/migrations/012_add_client_documents.sql`
4. Copy **ALL** the SQL content
5. Paste into the SQL Editor
6. Click **"Run"** (or press Cmd/Ctrl + Enter)

You should see "Success. No rows returned" (this is normal for table creation).

### Option B: Using Prisma Migrate (Alternative)

```bash
cd web-app
npx prisma migrate dev --name add_client_documents
```

## Step 2: Regenerate Prisma Client

After the migration, regenerate the Prisma client so it includes the new model:

```bash
cd web-app
npx prisma generate
```

You should see:
```
✔ Generated Prisma Client (v6.x.x) to ./node_modules/@prisma/client
```

## Step 3: Restart Your Development Server

```bash
# Stop your server (Ctrl+C)
# Then restart:
npm run dev
```

## Step 4: Verify

1. Try uploading a document again
2. It should work now!

## Verification Query (Optional)

Run this in Supabase SQL Editor to verify the table was created:

```sql
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name = 'client_documents';
```

Should return 1 row.

## Troubleshooting

**"relation already exists" error:**
- The table might already exist
- Check if it exists: `SELECT * FROM client_documents LIMIT 1;`
- If it exists, skip to Step 2 (regenerate Prisma client)

**"type already exists" error:**
- The enum might already exist
- This is OK, the table creation will still work
- Continue with Step 2

**"Prisma client not initialized" error persists:**
- Make sure you ran `npx prisma generate`
- Make sure you restarted the dev server
- Check that `DATABASE_URL` is set in `.env.local`





