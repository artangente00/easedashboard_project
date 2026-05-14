# Testing Onboarding Save & Exit

## Steps to Test

1. **Open Browser Console** (F12 or Cmd+Option+I)
2. **Go to Clients page**
3. **Click "Add New Client"**
4. **Fill in ONLY the Legal Name field** in Overview step
5. **Click "Save & Exit"**
6. **Check the console for:**
   - ✅ "Client created successfully: [id] [name]"
   - ✅ "Clients list refreshed"
   - ✅ "ClientContext: Got X clients from API"
   - ✅ "Found onboarding client: [name]"

## What Should Happen

1. Client should be created in database with status "Onboarding"
2. You should be redirected to /clients page
3. New client should appear in the list with:
   - Generic Building2 icon
   - "Onboarding" status badge (yellow dot)
   - Client name you entered

## If Client Doesn't Appear

Check the browser console for errors:
- ❌ "Failed to create client" - API error
- ❌ "Error saving" - Network error
- ⚠️ "Filtered out client" - Client data issue

## Debug Steps

1. **Check Network Tab:**
   - Look for POST to `/api/clients/onboarding`
   - Should return 200 with client object
   - Check response includes `status: "Onboarding"`

2. **Check Database:**
   - Run in Supabase SQL Editor:
   ```sql
   SELECT id, name, status, onboarding_completion_percent 
   FROM clients 
   WHERE status = 'Onboarding'
   ORDER BY created_at DESC
   LIMIT 5;
   ```

3. **Check ClientContext:**
   - Look for console logs starting with "✅ ClientContext:"
   - Should show the new client in the list
   - Check if status field is present

## Common Issues

### Issue: Client created but not showing
**Fix:** Check if filter is set to "Active" - change to "All Clients"

### Issue: Status field missing
**Fix:** Make sure migration ran successfully and Prisma client was regenerated

### Issue: API returns error
**Fix:** Check server logs for Prisma/database errors





