# Next Steps: AuditHound Entity Passport Upgrade

Follow these steps in order to complete the upgrade:

---

## Step 1: Run the Database Migration

### Option A: Supabase Dashboard (Recommended)

1. **Open Supabase Dashboard**
   - Go to https://app.supabase.com
   - Select your project

2. **Open SQL Editor**
   - Click "SQL Editor" in the left sidebar
   - Click "New query"

3. **Copy the Migration**
   - Open the file: `web-app/supabase/migrations/037_add_audit_entity_notes.sql`
   - Copy the entire contents (all 50+ lines)

4. **Paste and Run**
   - Paste into the SQL Editor
   - Click "Run" (or press Cmd/Ctrl + Enter)
   - You should see: "Success. No rows returned"

5. **Verify Tables Created**
   - Run this query to verify:
   ```sql
   SELECT table_name 
   FROM information_schema.tables 
   WHERE table_schema = 'public' 
   AND table_name IN ('audit_entity_notes', 'audit_entity_attachments')
   ORDER BY table_name;
   ```
   - Should return both table names

### Option B: Using psql (if you have direct database access)

```bash
psql -h your-db-host -U postgres -d postgres -f web-app/supabase/migrations/037_add_audit_entity_notes.sql
```

---

## Step 2: Regenerate Prisma Client

The Prisma schema has been updated with the new models. Regenerate the client:

```bash
cd web-app
npx prisma generate
```

You should see:
```
✔ Generated Prisma Client (v6.9.0) to ./node_modules/@prisma/client
```

---

## Step 3: Restart Development Server

If your dev server is running:

1. **Stop the server** (Ctrl+C in the terminal)
2. **Restart it:**
   ```bash
   npm run dev
   ```

This ensures the new Prisma Client is loaded.

---

## Step 4: Test the Upgrade

1. **Navigate to AuditHound**
   - Go to any client
   - Click on "AuditHound" service
   - You should see the new tab structure (Dashboard, Branding & DBAs, People, Branches & Teams)

2. **Test Entity Passport**
   - Click on any tab (People, Branding & DBAs, etc.)
   - Click "View Passport" on any entity
   - You should see:
     - Enhanced header with profile info
     - Profile Details section (collapsible)
     - All sections (Runs, Reports, Findings, etc.)
     - Notes & Attachments section (if internal user)

3. **Test Profile Data**
   - For People entities, you should see:
     - Full name, NMLS ID, role
     - Acceptable name variations
     - State license chips
     - Social media icons
     - Website URL or alert

4. **Test Notes (Internal Users)**
   - In the Notes & Attachments section
   - Type a note and click "Add Note"
   - Note should appear in the list

---

## Step 5: Verify Everything Works

### Check Dashboard
- Should load without errors
- Should show coverage metrics
- Should show top at-risk entities

### Check Entity Lists
- People tab should show entities
- Branding & DBAs tab should show DBAs
- Branches & Teams tab should show branches/teams

### Check Entity Passport
- Profile data should load
- Runs table should be visible
- Reports table should be visible
- Findings table/kanban should work
- Risk trend chart should display
- Notes section should be visible (internal only)

---

## Troubleshooting

### If Dashboard Still Shows Error:

1. **Check if migration ran successfully:**
   ```sql
   SELECT EXISTS (
     SELECT FROM information_schema.tables 
     WHERE table_name = 'audit_entity_notes'
   );
   ```

2. **Check Prisma Client:**
   ```bash
   npx prisma generate
   ```

3. **Check for TypeScript errors:**
   ```bash
   npm run build
   ```

### If Profile Data Doesn't Load:

1. **Check entity sync:**
   - Navigate to Dashboard (should auto-sync)
   - Or manually sync: `POST /api/clients/[id]/audit-hound/entities/sync`

2. **Check entity has entityReferenceId:**
   ```sql
   SELECT id, name, entity_type, entity_reference_id 
   FROM audit_entities 
   WHERE client_id = 'your-client-id' 
   LIMIT 5;
   ```

### If Notes Don't Work:

1. **Verify tables exist:**
   ```sql
   \d audit_entity_notes
   \d audit_entity_attachments
   ```

2. **Check API route is accessible:**
   - Try: `GET /api/clients/[id]/audit-hound/entities/[entityId]/notes`
   - Should return empty array if no notes

---

## What's New

After completing these steps, you'll have:

✅ **Enhanced Entity Passports** with full profile data
✅ **Notes & Attachments** for internal team
✅ **Profile Details** section showing all entity info
✅ **Smart UI** with acceptable variations, state licenses, social icons
✅ **Role-based access** (internal vs client views)

---

## Ready to Go!

Once you complete Steps 1-3, the upgraded passport will be fully functional. All the code is in place - you just need to run the migration and restart the server.





