import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

// Force dynamic rendering since we use request.url
export const dynamic = 'force-dynamic'

/**
 * GET /api/projects/stats - Get KPI statistics for projects
 * Query params:
 *   - userId: current user ID (for filtering "my projects")
 *   - clientId: filter by client
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId') || undefined
    const clientId = searchParams.get('clientId') || undefined

    // Build query params for FastAPI
    const params: Record<string, string> = {}
    if (userId) params.userId = userId
    if (clientId) params.clientId = clientId

    const stats = await serverApi.get('/projects/stats', params)

    return NextResponse.json(stats)
  } catch (error: any) {
    console.error('Error fetching project stats:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch stats' },
      { status: 500 }
    )
  }
}
