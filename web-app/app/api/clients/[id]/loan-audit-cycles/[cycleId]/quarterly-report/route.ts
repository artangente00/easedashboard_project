export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/loan-audit-cycles/[cycleId]/quarterly-report
 * Returns quarterly report data with all loans and aggregated findings
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; cycleId: string }> }
) {
  try {
    const { id: clientId, cycleId } = await params

    const data = await serverApi.get(
      `/clients/${clientId}/loan-audit-cycles/${cycleId}/quarterly-report`
    )

    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error fetching quarterly report data:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch quarterly report data' },
      { status: error.status || 500 }
    )
  }
}
