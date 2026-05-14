# EASE Dashboard — Backend (FastAPI)

## Stack
- FastAPI 0.115, Python 3.12, fully async
- PostgreSQL 17.6 via SQLAlchemy 2.0 (async) + Alembic migrations
- AWS Cognito JWT auth
- Redis caching via ElastiCache
- 170+ database tables, 25 model files

## Auth & Tenancy
- `CurrentUser = Depends(set_tenant_context_internal)` on every endpoint
- JWT validated against Cognito JWKS
- Tenant context set via PostgreSQL session variable for RLS

## Database Patterns
- Raw SQL with `text()` + `result.mappings()` (preferred for complex queries)
- SQLAlchemy ORM for simple CRUD
- All tables have: `id` (UUID PK), `created_at`, `updated_at`, `deleted_at`
- Soft deletes: always filter `deleted_at IS NULL`
- UUIDs everywhere — never integer IDs

## Key Directories
- `app/api/v1/endpoints/` — 56+ endpoint modules
- `app/models/` — 25 SQLAlchemy model files
- `app/services/` — 22+ business logic services
- `app/core/` — database.py, config.py, security.py, tenant.py
- `migrations/versions/` — Alembic migration files

## Endpoint Pattern
```python
router = APIRouter(prefix="/things", tags=["things"])

@router.get("")
async def list_things(
    db: AsyncSession = Depends(get_db),
    current_user: CurrentUser = Depends(set_tenant_context_internal),
):
    result = await db.execute(text("SELECT * FROM things WHERE deleted_at IS NULL"))
    return [dict(r) for r in result.mappings().all()]
```

## Commands
```
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
pytest tests/
python run_migration.py
alembic revision --autogenerate -m "description"
alembic upgrade head
```

## Rules
- Every endpoint needs auth: `Depends(set_tenant_context_internal)`
- Register new routers in `app/api/v1/router.py`
- Pydantic schemas inline in endpoint files (not separate schemas/ dir)
- Use `Optional[type] = None` for nullable fields
- Return `dict(row)` from raw SQL, not ORM objects
