export const dynamic = 'force-dynamic'
/** @deprecated PROXY ROUTE — delete once callers use lib/api-direct.ts directly */
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/activities - Get all activities for a client
 * Aggregates activities from multiple sources via FastAPI backend
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const { searchParams } = new URL(request.url)
    const typeFilter = searchParams.get('type')
    const userFilter = searchParams.get('user')
    const dateRange = searchParams.get('dateRange') || 'Last 30 Days'

    // TODO: Replace with appropriate FastAPI endpoint for client activities
    // The backend should aggregate activities from all sources
    const queryParams: Record<string, string> = {}
    if (typeFilter) queryParams.type = typeFilter
    if (userFilter) queryParams.user = userFilter
    if (dateRange) queryParams.dateRange = dateRange

    const data = await serverApi.get(`/clients/${clientId}/activities`, queryParams)

    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error fetching client activities:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch activities' },
      { status: 500 }
    )
  }
}
