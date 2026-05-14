export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/projects/[id]/activities - Get all activities for a project
 * Query params:
 *   - type: filter by activity type
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const { searchParams } = new URL(request.url)
    const typeFilter = searchParams.get('type')

    const queryParams: Record<string, string> = {}
    if (typeFilter && typeFilter !== 'all') {
      queryParams.type = typeFilter
    }

    const activities = await serverApi.get(`/projects/${id}/activities`, queryParams)

    return NextResponse.json(activities)
  } catch (error: any) {
    console.error('Error fetching activities:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch activities' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/projects/[id]/activities - Create a new activity
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    // Validate required fields
    if (!body.type || !body.summary) {
      return NextResponse.json(
        { error: 'Activity type and summary are required' },
        { status: 400 }
      )
    }

    // Create activity via FastAPI (ActivityCreate expects snake_case).
    const activity = await serverApi.post(`/projects/${id}/activities`, {
      actor_id: body.actorId || null,
      actor_name: body.actorName || 'System',
      type: body.type,
      summary: body.summary,
      details: body.details || null,
      mentions: Array.isArray(body.mentions) ? body.mentions : [],
    })

    return NextResponse.json(activity, { status: 201 })
  } catch (error: any) {
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Project not found' },
        { status: 404 }
      )
    }
    console.error('Error creating activity:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create activity' },
      { status: 500 }
    )
  }
}
