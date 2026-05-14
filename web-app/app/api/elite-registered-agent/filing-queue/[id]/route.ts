export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { updateQueueItem } from '@/lib/elite-registered-agent/filing-queue-service'
import { serverApi } from '@/lib/api-client'
import type { UpdateFilingQueueItemInput } from '@/lib/types/elite-registered-agent'

// PATCH /api/elite-registered-agent/filing-queue/[id]
// Update a queue item
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body: UpdateFilingQueueItemInput = await request.json()

    const queueItem = await updateQueueItem(id, body)
    return NextResponse.json(queueItem)
  } catch (error: any) {
    console.error('Error updating filing queue item:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update filing queue item' },
      { status: 500 }
    )
  }
}

// GET /api/elite-registered-agent/filing-queue/[id]
// Get a specific queue item
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    // Get queue item via FastAPI
    const queueItem = await serverApi.get<any>(`/filing-queue/${id}`)

    if (!queueItem) {
      return NextResponse.json({ error: 'Queue item not found' }, { status: 404 })
    }

    return NextResponse.json(queueItem)
  } catch (error: any) {
    console.error('Error fetching filing queue item:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch filing queue item' },
      { status: 500 }
    )
  }
}
