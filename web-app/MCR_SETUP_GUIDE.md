# MCR (Mortgage Call Report) Setup Guide

## ✅ Step 1: Run Database Migration

### Option A: Using Supabase SQL Editor (Recommended)

1. Open your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Click **New Query**
4. Copy the entire contents of `supabase/migrations/006_add_mcr_models.sql`
5. Paste into the SQL Editor
6. Click **Run** (or press Cmd/Ctrl + Enter)

### Option B: Using Supabase CLI (if configured)

```bash
cd web-app
supabase db push
```

## ✅ Step 2: Verify Prisma Client (Already Done!)

The Prisma client has been generated successfully. You should see:
```
✔ Generated Prisma Client (v6.9.0) to ./node_modules/@prisma/client
```

## ✅ Step 3: Test the MCR Service

### 3.1 Start Your Development Server

```bash
npm run dev
```

### 3.2 Navigate to MCR Service

1. Go to any client in your application
2. Navigate to **Services & Audit Tools**
3. Click on **Mortgage Call Report**

### 3.3 Test Auto-Creation of Periods

1. Select a **Year** (e.g., 2025)
2. Select a **Quarter** (e.g., Q1)
3. The period should auto-create in the database
4. Check the browser console for any errors

### 3.4 Test Manual Filing Creation

1. Click **"+ Add Manual Filing"**
2. Fill in the form:
   - Year: 2025
   - Quarter: Q1
   - State: Select a state (e.g., "MI" or "NMLS")
   - License Type: Company License
   - Filing Type: Standard MCR
   - Status: Not Started
   - Due Date: (auto-filled, but editable)
   - Owner: (optional)
   - Notes: (optional)
3. Click **"Create Filing"**
4. The filing should appear in the grid

### 3.5 Test Status Changes

1. Click on a filing in the grid to open the detail drawer
2. Change the **Status** dropdown (e.g., from "Not Started" to "In Progress – Data Collection")
3. The status should update and an activity log entry should be created
4. Check that the **isLate** flag updates correctly if the due date has passed

### 3.6 Test Other Features

- **Update Notes**: Edit notes in the drawer and save
- **Update Owner**: Change the owner field
- **Update Confirmation Number**: Add a confirmation number
- **Send Client Email**: Click "Send Filing Confirmation Email" button
- **View Activity Log**: Check that status changes are logged

## 🔍 Troubleshooting

### Migration Errors

If you see errors when running the migration:

1. **Enum already exists**: The enum might already be created. The migration handles this with `DO $$ BEGIN ... EXCEPTION WHEN duplicate_object THEN null; END $$;`

2. **Table already exists**: If tables exist, the migration uses `CREATE TABLE IF NOT EXISTS`, so it should be safe to run again.

3. **Foreign key errors**: Make sure the `clients` table exists and has data. The migration references `clients(id)`.

### API Errors

If you see API errors in the browser console:

1. **Check database connection**: Verify your `DATABASE_URL` in `.env.local`
2. **Check Prisma client**: Make sure `npx prisma generate` completed successfully
3. **Check migration**: Verify the tables were created in Supabase:
   - Go to **Table Editor** in Supabase
   - You should see: `mcr_periods`, `mcr_filings`, `mcr_filing_activities`, `mcr_filing_attachments`

### Frontend Errors

If the UI doesn't load:

1. Check browser console for errors
2. Verify the API routes are accessible:
   - `GET /api/mcr/[clientId]/[year]/[quarter]`
3. Check network tab in browser dev tools for failed requests

## 📋 Verification Checklist

- [ ] Migration SQL executed successfully in Supabase
- [ ] Prisma client generated (`npx prisma generate`)
- [ ] Can navigate to MCR service for a client
- [ ] Period auto-creates when selecting year/quarter
- [ ] Can create a manual filing
- [ ] Can update filing status
- [ ] Activity log entries are created
- [ ] isLate flag computes correctly
- [ ] Notes can be saved
- [ ] Client email timestamp can be recorded

## 🎯 Next Steps (Optional)

1. **Auto-generate filings from licenses**: 
   - When you have a license management system, you can call `/api/mcr/generateFilings` to auto-create filings based on client licenses

2. **File attachments**: 
   - Currently, file uploads create local URLs. You may want to integrate with Supabase Storage for persistent file storage.

3. **Email integration**: 
   - The email endpoint currently just records a timestamp. You can integrate with your email service to actually send emails.

## 📚 API Endpoints Reference

- `GET /api/mcr/[clientId]/[year]/[quarter]` - Get period and filings
- `POST /api/mcr/generatePeriods` - Create all quarters for a year
- `POST /api/mcr/generateFilings` - Auto-create filings from licenses
- `PATCH /api/mcr/filing/[id]` - Update a filing
- `POST /api/mcr/filing/[id]/sendClientEmail` - Record email sent
- `POST /api/mcr/filing` - Create manual filing

## 🆘 Need Help?

If you encounter issues:

1. Check the browser console for errors
2. Check the terminal/console where your dev server is running
3. Verify database tables exist in Supabase Table Editor
4. Check that Prisma client is up to date: `npx prisma generate`





