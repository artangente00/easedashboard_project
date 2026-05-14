export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { jsonError } from '@/lib/api-error'

/**
 * GET /api/notifications - Get notifications for the current user
 * Query params:
 *   - read: filter by read status (true/false)
 *   - limit: limit number of results (default: 50)
 */
export async function GET(request: NextRequest) {
  try {
  
    const { searchParams } = new URL(request.url)
    const readParam = searchParams.get('read')
    const limit = searchParams.get('limit') || '50'

    // Build query params for FastAPI
    const params: Record<string, string> = { limit }
    if (readParam !== null) {
      params.read = readParam
    }

    const data = await serverApi.get<any>('/notifications', params)
    // FastAPI returns paginated {items, total, unread} — frontend expects array
    const notifications = Array.isArray(data) ? data : (data?.items ?? [])
    return NextResponse.json(notifications)
  } catch (error: any) {
    // If endpoint doesn't exist yet, return empty array (legacy soft-fail).
    if (error.status === 404) {
      return NextResponse.json([])
    }
    // Use jsonError so the actual backend `detail` (Pydantic / SQL / handler
    // message) reaches the browser instead of the generic ApiError wrapper.
    // The May-4 dedup SQL bug (#234) sat in prod for 7 days because the only
    // visible response was "API Error: 500 Internal Server Error" — the real
    // cause (Postgres syntax error) was buried server-side. With jsonError,
    // a future bug of this shape surfaces immediately in the network panel.
    return jsonError(error, 'Failed to fetch notifications')
  }
}

/**
 * PATCH /api/notifications - Mark notifications as read
 * Body: { notificationIds: string[] } or { all: true }
 */
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json()
    const { notificationIds, all } = body

    if (!all && !(Array.isArray(notificationIds) && notificationIds.length > 0)) {
      return NextResponse.json(
        { error: 'Invalid request. Provide notificationIds array or all: true' },
        { status: 400 }
      )
    }

    if (all) {
      await serverApi.put('/notifications/read-all', {})
    } else {
      await Promise.all(
        notificationIds.map((id: string) => serverApi.post(`/notifications/${id}/read`, {}))
      )
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    return jsonError(error, 'Failed to update notifications')
  }
}
