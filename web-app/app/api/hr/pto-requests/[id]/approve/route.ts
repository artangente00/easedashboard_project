export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * POST /api/hr/pto-requests/[id]/approve - Approve PTO request
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {

  try {
    const { id } = await params
    const updated = await serverApi.post(`/pto-requests/${id}/approve`, {})

    return NextResponse.json(updated)
  } catch (error: any) {
    console.error('Error approving PTO request:', error)
    return NextResponse.json(
      { error: 'Failed to approve PTO request', details: error.message },
      { status: 500 }
    )
  }
}
