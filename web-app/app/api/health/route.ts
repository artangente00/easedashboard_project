export const dynamic = 'force-dynamic'
import { NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * Health check endpoint
 * Public route - no authentication required
 * Checks FastAPI backend (which checks DB internally).
 *
 * Note: this app uses AWS Cognito, not Clerk. A prior version of this
 * route required Clerk env vars to be set, which made it permanently
 * 503 in prod after the Cognito migration. The Clerk check has been
 * removed; health is now determined solely by backend/DB reachability.
 */
export async function GET() {
  const checks: {
    database: boolean
    databaseError?: string
    fastapi: boolean
    timestamp: string
  } = {
    database: false,
    fastapi: false,
    timestamp: new Date().toISOString(),
  }

  // Check FastAPI backend connectivity (which checks DB internally)
  try {
    const apiBase = process.env.NEXT_PUBLIC_API_BASE || 'https://easecompliance.ai/api/v1'
    const response = await fetch(`${apiBase}/health`, { signal: AbortSignal.timeout(5000) })
    checks.fastapi = response.ok
    // If FastAPI is healthy, assume database is also healthy
    if (response.ok) {
      checks.database = true
    }
  } catch {
    checks.fastapi = false
  }

  // If FastAPI didn't confirm DB health, try a direct check
  if (!checks.database) {
    try {
      const healthData = await serverApi.get('/health')
      checks.database = healthData?.database === true
    } catch (error: any) {
      console.error('Database health check failed:', error)
      checks.database = false
      checks.databaseError = error?.message || String(error)
    }
  }

  return NextResponse.json(checks, {
    status: checks.database ? 200 : 503,
  })
}
