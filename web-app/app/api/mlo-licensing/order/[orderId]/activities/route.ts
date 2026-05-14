export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

// GET /api/mlo-licensing/order/:orderId/activities
// Returns ordered activity feed for the timeline UI
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
    const resolvedParams = await params
    const orderId = resolvedParams.orderId

    const result = await serverApi.get(`/mlo-licensing/orders/${orderId}/activities`)

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error fetching activities:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch activities' },
      { status: error.status || 500 }
    )
  }
}
