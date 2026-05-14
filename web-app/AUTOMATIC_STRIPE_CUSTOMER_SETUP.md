# Automatic Stripe Customer Creation

## ✅ What's Been Set Up

When you create a new client in the app, a Stripe customer is **automatically created** and linked to that client. No manual steps required!

## How It Works

1. **You create a new client** (via the "Add Client" button or API)
2. **Client is saved to database**
3. **Stripe customer is automatically created** with:
   - Client name
   - Client email (if available)
   - Metadata linking to your client ID
4. **Client record is updated** with the Stripe customer ID
5. **Done!** The client is now ready for billing

## What Gets Created in Stripe

When a new client is created, Stripe automatically gets:
- **Customer Name**: The client's name
- **Email**: Client's email or primary contact email (if available)
- **Metadata**:
  - `client_id`: Your internal client UUID
  - `nmls_id`: Client's NMLS ID (if available)

## Example Flow

```
1. Admin clicks "Add Client"
2. Fills in: Name = "ABC Mortgage", Email = "contact@abcmortgage.com"
3. Clicks "Save"
4. ✅ Client created in database
5. ✅ Stripe customer created automatically (cus_ABC123...)
6. ✅ Client record updated with stripe_customer_id
7. ✅ Client appears in app with billing ready!
```

## Viewing the Stripe Customer

1. Go to the client's detail page
2. Click the **Billing** tab
3. You'll see the client is linked to Stripe
4. Click **"Manage Billing"** to open Stripe Customer Portal

## What If Stripe Creation Fails?

If Stripe customer creation fails (e.g., network issue, API error):
- ✅ **Client is still created** in your database
- ⚠️ **Warning is logged** but doesn't break the flow
- 🔧 **You can manually link** a Stripe customer later:
  1. Create customer in Stripe Dashboard
  2. Update client in database:
     ```sql
     UPDATE clients 
     SET stripe_customer_id = 'cus_...'
     WHERE id = 'client-uuid';
     ```

## For Existing Clients

If you have existing clients without Stripe customers, you can:

### Option 1: Create Manually (One at a time)
1. Go to Stripe Dashboard → Customers → Add customer
2. Copy the Customer ID
3. Update in database:
   ```sql
   UPDATE clients 
   SET stripe_customer_id = 'cus_...'
   WHERE id = 'client-uuid';
   ```

### Option 2: Bulk Create (Script)
I can create a script to bulk-create Stripe customers for all existing clients. Let me know if you'd like that!

## Testing

To test the automatic creation:

1. **Create a new test client** in your app
2. **Check Stripe Dashboard** → Customers
   - You should see the new customer
3. **Check the client's Billing tab**
   - Should show "No Active Subscription" (normal if no subscription yet)
   - "Manage Billing" button should work

## Next Steps

After a client has a Stripe customer:
- ✅ They can access the Billing tab
- ✅ They can use "Manage Billing" to view invoices
- ✅ You can create subscriptions for them
- ✅ They can update payment methods

## Code Location

- **Client Creation**: `app/api/clients/route.ts` (POST endpoint)
- **Stripe Customer Utility**: `lib/stripe/customers.ts`
- **Billing View**: `components/client/BillingView.tsx`

---

**That's it!** Every new client you create will automatically have a Stripe customer ready for billing. 🎉





