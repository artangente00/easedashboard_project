---
paths:
  - "backend/**/*.py"
---

# Backend Rules

- Raw SQL pattern: `text()` + `result.mappings().all()` — return `[dict(r) for r in rows]`
- Auth on every endpoint: `current_user: CurrentUser = Depends(set_tenant_context_internal)`
- Soft deletes: always add `WHERE deleted_at IS NULL` to queries
- Register new routers in `backend/app/api/v1/router.py`
- Pydantic schemas: define inline in endpoint files with `class ThingCreate(BaseModel)`
- Dynamic SQL filters: build conditions list, join with `" AND ".join(conditions)`
- PATCH endpoints: use `body.model_dump(exclude_unset=True)` for partial updates
- Always `await db.commit()` after INSERT/UPDATE/DELETE
