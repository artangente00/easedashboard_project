# EASE Compliance Dashboard

## Project Overview
SaaS compliance management platform for mortgage industry at easecompliance.ai.
Monorepo with Next.js frontend, FastAPI backend, and AWS infrastructure.

## Architecture

### Frontend (`web-app/`)
- **Next.js 14.2** (App Router), React 18.3, TypeScript 5.3
- **Styling**: Tailwind CSS 3.4 with custom EASE brand tokens
- **UI**: Radix UI primitives, Tremor charts, Lucide icons
- **State**: React Context (Auth, Client, Theme, Settings) + TanStack React Query
- **Auth**: AWS Cognito via Amplify
- **Database**: Prisma (Supabase) for some server-side routes
- **Maps**: Mapbox GL + Leaflet
- **Import alias**: `@/*` maps to project root

### Backend (`backend/`)
- **FastAPI 0.115**, Python 3.12, async-first
- **Database**: PostgreSQL 17.6 via SQLAlchemy 2.0 (async) + Alembic migrations
- **Auth**: Cognito JWT validation, internal service keys for workers
- **Caching**: Redis via ElastiCache
- **Services**: Stripe, Mailgun, Resend, Anthropic (policy gen), Apify, TalentLMS, Fireflies
- **API prefix**: `/api/v1`

### Infrastructure (`infra/`)
- **AWS** (us-east-1, account 038329057502)
- ECS Fargate, ECR, RDS PostgreSQL, ElastiCache Redis, S3, SQS, Cognito, Route 53
- CI/CD via GitHub Actions → ECR → ECS on push to `main`

## Key Conventions
- **IDs**: UUID v4
- **Soft deletes**: `deleted_at` column, never hard delete
- **Multi-tenancy**: Tenant middleware scopes all queries
- **Timestamps**: ISO 8601 UTC
- **Pagination**: `page` + `per_page` query params
- **Frontend components**: Function components with `'use client'` directive
- **Backend pattern**: endpoint → service → model (separation of concerns)
- **Python naming**: snake_case functions/vars, PascalCase classes
- **TS naming**: camelCase functions/vars, PascalCase components/interfaces

## Dev Commands

### Frontend (from `web-app/`)
```
npm run dev          # Dev server on :3000
npm run build        # Production build
npm run lint         # ESLint
npm run clean        # Clear .next cache
```

### Backend (from `backend/`)
```
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
pytest tests/                    # Run tests (SQLite in-memory)
python run_migration.py          # Run Alembic migrations
```

### Docker
```
docker build -t ease-dashboard-api ./backend
docker build -t ease-dashboard-frontend ./web-app
```

## Key Directories
- `web-app/app/` — Next.js pages and 60+ API routes
- `web-app/components/` — 46+ React components
- `web-app/lib/` — 57+ utility modules (api-client.ts is the central API layer)
- `web-app/context/` — AuthContext, ClientContext, ThemeContext, SettingsContext
- `backend/app/api/v1/endpoints/` — 56+ FastAPI endpoint modules
- `backend/app/models/` — 25 model files (170+ tables)
- `backend/app/services/` — 22+ business logic services
- `backend/app/core/` — database.py, config.py, security.py, tenant.py
- `backend/migrations/` — Alembic migration files

## External Services
- **Auth**: AWS Cognito (us-east-1_Viy84suk7)
- **Payments**: Stripe
- **Email**: Mailgun + Resend
- **Storage**: S3 (ease-dashboard-documents-038329057502)
- **Meetings**: Fireflies.ai
- **Training**: TalentLMS
- **Scraping**: Apify
- **Webhooks**: Svix
- **AI**: Anthropic API (policy document generation)

## Design System
- Primary Blue: #035F9E
- Navy: #1B3A5C
- Accent Green: #A3CF58
- Font: Plus Jakarta Sans
- Full style guide in `/EASE-Style-Guide/` (in spec repo)

## GitHub
- Repo: EASE-Compliance-Advisors/EASE-Dashboard_V2 (private)
- CI: `.github/workflows/deploy.yml` (build + deploy on push to main)
- PR checks: `.github/workflows/pr-check.yml`

---

## Non-Negotiable Rules
1. No direct pushes to main — always feature branch + PR
2. No deleting files unless explicitly told by Chloe
3. No refactoring code you weren't asked to touch
4. No modifying deployed migrations — create new ones
5. Always maintain tenant isolation — every query scoped by tenant middleware
6. Always follow existing patterns — check similar code first
7. Always update docs — handoff doc + BACKLOG.md after every task
8. Commit messages: short, imperative ("Add Mailgun threading headers")
9. No code comments unless logic is genuinely non-obvious
10. Run tests after changes — `cd backend && pytest` / `cd web-app && npm run build`

## Before Starting ANY Task (Multi-Agent Workflow)
1. Read this file (CLAUDE.md)
2. Read BACKLOG.md — find your task or pick top unassigned
3. Read FILE_OWNERSHIP.md — check for conflicts with active tickets
4. Read relevant handoff doc in docs/handoffs/
5. Check docs/adr/ for decisions that affect your work
6. Update FILE_OWNERSHIP.md — add your ticket to "Currently Active"
7. Update BACKLOG.md — mark task IN PROGRESS [branch-name]
8. Create feature branch: feat/{ticket-id}-{short-description}
9. Do the work following existing patterns
10. Run tests + linting
11. Update handoff doc (what you did, what's next, gotchas)
12. Update BACKLOG.md (mark task DONE [PR #xxx])
13. Update FILE_OWNERSHIP.md (remove your row)
14. Create PR with structured description

## Error Recovery Protocol
- **Tests fail:** Fix your code, not the test. After 3 attempts, mark task BLOCKED in BACKLOG.md.
- **Migration fails:** NEVER modify it. Create a NEW migration that fixes the issue.
- **Depends on unmerged PR:** Pick a different task. Document dependency in BACKLOG.md.
- **Found a bug in existing code:** Add BUG-xxx to BACKLOG.md Priority 3, don't fix in current task.
- **Need decision from Chloe:** Document in handoff doc under "Decisions Needed", mark BLOCKED, move on.

## Environment
- Copy `.env.agent.template` to `.env.agent.local` (gitignored) for local testing
- Use Docker for local DB: `docker-compose up db`
- NEVER use production credentials in agent sessions
- NEVER commit .env.agent.local
