export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import {
  getQueueItems,
  createQueueItem,
  updateQueueItem,
  processReadyQueueItems,
  scanAndCreateQueueItems,
} from '@/lib/elite-registered-agent/filing-queue-service'
import type {
  CreateFilingQueueItemInput,
  UpdateFilingQueueItemInput,
  FilingQueueStatus,
} from '@/lib/types/elite-registered-agent'

// GET /api/elite-registered-agent/filing-queue
// Get queue items with optional filters
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status') as FilingQueueStatus | null
    const jurisdiction = searchParams.get('jurisdiction')
    const raServiceId = searchParams.get('ra_service_id')
    const dueDateFrom = searchParams.get('due_date_from')
    const dueDateTo = searchParams.get('due_date_to')
    const autoProcess = searchParams.get('auto_process') === 'true'
    const scan = searchParams.get('scan') === 'true'
    const daysInAdvance = searchParams.get('days_in_advance')

    // Auto-process ready queue items if requested
    if (autoProcess) {
      const processedCount = await processReadyQueueItems()
      return NextResponse.json({
        message: `Processed ${processedCount} queue items`,
        processedCount,
      })
    }

    // Scan and create new queue items if requested
    if (scan) {
      const days = daysInAdvance ? parseInt(daysInAdvance, 10) : 90
      const createdItems = await scanAndCreateQueueItems(days)
      return NextResponse.json({
        message: `Created ${createdItems.length} queue items`,
        createdCount: createdItems.length,
        items: createdItems,
      })
    }

    // Get queue items with filters
    const filters: any = {}
    if (status) filters.status = status
    if (jurisdiction) filters.jurisdiction = jurisdiction
    if (raServiceId) filters.raServiceId = raServiceId
    if (dueDateFrom) filters.dueDateFrom = new Date(dueDateFrom)
    if (dueDateTo) filters.dueDateTo = new Date(dueDateTo)

    const queueItems = await getQueueItems(filters)
    return NextResponse.json(queueItems)
  } catch (error: any) {
    console.error('Error fetching filing queue items:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch filing queue items' },
      { status: 500 }
    )
  }
}

// POST /api/elite-registered-agent/filing-queue
// Create a new queue item manually
export async function POST(request: NextRequest) {
  try {
    const body: CreateFilingQueueItemInput = await request.json()

    // Validate required fields
    if (
      !body.ra_service_id ||
      !body.filing_type ||
      !body.jurisdiction ||
      !body.entity_name ||
      !body.entity_type ||
      !body.due_date ||
      !body.earliest_filing_date
    ) {
      return NextResponse.json(
        {
          error:
            'ra_service_id, filing_type, jurisdiction, entity_name, entity_type, due_date, and earliest_filing_date are required',
        },
        { status: 400 }
      )
    }

    const queueItem = await createQueueItem({
      ...body,
      due_date: new Date(body.due_date),
      earliest_filing_date: new Date(body.earliest_filing_date),
    })

    return NextResponse.json(queueItem)
  } catch (error: any) {
    console.error('Error creating filing queue item:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create filing queue item' },
      { status: 500 }
    )
  }
}



