export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireAuth } from '@/lib/api-auth'

/** Normalize backend ticket data for frontend consumption */
function normalizeTicket(data: any) {
  if (!data) return data
  // Map title -> subject
  if (data.title && !data.subject) data.subject = data.title
  // Uppercase status/priority for frontend enums
  if (data.status) data.status = data.status.toUpperCase()
  if (data.priority) data.priority = data.priority.toUpperCase()
  return data
}

/**
 * GET /api/tickets/[id] - Get ticket detail
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult

    const data = await serverApi.get<any>(`/tickets/${id}`)
    return NextResponse.json(normalizeTicket(data))
  } catch (error: any) {
    console.error(`[GET /api/tickets/${id}] Error:`, error.message)
    if (error.message?.includes('404')) {
      return NextResponse.json({ error: 'Ticket not found' }, { status: 404 })
    }
    return NextResponse.json(
      { error: error.message || 'Failed to fetch ticket' },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/tickets/[id] - Update ticket
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult

    const body = await request.json()
    const data = await serverApi.patch<any>(`/tickets/${id}`, body)
    return NextResponse.json(normalizeTicket(data))
  } catch (error: any) {
    console.error(`[PATCH /api/tickets/${id}] Error:`, error.message)
    return NextResponse.json(
      { error: error.message || 'Failed to update ticket' },
      { status: 500 }
    )
  }
}
