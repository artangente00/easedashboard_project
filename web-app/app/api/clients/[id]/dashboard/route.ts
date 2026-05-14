export const dynamic = 'force-dynamic'
/** @deprecated PROXY ROUTE — delete once callers use lib/api-direct.ts directly */
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireAuth, requireClientAccess } from '@/lib/api-auth'

/**
 * GET /api/clients/[id]/dashboard
 * Aggregated dashboard endpoint that returns all dashboard data in a single response
 * This optimizes performance by reducing the number of API calls
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authResult = await requireClientAccess(request, (await params).id)
  
    const { id: clientId } = await params

    // TODO: Replace with appropriate FastAPI endpoint for aggregated dashboard data
    // The backend should handle all the data aggregation and metric calculation
    const data = await serverApi.get(`/clients/${clientId}/dashboard`)

    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error fetching dashboard data:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch dashboard data' },
      { status: 500 }
    )
  }
}
