export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/audit-hound/runs/[runId]/notes
 * Get all notes for a specific run
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; runId: string }> }
) {
  try {
    const { id: clientId, runId } = await params

    const data = await serverApi.get(`/clients/${clientId}/audit-hound/runs/${runId}/notes`)

    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error fetching run notes:', error)
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Run not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Failed to fetch run notes' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/clients/[id]/audit-hound/runs/[runId]/notes
 * Create a new note for a run
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; runId: string }> }
) {
  try {
    const { id: clientId, runId } = await params
    const body = await request.json()

    const { body: noteBody, authorId } = body

    if (!noteBody || !authorId) {
      return NextResponse.json(
        { error: 'Missing required fields: body, authorId' },
        { status: 400 }
      )
    }

    // Validate UUID format
    const isValidUUID = (str: string): boolean => {
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
      return uuidRegex.test(str)
    }

    if (!isValidUUID(authorId)) {
      return NextResponse.json(
        { error: 'Invalid authorId format' },
        { status: 400 }
      )
    }

    const data = await serverApi.post(`/clients/${clientId}/audit-hound/runs/${runId}/notes`, body)

    return NextResponse.json(data, { status: 201 })
  } catch (error: any) {
    console.error('Error creating run note:', error)
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Run not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Failed to create run note' },
      { status: 500 }
    )
  }
}
