export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireAuth } from '@/lib/api-auth'

// Map backend message_kind + direction → feed item type surfaced to the UI.
function deriveType(msg: any): string {
  const kind = (msg.message_kind || 'email').toLowerCase()
  if (kind === 'call_log') return 'call_log'
  if (kind === 'note') return 'internal_note'
  if (kind === 'system') return 'system'
  const direction = (msg.direction || 'outbound').toLowerCase()
  return direction === 'inbound' ? 'email_in' : 'email_out'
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

    const feedItems = list.map((msg: any) => {
      const type = deriveType(msg)
      const kind_metadata = msg.metadata || {}

      return {
        id: msg.id,
        ticket_id: msg.ticket_id || id,
        type,
        created_at: msg.created_at,
        actor_id: msg.sent_by_user_id || null,
        actor_name: null,
        actor_email: msg.from_email || null,
        content: msg.body_text || '',
        content_html: msg.body_html || null,
        metadata: {
          from_email: msg.from_email,
          to_emails: msg.to_email ? [msg.to_email] : [],
          subject: kind_metadata.subject ?? null,
          has_attachments: false,
          attachment_count: 0,
          message_kind: msg.message_kind || 'email',
          ...kind_metadata,
        },
        source_type: 'message',
        source_id: msg.id,
      }
    })

    const { searchParams } = new URL(request.url)
    const typeFilter = searchParams.get('type')
    let filtered = feedItems
    if (typeFilter) {
      const types = typeFilter.split(',')
      filtered = feedItems.filter((item: any) => types.includes(item.type))
    }

    return NextResponse.json(filtered)
  } catch (error: any) {
    console.error(`[GET /api/tickets/${id}/activity] Error:`, error.message)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch activity' },
      { status: 500 }
    )
  }
}
