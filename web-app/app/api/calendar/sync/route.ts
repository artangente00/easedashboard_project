export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/** POST /api/calendar/sync — trigger calendar event sync from compliance data */
export async function POST(request: NextRequest) {
  try {
    const data = await serverApi.post<any>('/calendar/events/sync', {})
    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error syncing calendar events:', error)
    return NextResponse.json({ error: error.message || 'Failed to sync' }, { status: 500 })
  }
}
