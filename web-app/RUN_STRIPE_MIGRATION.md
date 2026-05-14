# Run Stripe Database Migration

## The Error
You're seeing: `Invalid prisma.clients.findUnique() invocation` because the Stripe fields don't exist in your database yet.

## Solution: Run the Migration

### Option 1: Via Supabase Dashboard (Easiest - Recommended)

1. Go to https://supabase.com/dashboard
2. Select your project
3. Click **SQL Editor** in the left sidebar
4. Click **New query**
5. Copy and paste this entire SQL:

```sql
-- ============================================
-- Add Stripe Integration Fields
-- ============================================
-- This migration adds fields to support Stripe billing integration

-- Add Stripe-related fields to clients table
ALTER TABLE clients
ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT UNIQUE,
ADD COLUMN IF NOT EXISTS stripe_subscription_id TEXT,
ADD COLUMN IF NOT EXISTS subscription_status TEXT,
ADD COLUMN IF NOT EXISTS subscription_current_period_end TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS billing_email TEXT;

-- Create indexes for Stripe fields
CREATE INDEX IF NOT EXISTS idx_clients_stripe_customer_id ON clients(stripe_customer_id);
CREATE INDEX IF NOT EXISTS idx_clients_stripe_subscription_id ON clients(stripe_subscription_id);
CREATE INDEX IF NOT EXISTS idx_clients_subscription_status ON clients(subscription_status);

-- Add comments
COMMENT ON COLUMN clients.stripe_customer_id IS 'Stripe Customer ID for billing';
COMMENT ON COLUMN clients.stripe_subscription_id IS 'Stripe Subscription ID';
COMMENT ON COLUMN clients.subscription_status IS 'Subscription status (active, canceled, past_due, etc.)';
COMMENT ON COLUMN clients.subscription_current_period_end IS 'End date of current subscription period';
COMMENT ON COLUMN clients.billing_email IS 'Email address for billing notifications';
```

6. Click **Run** (or press Cmd/Ctrl + Enter)
7. You should see: "Success. No rows returned"

### Option 2: Via Prisma Migrate

```bash
cd web-app
npx prisma migrate dev --name add_stripe_fields
```

## After Running Migration

1. **Restart your dev server** (important!)
   ```bash
   # Stop the server (Ctrl+C) then:
   npm run dev
   ```

2. **Refresh the Billing tab** in your browser

The error should be gone! ✅





