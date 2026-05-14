# ADR-001: Tenant middleware for multi-tenancy isolation

## Status: Accepted
## Date: 2025 (original decision)

## Context
Need tenant isolation in a multi-tenant SaaS platform.

## Decision
Use tenant middleware that scopes all queries by tenant context. Soft deletes via deleted_at column — never hard delete.

## Consequences
- Security: impossible to accidentally leak cross-tenant data
- Every endpoint must use auth/tenant middleware
- All queries scoped automatically
- Cannot bypass even for "internal" endpoints
