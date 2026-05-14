import type { NextRequest } from 'next/server'

export type UserActivityActionType = 'LOGIN' | 'LOGOUT' | 'ACTION'

type CreateUserActivityLogParams = {
  cognitoSub: string
  actionType: UserActivityActionType
  action: string
  description: string
  ipAddress?: string | null
  userAgent?: string | null
  metadata?: unknown
}

/**
 * Create a user activity log entry.
 * TODO: wire to FastAPI /activity-logs endpoint once available
 * For now: no-op to prevent Prisma null crash
 */
export async function createUserActivityLog(
  _request: NextRequest | null,
  _params: CreateUserActivityLogParams
): Promise<void> {
  // Intentional no-op — Prisma removed, FastAPI endpoint not yet wired
}
