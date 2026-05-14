# EASE Dashboard — Frontend (Next.js)

## Stack
- Next.js 14.2 (App Router), React 18.3, TypeScript 5.3
- Tailwind CSS 3.4 with EASE brand tokens
- Radix UI primitives, Tremor charts, Lucide icons
- AWS Cognito auth via Amplify
- TanStack React Query for server state
- Import alias: `@/*` maps to project root

## API Layer
- ALL data flows through FastAPI — never query DB directly
- `lib/api-client.ts` has `serverApi` (server-side) and `clientApi` (browser-side)
- API proxy routes in `app/api/` forward to FastAPI at `/api/v1`
- serverApi methods: `.get()`, `.post()`, `.patch()`, `.put()`, `.delete()`

## Key Directories
- `app/` — Pages (App Router) + API proxy routes
- `app/api/` — Next.js API routes that proxy to FastAPI
- `components/` — Reusable React components
- `lib/` — Utilities, API client, type definitions
- `context/` — AuthContext, ClientContext, ThemeContext, SettingsContext
- `hooks/` — Custom React hooks (useSWR wrappers, etc.)

## Conventions
- `'use client'` directive on all interactive components
- Server components for layout/data-fetching pages
- API routes: `export const dynamic = 'force-dynamic'`
- Types in `lib/types/` — one file per domain
- Component files: PascalCase (`ClientCard.tsx`)
- Utility files: kebab-case (`api-client.ts`)

## Commands
```
npm run dev          # Dev server :3000
npm run build        # Production build
npm run lint         # ESLint check
npm run clean        # Clear .next cache
```

## Common Patterns
```typescript
// API proxy route pattern
import { serverApi } from '@/lib/api-client'
export async function GET(request: NextRequest) {
  const data = await serverApi.get<Type[]>('/endpoint', params)
  return NextResponse.json(data)
}

// Client-side data fetching
const { data } = useQuery({ queryKey: ['key'], queryFn: () => clientApi.get('/endpoint') })
```
