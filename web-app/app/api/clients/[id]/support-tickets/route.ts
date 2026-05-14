export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { jsonError } from '@/lib/api-error'

/**
 * GET /api/clients/[id]/support-tickets
 * Backend route is /clients/{id}/tickets — this proxy aliases the UI name
 * ("support-tickets") to the backend resource ("tickets").
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const { search } = new URL(request.url)
    const data = await serverApi.get<any>(
      `/clients/${clientId}/tickets${search}`
    )
    const tickets = data?.items ?? (Array.isArray(data) ? data : [])
    return NextResponse.json({ tickets, total: data?.total ?? tickets.length })
  } catch (e: any) {
    return jsonError(e, 'Failed to fetch support tickets')
  }
}

/**
 * POST /api/clients/[id]/support-tickets — create a new ticket.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const body = await request.json()
    const data = await serverApi.post<any>(
      `/clients/${clientId}/tickets`,
      body
    )
    return NextResponse.json(data, { status: 201 })
  } catch (e: any) {
    return jsonError(e, 'Failed to create support ticket')
  }
}
