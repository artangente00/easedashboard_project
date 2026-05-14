export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { jsonError } from '@/lib/api-error'

/**
 * GET /api/clients/[id]/calendar
 * Backend exposes a global /calendar/events endpoint with a client_id filter —
 * this proxy forwards the request with client_id pinned to the URL path.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const inUrl = new URL(request.url)
    const q = new URLSearchParams(inUrl.searchParams)
    q.set('client_id', clientId)
    const data = await serverApi.get<any>(`/calendar/events?${q.toString()}`)
    const events = data?.items ?? (Array.isArray(data) ? data : [])
    return NextResponse.json({ events, total: data?.total ?? events.length })
  } catch (e: any) {
    return jsonError(e, 'Failed to fetch calendar events')
  }
}

/**
 * POST /api/clients/[id]/calendar — create a calendar event scoped to this client.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const body = await request.json()
    // Ensure client_id is set server-side, not trusted from body
    const payload = { ...body, client_id: clientId }
    const data = await serverApi.post<any>('/calendar/events', payload)
    return NextResponse.json(data, { status: 201 })
  } catch (e: any) {
    return jsonError(e, 'Failed to create calendar event')
  }
}
