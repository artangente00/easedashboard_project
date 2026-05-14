# Quick Stripe Setup Checklist

## ✅ Step 1: Add Stripe Key (2 minutes)

1. Open `.env.local` in the `web-app` folder
2. Add this line at the end:
   ```env
   STRIPE_SECRET_KEY=sk_live_...paste_your_full_key_here
   ```
3. Save the file
4. **Restart your dev server** (important!)

---

## ✅ Step 2: Run Database Migration (3 minutes)

### Option A: Via Supabase Dashboard (Easiest)

1. Go to https://supabase.com/dashboard
2. Select your project
3. Click **SQL Editor** in the left sidebar
4. Click **New query**
5. Copy and paste this SQL:

```sql
-- Add Stripe Integration Fields
ALTER TABLE clients
ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT UNIQUE,
ADD COLUMN IF NOT EXISTS stripe_subscription_id TEXT,
ADD COLUMN IF NOT EXISTS subscription_status TEXT,
ADD COLUMN IF NOT EXISTS subscription_current_period_end TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS billing_email TEXT;

CREATE INDEX IF NOT EXISTS idx_clients_stripe_customer_id ON clients(stripe_customer_id);
CREATE INDEX IF NOT EXISTS idx_clients_stripe_subscription_id ON clients(stripe_subscription_id);
CREATE INDEX IF NOT EXISTS idx_clients_subscription_status ON clients(subscription_status);
```

6. Click **Run** (or press Cmd/Ctrl + Enter)
7. You should see "Success. No rows returned"

### Option B: Via Prisma (Alternative)

```bash
cd web-app
npx prisma migrate dev --name add_stripe_fields
npx prisma generate
```

---

## ✅ Step 3: Configure Stripe Customer Portal (5 minutes)

1. Go to https://dashboard.stripe.com
2. Click **Settings** → **Billing** → **Customer portal**
3. Click **Activate test link** or **Activate link** (if using live mode)
4. Configure:
   - **Business information**: Add your business name
   - **Allowed features**: 
     - ✅ Update payment methods
     - ✅ View invoices  
     - ✅ Update billing information
   - **Branding**: Customize colors (optional)
5. Click **Save**

---

## ✅ Step 4: Link a Test Client (5 minutes)

### Create a Stripe Customer:

1. Go to Stripe Dashboard → **Customers** → **Add customer**
2. Fill in:
   - **Email**: Use a test client's email
   - **Name**: Use the client's name
3. Click **Add customer**
4. **Copy the Customer ID** (starts with `cus_`)

### Link to Database:

1. Go to Supabase Dashboard → **SQL Editor**
2. Run this (replace with your values):

```sql
-- Replace 'your-client-id-here' with actual client UUID
-- Replace 'cus_...' with the Stripe Customer ID you copied
UPDATE clients 
SET stripe_customer_id = 'cus_...'
WHERE id = 'your-client-id-here';
```

To find a client ID, run:
```sql
SELECT id, name, email FROM clients LIMIT 5;
```

---

## ✅ Step 5: Test It! (2 minutes)

1. **Restart your dev server** (if not already):
   ```bash
   cd web-app
   npm run dev
   ```

2. **Open a client's detail page**:
   - Navigate to `/clients/[client-id]` where you linked the Stripe customer

3. **Click the "Billing" tab**:
   - You should see the Billing view
   - If no subscription: "No Active Subscription" message
   - If subscription exists: Subscription details displayed

4. **Click "Manage Billing"**:
   - Should redirect to Stripe Customer Portal
   - You can view invoices, update payment methods
   - Click "Return to [Your App]" to come back

---

## 🎉 You're Done!

The integration is now working. Clients can:
- ✅ View their subscription/product name
- ✅ Access invoices via Stripe portal
- ✅ Update payment information
- ✅ Manage billing details

---

## 🔧 Optional: Add a Test Subscription

To see subscription info displayed:

1. In Stripe Dashboard, go to the customer you linked
2. Click **Add subscription**
3. Create a product/price if needed, or use existing
4. Add the subscription
5. Update database:

```sql
UPDATE clients 
SET 
  stripe_subscription_id = 'sub_...',  -- Copy from Stripe
  subscription_status = 'active',
  subscription_current_period_end = NOW() + INTERVAL '1 month'
WHERE stripe_customer_id = 'cus_...';  -- Your customer ID
```

Refresh the Billing tab to see subscription details!

---

## ❓ Troubleshooting

**"STRIPE_SECRET_KEY is not set"**
- Make sure you added it to `.env.local`
- Restart your dev server
- Check for typos

**"Client does not have a Stripe customer ID"**
- Make sure you ran the UPDATE query in Step 4
- Verify: `SELECT stripe_customer_id FROM clients WHERE id = '...'`

**Billing tab not showing**
- Make sure you saved all files
- Check browser console for errors
- Restart dev server

**Portal not opening**
- Verify Customer Portal is activated in Stripe Dashboard
- Check that `stripe_customer_id` is set correctly





