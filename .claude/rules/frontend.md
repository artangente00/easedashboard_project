---
paths:
  - "web-app/**/*.ts"
  - "web-app/**/*.tsx"
---

# Frontend Rules

- Never use Prisma directly — all data goes through serverApi → FastAPI
- API proxy routes: import serverApi from `@/lib/api-client`, NOT direct DB access
- Use `export const dynamic = 'force-dynamic'` on all API routes
- Error handling: catch ApiError, check error.status for 404/400/500
- Dates: ISO 8601 strings to/from API, convert with `new Date()` only for display
- Types: define in `lib/types/` per domain, import with `import type {}`
