# AuditHound Run Upgrade - Testing Guide

## ✅ Step 1: SQL Migration
- [ ] Open Supabase SQL Editor
- [ ] Copy and paste the contents of `supabase/migrations/038_audit_hound_run_upgrade.sql`
- [ ] Run the migration
- [ ] Verify "Success. No rows returned"

## ✅ Step 2: Prisma Client
- [x] Run `npx prisma generate` (Already completed)

## 🧪 Step 3: Testing Checklist

### A. Entity Passport Changes
1. **Navigate to AuditHound → Branches & Teams (or People)**
   - [ ] Click "View Passport" on any entity
   - [ ] Verify "Runs / Review History" section appears **directly under the header** (before Profile Details)
   - [ ] Verify "Audit Reports" section is **removed** from the passport
   - [ ] Click on "Total Runs" number in the header metrics
   - [ ] Verify it scrolls smoothly to the Runs section

2. **Runs Table**
   - [ ] Verify all columns are visible:
     - Run Label
     - Cycle
     - Type
     - Status
     - Run Date
     - Findings (count)
     - Reports (count)
     - Open Findings (count)
     - Last Updated
     - View Details button
   - [ ] Click "View Details" on a run
   - [ ] Verify Run Detail modal opens

### B. Run Detail View (Full Screen Modal)
1. **Header Section**
   - [ ] Verify run label and status badge display correctly
   - [ ] Verify entity name, type, cycle, and run date show in subtitle
   - [ ] Click "Edit Run" button (internal users only)
   - [ ] Click "Attach Report" button
   - [ ] Click "Add Finding" button

2. **Summary Metrics Row**
   - [ ] Verify 6 metrics display:
     - Items Reviewed
     - Total Findings
     - Open Findings
     - Remediated
     - Overdue
     - Last Updated

3. **Scope & Coverage Section**
   - [ ] Click "Edit Run" modal
   - [ ] Add a scope summary (e.g., "Corporate Team website, FB Page, Instagram")
   - [ ] Add platforms (website, facebook, instagram)
   - [ ] Add URLs (https://example.com)
   - [ ] Save and verify data appears in Run Detail view

4. **Reports & Files Section**
   - [ ] Click "Attach Report" button
   - [ ] Upload a PDF file
   - [ ] Fill in title, report type, notes
   - [ ] Submit and verify report appears in the table
   - [ ] Click "Download" to verify file link works

5. **Findings for This Run Section**
   - [ ] Verify filters work (Severity, Status, Category, Platform)
   - [ ] Click "Add Finding" button
   - [ ] Fill in all required fields:
     - Severity, Category, Finding Type, Description
     - Platform, Content URL (optional)
     - Status, Remediation Due Date, Assign To
   - [ ] Submit and verify finding appears in the table
   - [ ] Click "Open" on a finding to view detail drawer

6. **Remediation Snapshot**
   - [ ] Verify status counts display correctly (Open, In Progress, Awaiting Validation, Remediated, Waived)
   - [ ] Verify progress bar shows correct percentage

7. **Activity Log Section**
   - [ ] Currently shows placeholder - will populate when actions are logged
   - [ ] Create/edit a run, upload a report, or add a finding
   - [ ] Verify activity appears (if implemented)

8. **Run Notes & Attachments Section**
   - [ ] Currently shows placeholder - will populate when notes/attachments are added
   - [ ] Test via API: POST to `/api/clients/[id]/audit-hound/runs/[runId]/notes`
   - [ ] Verify notes appear in the section

### C. Edit Run Modal
1. **Open Edit Run Modal**
   - [ ] From Run Detail view, click "Edit Run"
   - [ ] Verify all fields are pre-populated with current run data

2. **Test Fields**
   - [ ] Change Run Label
   - [ ] Change Run Type
   - [ ] Change Status
   - [ ] Select/change Cycle
   - [ ] Change Run Date
   - [ ] Add/edit Scope Summary
   - [ ] Add/remove Platforms (use "Add" button)
   - [ ] Add/remove URLs (use "Add" button)
   - [ ] Add/edit Notes
   - [ ] Save and verify changes persist

### D. Attach Report Modal
1. **Open Attach Report Modal**
   - [ ] From Run Detail view, click "Attach Report"
   - [ ] Verify modal opens with file upload area

2. **Test Upload**
   - [ ] Select a PDF file
   - [ ] Fill in Title (required)
   - [ ] Select Report Type
   - [ ] Add Notes (optional)
   - [ ] Submit
   - [ ] Verify report appears in "Reports & Files" section
   - [ ] Verify report count increases in Runs table

### E. Add Finding Modal
1. **Open Add Finding Modal**
   - [ ] From Run Detail view, click "Add Finding"
   - [ ] Verify modal opens with all fields

2. **Test Creation**
   - [ ] Fill in required fields:
     - Severity (Low/Medium/High/Critical)
     - Category (TILA/UDAAP/RESPA/SAFE/STATE/OTHER)
     - Finding Type
     - Description
   - [ ] Add optional fields:
     - Platform
     - Content URL
     - Remediation Due Date
     - Assign To
   - [ ] Submit
   - [ ] Verify finding appears in "Findings for This Run" table
   - [ ] Verify findings count increases in Runs table

### F. Integration Testing
1. **Create a Complete Run Workflow**
   - [ ] Create a new run via "New Run" button
   - [ ] Edit the run to add scope, platforms, URLs
   - [ ] Attach a report to the run
   - [ ] Add multiple findings to the run
   - [ ] Update finding statuses
   - [ ] Verify all data persists and displays correctly

2. **Verify Counts Update**
   - [ ] Create a finding → Verify "Findings" count increases
   - [ ] Attach a report → Verify "Reports" count increases
   - [ ] Update finding status → Verify "Open Findings" updates
   - [ ] Add overdue finding → Verify "Overdue" count increases

## 🐛 Common Issues & Fixes

### Issue: "Column does not exist" error
**Fix:** Make sure you ran the SQL migration in Supabase

### Issue: Prisma errors about missing fields
**Fix:** Run `npx prisma generate` again

### Issue: Modals not opening
**Fix:** Check browser console for errors, verify all imports are correct

### Issue: Reports/Findings not linking to run
**Fix:** Verify `runId` is being passed correctly in API calls

## 📝 Notes
- All modals require authentication (internal users only)
- File uploads for reports use Supabase Storage
- Activity Log and Notes/Attachments sections are placeholders until fully implemented
- Make sure to test with both internal and client user roles





