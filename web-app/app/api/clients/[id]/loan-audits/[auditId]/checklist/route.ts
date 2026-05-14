export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/loan-audits/[auditId]/checklist
 * Returns all checklist items for a loan audit
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; auditId: string }> }
) {
  try {
    const { id: clientId, auditId } = await params

    const data = await serverApi.get(
      `/clients/${clientId}/loan-audits/${auditId}/checklist`
    )

    return NextResponse.json({ checklistItems: data.checklistItems ?? data.checklist_items ?? data })
  } catch (error: any) {
    console.error('Error fetching checklist items:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch checklist items' },
      { status: error.status || 500 }
    )
  }
}

/**
 * PUT /api/clients/[id]/loan-audits/[auditId]/checklist
 * Updates checklist items (bulk update)
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; auditId: string }> }
) {
  try {
  
    const { id: clientId, auditId } = await params
    const body = await request.json()

    console.log(`[Checklist API] Updating checklist for audit ${auditId} in client ${clientId}`)

    const { items } = body // Array of { id, status, documentVerification, timingCompliance, notes }

    if (!Array.isArray(items)) {
      return NextResponse.json(
        { error: 'Items must be an array' },
        { status: 400 }
      )
    }

    const data = await serverApi.put(
      `/clients/${clientId}/loan-audits/${auditId}/checklist`,
      { items }
    )

    return NextResponse.json({ checklistItems: data.checklistItems ?? data.checklist_items ?? data })
  } catch (error: any) {
    console.error('[Checklist API] Error updating checklist items:', error)
    console.error('[Checklist API] Error details:', {
      message: error.message,
      status: error.status,
    })
    return NextResponse.json(
      {
        error: error.message || 'Failed to update checklist items',
        details: process.env.NODE_ENV === 'development' ? {
          status: error.status,
        } : undefined,
      },
      { status: error.status || 500 }
    )
  }
}

/**
 * POST /api/clients/[id]/loan-audits/[auditId]/checklist
 * Creates a new checklist item
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; auditId: string }> }
) {
  try {
    const { id: clientId, auditId } = await params
    const body = await request.json()

    const {
      checkpointId,
      category,
      status,
      documentVerification,
      timingCompliance,
      notes,
    } = body

    if (!checkpointId || !category) {
      return NextResponse.json(
        { error: 'Checkpoint ID and category are required' },
        { status: 400 }
      )
    }

    const data = await serverApi.post(
      `/clients/${clientId}/loan-audits/${auditId}/checklist`,
      {
        checkpoint_id: checkpointId,
        category,
        status: status || 'WAITING',
        document_verification: documentVerification || null,
        timing_compliance: timingCompliance || null,
        notes: notes || null,
      }
    )

    return NextResponse.json({ checklistItem: data.checklistItem ?? data.checklist_item ?? data }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating checklist item:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create checklist item' },
      { status: error.status || 500 }
    )
  }
}
