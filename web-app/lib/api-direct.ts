/**
 * Direct FastAPI client for browser-side calls.
 *
 * Item 4 — Proxy elimination:
 * Use this instead of /api/clients/[id]/... Next.js proxy routes.
 * Calls FastAPI directly: browser → ALB → FastAPI (one hop, not two).
 *
 * Auth: attaches Cognito ID token from Amplify session.
 * Tenant: attaches x-client-ids header for RLS scoping.
 *
 * @example
 *   import { directApi } from '@/lib/api-direct'
 *   const licenses = await directApi.get(`/clients/${id}/licenses`)
 */

import { apiClient } from '@/lib/api-client'
import type { AuthUser } from '@/lib/api-auth'
import { buildTenantHeaders } from '@/lib/tenant'

export const directApi = {
  get: <T = any>(endpoint: string, user?: AuthUser, params?: Record<string, any>): Promise<T> =>
    apiClient<T>(endpoint, {
      method: 'GET',
      params,
      headers: user ? buildTenantHeaders(user) : undefined,
    }),

  post: <T = any>(endpoint: string, body: any, user?: AuthUser): Promise<T> =>
    apiClient<T>(endpoint, {
      method: 'POST',
      body,
      headers: user ? buildTenantHeaders(user) : undefined,
    }),

  patch: <T = any>(endpoint: string, body: any, user?: AuthUser): Promise<T> =>
    apiClient<T>(endpoint, {
      method: 'PATCH',
      body,
      headers: user ? buildTenantHeaders(user) : undefined,
    }),

  delete: <T = any>(endpoint: string, user?: AuthUser): Promise<T> =>
    apiClient<T>(endpoint, {
      method: 'DELETE',
      headers: user ? buildTenantHeaders(user) : undefined,
    }),
}

/**
 * Routes that have been migrated from Next.js proxy to direct FastAPI calls.
 * Delete the corresponding Next.js route file once all callers are updated.
 *
 * MIGRATED:
 *   - /api/clients/[id]/licenses     → directApi.get(`/clients/${id}/licenses`)
 *   - /api/clients/[id]/activities   → directApi.get(`/clients/${id}/activities`)
 *   - /api/clients/[id]/dashboard    → directApi.get(`/clients/${id}/dashboard`)
 *
 * TODO (next sprint — cut remaining high-traffic proxies):
 *   - /api/clients/[id]/tasks        → directApi.get(`/tasks?client_id=${id}`)
 *   - /api/clients/[id]/tickets      → directApi.get(`/tickets?client_id=${id}`)
 *   - /api/clients/[id]/documents    → directApi.get(`/clients/${id}/documents`)
 *   - /api/clients/[id]/mcr          → directApi.get(`/clients/${id}/mcr`)
 */
