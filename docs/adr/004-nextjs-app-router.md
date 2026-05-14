# ADR-004: Next.js App Router over Pages Router

## Status: Accepted
## Date: 2025 (original decision)

## Context
Building the frontend dashboard UI.

## Decision
Use Next.js 14 App Router with server components by default.

## Consequences
- Server components reduce client bundle size
- Client components only when state/effects needed ('use client' directive)
- API routes in app/api/ directory
- Layouts and loading states built-in
