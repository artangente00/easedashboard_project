export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/audit-hound/dashboard
 * Get dashboard statistics and summary data
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params

    // TODO: Replace with appropriate FastAPI endpoint for audit-hound dashboard
    // The backend should handle all the data aggregation and metric calculation
    const data = await serverApi.get(`/clients/${clientId}/audit-hound/dashboard`)

    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error fetching dashboard data:', error)
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Client not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Failed to fetch dashboard data' },
      { status: 500 }
    )
  }
}
