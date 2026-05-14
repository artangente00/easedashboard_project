---
paths:
  - "web-app/**/elite-registered-agent/**"
  - "backend/**/elite_ra*"
  - "backend/**/ra_services*"
  - "backend/**/billing_items*"
  - "backend/**/filing*"
  - "backend/**/dba*"
---

# Elite Registered Agent Module

- RA services: `registered_agent_services` table, soft-delete with `deleted_at`
- Billing items: `billing_items` table, status flow: READY_FOR_BILLING → INVOICE_CREATED → INVOICE_SENT → PAYMENT_PENDING → PAID_CLOSED
- Auto-create billing item when RA service status is PENDING
- Billing date calculation: `lib/elite-registered-agent/ra-billing-service.ts`
- Fee lookup: state_rules table has per-jurisdiction fees
- Internal billing ledger (billing_items) + Stripe for payment collection
