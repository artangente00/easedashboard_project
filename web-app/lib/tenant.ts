/**
 * Canonical Tenant ID Resolution (Item 7)
 *
 * Resolves which client_ids a user can access and returns them as a
 * comma-separated string suitable for the x-client-ids header,
 * which FastAPI reads into app.current_tenant_ids for RLS.
 *
 * Rules:
 *   - EASE team (isEaseTeam=true): empty string — RLS grants full access via is_ease_team flag
 *   - Client users: their single clientId from JWT claims
 *
 * Cached in sessionStorage with 5-min TTL to avoid re-computing on every request.
 */

import type { AuthUser } from '@/lib/api-auth'

const CACHE_KEY_PREFIX = 'ease_tenant_ids:'
const CACHE_TTL_MS = 5 * 60 * 1000  // 5 minutes

interface TenantCache {
  ids: string
  expires: number
}

/**
 * Get the comma-separated client IDs for a user.
 * Empty string = EASE team (full access via RLS is_ease_team flag).
 */
export function getClientIdsForUser(user: AuthUser): string {
  // EASE team: RLS handles access via is_ease_team flag, no tenant scoping needed
  if (user.isEaseTeam) return ''

  // Client user: scoped to their single client
  return user.clientId ?? ''
}

/**
 * Get tenant IDs with sessionStorage caching (client-side only).
 * Returns '' on server side or cache miss for non-team users.
 */
export function getCachedClientIds(user: AuthUser): string {
  if (user.isEaseTeam) return ''

  if (typeof sessionStorage === 'undefined') {
    return getClientIdsForUser(user)
  }

  const cacheKey = `${CACHE_KEY_PREFIX}${user.userId}`
  try {
    const cached = sessionStorage.getItem(cacheKey)
    if (cached) {
      const parsed: TenantCache = JSON.parse(cached)
      if (Date.now() < parsed.expires) {
        return parsed.ids
      }
      sessionStorage.removeItem(cacheKey)
    }
  } catch {
    // sessionStorage unavailable or parse error
  }

  const ids = getClientIdsForUser(user)
  try {
    const entry: TenantCache = { ids, expires: Date.now() + CACHE_TTL_MS }
    sessionStorage.setItem(cacheKey, JSON.stringify(entry))
  } catch {
    // Ignore storage write failures
  }

  return ids
}

/**
 * Build the x-client-ids header value for a fetch request to FastAPI.
 * Use this in API calls that need client-scoped RLS.
 *
 * @example
 *   const headers = buildTenantHeaders(user)
 *   fetch('/api/v1/licenses', { headers })
 */
export function buildTenantHeaders(user: AuthUser): Record<string, string> {
  const ids = getCachedClientIds(user)
  if (!ids) return {}
  return { 'x-client-ids': ids }
}

/**
 * Invalidate the tenant ID cache for a user (e.g., after client switch).
 */
export function invalidateTenantCache(userId: string): void {
  if (typeof sessionStorage === 'undefined') return
  try {
    sessionStorage.removeItem(`${CACHE_KEY_PREFIX}${userId}`)
  } catch {
    // Ignore
  }
}
