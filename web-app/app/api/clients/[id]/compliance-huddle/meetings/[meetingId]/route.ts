export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

function normalizeMeeting(m: any): any {
  if (!m || typeof m !== 'object') return m
  return {
    id: m.id, clientId: m.client_id, title: m.title ?? null,
    meetingDate: m.meeting_date, durationMinutes: m.duration_minutes ?? null,
    category: m.category, notes: m.notes ?? null, source: m.source ?? 'manual',
    attendees: m.attendees ?? [], summaryOverview: m.summary_overview ?? null,
    summaryActionItems: m.summary_action_items ?? [], summaryBullets: m.summary_bullets ?? null,
    firefliesMeetingId: m.fireflies_meeting_id ?? null, firefliesMeetingUrl: m.fireflies_meeting_url ?? null,
    participantsMatched: m.participants_matched ?? [], createdAt: m.created_at,
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; meetingId: string }> }
) {
  try {
    const { id: clientId, meetingId } = await params
    const result = await serverApi.get(`/clients/${clientId}/compliance-huddle/meetings/${meetingId}`)
    return NextResponse.json(normalizeMeeting(result))
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Not found' }, { status: error.status || 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; meetingId: string }> }
) {
  try {
    const { id: clientId, meetingId } = await params
    const result = await serverApi.delete(`/clients/${clientId}/compliance-huddle/meetings/${meetingId}`)
    return NextResponse.json(result)
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete' }, { status: error.status || 500 })
  }
}
