export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireAuth } from '@/lib/api-auth'

/**
 * GET /api/company-licensing/order/:orderId/activity
 * Get combined activity feed for a license order (order activities + linked ticket activities)
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
  
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult
    const { userId } = authResult
    const { orderId } = await params
    const { searchParams } = new URL(request.url)

    const queryParams: Record<string, string> = {}
    const type = searchParams.get('type')
    if (type) queryParams.type = type

    // Pass user context for access control
    queryParams.userId = userId
    queryParams.isEaseTeam = String(authResult.isEaseTeam)

    const activities = await serverApi.get(`/company-licensing/order/${orderId}/activity`, queryParams)

    return NextResponse.json(activities)
  } catch (error: any) {
    console.error('Error fetching combined activity feed:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch activity feed' },
      { status: 500 }
    )
  }
}
