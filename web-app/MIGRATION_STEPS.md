# Step-by-Step Migration Instructions

Follow these steps in order. I'll help you with what I can do automatically.

## ✅ Step 1: Run Database Migrations (YOU NEED TO DO THIS)

**What this does:** Creates all the database tables for Compliance Huddle meetings.

**How to do it:**
1. Open your browser and go to: https://app.supabase.com
2. Select your project
3. Click **SQL Editor** in the left sidebar
4. Click **New Query** button (top right)
5. Open the file `RUN_COMPLIANCE_HUDDLE_MIGRATIONS.sql` from your project
6. Copy the **entire contents** of that file
7. Paste it into the SQL Editor
8. Click **Run** (or press Cmd/Ctrl + Enter)
9. Wait for it to complete - you should see "Success. No rows returned" or similar

**What to look for:**
- ✅ Success message
- ❌ If you see errors, check:
  - Make sure you're in the correct Supabase project
  - Check if tables already exist (that's okay, the migration uses IF NOT EXISTS)

**After this step:** You should have 6 new tables created.

---

## ✅ Step 2: Create Storage Bucket (YOU NEED TO DO THIS)

**What this does:** Creates a storage bucket for file attachments (PDFs, documents, etc.)

**How to do it:**
1. In Supabase Dashboard, click **Storage** in the left sidebar
2. Click **New bucket** button
3. Fill in the form:
   - **Name**: `compliance-huddle-attachments` (must be exact, case-sensitive)
   - **Public bucket**: ❌ **UNCHECKED** (leave it private)
   - **File size limit**: `10` (or your preference in MB)
   - **Allowed MIME types**: Leave empty (allows all types)
4. Click **Create bucket**

**What to look for:**
- ✅ You should see the bucket appear in the list
- ✅ Bucket name should be exactly: `compliance-huddle-attachments`

**Note:** If you don't plan to upload files, you can skip this step. Meeting notes are stored in the database, not storage.

---

## ✅ Step 3: Set Up Storage Policies (YOU NEED TO DO THIS)

**What this does:** Sets up security rules so users can only access files for clients they're assigned to.

**How to do it:**
1. Go back to **SQL Editor** in Supabase
2. Click **New Query**
3. Open the file `supabase/storage/compliance-huddle-attachments-setup.sql`
4. Copy the **entire contents** of that file
5. Paste it into the SQL Editor
6. Click **Run**

**What to look for:**
- ✅ Success message
- ✅ You should see messages about policies being created

**After this step:** Storage security policies are set up.

---

## ✅ Step 4: Regenerate Prisma Client (I'LL DO THIS FOR YOU)

**What this does:** Updates the Prisma client to recognize the new database tables.

**I'll run this command for you now...**
