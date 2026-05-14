# Stripe Integration Guide

## Overview
This guide outlines the best Stripe integration options for your Compliance Hub application, which supports:
- **Subscription tiers**: LAUNCH, GROW, SCALE, THRIVE, ENTERPRISE, ENTERPRISE_PLUS
- **Fee structures**: SUBSCRIPTION_ONLY, SUBSCRIPTION_PLUS_ADDONS, ADDONS_ONLY
- **A la carte services**: Various compliance services that can be added on

## Recommended Integration Options

### 1. **Stripe Billing (Subscriptions) - PRIMARY RECOMMENDATION** ⭐
**Best for**: Recurring subscription payments based on client tiers

**Why it's ideal:**
- Handles recurring billing automatically
- Supports subscription tiers and pricing plans
- Automatic invoice generation and payment collection
- Built-in dunning management (failed payment retries)
- Webhook support for subscription lifecycle events

**Implementation approach:**
- Create Stripe Products for each tier (LAUNCH, GROW, SCALE, etc.)
- Create Stripe Prices for monthly/annual billing
- Link Stripe Customer IDs to your `clients` table
- Store Stripe Subscription IDs for tracking

**Key features:**
- Automatic renewals
- Proration for upgrades/downgrades
- Trial periods
- Usage-based billing (if needed for add-ons)

---

### 2. **Stripe Checkout - RECOMMENDED** ⭐
**Best for**: Initial subscription setup and one-time payments

**Why it's ideal:**
- Pre-built, hosted payment page (PCI compliant)
- Supports subscriptions and one-time payments
- Mobile-optimized
- Handles payment methods securely
- Supports coupons and discounts

**Use cases:**
- New client onboarding (subscription signup)
- One-time a la carte service payments
- Subscription upgrades/downgrades
- Payment method updates

**Implementation:**
- Create Checkout Sessions via API
- Redirect customers to Stripe-hosted page
- Handle success/cancel callbacks

---

### 3. **Stripe Customer Portal - RECOMMENDED** ⭐
**Best for**: Self-service subscription management

**Why it's ideal:**
- Pre-built portal for customers
- Allows customers to:
  - Update payment methods
  - View invoices
  - Cancel subscriptions
  - Update billing information
- Reduces support burden
- Branded with your logo

**Implementation:**
- Generate portal session URLs
- Link from your client dashboard
- Configure allowed actions

---

### 4. **Stripe Invoicing - OPTIONAL**
**Best for**: Manual invoicing of a la carte services

**Why it might be useful:**
- For custom pricing scenarios
- When you need manual control over invoice creation
- For add-on services that aren't subscription-based
- Better for B2B with longer payment terms

**Use cases:**
- A la carte service invoicing
- Custom engagement pricing
- Quarterly/annual invoicing

---

### 5. **Stripe Payment Links - SIMPLE ALTERNATIVE**
**Best for**: Quick, simple payment collection without code

**Why it might be useful:**
- Fastest to set up (no code required)
- Good for one-off payments
- Shareable links via email/SMS

**Limitations:**
- Less flexible than Checkout
- No custom branding options
- Limited integration capabilities

---

## Recommended Architecture

### Database Schema Additions

```sql
-- Add Stripe-related fields to clients table
ALTER TABLE clients
ADD COLUMN stripe_customer_id TEXT UNIQUE,
ADD COLUMN stripe_subscription_id TEXT,
ADD COLUMN subscription_status TEXT, -- active, canceled, past_due, etc.
ADD COLUMN subscription_current_period_end TIMESTAMPTZ,
ADD COLUMN billing_email TEXT;

-- Create invoices table for tracking
CREATE TABLE stripe_invoices (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  stripe_invoice_id TEXT UNIQUE NOT NULL,
  amount_paid INTEGER NOT NULL, -- in cents
  currency TEXT NOT NULL DEFAULT 'usd',
  status TEXT NOT NULL, -- paid, open, void, etc.
  invoice_pdf_url TEXT,
  hosted_invoice_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  paid_at TIMESTAMPTZ
);

-- Create payments table for a la carte services
CREATE TABLE stripe_payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  stripe_payment_intent_id TEXT UNIQUE,
  amount INTEGER NOT NULL, -- in cents
  currency TEXT NOT NULL DEFAULT 'usd',
  status TEXT NOT NULL, -- succeeded, pending, failed
  service_key TEXT, -- Reference to AlaCarteServiceKey
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);
```

### Prisma Schema Updates

```prisma
model clients {
  // ... existing fields
  stripe_customer_id        String?  @unique
  stripe_subscription_id    String?
  subscription_status       String?
  subscription_current_period_end DateTime? @db.Timestamptz(6)
  billing_email             String?
  
  stripe_invoices           stripe_invoices[]
  stripe_payments           stripe_payments[]
}

model stripe_invoices {
  id                  String   @id @default(dbgenerated("uuid_generate_v4()")) @db.Uuid
  client_id           String   @db.Uuid
  stripe_invoice_id   String   @unique
  amount_paid         Int      // in cents
  currency            String   @default("usd")
  status              String
  invoice_pdf_url     String?
  hosted_invoice_url  String?
  created_at          DateTime? @default(now()) @db.Timestamptz(6)
  paid_at             DateTime? @db.Timestamptz(6)
  
  clients             clients  @relation(fields: [client_id], references: [id], onDelete: Cascade)
  
  @@index([client_id])
  @@index([stripe_invoice_id])
}

model stripe_payments {
  id                      String   @id @default(dbgenerated("uuid_generate_v4()")) @db.Uuid
  client_id               String   @db.Uuid
  stripe_payment_intent_id String? @unique
  amount                  Int      // in cents
  currency                String   @default("usd")
  status                  String
  service_key             String?
  description             String?
  created_at              DateTime? @default(now()) @db.Timestamptz(6)
  completed_at            DateTime? @db.Timestamptz(6)
  
  clients                 clients  @relation(fields: [client_id], references: [id], onDelete: Cascade)
  
  @@index([client_id])
  @@index([stripe_payment_intent_id])
}
```

## Implementation Steps

### Phase 1: Setup & Configuration
1. **Install Stripe SDK**
   ```bash
   npm install stripe @stripe/stripe-js
   ```

2. **Environment Variables**
   ```env
   STRIPE_SECRET_KEY=sk_test_...
   NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
   STRIPE_WEBHOOK_SECRET=whsec_...
   ```

3. **Create Stripe Products & Prices**
   - Set up products for each tier in Stripe Dashboard
   - Create monthly and annual prices
   - Note the Price IDs for use in code

### Phase 2: Core Integration
1. **Create Stripe Customer on Client Creation**
   - When a new client is created, create a Stripe Customer
   - Store `stripe_customer_id` in database

2. **Subscription Checkout Flow**
   - Create Checkout Session with subscription
   - Redirect to Stripe Checkout
   - Handle success/cancel callbacks
   - Store subscription ID

3. **Webhook Handler**
   - Handle subscription lifecycle events:
     - `customer.subscription.created`
     - `customer.subscription.updated`
     - `customer.subscription.deleted`
     - `invoice.paid`
     - `invoice.payment_failed`
   - Update database accordingly

### Phase 3: Customer Portal
1. **Generate Portal Session**
   - Create API endpoint to generate portal session
   - Link from client dashboard

### Phase 4: A La Carte Services
1. **One-time Payment Checkout**
   - Create Checkout Session for one-time payment
   - Link service to payment
   - Track in `stripe_payments` table

## Code Structure Recommendations

```
web-app/
├── lib/
│   ├── stripe/
│   │   ├── client.ts          # Stripe client initialization
│   │   ├── customers.ts       # Customer CRUD operations
│   │   ├── subscriptions.ts  # Subscription management
│   │   ├── checkout.ts       # Checkout session creation
│   │   ├── portal.ts         # Customer portal
│   │   └── webhooks.ts       # Webhook handlers
│   └── prisma.ts
├── app/
│   ├── api/
│   │   ├── stripe/
│   │   │   ├── webhook/
│   │   │   │   └── route.ts  # Webhook endpoint
│   │   │   ├── checkout/
│   │   │   │   └── route.ts  # Create checkout session
│   │   │   ├── portal/
│   │   │   │   └── route.ts  # Create portal session
│   │   │   └── subscriptions/
│   │   │       └── route.ts  # Subscription management
│   └── clients/
│       └── [id]/
│           └── billing/
│               └── page.tsx   # Billing dashboard
└── components/
    └── billing/
        ├── SubscriptionCard.tsx
        ├── PaymentMethodCard.tsx
        └── InvoiceList.tsx
```

## Pricing Strategy Recommendations

### Subscription Tiers
Map your client tiers to Stripe Products:
- **LAUNCH**: Basic tier pricing
- **GROW**: Mid-tier pricing
- **SCALE**: Higher tier pricing
- **THRIVE**: Premium tier pricing
- **ENTERPRISE**: Custom pricing (may need invoicing)
- **ENTERPRISE_PLUS**: Custom pricing (may need invoicing)

### A La Carte Services
Options:
1. **One-time payments** via Checkout
2. **Invoice items** added to subscription
3. **Usage-based billing** (if services are metered)

## Security Considerations

1. **Webhook Security**
   - Always verify webhook signatures
   - Use `STRIPE_WEBHOOK_SECRET` to verify events

2. **API Key Management**
   - Never expose secret keys to frontend
   - Use environment variables
   - Rotate keys regularly

3. **PCI Compliance**
   - Use Stripe Checkout (handles PCI)
   - Never store card details
   - Use Stripe.js for any custom forms

## Testing

1. **Use Stripe Test Mode**
   - Test cards: https://stripe.com/docs/testing
   - Test webhooks with Stripe CLI

2. **Test Scenarios**
   - Subscription creation
   - Subscription upgrades/downgrades
   - Payment failures
   - Subscription cancellations
   - A la carte service payments

## Cost Considerations

- **Stripe Fees**: 2.9% + $0.30 per transaction (US)
- **No monthly fees** for standard Stripe account
- **Stripe Billing**: Free for standard features
- **Customer Portal**: Free

## Next Steps

1. ✅ Review this guide
2. ⬜ Set up Stripe account and get API keys
3. ⬜ Install Stripe SDK
4. ⬜ Create database migrations for Stripe fields
5. ⬜ Implement customer creation
6. ⬜ Implement checkout flow
7. ⬜ Set up webhook handler
8. ⬜ Implement customer portal
9. ⬜ Add billing UI to client dashboard
10. ⬜ Test end-to-end flow

## Resources

- [Stripe Billing Documentation](https://stripe.com/docs/billing)
- [Stripe Checkout Documentation](https://stripe.com/docs/payments/checkout)
- [Stripe Customer Portal](https://stripe.com/docs/billing/subscriptions/integrating-customer-portal)
- [Stripe Webhooks Guide](https://stripe.com/docs/webhooks)
- [Stripe Testing Guide](https://stripe.com/docs/testing)





