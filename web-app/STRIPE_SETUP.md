# Stripe Integration Setup Guide

## Overview
This guide will help you set up Stripe billing integration for your Compliance Hub application. The integration allows clients to:
- View their current subscription and product name
- Access invoices through Stripe Customer Portal
- Update payment information
- Manage their subscription

## Prerequisites
1. A Stripe account (sign up at https://stripe.com)
2. Access to your Supabase database
3. Environment variables configured

## Step 1: Get Your Stripe API Keys

1. Log in to your [Stripe Dashboard](https://dashboard.stripe.com)
2. Go to **Developers** → **API keys**
3. Copy your **Secret key** (starts with `sk_test_` for test mode or `sk_live_` for live mode)
4. Copy your **Publishable key** (starts with `pk_test_` for test mode or `pk_live_` for live mode)

## Step 2: Configure Environment Variables

Add the following to your `.env.local` file (or your environment configuration):

```env
# Stripe Configuration
STRIPE_SECRET_KEY=sk_test_...  # Your Stripe secret key
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...  # Your Stripe publishable key (optional, if you need frontend Stripe.js)
```

**Important**: 
- Never commit these keys to version control
- Use test keys (`sk_test_` and `pk_test_`) during development
- Switch to live keys (`sk_live_` and `pk_live_`) only in production

## Step 3: Set Up Stripe Customer Portal

The Stripe Customer Portal allows customers to manage their billing. You need to configure it in your Stripe Dashboard:

1. Go to **Settings** → **Billing** → **Customer portal**
2. Configure the portal settings:
   - **Business information**: Add your business name and logo
   - **Allowed features**: Enable what customers can do:
     - ✅ Update payment methods
     - ✅ View invoices
     - ✅ Update billing information
     - ✅ Cancel subscriptions (optional)
   - **Branding**: Customize colors and styling to match your app

## Step 4: Run Database Migration

Run the migration to add Stripe fields to your database:

```sql
-- Run this in your Supabase SQL Editor
-- File: supabase/migrations/025_add_stripe_fields.sql
```

Or if using Prisma migrations:

```bash
cd web-app
npx prisma migrate dev --name add_stripe_fields
```

Then regenerate Prisma client:

```bash
npx prisma generate
```

## Step 5: Link Clients to Stripe Customers

For existing clients, you'll need to create Stripe customers and link them:

### Option A: Via Stripe Dashboard (Manual)
1. Create a customer in Stripe Dashboard
2. Copy the Customer ID (starts with `cus_`)
3. Update the client record in your database:
   ```sql
   UPDATE clients 
   SET stripe_customer_id = 'cus_...' 
   WHERE id = 'client-uuid';
   ```

### Option B: Via API (Automated)
You can create a script or API endpoint to create Stripe customers when clients are created. Example:

```typescript
import { stripe } from '@/lib/stripe/client'

// When creating a new client
const customer = await stripe.customers.create({
  email: client.email,
  name: client.name,
  metadata: {
    client_id: client.id,
  },
})

// Save to database
await prisma.clients.update({
  where: { id: client.id },
  data: { stripe_customer_id: customer.id },
})
```

## Step 6: Create Subscriptions

To set up a subscription for a client:

1. **Create Products and Prices in Stripe Dashboard**:
   - Go to **Products** → **Add product**
   - Create products for each tier (LAUNCH, GROW, SCALE, THRIVE, ENTERPRISE)
   - Add prices (monthly/annual)
   - Note the Price IDs (starts with `price_`)

2. **Create Subscription** (via API or Dashboard):
   ```typescript
   const subscription = await stripe.subscriptions.create({
     customer: 'cus_...',
     items: [{ price: 'price_...' }],
   })
   
   // Save to database
   await prisma.clients.update({
     where: { id: clientId },
     data: {
       stripe_subscription_id: subscription.id,
       subscription_status: subscription.status,
       subscription_current_period_end: new Date(subscription.current_period_end * 1000),
     },
   })
   ```

## Step 7: Test the Integration

1. **Test Mode**: Use Stripe test mode with test cards:
   - Success: `4242 4242 4242 4242`
   - Decline: `4000 0000 0000 0002`
   - More test cards: https://stripe.com/docs/testing

2. **Test the Billing Tab**:
   - Navigate to a client's detail page
   - Click on the "Billing" tab
   - Verify subscription information displays correctly
   - Click "Manage Billing" to test the portal

3. **Test Portal Features**:
   - View invoices
   - Update payment method
   - Update billing information

## Step 8: Set Up Webhooks (Optional but Recommended)

Webhooks keep your database in sync with Stripe events:

1. **Install Stripe CLI** (for local testing):
   ```bash
   brew install stripe/stripe-cli/stripe
   stripe login
   ```

2. **Forward webhooks to local server**:
   ```bash
   stripe listen --forward-to localhost:3000/api/stripe/webhook
   ```

3. **Create webhook endpoint** (see `app/api/stripe/webhook/route.ts` example):
   - Handle `customer.subscription.updated`
   - Handle `invoice.paid`
   - Update database accordingly

4. **Set up production webhook**:
   - In Stripe Dashboard: **Developers** → **Webhooks**
   - Add endpoint: `https://yourdomain.com/api/stripe/webhook`
   - Select events to listen for
   - Copy webhook signing secret to `STRIPE_WEBHOOK_SECRET` env var

## Usage

### For Clients
1. Navigate to their client detail page
2. Click the **Billing** tab
3. View current subscription and product name
4. Click **Manage Billing** to:
   - View all invoices
   - Update payment method
   - Update billing information
   - Manage subscription

### For Admins
- View subscription status in the Billing tab
- See product name and pricing
- Monitor subscription status (active, canceled, past_due, etc.)

## Troubleshooting

### "Client does not have a Stripe customer ID"
- Create a Stripe customer for the client
- Link it by updating `stripe_customer_id` in the database

### "Failed to create portal session"
- Verify `STRIPE_SECRET_KEY` is set correctly
- Check that the customer ID exists in Stripe
- Ensure Customer Portal is configured in Stripe Dashboard

### "Subscription not found"
- Verify `stripe_subscription_id` is correct
- Check that the subscription exists in Stripe Dashboard
- Ensure the subscription hasn't been deleted

### Subscription info not displaying
- Check browser console for errors
- Verify API route is working: `/api/stripe/subscription/[clientId]`
- Check that subscription exists in Stripe

## Security Notes

1. **Never expose secret keys** in frontend code
2. **Always verify webhook signatures** before processing
3. **Use HTTPS** in production
4. **Validate user permissions** before allowing portal access
5. **Rate limit** API endpoints

## Next Steps

- Set up webhooks for real-time updates
- Add subscription creation flow for new clients
- Implement subscription upgrade/downgrade flows
- Add invoice tracking in database
- Create admin dashboard for subscription management

## Resources

- [Stripe Documentation](https://stripe.com/docs)
- [Stripe Customer Portal](https://stripe.com/docs/billing/subscriptions/integrating-customer-portal)
- [Stripe Testing](https://stripe.com/docs/testing)
- [Stripe Webhooks](https://stripe.com/docs/webhooks)





