export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * POST /api/hr/time-entries/[id]/approve - Approve time entry
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json().catch(() => ({}))
    const updated = await serverApi.post(`/time-entries/${id}/approve`, body)
    return NextResponse.json(updated)
  } catch (error: any) {
    console.error('Error approving time entry:', error)
    return NextResponse.json(
      { error: 'Failed to approve time entry', details: error.message },
      { status: 500 }
    )
  }
}
