export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/lo-comp-audits/[id]/comp-events
 * Returns all compensation events for an audit
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: auditId } = await params

    const events = await serverApi.get(`/lo-comp-audits/${auditId}/comp-events`)

    return NextResponse.json(events)
  } catch (error: any) {
    console.error('Error fetching comp events:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch comp events' },
      { status: error.status || 500 }
    )
  }
}

/**
 * POST /api/lo-comp-audits/[id]/comp-events
 * Creates a new compensation event
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: auditId } = await params
    const body = await request.json()

    const {
      loId,
      loName,
      eventDate,
      payrollReference,
      description,
      amount,
      eventType,
      varianceReason,
      varianceReasonNotes,
      variancePermissible,
    } = body

    if (!loName || !description || amount === undefined || !eventType) {
      return NextResponse.json(
        { error: 'LO name, description, amount, and event type are required' },
        { status: 400 }
      )
    }

    const event = await serverApi.post(`/lo-comp-audits/${auditId}/comp-events`, {
      loId,
      loName,
      eventDate,
      payrollReference,
      description,
      amount,
      eventType,
      varianceReason,
      varianceReasonNotes,
      variancePermissible,
    })

    return NextResponse.json(event, { status: 201 })
  } catch (error: any) {
    console.error('Error creating comp event:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create comp event' },
      { status: error.status || 500 }
    )
  }
}
