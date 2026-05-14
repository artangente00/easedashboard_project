export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/tasks/stats - Get task statistics for the current user
 * Query params:
 *   - userId: current user ID
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')
    const clientId = searchParams.get('clientId')
    const allTasks = searchParams.get('allTasks') === 'true'

    // Build query params for FastAPI
    const apiParams: Record<string, any> = {}
    if (userId) apiParams.userId = userId
    if (clientId) apiParams.clientId = clientId
    if (allTasks) apiParams.allTasks = 'true'

    // TODO: Replace with appropriate FastAPI endpoint for task stats
    const stats = await serverApi.get('/tasks/stats', apiParams)

    return NextResponse.json(stats)
  } catch (error: any) {
    console.error('Error fetching task stats:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch task stats' },
      { status: 500 }
    )
  }
}
