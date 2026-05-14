# MCR Auto-Population Setup & Testing Guide

## Overview
The MCR (Mortgage Call Report) system now automatically populates filings from active company licenses and resets statuses when quarters end.

## What Was Implemented

### 1. Auto-Population from Licenses
- When viewing any MCR period, the system automatically:
  - Fetches all active licenses from the client's licensing tab
  - Creates MCR filings for each licensed state that doesn't already have a filing
  - Sets initial status to "Not Started"
  - Creates activity log entries for auto-created filings

### 2. Quarter-End Status Reset
- A cron job runs daily to reset filing statuses when quarters end
- Only resets filings with status "Not Started" or "Not Required"
- Tracks resets via activity logs to avoid duplicate resets
- Automatically updates the "isLate" flag

### 3. Document Scoping
- Documents are already properly scoped to quarterly periods
- Each quarter's documents are isolated and accessible only when viewing that quarter

## Configuration

### Vercel Cron Setup
The `vercel.json` file has been created with the cron job configuration:

```json
{
  "crons": [
    {
      "path": "/api/cron/mcr-reset-quarter-status",
      "schedule": "0 0 * * *"
    }
  ]
}
```

**Schedule:** Runs daily at midnight UTC (00:00)

### Environment Variables
Ensure `CRON_SECRET` is set in your environment variables for authentication:
- Vercel: Settings → Environment Variables → Add `CRON_SECRET`
- Local: Add to `.env.local`

## Testing Steps

### Test 1: Auto-Population
1. **Add a test license:**
   - Go to a client's profile
   - Navigate to the "Licensing" tab
   - Add a new active license (e.g., state: "CA", status: "Active")

2. **View MCR page:**
   - Navigate to the MCR tool for that client
   - Select any quarter (e.g., 2025 Q1)
   - **Expected:** The licensed state should appear in the filings grid with status "Not Started"

3. **Verify activity log:**
   - Click on the filing to open the detail drawer
   - Check the Activity Log section
   - **Expected:** Should see "Filing auto-created for [STATE] - [YEAR] [QUARTER]"

### Test 2: Multiple Licenses Per State
1. **Add multiple licenses for same state:**
   - Add two active licenses for the same state (e.g., "TX")
   - View MCR page
   - **Expected:** Only one filing should appear for that state (uses first license found)

### Test 3: Document Scoping
1. **Upload document for Q1:**
   - View MCR for 2025 Q1
   - Upload a document (e.g., Loan Data)
   - **Expected:** Document appears in Q1 view

2. **Switch to Q2:**
   - Change quarter filter to 2025 Q2
   - **Expected:** Q1 document should NOT appear

3. **Switch back to Q1:**
   - Change quarter filter back to 2025 Q1
   - **Expected:** Q1 document should still be there

### Test 4: Manual Cron Job Test
1. **Set up test data:**
   - Create a test period with a past quarter end date
   - Create filings with status "not_started" or "not_required"

2. **Run cron job manually:**
   ```bash
   curl -X GET "http://localhost:3000/api/cron/mcr-reset-quarter-status" \
     -H "Authorization: Bearer YOUR_CRON_SECRET"
   ```

3. **Verify results:**
   - Check the response JSON for reset count
   - View the filings - statuses should be "not_started"
   - Check activity logs for reset entries

### Test 5: New License Detection
1. **Add new license:**
   - Add a new active license to a client
   - View MCR for any quarter
   - **Expected:** New state should automatically appear

2. **Remove license:**
   - Change license status to "Inactive"
   - View MCR for a new quarter
   - **Expected:** New filings won't be created for that state
   - **Note:** Historical filings remain unchanged

## Verification Checklist

- [ ] Active licenses appear in MCR view
- [ ] New licenses automatically create filings
- [ ] Multiple licenses per state handled correctly (one filing per state)
- [ ] Documents are scoped to correct quarters
- [ ] Activity logs show auto-creation entries
- [ ] Cron job can be triggered manually
- [ ] Status resets work when quarters end
- [ ] Summary statistics count all states correctly

## Troubleshooting

### Issue: States not appearing in MCR view
**Solution:**
- Verify license status is "Active" (not "Pending" or "Expired")
- Check browser console for errors
- Verify the API endpoint is returning licenses correctly

### Issue: Cron job not running
**Solution:**
- Verify `vercel.json` is in the `web-app` directory
- Check Vercel dashboard → Settings → Cron Jobs
- Ensure `CRON_SECRET` environment variable is set
- Check Vercel function logs for errors

### Issue: Status not resetting
**Solution:**
- Verify quarter end date has passed
- Check activity logs for existing reset entries
- Manually trigger cron job to test
- Verify `hasQuarterEnded()` function is working correctly

## Files Modified

1. `web-app/app/api/mcr/[clientId]/[year]/[quarter]/route.ts`
   - Added auto-population logic from active licenses
   - Handles multiple licenses per state

2. `web-app/lib/mcr-helpers.ts`
   - Added `hasQuarterEnded()` function
   - Added `shouldResetStatus()` function

3. `web-app/app/api/cron/mcr-reset-quarter-status/route.ts`
   - New cron job for quarter-end status resets

4. `web-app/vercel.json`
   - Added cron job configuration

## Next Steps

1. **Deploy to production:**
   - Push changes to your repository
   - Vercel will automatically deploy
   - Cron jobs will be automatically configured

2. **Monitor:**
   - Check Vercel function logs for cron job execution
   - Monitor activity logs in the MCR view
   - Verify auto-population is working for all clients

3. **Optional Enhancements:**
   - Add UI indicator for auto-created filings
   - Add notification when new filings are created
   - Add "Generate All Filings" button for manual trigger
   - Add license filtering options

## Support

If you encounter any issues:
1. Check the browser console for errors
2. Review Vercel function logs
3. Verify environment variables are set correctly
4. Test the API endpoints directly




