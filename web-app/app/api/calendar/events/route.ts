export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/** GET /api/calendar/events — list calendar events with optional filters */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const params: Record<string, string> = {}
    for (const key of ['client_id', 'start_date', 'end_date', 'event_type', 'state']) {
      const val = searchParams.get(key)
      if (val) params[key] = val
    }
    const data = await serverApi.get<any>('/calendar/events', params)
    return NextResponse.json(data)
  } catch (error: any) {
    if (error.status === 404) return NextResponse.json({ items: [], total: 0 })
    console.error('Error fetching calendar events:', error)
    return NextResponse.json({ error: error.message || 'Failed to fetch calendar events' }, { status: 500 })
  }
}

/** POST /api/calendar/events — create a calendar event */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const data = await serverApi.post<any>('/calendar/events', body)
    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error creating calendar event:', error)
    return NextResponse.json({ error: error.message || 'Failed to create calendar event' }, { status: 500 })
  }
}
