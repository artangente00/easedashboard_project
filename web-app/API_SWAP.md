# Frontend API Swap: Supabase → FastAPI

## Current State
- Uses @supabase/supabase-js for data access
- Direct Supabase queries: supabase.from('table').select()...
- Some API routes in app/api/ that call Supabase server-side
- lib/supabase.ts creates the client

## Target
- All data goes through FastAPI REST API at /api/v1/*
- Use fetch() or a custom apiClient utility
- JWT token from Cognito in Authorization header

## What to Do

### 1. Create lib/api-client.ts
```typescript
const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'https://easecompliance.ai/api/v1';

export async function apiClient<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const session = await getSession(); // from cognito
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${session?.idToken}`,
      ...options.headers,
    },
  });
  if (!response.ok) throw new ApiError(response);
  return response.json();
}
```

### 2. Create React Query hooks for each entity
```typescript
// lib/hooks/use-clients.ts
export function useClients(params?: ClientListParams) {
  return useQuery({
    queryKey: ['clients', params],
    queryFn: () => apiClient<PaginatedResponse<Client>>('/clients', { params }),
  });
}
```

### 3. Replace all Supabase calls
- supabase.from('clients').select() → apiClient('/clients')
- supabase.from('clients').insert() → apiClient('/clients', { method: 'POST', body })
- supabase.from('clients').update() → apiClient(`/clients/${id}`, { method: 'PATCH', body })
- etc.

### 4. Update or remove app/api/ routes
- Most can be deleted since FastAPI handles the backend
- Keep any that do server-side rendering or proxy specific needs

### 5. Remove Supabase
```bash
npm uninstall @supabase/supabase-js
```
Delete lib/supabase.ts

## Files that reference Supabase (must update ALL):
Search for: @supabase/supabase-js, createClient, supabase.from, supabase.auth, supabase.storage
