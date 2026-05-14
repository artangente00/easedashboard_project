# Client Contacts Setup

## Step 1: Run Database Migration

The `client_contacts` table needs to be created in your database:

1. Go to Supabase Dashboard → **SQL Editor**
2. Click **"New query"**
3. Open the file: `web-app/supabase/migrations/011_add_client_contacts.sql`
4. Copy **ALL** the SQL content
5. Paste into the SQL Editor
6. Click **"Run"**

You should see "Success. No rows returned" (this is normal for table creation).

## Step 2: Regenerate Prisma Client

After the migration, regenerate Prisma client:

```bash
cd web-app
npx prisma generate
```

## Step 3: Restart Your Dev Server

```bash
# Stop server (Ctrl+C)
npm run dev
```

## Verification

After setup, try:
1. Go to a client → Contacts tab
2. Click "Add Contact"
3. Fill in the form and save
4. The contact should appear in the list
5. Check the Activity tab - you should see "Contact added" activity

## How It Works (Backend-First Approach)

✅ **All data is stored in the database:**
- Contacts are saved to `client_contacts` table
- When you add/edit/delete, it updates the database
- When you view the list, it reads from the database
- Activities are automatically tracked

This is the **correct way** for a real application:
- ✅ Data persists across page refreshes
- ✅ Multiple users see the same data
- ✅ Data survives server restarts
- ✅ Can be backed up and restored
- ✅ Supports proper permissions/security

## Troubleshooting

**Contact not showing after adding:**
1. Check browser console (F12) for errors
2. Check server terminal for API errors
3. Verify the migration ran successfully
4. Verify Prisma client was regenerated
5. Try refreshing the page

**"Table does not exist" error:**
- Run the migration SQL from Step 1

**"Prisma model not found" error:**
- Run `npx prisma generate` from Step 2





