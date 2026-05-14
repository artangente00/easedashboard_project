export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * POST /api/clients/[id]/loan-audit-cycles/[cycleId]/auto-select
 * Manually trigger automatic loan selection for a cycle
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; cycleId: string }> }
) {
  try {
  
    const { id: clientId, cycleId } = await params

    const data = await serverApi.post(
      `/clients/${clientId}/loan-audit-cycles/${cycleId}/auto-select`,
      {}
    )

    return NextResponse.json({
      success: true,
      auditsCreated: data.audits_created ?? data.auditsCreated ?? 0,
      message: data.message ?? `Successfully triggered auto-selection`,
    })
  } catch (error: any) {
    console.error('Error in auto-select:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to auto-select loans' },
      { status: error.status || 500 }
    )
  }
}
