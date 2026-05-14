export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/suspicious-activity/[reportId]/logs
 * Get all activity logs for a suspicious activity report
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; reportId: string }> }
) {
  try {
    const { id: clientId, reportId } = await params

    const result = await serverApi.get(`/clients/${clientId}/suspicious-activity/${reportId}/logs`)

    // Normalize response
    const logs = result.logs || (Array.isArray(result) ? result : [])

    return NextResponse.json({ logs })
  } catch (error: any) {
    console.error('Error fetching logs:', error)

    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Report not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(
      { error: error.message || 'Failed to fetch logs' },
      { status: error.status || 500 }
    )
  }
}

/**
 * POST /api/clients/[id]/suspicious-activity/[reportId]/logs
 * Add a note/log entry to a suspicious activity report
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; reportId: string }> }
) {
  try {
    const { id: clientId, reportId } = await params
    const body = await request.json()

    // Validate userId is a valid UUID
    const isValidUUID = body.userId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.userId)
    if (!isValidUUID) {
      return NextResponse.json(
        { error: 'Valid user ID is required' },
        { status: 400 }
      )
    }

    // Create log entry via FastAPI
    const result = await serverApi.post(`/clients/${clientId}/suspicious-activity/${reportId}/logs`, {
      user_id: body.userId,
      action_type: 'NOTE_ADDED',
      details: body.note || body.details || '',
    })

    const log = result.log || result

    return NextResponse.json({ log }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating log entry:', error)

    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Report not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(
      { error: error.message || 'Failed to create log entry' },
      { status: error.status || 500 }
    )
  }
}
