export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireAuth } from '@/lib/api-auth'

/** Normalize message direction to uppercase for frontend */
function normalizeMessage(msg: any) {
  if (!msg) return msg
  if (msg.direction) msg.direction = msg.direction.toUpperCase()
  // Map sent_by_user_id -> author_user_id for frontend compatibility
  if (msg.sent_by_user_id && !msg.author_user_id) {
    msg.author_user_id = msg.sent_by_user_id
  }
  // Default source and visibility
  if (!msg.source) msg.source = 'EMAIL'
  if (msg.is_client_visible === undefined) {
    msg.is_client_visible = msg.direction !== 'INTERNAL'
  }
  return msg
}

/**
 * GET /api/tickets/[id]/messages - List messages for a ticket
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult

    const messages = await serverApi.get<any[]>(`/tickets/${id}/messages`)
    return NextResponse.json((messages || []).map(normalizeMessage))
  } catch (error: any) {
    console.error(`[GET /api/tickets/${id}/messages] Error:`, error.message)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch messages' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/tickets/[id]/messages - Add a message to a ticket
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
    const message = await serverApi.post<any>(`/tickets/${id}/messages`, body)
    return NextResponse.json(normalizeMessage(message), { status: 201 })
  } catch (error: any) {
    console.error(`[POST /api/tickets/${id}/messages] Error:`, error.message)
    return NextResponse.json(
      { error: error.message || 'Failed to add message' },
      { status: 500 }
    )
  }
}
