export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/audit-hound/entities/[entityId]/notes
 * Get all notes for an entity
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; entityId: string }> }
) {
  try {
    const { id: clientId, entityId } = await params

    const data = await serverApi.get(`/clients/${clientId}/audit-hound/entities/${entityId}/notes`)

    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error fetching entity notes:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch notes' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/clients/[id]/audit-hound/entities/[entityId]/notes
 * Create a new note for an entity
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; entityId: string }> }
) {
  try {
    const { id: clientId, entityId } = await params
    const body = await request.json()

    const { body: noteBody, authorId } = body

    if (!noteBody || !authorId) {
      return NextResponse.json(
        { error: 'Missing required fields: body, authorId' },
        { status: 400 }
      )
    }

    const data = await serverApi.post(`/clients/${clientId}/audit-hound/entities/${entityId}/notes`, body)

    return NextResponse.json(data, { status: 201 })
  } catch (error: any) {
    console.error('Error creating entity note:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create note' },
      { status: 500 }
    )
  }
}
