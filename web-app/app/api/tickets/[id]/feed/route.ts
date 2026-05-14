export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireAuth } from '@/lib/api-auth'

// Map backend message_kind + direction → feed item type the UI knows about.
function deriveFeedType(msg: any): string {
  const kind = (msg.message_kind || 'email').toLowerCase()
  if (kind === 'call_log') return 'CALL_LOG'
  if (kind === 'note') return 'INTERNAL_NOTE'
  if (kind === 'system') return 'SYSTEM'
  return 'MESSAGE_ADDED'
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult

    const messages = await serverApi.get<any>(`/tickets/${id}/messages`)
    const list: any[] = Array.isArray(messages) ? messages : (messages?.items ?? [])

    const feedItems = list.map((msg: any) => ({
      id: msg.id,
      ticket_id: msg.ticket_id,
      type: deriveFeedType(msg),
      actor_id: msg.sent_by_user_id || null,
      content: msg.body_text?.substring(0, 200) || '',
      metadata: {
        direction: (msg.direction || 'outbound').toUpperCase(),
        from_email: msg.from_email,
        to_email: msg.to_email,
        body_text: msg.body_text,
        body_html: msg.body_html,
        source: 'EMAIL',
        is_client_visible: true,
        message_kind: msg.message_kind || 'email',
        ...(msg.metadata || {}),
      },
      created_at: msg.created_at,
    }))

    return NextResponse.json(feedItems)
  } catch (error: any) {
    console.error(`[GET /api/tickets/${id}/feed] Error:`, error.message)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch feed' },
      { status: 500 }
    )
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult

    const body = await request.json()
    const { type, content, metadata } = body

    if (!type || !content) {
      return NextResponse.json(
        { error: 'type and content are required' },
        { status: 400 }
      )
    }

    // Map UI feed-type → backend message_kind.
    const kindByType: Record<string, string> = {
      CALL_LOG: 'call_log',
      INTERNAL_NOTE: 'note',
      SYSTEM: 'system',
    }
    const message_kind = kindByType[type] || 'email'

    const message = await serverApi.post<any>(`/tickets/${id}/messages`, {
      body_text: content,
      direction: 'outbound',
      message_kind,
      metadata: metadata || {},
    })

    return NextResponse.json({
      id: message.id,
      ticket_id: id,
      type,
      content,
      metadata: {
        ...(metadata || {}),
        message_kind,
      },
      created_at: message.created_at,
    }, { status: 201 })
  } catch (error: any) {
    console.error(`[POST /api/tickets/${id}/feed] Error:`, error.message)
    return NextResponse.json(
      { error: error.message || 'Failed to create feed item' },
      { status: 500 }
    )
  }
}
