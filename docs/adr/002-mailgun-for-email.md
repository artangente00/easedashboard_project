# ADR-002: Mailgun for email (inbound + outbound)

## Status: Accepted
## Date: 2026-03

## Context
Resend handles outbound ticket emails but doesn't support inbound. Mailgun already handles inbound with 10 inbox routing.

## Decision
Switch all ticket outbound to Mailgun to unify email infrastructure. Keep Resend only for transactional emails (password reset, alerts) until those can be migrated too.

## Consequences
- Single provider for ticket email (simpler ops)
- Threading headers work end-to-end (Message-ID, In-Reply-To, References)
- Inbox-specific from addresses (licensing@, support@, etc.)
