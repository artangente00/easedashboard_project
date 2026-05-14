# Regulatory Intelligence Archive - Step-by-Step Setup

Follow these steps in order to set up the Regulatory Intelligence Archive feature.

---

## ✅ Step 1: Run Database Migration

### What this does:
Creates the database tables, enums, indexes, and security policies needed for the feature.

### Instructions:

1. **Go to Supabase Dashboard**
   - Open https://app.supabase.com
   - Select your project

2. **Open SQL Editor**
   - Click **SQL Editor** in the left sidebar
   - Click **New Query** button

3. **Copy the Migration File**
   - Open file: `web-app/supabase/migrations/078_add_regulatory_intelligence_tables.sql`
   - Select all (Cmd/Ctrl + A)
   - Copy all content (Cmd/Ctrl + C)

4. **Paste and Run**
   - Paste into the Supabase SQL Editor
   - Click **Run** button (or press Cmd/Ctrl + Enter)

5. **Verify Success**
   - You should see: "Success. No rows returned" or similar success message
   - Check for any error messages (should be none)

6. **Verify Tables Created**
   - Go to **Table Editor** in Supabase sidebar
   - You should see three new tables:
     - `regulatory_intelligence`
     - `regulatory_intelligence_tags`
     - `regulatory_intelligence_documents`

### ✅ Step 1 Complete when:
- Migration ran successfully with no errors
- All three tables appear in Table Editor

---

## ✅ Step 2: Generate Prisma Client

### What this does:
Updates your TypeScript types so the code knows about the new database tables.

### Instructions:

1. **Open Terminal**
   - Navigate to your project directory:
   ```bash
   cd "/Users/timothypfund/Desktop/BSA Risk Assessment/web-app"
   ```

2. **Run Prisma Generate**
   ```bash
   npx prisma generate
   ```

3. **Wait for Completion**
   - You should see: "✔ Generated Prisma Client"
   - This may take 10-30 seconds

### ✅ Step 2 Complete when:
- Command completes with "✔ Generated Prisma Client"
- No error messages

---

## ✅ Step 3: Create Storage Bucket

### What this does:
Creates the folder where document files (PDFs, images) will be stored.

### Instructions:

1. **Go to Storage in Supabase**
   - Click **Storage** in the left sidebar
   - You'll see a list of existing buckets (or empty if none)

2. **Create New Bucket**
   - Click **New bucket** button (top right)

3. **Configure Bucket Settings**
   - **Name**: Type exactly: `regulatory-intelligence`
     - ⚠️ Must match exactly (lowercase, hyphen)
   - **Public bucket**: Leave **UNCHECKED** (private bucket)
   - **File size limit**: Enter `10` (or your preference in MB)
   - **Allowed MIME types**: Leave **EMPTY** (allows all file types)
     - OR enter: `application/pdf,image/*` to restrict to PDFs and images

4. **Create Bucket**
   - Click **Create bucket** button

5. **Verify Bucket Created**
   - You should see `regulatory-intelligence` in your buckets list

### ✅ Step 3 Complete when:
- Bucket `regulatory-intelligence` appears in your Storage buckets list

---

## ✅ Step 4: Set Up Storage Policies

### What this does:
Controls who can upload and view documents. We need 3 policies.

### Instructions:

#### Policy 1: EASE Users Can Upload Files

1. **Navigate to Policies**
   - In Storage, click on the `regulatory-intelligence` bucket
   - Click the **Policies** tab

2. **Create New Policy**
   - Click **New Policy** button
   - Select **"For full customization"**

3. **Configure Policy 1**
   - **Policy name**: `EASE users can upload files`
   - **Allowed operation**: Select `INSERT` from dropdown
   - **Policy definition**: Copy and paste this SQL:
   
   ```sql
   (
     EXISTS (
       SELECT 1 FROM users
       WHERE users.id::text = (current_setting('request.jwt.claims', true)::json->>'sub')
       AND (
         users.is_ease_team = true
         OR users.role IN ('super_admin', 'admin', 'team_member')
       )
     )
   )
   ```

4. **Save Policy 1**
   - Click **Review** button
   - Review the policy
   - Click **Save policy** button

#### Policy 2: EASE Users Can View All Files

1. **Create Another New Policy**
   - Click **New Policy** again
   - Select **"For full customization"**

2. **Configure Policy 2**
   - **Policy name**: `EASE users can view all files`
   - **Allowed operation**: Select `SELECT` from dropdown
   - **Policy definition**: Copy and paste this SQL:
   
   ```sql
   (
     EXISTS (
       SELECT 1 FROM users
       WHERE users.id::text = (current_setting('request.jwt.claims', true)::json->>'sub')
       AND (
         users.is_ease_team = true
         OR users.role IN ('super_admin', 'admin', 'team_member')
       )
     )
   )
   ```

3. **Save Policy 2**
   - Click **Review** → **Save policy**

#### Policy 3: Clients Can View Client-Safe Files

1. **Create Third Policy**
   - Click **New Policy** again
   - Select **"For full customization"**

2. **Configure Policy 3**
   - **Policy name**: `Clients can view client-safe files`
   - **Allowed operation**: Select `SELECT` from dropdown
   - **Policy definition**: Copy and paste this SQL:
   
   ```sql
   (
     EXISTS (
       SELECT 1 FROM regulatory_intelligence ri
       JOIN users u ON u.id::text = (current_setting('request.jwt.claims', true)::json->>'sub')
       WHERE ri.id = (storage.foldername(name))[1]
       AND ri.is_client_safe = true
       AND (
         u.is_ease_team = true
         OR u.role IN ('super_admin', 'admin', 'team_member', 'client_admin', 'client_viewer')
       )
     )
   )
   ```

3. **Save Policy 3**
   - Click **Review** → **Save policy**

4. **Verify All Policies**
   - You should now see 3 policies listed for the `regulatory-intelligence` bucket

### ✅ Step 4 Complete when:
- All 3 policies are created and visible in the Policies tab
- No error messages when saving

---

## ✅ Step 5: Test the Feature

### What this does:
Verify everything is working correctly.

### Instructions:

#### Test 1: Access the Page

1. **Start Your Development Server** (if not already running)
   ```bash
   cd "/Users/timothypfund/Desktop/BSA Risk Assessment/web-app"
   npm run dev
   ```

2. **Navigate to the Feature**
   - Open your browser
   - Go to: `http://localhost:3000/regulatory-intelligence`
   - You should see the list page with filters

3. **Check Navigation**
   - Look at the left sidebar
   - You should see "Regulatory Intelligence" menu item
   - It should be after "Compliance News Feed"

#### Test 2: Create a Test Record (EASE Users Only)

1. **Login as EASE User**
   - Make sure you're logged in as a user with `is_ease_team = true` or role `admin`/`team_member`

2. **Create New Record**
   - Click **"Create New Record"** button
   - Fill in the form:
     - **State**: Select any state (e.g., "CA")
     - **Regulator Name**: Enter "Test Regulator"
     - **Enforcement Type**: Select any type
     - **Title**: Enter "Test Record"
     - **Date Issued**: Select today's date
     - **Summary**: Enter "This is a test record"
   - Click **Save**

3. **Verify Record Created**
   - You should be redirected to the detail page
   - All the information you entered should be visible

#### Test 3: View Records List

1. **Go Back to List**
   - Click **"Back to Archive"** button
   - You should see your test record in the table

2. **Test Filters**
   - Try filtering by state
   - Try searching for "test"
   - Verify filters work correctly

#### Test 4: Test Client Access (if you have client user)

1. **Login as Client User**
   - Logout and login as a client user (role: `client_admin` or `client_viewer`)

2. **Verify Access Restrictions**
   - Go to `/regulatory-intelligence`
   - You should only see records where `is_client_safe = true`
   - The "Create New Record" button should NOT be visible
   - Try going to `/regulatory-intelligence/new` - should redirect or show access denied

3. **Test Internal Notes**
   - Create a record with `is_client_safe = true` as EASE user
   - Add internal notes
   - View as client user - internal notes should NOT be visible

### ✅ Step 5 Complete when:
- All pages load without errors
- You can create/edit/delete records as EASE user
- Client users have restricted access
- Navigation item appears in sidebar

---

## 🎉 Setup Complete!

If all steps completed successfully, your Regulatory Intelligence Archive is ready to use!

### Next Steps:
1. Start adding real regulatory intelligence records
2. Mark appropriate records as "Client Safe" so clients can view them
3. Upload documents to records as needed
4. Use tags to organize records for easy searching

### Troubleshooting:

**Problem**: "Table not found" errors
- **Solution**: Go back to Step 1 and verify the migration ran successfully

**Problem**: "Permission denied" when creating records
- **Solution**: Verify your user has `is_ease_team = true` in the database

**Problem**: Documents won't upload
- **Solution**: Go back to Step 4 and verify all 3 storage policies are created

**Problem**: Navigation item not showing
- **Solution**: Restart your development server: `npm run dev`

---

## Quick Reference

- **List Page**: `/regulatory-intelligence`
- **Create Page**: `/regulatory-intelligence/new` (EASE only)
- **Detail Page**: `/regulatory-intelligence/[id]`
- **Edit Page**: `/regulatory-intelligence/[id]/edit` (EASE only)

**Database Tables**:
- `regulatory_intelligence` - Main records
- `regulatory_intelligence_tags` - Tags for records
- `regulatory_intelligence_documents` - Document metadata

**Storage Bucket**: `regulatory-intelligence`



