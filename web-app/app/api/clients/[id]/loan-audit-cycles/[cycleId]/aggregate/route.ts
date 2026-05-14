export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/loan-audit-cycles/[cycleId]/aggregate
 * Returns aggregated quarterly QC metrics for a cycle
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; cycleId: string }> }
) {
  try {
    const { id: clientId, cycleId } = await params

    const data = await serverApi.get(
      `/clients/${clientId}/loan-audit-cycles/${cycleId}/aggregate`
    )

    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error aggregating cycle metrics:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to aggregate cycle metrics' },
      { status: error.status || 500 }
    )
  }
}
