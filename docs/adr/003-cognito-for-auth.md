# ADR-003: AWS Cognito for authentication

## Status: Accepted
## Date: 2025 (original decision)

## Context
Need JWT-based auth for a multi-tenant SaaS with role-based access.

## Decision
AWS Cognito hosted UI → JWT in httpOnly cookies → backend middleware validates and extracts tenant_id.

## Consequences
- Managed auth (no password storage)
- JWT contains tenant claims
- Frontend uses Cognito via Amplify for login/signup
- Backend validates JWT on every request
