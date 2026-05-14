# Stripe Integration - Step-by-Step Setup

## Step 1: Add Stripe Secret Key to Environment Variables

### Option A: Create .env.local file (Recommended for local development)

1. In your `web-app` folder, create a file named `.env.local`
2. Add your Stripe secret key:

```env
STRIPE_SECRET_KEY=sk_live_...your_full_secret_key_here
```

**Important**: 
- Replace `...your_full_secret_key_here` with your actual full secret key from Stripe
- Use the "easeca compliance website integeration" key or create a new one
- Never commit this file to git (it should be in .gitignore)

### Option B: Add to existing environment configuration

If you're using a different method (like Vercel, Railway, etc.), add the environment variable there.

---

## Step 2: Run Database Migration

You need to add Stripe fields to your `clients` table.

### Option A: Run SQL directly in Supabase

1. Go to your Supabase Dashboard
2. Navigate to **SQL Editor**
3. Copy and paste the contents of `supabase/migrations/025_add_stripe_fields.sql`
4. Click **Run**

### Option B: Use Prisma Migrate

```bash
cd web-app
npx prisma migrate dev --name add_stripe_fields
npx prisma generate
```

---

## Step 3: Configure Stripe Customer Portal

1. Go to [Stripe Dashboard](https://dashboard.stripe.com)
2. Navigate to **Settings** → **Billing** → **Customer portal**
3. Configure the following:

   **Business information:**
   - Add your business name
   - Upload your logo (optional)

   **Allowed features:**
   - ✅ **Update payment methods** - Allow customers to update cards
   - ✅ **View invoices** - Allow customers to see billing history
   - ✅ **Update billing information** - Allow address updates
   - ⚠️ **Cancel subscriptions** - Enable if you want customers to cancel (optional)

   **Branding:**
   - Customize colors to match your app
   - Set primary and secondary colors

4. Click **Save** or **Activate**

---

## Step 4: Link a Client to Stripe (Test Setup)

To test the integration, you need to link at least one client to a Stripe customer.

### Option A: Create a new Stripe customer

1. Go to Stripe Dashboard → **Customers** → **Add customer**
2. Enter customer details:
   - Email: Use the client's email
   - Name: Use the client's name
   - Add metadata: `client_id: <your-client-uuid>`
3. Copy the Customer ID (starts with `cus_`)

### Option B: Use existing customer

1. Go to Stripe Dashboard → **Customers**
2. Find an existing customer
3. Copy their Customer ID (starts with `cus_`)

### Update Database

Run this SQL in Supabase SQL Editor (replace with your values):

```sql
-- Replace 'client-uuid-here' with your actual client ID
-- Replace 'cus_...' with the Stripe Customer ID
UPDATE clients 
SET stripe_customer_id = 'cus_...'
WHERE id = 'client-uuid-here';
```

Or update via your app's admin interface if you have one.

---

## Step 5: Create a Test Subscription (Optional for Testing)

If you want to see subscription information displayed:

1. Go to Stripe Dashboard → **Products** → **Add product**
2. Create a product (e.g., "Compliance Hub - Launch Tier")
3. Add a price:
   - Choose **Recurring**
   - Set amount (e.g., $99/month)
   - Set billing period (Monthly or Yearly)
4. Copy the Price ID (starts with `price_`)

5. Create a subscription:
   - Go to the customer you linked
   - Click **Add subscription**
   - Select the product/price you created
   - Click **Add subscription**

6. Copy the Subscription ID (starts with `sub_`)

7. Update database:

```sql
-- Replace with your actual values
UPDATE clients 
SET 
  stripe_subscription_id = 'sub_...',
  subscription_status = 'active',
  subscription_current_period_end = NOW() + INTERVAL '1 month'
WHERE id = 'client-uuid-here';
```

---

## Step 6: Test the Integration

1. **Start your development server** (if not running):
   ```bash
   cd web-app
   npm run dev
   ```

2. **Navigate to a client's detail page**:
   - Go to `/clients/[client-id]` where `[client-id]` is the client you linked

3. **Click the "Billing" tab**:
   - You should see the Billing view
   - If you set up a subscription, you'll see subscription details
   - If not, you'll see "No Active Subscription" message

4. **Test "Manage Billing" button**:
   - Click the button
   - You should be redirected to Stripe Customer Portal
   - You can view invoices, update payment methods, etc.
   - When you're done, click "Return to [Your App]"
   - You should be redirected back to the Billing tab

---

## Step 7: Verify Everything Works

✅ **Checklist:**
- [ ] Environment variable `STRIPE_SECRET_KEY` is set
- [ ] Database migration has been run
- [ ] Stripe Customer Portal is configured
- [ ] At least one client has `stripe_customer_id` set
- [ ] Billing tab appears in client detail page
- [ ] "Manage Billing" button opens Stripe portal
- [ ] Portal redirects back to app correctly

---

## Troubleshooting

### "STRIPE_SECRET_KEY is not set"
- Make sure `.env.local` exists in `web-app` folder
- Restart your dev server after adding the key
- Check for typos in the variable name

### "Client does not have a Stripe customer ID"
- Make sure you've linked the client to a Stripe customer
- Check the database: `SELECT id, name, stripe_customer_id FROM clients WHERE id = '...'`

### "Failed to create portal session"
- Verify your Stripe secret key is correct
- Check that Customer Portal is activated in Stripe Dashboard
- Make sure the customer exists in Stripe

### "Subscription not found"
- If you want to see subscription info, create a subscription in Stripe
- Link it to the client in the database
- Check that `stripe_subscription_id` is set correctly

### Billing tab not showing
- Make sure you've saved `ClientTabs.tsx` with the Billing tab
- Check browser console for errors
- Verify the component files are in place

---

## Next Steps After Setup

Once everything is working:

1. **Link all existing clients** to Stripe customers
2. **Create subscriptions** for clients that have active subscriptions
3. **Set up webhooks** (optional) for real-time updates
4. **Test with real payment methods** (use test cards first)
5. **Deploy to production** when ready

---

## Need Help?

- Check `STRIPE_SETUP.md` for detailed documentation
- Review `STRIPE_INTEGRATION_SUMMARY.md` for overview
- Stripe Support: https://support.stripe.com





