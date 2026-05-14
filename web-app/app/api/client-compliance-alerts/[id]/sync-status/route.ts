export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * POST /api/client-compliance-alerts/[id]/sync-status
 * Sync alert status based on recipient delivery status
 * If all recipients are SENT, mark alert as SENT
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const result = await serverApi.post(`/client-compliance-alerts/${id}/sync-status`)

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error syncing alert status:', error)
    return NextResponse.json(
      {
        error: 'Failed to sync status',
        details: error.message
      },
      { status: 500 }
    )
  }
}



