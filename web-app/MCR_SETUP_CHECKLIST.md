# MCR Command Center Setup Checklist

## ✅ Step 1: Verify Files Are in Place

All required files have been created:
- ✅ `app/api/mcr/command-center/route.ts` - API endpoint
- ✅ `app/mortgage-call-report/MCRCommandCenter.tsx` - Main component
- ✅ `app/mortgage-call-report/types.ts` - Type definitions
- ✅ `app/mortgage-call-report/page.tsx` - Page wrapper

**Status: ✅ COMPLETE**

## ✅ Step 2: Code Quality Check

- ✅ No linting errors found
- ✅ All imports are correct
- ✅ Type definitions are properly structured

**Status: ✅ COMPLETE**

## 📋 Step 3: Start Development Server

Run the following command in the `web-app` directory:

```bash
npm run dev
# or
yarn dev
```

The server should start on `http://localhost:3000` (or the port shown in terminal).

**Status: ⏳ PENDING - Run this command**

## 📋 Step 4: Test API Endpoint

Once the server is running, test the API endpoint:

### Option A: Browser
Open: `http://localhost:3000/api/mcr/command-center`

Expected response:
```json
{
  "clients": [],
  "metrics": {
    "totalClients": 0,
    "clientsWithLateFilings": 0,
    "clientsIncomplete": 0,
    "overallCompletionRate": 0
  },
  "currentPeriod": {
    "year": 2024,
    "quarter": "Q4"
  }
}
```

### Option B: Test Script
Run the test script:
```bash
node test-mcr-api.js
```

**Status: ⏳ PENDING - Test after starting server**

## 📋 Step 5: Navigate to the Page

Open in browser: `http://localhost:3000/mortgage-call-report`

You should see:
- Header: "Mortgage Call Reports"
- Subtitle: "Command center for tracking MCR and state filings across all clients"
- Summary metrics cards (4 cards)
- Filter bar
- Client list (may be empty if no clients have MCR service)

**Status: ⏳ PENDING - Test after starting server**

## 📋 Step 6: Verify Database Setup

### Check for Clients with MCR Service

Run the SQL queries in `verify-mcr-setup.sql`:

```bash
# If using Supabase CLI or direct database access
psql -d your_database -f verify-mcr-setup.sql
```

Or run queries manually:
1. Check if any clients have `MCR_STATE_FILING` service
2. Verify MCR periods exist
3. Check for MCR filings

**Status: ⏳ PENDING - Run SQL queries**

## 📋 Step 7: Add Test Data (If Needed)

If no clients appear, you need to:

### Option A: Via UI
1. Go to a client profile page
2. Navigate to Services tab
3. Find "MCR / State Filing" in A La Carte Services
4. Enable it and save

### Option B: Via Database
```sql
-- Find a client ID
SELECT id, name FROM clients LIMIT 1;

-- Add MCR service (replace 'CLIENT_ID' with actual ID)
INSERT INTO client_ala_carte_services (client_id, service_key, category)
VALUES ('CLIENT_ID', 'MCR_STATE_FILING', 'LICENSING_AND_FILINGS')
ON CONFLICT (client_id, service_key) DO NOTHING;
```

**Status: ⏳ PENDING - Add if no clients appear**

## 📋 Step 8: Test Features

Once you have data:

1. **Summary Metrics** - Should show accurate counts
2. **Search Filter** - Type client name, should filter results
3. **Status Filter** - Select "Late", "Incomplete", etc.
4. **Period Selector** - Change year/quarter, data should update
5. **Client Cards** - Click to expand and see state details
6. **Navigation** - Click external link icon to go to client profile

**Status: ⏳ PENDING - Test after data is available**

## 🐛 Troubleshooting

### Issue: "No clients found"
- **Solution**: Add MCR service to at least one client (see Step 7)

### Issue: API returns error
- **Check**: Server console for error messages
- **Verify**: Database connection is working
- **Check**: Prisma client is properly configured

### Issue: Page shows loading forever
- **Check**: Browser console for JavaScript errors
- **Verify**: API endpoint is accessible
- **Check**: Network tab for failed requests

### Issue: Period not showing
- **Note**: API auto-creates periods if missing
- **Check**: Server logs for period creation errors

### Issue: Filings not appearing
- **Note**: Filings are auto-created based on active licenses
- **Check**: Client has active licenses in `company_licenses` table
- **Action**: Visit client's MCR page to trigger filing creation

## 📝 Next Steps After Setup

1. ✅ Verify all features work
2. ✅ Test with multiple clients
3. ✅ Test with different periods
4. ✅ Verify navigation works
5. ✅ Check status calculations are accurate

---

**Last Updated**: Setup files created and verified
**Files Created**: 
- API endpoint
- React component
- Type definitions
- Page wrapper
- Verification scripts




