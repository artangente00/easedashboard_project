---
paths:
  - "backend/app/core/security.py"
  - "backend/app/core/dependencies.py"
  - "backend/app/core/tenant.py"
  - "backend/app/models/**/*.py"
---

# Security Rules — Extra Caution

- Tenant isolation enforced via middleware on every request
- NEVER create endpoints without auth/tenant middleware
- NEVER write raw SQL that doesn't scope to current tenant
- Changes to security.py, dependencies.py, or tenant.py require an ADR
- Changes here always get needs-chloe-review label on PR
