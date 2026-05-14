export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * POST /api/hr/pto-requests/[id]/deny - Deny PTO request
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {

  try {
    const { id } = await params
    const body = await request.json()
    const { denial_reason } = body

    const updated = await serverApi.post(`/pto-requests/${id}/deny`, {
      denial_reason: denial_reason || null,
    })

    return NextResponse.json(updated)
  } catch (error: any) {
    console.error('Error denying PTO request:', error)
    return NextResponse.json(
      { error: 'Failed to deny PTO request', details: error.message },
      { status: 500 }
    )
  }
}
