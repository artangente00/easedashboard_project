export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/loan-audit-cycles/[cycleId]
 * Returns a single loan audit cycle with all related data
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; cycleId: string }> }
) {
  try {
    const { id: clientId, cycleId } = await params

    const data = await serverApi.get(`/clients/${clientId}/loan-audit-cycles/${cycleId}`)
    const cycle = data.cycle ?? data

    if (!cycle) {
      return NextResponse.json(
        { error: 'Loan Audit Cycle not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ cycle })
  } catch (error: any) {
    console.error('Error fetching Loan Audit Cycle:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch Loan Audit Cycle' },
      { status: error.status || 500 }
    )
  }
}

/**
 * PUT /api/clients/[id]/loan-audit-cycles/[cycleId]
 * Updates a loan audit cycle
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; cycleId: string }> }
) {
  try {
    const { id: clientId, cycleId } = await params
    const body = await request.json()

    const {
      cyclePeriodStart,
      cyclePeriodEnd,
      cycleLabel,
      status,
      totalLoansAudited,
      reportGeneratedAt,
      reportSentToClientAt,
    } = body

    const updateData: Record<string, any> = {}
    if (cyclePeriodStart !== undefined) updateData.cycle_period_start = cyclePeriodStart
    if (cyclePeriodEnd !== undefined) updateData.cycle_period_end = cyclePeriodEnd
    if (cycleLabel !== undefined) updateData.cycle_label = cycleLabel
    if (status !== undefined) updateData.status = status
    if (totalLoansAudited !== undefined) updateData.total_loans_audited = totalLoansAudited
    if (reportGeneratedAt !== undefined) updateData.report_generated_at = reportGeneratedAt || null
    if (reportSentToClientAt !== undefined) updateData.report_sent_to_client_at = reportSentToClientAt || null

    const data = await serverApi.patch(`/clients/${clientId}/loan-audit-cycles/${cycleId}`, updateData)

    return NextResponse.json({ cycle: data.cycle ?? data })
  } catch (error: any) {
    console.error('Error updating Loan Audit Cycle:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update Loan Audit Cycle' },
      { status: error.status || 500 }
    )
  }
}

/**
 * DELETE /api/clients/[id]/loan-audit-cycles/[cycleId]
 * Deletes a loan audit cycle (cascades to audits)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; cycleId: string }> }
) {
  try {
    const { id: clientId, cycleId } = await params

    await serverApi.delete(`/clients/${clientId}/loan-audit-cycles/${cycleId}`)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error deleting Loan Audit Cycle:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to delete Loan Audit Cycle' },
      { status: error.status || 500 }
    )
  }
}
