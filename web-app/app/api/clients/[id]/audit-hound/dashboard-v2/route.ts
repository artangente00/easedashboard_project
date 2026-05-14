export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/audit-hound/dashboard-v2
 * Get v2 dashboard data with coverage metrics and top at-risk entities
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params

    // TODO: Replace with appropriate FastAPI endpoint for audit-hound dashboard v2
    // The backend should handle coverage calculations and risk scoring
    const data = await serverApi.get(`/clients/${clientId}/audit-hound/dashboard-v2`)

    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error fetching dashboard v2:', error)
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
