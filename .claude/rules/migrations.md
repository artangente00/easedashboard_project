---
paths:
  - "backend/migrations/**/*.py"
---

# Migration Rules

- NEVER modify a migration that has already run in production
- Create new migration with next sequential number
- Naming: {next_number}_{short_description}.py
- Run alembic check before committing
- Test with local Docker PostgreSQL
- Migrations auto-run on deploy via ECS task
