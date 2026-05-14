# Next Steps: Loan Officer Field Implementation

Follow these steps in order to complete the loan officer field implementation:

---

## ✅ Step 1: Run the Database Migration

### Open Supabase Dashboard

1. Go to: **https://app.supabase.com**
2. Select your project from the list
3. Click **"SQL Editor"** in the left sidebar
4. Click **"New Query"** button (top right)

### Copy and Run the Migration

1. **Open the migration file:**
   - Navigate to: `web-app/supabase/migrations/061_add_loan_officer_to_loan_audits.sql`
   - Select **ALL** the contents (Cmd+A on Mac / Ctrl+A on Windows/Linux)
   - Copy it (Cmd+C / Ctrl+C)

2. **Paste into SQL Editor:**
   - Paste the entire migration into the SQL Editor (Cmd+V / Ctrl+V)
   - Click the **"Run"** button (or press Cmd+Enter / Ctrl+Enter)

3. **Verify it worked:**
   - You should see: **"Success. No rows returned"** ✅
   - Run this verification query to confirm:
     ```sql
     SELECT column_name, data_type 
     FROM information_schema.columns 
     WHERE table_schema = 'public' 
     AND table_name = 'loan_audits' 
     AND column_name = 'loan_officer_id';
     ```
   - Expected result: 1 row showing `loan_officer_id` with type `uuid`

---

## ✅ Step 2: Regenerate Prisma Client

Open your terminal and run:

```bash
cd web-app
npx prisma generate
```

**Expected output:**
```
✔ Generated Prisma Client (v6.x.x) to ./node_modules/@prisma/client
```

This ensures Prisma knows about the new `loan_officer_id` field.

---

## ✅ Step 3: Restart Your Development Server

If your dev server is currently running:

1. **Stop it:**
   - Press `Ctrl+C` in the terminal where it's running

2. **Restart it:**
   ```bash
   npm run dev
   ```

If it's not running, just start it:
```bash
npm run dev
```

---

## ✅ Step 4: Test the Functionality

### Test Creating a Loan Audit

1. **Navigate to a client** in your app
2. **Go to Loan Audits** section
3. **Click "Create Loan Audit"** or similar button
4. **Fill out the form:**
   - Select an audit cycle
   - Enter a loan number
   - **Look for the "Loan Officer" dropdown** - this should now appear!
   - Select a loan officer from the dropdown (should show active Loan Officers from People tab)
5. **Create the audit**

### Test Viewing/Editing a Loan Audit

1. **Open an existing loan audit** (or the one you just created)
2. **Check the "Loan Officer" field:**
   - It should display the selected loan officer (if one was set)
   - You should be able to edit it and see the dropdown with Loan Officers

---

## 🎯 What Should Work Now

✅ **Creating loan audits** - No more 500 errors  
✅ **Loan Officer dropdown** - Appears in create/edit forms  
✅ **Loan Officer selection** - Shows only active Loan Officers from People tab  
✅ **Saving loan officer** - Correctly saves UUID reference to `people` table  
✅ **Displaying loan officer** - Shows loan officer name and NMLS ID  

---

## 🐛 Troubleshooting

### "Column does not exist" error still appears
- **Solution:** Make sure you ran the migration in Step 1 and it completed successfully
- Check the verification query returns the column

### "Foreign key constraint" error
- **Solution:** The migration should have fixed this. If you still see it, the column might exist as TEXT - the migration will convert it

### Loan Officer dropdown is empty
- **Solution:** Make sure you have people in the People tab with:
  - `role = "Loan Officer"`
  - `employmentStatus = "Active"`

### Changes not showing in UI
- **Solution:** Make sure you:
  1. Regenerated Prisma client (Step 2)
  2. Restarted the dev server (Step 3)
  3. Hard refresh your browser (Cmd+Shift+R / Ctrl+Shift+R)

---

## 📝 Summary of Changes

**What was fixed:**
- ✅ Migration updated to use UUID type (matching `people.id`)
- ✅ Prisma schema updated with `@db.Uuid` annotation
- ✅ API endpoints now accept and save `loanOfficerId`
- ✅ Create Loan Audit modal now has Loan Officer dropdown
- ✅ Bulk creation also supports loan officers

**Database:**
- Added `loan_officer_id` column (UUID, nullable)
- Foreign key to `people.id`
- Index for performance

You're all set! 🎉


