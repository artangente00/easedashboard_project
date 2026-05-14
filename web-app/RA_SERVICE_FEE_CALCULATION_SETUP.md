# RA Service Fee Calculation Setup Guide

This guide walks you through setting up the new fee calculation fields (Expedite Level and Delivery Method) for RA services.

---

## Step 1: Run Database Migration

### Using Supabase SQL Editor (Recommended)

1. **Open Supabase Dashboard**
   - Go to https://app.supabase.com
   - Select your project

2. **Open SQL Editor**
   - Click on **"SQL Editor"** in the left sidebar
   - Click **"New query"** button (top right)

3. **Copy Migration SQL**
   - Open the file: `web-app/supabase/migrations/047_add_expedite_delivery_to_ra_services.sql`
   - Select **ALL** contents (Cmd+A / Ctrl+A)
   - Copy (Cmd+C / Ctrl+C)

4. **Paste and Run**
   - Paste into the SQL Editor (Cmd+V / Ctrl+V)
   - Click **"Run"** button (or press **Cmd+Enter** / **Ctrl+Enter**)

### ✅ Expected Result

You should see:
- **"Success. No rows returned"** - This is correct! (Column addition doesn't return rows)

### 🔍 Verify Migration Success

Run this verification query in Supabase SQL Editor:

```sql
-- Verify columns were added to registered_agent_services
SELECT 
  column_name,
  data_type,
  column_default
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'registered_agent_services'
  AND column_name IN ('expedite_level', 'delivery_method')
ORDER BY column_name;
```

**Expected Result**: Should show both columns with:
- `expedite_level` - type: `USER-DEFINED` (ExpediteLevel enum), default: `'STANDARD'`
- `delivery_method` - type: `USER-DEFINED` (DeliveryMethod enum), default: `'ONLINE'`

---

## Step 2: Regenerate Prisma Client

After the migration, regenerate the Prisma client so it includes the new fields:

```bash
cd web-app
npx prisma generate
```

### ✅ Expected Output

You should see:
```
✔ Generated Prisma Client (v6.x.x) to ./node_modules/@prisma/client
```

**Note**: We already ran this during implementation, but it's good to verify it's up to date.

---

## Step 3: Restart Development Server

If your dev server is running:

1. **Stop the server** (Ctrl+C in the terminal)
2. **Restart it:**
   ```bash
   cd web-app
   npm run dev
   ```

This ensures the new Prisma Client and updated code are loaded.

---

## Step 4: Test the Form

### Test 1: Create a New RA Service

1. **Navigate to a Client Profile**
   - Go to any client in your system
   - Click on **"Registered Agent Services"** (under Service Orders)

2. **Open "New RA Service" Modal**
   - Click the **"New RA Service"** button
   - You should see the form with all fields

3. **Verify New Fields Are Present**
   - Look for **"Expedite Level"** dropdown (should be after "DBA / Trade Name" field)
   - Look for **"Delivery Method"** dropdown (should be after "Expedite Level")
   - Both should have default values selected:
     - Expedite Level: **"Standard"**
     - Delivery Method: **"Online"**

4. **Fill Out the Form**
   - Select a **Filing Service Type** (e.g., "State Registration")
   - Enter **Entity Name**
   - Select **Entity Type** (e.g., "LLC")
   - Select **Jurisdiction** (e.g., "California")
   - Select **Domestic or Foreign**
   - **Change Expedite Level** to "Expedited" (to test it works)
   - **Change Delivery Method** to "Paper" (to test it works)
   - Fill in any other required fields
   - Click **"Create RA Service"**

5. **Verify Success**
   - The service should be created successfully
   - You should see it appear in the RA Services list

### Test 2: Verify Data Was Saved

Run this query in Supabase SQL Editor to verify the data was saved:

```sql
-- Check the most recent RA service
SELECT 
  ra_service_id,
  entity_name,
  jurisdiction,
  filing_type,
  expedite_level,
  delivery_method,
  status,
  created_at
FROM registered_agent_services
ORDER BY created_at DESC
LIMIT 1;
```

**Expected Result**: 
- Should show your newly created service
- `expedite_level` should be `'EXPEDITED'` (or whatever you selected)
- `delivery_method` should be `'PAPER'` (or whatever you selected)

---

## Step 5: Test Fee Calculation

### Test 1: Verify Fee Resolution Works

1. **Create an RA Service with Filing Type**
   - Create a new RA service with:
     - Filing Service Type: **"State Registration"**
     - Jurisdiction: **"California"** (or any state you have fee data for)
     - Entity Type: **"LLC"**
     - Expedite Level: **"Standard"**
     - Delivery Method: **"Online"**

2. **Check Billing Item**
   - After creating the service, go to the **"Billing"** tab in Elite Registered Agent
   - Find the pending service you just created
   - The billing item should have:
     - **State Fee**: Calculated based on jurisdiction and filing type (not null)
     - **Elite Margin**: Calculated based on state fee
     - **Total Amount**: State Fee + Elite Margin

### Test 2: Verify Fee Calculation Logic

Run this query to check if fees were calculated:

```sql
-- Check billing items for RA services with calculated fees
SELECT 
  bi.billing_item_id,
  bi.description,
  bi.state_fee,
  bi.elite_margin,
  bi.total_amount,
  ras.entity_name,
  ras.jurisdiction,
  ras.filing_type,
  ras.expedite_level,
  ras.delivery_method
FROM billing_items bi
JOIN registered_agent_services ras ON bi.ra_service_id = ras.ra_service_id
WHERE bi.type = 'RA_ANNUAL'
  AND bi.invoice_id IS NULL
ORDER BY bi.created_at DESC
LIMIT 5;
```

**Expected Result**:
- For services with `filing_type` set: `state_fee` should be populated (not null)
- For services without `filing_type`: `state_fee` may be null (uses default RA annual fee)

### Test 3: Test Different Expedite Levels

1. **Create Multiple Services with Different Expedite Levels**
   - Create 3 services with the same jurisdiction and filing type, but different expedite levels:
     - Service 1: Expedite Level = "Standard"
     - Service 2: Expedite Level = "Expedited"
     - Service 3: Expedite Level = "Same Day"

2. **Compare Fees**
   - Check the billing items for each service
   - **Expected**: Higher expedite levels should have higher state fees (if fee data supports it)

### Test 4: Test Different Delivery Methods

1. **Create Services with Different Delivery Methods**
   - Create services with the same jurisdiction and filing type, but different delivery methods:
     - Service 1: Delivery Method = "Online"
     - Service 2: Delivery Method = "Paper"
     - Service 3: Delivery Method = "In Person"

2. **Compare Fees**
   - Check the billing items for each service
   - **Expected**: Different delivery methods may have different fees (if fee data supports it)

---

## Step 6: Verify Fallback Behavior

### Test: Service Without Filing Type

1. **Create an RA Service Without Filing Type**
   - Create a service with:
     - Filing Service Type: **"Periodic Report"** (or leave default)
     - No specific filing type requirement
     - Expedite Level: **"Standard"**
     - Delivery Method: **"Online"**

2. **Check Billing Item**
   - The billing item should use the **default RA annual fee** ($125.00)
   - `state_fee` should be `null` (no filing fee to calculate)
   - `elite_margin` should be the default ($80.00)
   - `total_amount` should be the default ($125.00)

---

## Troubleshooting

### Issue: "Column already exists" error

**Solution**: The columns might already exist. Verify with:
```sql
SELECT column_name 
FROM information_schema.columns 
WHERE table_name = 'registered_agent_services' 
AND column_name IN ('expedite_level', 'delivery_method');
```

If they exist, skip Step 1 and proceed to Step 2.

### Issue: Form fields not showing

**Solution**: 
1. Make sure you restarted the dev server (Step 3)
2. Hard refresh your browser (Cmd+Shift+R / Ctrl+Shift+R)
3. Check browser console for errors

### Issue: Fees not calculating

**Possible Causes**:
1. **No fee data for jurisdiction/filing type**: Check if fee JSON files exist for that combination
2. **Fee resolution failing silently**: Check server logs for warnings
3. **Filing type not set**: Make sure you selected a filing service type

**Debug Query**:
```sql
-- Check if RA service has filing type and expedite/delivery set
SELECT 
  ra_service_id,
  entity_name,
  filing_type,
  expedite_level,
  delivery_method,
  jurisdiction
FROM registered_agent_services
WHERE ra_service_id = 'YOUR_SERVICE_ID';
```

### Issue: Billing item not created

**Solution**: 
1. Check that service status is `PENDING` (billing items are only auto-created for PENDING services)
2. Check server logs for errors during billing item creation
3. Verify the service was created successfully

---

## What's Next?

After completing these steps:

1. ✅ **Form collects all fee calculation data** (Expedite Level, Delivery Method)
2. ✅ **Fees are calculated automatically** when creating RA services with filing types
3. ✅ **Billing items show accurate pricing** based on jurisdiction and filing type
4. ✅ **Fallback to default fees** when fee data isn't available

The system is now ready to calculate filing costs correctly before billing clients!



