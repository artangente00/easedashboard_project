# Backend App Directory

See `backend/CLAUDE.md` for full backend conventions.

This directory contains the FastAPI application code:
- `api/v1/endpoints/` — All API endpoint modules
- `models/` — SQLAlchemy models (one file per domain)
- `services/` — Business logic services
- `core/` — Database, config, security, tenant middleware
