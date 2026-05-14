export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * POST /api/fireflies/unmatched/[id]/assign
 * Assign an unmatched Fireflies meeting to a client.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    if (!body.client_id && !body.clientId) {
      return NextResponse.json(
        { error: 'client_id is required' },
        { status: 400 }
      )
    }

    const payload = { client_id: body.client_id ?? body.clientId }
    const result = await serverApi.post(`/fireflies/unmatched/${id}/assign`, payload)
    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error assigning unmatched meeting:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to assign meeting' },
      { status: error.status || 500 }
    )
  }
}
