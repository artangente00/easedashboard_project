export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

function normalizeMeeting(m: any): any {
  if (!m || typeof m !== 'object') return m
  return {
    id: m.id,
    clientId: m.client_id,
    title: m.title ?? null,
    meetingDate: m.meeting_date,
    durationMinutes: m.duration_minutes ?? null,
    category: m.category,
    notes: m.notes ?? null,
    source: m.source ?? 'manual',
    attendees: m.attendees ?? [],
    summaryOverview: m.summary_overview ?? null,
    summaryActionItems: m.summary_action_items ?? [],
    summaryBullets: m.summary_bullets ?? null,
    firefliesMeetingId: m.fireflies_meeting_id ?? null,
    firefliesMeetingUrl: m.fireflies_meeting_url ?? null,
    participantsMatched: m.participants_matched ?? [],
    createdAt: m.created_at,
  }
}

/**
 * GET /api/clients/[id]/compliance-huddle/meetings
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const { searchParams } = new URL(request.url)

    const queryParams: Record<string, string> = {}
    const source = searchParams.get('source')
    const search = searchParams.get('search')
    const page = searchParams.get('page')
    const perPage = searchParams.get('per_page')

    if (source) queryParams.source = source
    if (search) queryParams.search = search
    if (page) queryParams.page = page
    if (perPage) queryParams.per_page = perPage

    const result = await serverApi.get(
      `/clients/${clientId}/compliance-huddle/meetings`,
      queryParams
    )

    // result may be { items: [], total: N, ... } or raw array
    if (result && typeof result === 'object' && 'items' in result) {
      return NextResponse.json({
        items: (result as any).items.map(normalizeMeeting),
        total: (result as any).total,
        page: (result as any).page,
        per_page: (result as any).per_page,
      })
    }
    // Fallback: raw array
    return NextResponse.json(Array.isArray(result) ? result.map(normalizeMeeting) : result)
  } catch (error: any) {
    console.error('Error fetching Compliance Huddle meetings:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch meetings' },
      { status: error.status || 500 }
    )
  }
}

/**
 * POST /api/clients/[id]/compliance-huddle/meetings
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const body = await request.json()

    if (!body.meetingDate && !body.meeting_date) {
      return NextResponse.json(
        { error: 'meetingDate and category are required' },
        { status: 400 }
      )
    }

    // Normalise camelCase → snake_case for FastAPI
    const payload = {
      meeting_date: body.meetingDate ?? body.meeting_date,
      category: body.category,
      title: body.title ?? null,
      notes: body.notes ?? null,
      attendees: body.attendees ?? [],
      source: body.source ?? 'manual',
    }

    const result = await serverApi.post(
      `/clients/${clientId}/compliance-huddle/meetings`,
      payload
    )
    return NextResponse.json(normalizeMeeting(result), { status: 201 })
  } catch (error: any) {
    console.error('Error creating Compliance Huddle meeting:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create meeting' },
      { status: error.status || 500 }
    )
  }
}
