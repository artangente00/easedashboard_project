# Step-by-Step Migration Guide

I'll walk you through each step. I've already completed Step 4 for you!

---

## ✅ Step 1: Run Database Migrations

**Status:** ⏳ **YOU NEED TO DO THIS**

**What this does:** Creates all 6 database tables needed for Compliance Huddle.

**Instructions:**
1. Open your browser and go to: **https://app.supabase.com**
2. Select your project from the dropdown
3. Click **SQL Editor** in the left sidebar
4. Click the **New Query** button (top right, or use the "+" icon)
5. In your code editor, open the file: `RUN_COMPLIANCE_HUDDLE_MIGRATIONS.sql`
6. **Copy the ENTIRE file contents** (Cmd/Ctrl + A, then Cmd/Ctrl + C)
7. **Paste it into the Supabase SQL Editor** (Cmd/Ctrl + V)
8. Click the **Run** button (or press Cmd/Ctrl + Enter)
9. Wait for it to complete

**What you should see:**
- ✅ Green success message: "Success. No rows returned" or similar
- ✅ No red error messages

**If you see errors:**
- Make sure you're in the correct Supabase project
- Check if the tables already exist (that's okay - the migration uses `IF NOT EXISTS`)
- Share the error message and I'll help fix it

**After completion:** You should have these new tables:
- `compliance_huddle_meetings`
- `compliance_huddle_agenda_topics`
- `compliance_huddle_action_items`
- `compliance_huddle_linked_items`
- `compliance_huddle_attachments`
- `fireflies_unmatched_meetings`

---

## ✅ Step 2: Create Storage Bucket

**Status:** ⏳ **YOU NEED TO DO THIS**

**What this does:** Creates a storage bucket for file attachments (PDFs, documents, etc.)

**Note:** If you don't plan to upload files, you can skip this step. Meeting notes are stored in the database.

**Instructions:**
1. In Supabase Dashboard, click **Storage** in the left sidebar
2. Click the **New bucket** button (top right)
3. Fill in the form:
   - **Name**: Type exactly: `compliance-huddle-attachments` (case-sensitive, no spaces)
   - **Public bucket**: ❌ **UNCHECKED** (leave it private for security)
   - **File size limit**: `10` (or your preference in MB)
   - **Allowed MIME types**: Leave empty (allows all file types)
4. Click **Create bucket**

**What you should see:**
- ✅ The bucket appears in the list
- ✅ Bucket name: `compliance-huddle-attachments`

**Alternative:** The storage setup SQL will try to create it automatically, but creating it manually is more reliable.

---

## ✅ Step 3: Set Up Storage Policies

**Status:** ⏳ **YOU NEED TO DO THIS**

**What this does:** Sets up security rules so users can only access files for clients they're assigned to.

**Instructions:**
1. Go back to **SQL Editor** in Supabase
2. Click **New Query** (or clear the previous query)
3. In your code editor, open: `supabase/storage/compliance-huddle-attachments-setup.sql`
4. **Copy the ENTIRE file contents**
5. **Paste it into the SQL Editor**
6. Click **Run**

**What you should see:**
- ✅ Success messages
- ✅ Messages about policies being created

**After completion:** Storage security is configured.

---

## ✅ Step 4: Regenerate Prisma Client

**Status:** ✅ **COMPLETED BY ME**

I've already run `npx prisma generate` for you! The Prisma client has been updated to recognize the new tables.

**What was done:**
- ✅ Prisma Client regenerated successfully
- ✅ New table types are now available in your code

---

## 🎉 Step 5: Verify Everything Works

**Status:** ⏳ **TEST THIS**

**Instructions:**
1. Refresh your browser where the app is running
2. Navigate to a client's Compliance Huddle tab
3. The 500 error should be gone!
4. You should see the Compliance Huddle interface (even if empty)

**If you still see errors:**
- Check your server terminal for the exact error message
- Make sure all migrations completed successfully
- Verify the bucket was created (if you're using file uploads)

---

## 📋 Quick Checklist

- [ ] Step 1: Ran database migrations in Supabase SQL Editor
- [ ] Step 2: Created storage bucket `compliance-huddle-attachments` (optional)
- [ ] Step 3: Ran storage policies SQL in Supabase SQL Editor
- [x] Step 4: Prisma client regenerated (done by me)
- [ ] Step 5: Tested the app - no more 500 errors!

---

## 🆘 Need Help?

If you get stuck on any step:
1. Share the error message you see
2. Tell me which step you're on
3. I'll help you troubleshoot!

