# FILE_OWNERSHIP.md — Conflict Prevention

> Before starting a task, check that your ticket's files don't overlap with any IN PROGRESS ticket.
> If they do, STOP and pick a different task.

## Currently Active

| Ticket | Branch | Files Owned (exclusive) |
|--------|--------|------------------------|
| STAGING-001 | fix/STAGING-001-frontend-service-key | scripts/diff_ecs_frontend_env.py |
| CI-002 | feat/CI-002-pr-check-pytest-deps | .github/workflows/pr-check.yml |
| TEST-001 | feat/TEST-001-obligation-cascade-tests | backend/tests/test_obligation_cascade.py |
| REV-010 | feat/REV-010-relationship-owner-assignment | backend/app/api/v1/endpoints/admin_team.py, backend/migrations/versions/086_*.py |
| REV-008 | feat/REV-008-stripe-customer-matching | backend/app/api/v1/endpoints/stripe_customer_match.py |
| REV-011 | feat/REV-011-relationship-owner-dropdown | web-app/components/client/CompanyProfileTab.tsx, web-app/app/api/admin/team-members/, web-app/app/api/clients/[id]/relationship-owner/ |
| ERA-101 | feat/ERA-101-elite-ra-data-foundation | backend/migrations/versions/087-092_*.py, backend/app/models/elite_ra.py |
| ERA-102 | feat/ERA-102-sos-filings-api | backend/app/api/v1/endpoints/sos_filings.py, backend/tests/test_sos_filings.py |
| ERA-104 | feat/ERA-104-sos-filings-admin-overhaul | web-app/components/admin/SosFilingsTab.tsx, SosFilingsStateDetail.tsx, ElitePricingSettings.tsx |
| ERA-201 | feat/ERA-201-service-orders-api | backend/app/api/v1/endpoints/service_orders.py, backend/tests/test_service_orders.py |
| ERA-301 | feat/ERA-301-stripe-service-order-billing | backend/app/api/v1/endpoints/service_order_billing.py, backend/tests/test_service_order_billing.py, backend/app/services/elite_ra_stripe_service.py |
| ERA-401 | feat/ERA-301-stripe-service-order-billing | web-app/components/elite-registered-agent/FilingQueueTab.tsx, backend/migrations/versions/094_*.py |
| ERA-202 | feat/ERA-301-stripe-service-order-billing | web-app/components/elite-ra/NewServiceOrderWizard.tsx, web-app/app/api/service-orders/route.ts, web-app/app/api/sos-filings/lookup/route.ts |
| ERA-302 | feat/ERA-301-stripe-service-order-billing | web-app/components/elite-ra/EliteRABillingTab.tsx, web-app/app/api/service-orders/billing/ |
| ERA-304 | feat/ERA-304-billing-rules-engine | backend/app/services/billing_rules.py, backend/app/api/v1/endpoints/billing_rules.py, backend/tests/test_billing_rules.py |
| ERA-403 | feat/ERA-301-stripe-service-order-billing | backend/app/services/service_order_task_sync.py, backend/tests/test_service_order_task_sync.py, backend/migrations/versions/093_*.py |
| ERA-501 | feat/ERA-301-stripe-service-order-billing | backend/app/services/completion_handlers.py, backend/tests/test_completion_handlers.py |
| ERA-503 | feat/ERA-301-stripe-service-order-billing | backend/app/services/notification_service.py, backend/tests/test_notification_service.py, backend/migrations/versions/095_*.py |
| ERA-502 | feat/ERA-301-stripe-service-order-billing | web-app/components/CCCView.tsx (cross-client views), web-app/components/client/CCCRegisteredAgents.tsx (orders section), web-app/components/client/CCCDBAs.tsx (color-coding) |
| REV-016 | feat/rev-016-registered-agent | backend/tests/test_registered_agent_flag.py, web-app/app/api/clients/[id]/registered-agent/ |
| REV-017 | feat/rev-017-nmls-audit | backend/app/api/v1/endpoints/nmls_audit.py, backend/tests/test_nmls_audit.py |

## Shared Files (Coordinate Before Editing)

- `backend/app/models/__init__.py` (model registry)
- `backend/app/api/v1/router.py` (route registration)
- `web-app/lib/api-client.ts` (API client)
- `web-app/app/layout.tsx` (root layout)
- `backend/app/core/config.py` (env vars)
- `backend/app/core/dependencies.py` (FastAPI deps)

## Rules
1. Before starting: check this file for overlaps
2. When you start: add your ticket + files to "Currently Active"
3. When you finish: remove your row
4. Shared files: add a note if you'll modify one
