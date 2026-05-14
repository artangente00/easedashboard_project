export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireAuth } from '@/lib/api-auth'

/**
 * POST /api/tickets/[id]/send-email - Send an email for a ticket via Mailgun
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: ticketId } = await params
  try {
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult

    const body = await request.json()
    const data = await serverApi.post<any>(`/tickets/${ticketId}/send-email`, body)
    return NextResponse.json(data)
  } catch (error: any) {
    console.error(`[POST /api/tickets/${ticketId}/send-email] Error:`, error.message)
    return NextResponse.json(
      { error: error.message || 'Failed to send email' },
      { status: 500 }
    )
  }
}
