export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireAuth } from '@/lib/api-auth'

/**
 * GET /api/tickets/[id]/related - List related records
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult

    const records = await serverApi.get<any>(`/tickets/${id}/related-records`)
    // Backend returns {items, total, page, ...} but the frontend treats
    // the response as an array and calls .reduce on it; unwrap items.
    const list = Array.isArray(records) ? records : (records?.items ?? [])
    return NextResponse.json(list)
  } catch (error: any) {
    console.error(`[GET /api/tickets/${id}/related] Error:`, error.message)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch related records' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/tickets/[id]/related - Link a related record
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult

    const body = await request.json()
    const { related_type, related_id, related_name, relationship_type } = body

    if (!related_type || !related_id) {
      return NextResponse.json(
        { error: 'related_type and related_id are required' },
        { status: 400 }
      )
    }

    const record = await serverApi.post<any>(`/tickets/${id}/related-records`, {
      related_type,
      related_id,
      related_name,
      relationship_type,
    })

    return NextResponse.json(record, { status: 201 })
  } catch (error: any) {
    console.error(`[POST /api/tickets/${id}/related] Error:`, error.message)
    return NextResponse.json(
      { error: error.message || 'Failed to add related record' },
      { status: 500 }
    )
  }
}
