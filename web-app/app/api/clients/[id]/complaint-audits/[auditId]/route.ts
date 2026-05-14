export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/complaint-audits/[auditId]
 * Returns a specific Complaint Audit with all related data
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; auditId: string }> }
) {
  try {
    const { id: clientId, auditId } = await params

    const audit = await serverApi.get(`/clients/${clientId}/complaint-audits/${auditId}`)

    if (!audit) {
      return NextResponse.json(
        { error: 'Complaint Audit not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ audit })
  } catch (error: any) {
    console.error('Error fetching Complaint Audit:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch Complaint Audit' },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/clients/[id]/complaint-audits/[auditId]
 * Updates a Complaint Audit
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; auditId: string }> }
) {
  try {
    const { id: clientId, auditId } = await params
    const body = await request.json()

    // Build update data
    const updateData: any = {}
    if (body.name !== undefined) updateData.name = body.name
    if (body.periodStart !== undefined) updateData.period_start = body.periodStart || null
    if (body.periodEnd !== undefined) updateData.period_end = body.periodEnd || null
    if (body.periodLabel !== undefined) updateData.period_label = body.periodLabel
    if (body.scopeSummary !== undefined) updateData.scope_summary = body.scopeSummary
    if (body.objective !== undefined) updateData.objective = body.objective
    if (body.status !== undefined) updateData.status = body.status
    if (body.riskRating !== undefined) updateData.risk_rating = body.riskRating
    if (body.riskScore !== undefined) updateData.risk_score = body.riskScore
    if (body.trendSummary !== undefined) updateData.trend_summary = body.trendSummary
    if (body.hotspotSummary !== undefined) updateData.hotspot_summary = body.hotspotSummary
    if (body.metricsNotes !== undefined) updateData.metrics_notes = body.metricsNotes
    if (body.summaryConclusion !== undefined) updateData.summary_conclusion = body.summaryConclusion
    if (body.keyRecommendations !== undefined) updateData.key_recommendations = body.keyRecommendations
    if (body.internalNotes !== undefined) updateData.internal_notes = body.internalNotes
    if (body.clientSummaryNotes !== undefined) updateData.client_summary_notes = body.clientSummaryNotes
    if (body.leadAuditorId !== undefined) updateData.lead_auditor_id = body.leadAuditorId

    // Handle finalization
    if (body.finalize === true) {
      updateData.finalize = true
    }

    const audit = await serverApi.patch(`/clients/${clientId}/complaint-audits/${auditId}`, updateData)

    return NextResponse.json({ audit })
  } catch (error: any) {
    console.error('Error updating Complaint Audit:', error)
    // Forward validation errors from the backend
    if (error.status === 400) {
      return NextResponse.json(
        { error: error.body?.error || 'Cannot update audit', errors: error.body?.errors },
        { status: 400 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Failed to update Complaint Audit' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/clients/[id]/complaint-audits/[auditId]
 * Deletes a Complaint Audit (only if in DRAFT status)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; auditId: string }> }
) {
  try {
    const { id: clientId, auditId } = await params

    await serverApi.delete(`/clients/${clientId}/complaint-audits/${auditId}`)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error deleting Complaint Audit:', error)
    if (error.status === 400) {
      return NextResponse.json(
        { error: error.body?.error || 'Can only delete audits in DRAFT status' },
        { status: 400 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Failed to delete Complaint Audit' },
      { status: 500 }
    )
  }
}
