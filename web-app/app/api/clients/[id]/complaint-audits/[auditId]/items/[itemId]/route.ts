export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/complaint-audits/[auditId]/items/[itemId]
 * Returns a specific complaint item
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; auditId: string; itemId: string }> }
) {
  try {
    const { id: clientId, auditId, itemId } = await params

    const item = await serverApi.get(
      `/clients/${clientId}/complaint-audits/${auditId}/items/${itemId}`
    )

    if (!item) {
      return NextResponse.json(
        { error: 'Complaint item not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ item })
  } catch (error: any) {
    console.error('Error fetching complaint item:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch complaint item' },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/clients/[id]/complaint-audits/[auditId]/items/[itemId]
 * Updates a complaint item
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; auditId: string; itemId: string }> }
) {
  try {
    const { id: clientId, auditId, itemId } = await params
    const body = await request.json()

    const updateData: any = {}
    if (body.complaintLogId !== undefined) updateData.complaint_log_id = body.complaintLogId
    if (body.complaintId !== undefined) updateData.complaint_id = body.complaintId
    if (body.receivedDate !== undefined) updateData.received_date = body.receivedDate || null
    if (body.source !== undefined) updateData.source = body.source
    if (body.channel !== undefined) updateData.channel = body.channel
    if (body.consumerName !== undefined) updateData.consumer_name = body.consumerName
    if (body.loanId !== undefined) updateData.loan_id = body.loanId
    if (body.loanNumber !== undefined) updateData.loan_number = body.loanNumber
    if (body.state !== undefined) updateData.state = body.state
    if (body.productType !== undefined) updateData.product_type = body.productType
    if (body.issueCategory !== undefined) updateData.issue_category = body.issueCategory
    if (body.issueSubcategory !== undefined) updateData.issue_subcategory = body.issueSubcategory
    if (body.complaintSummary !== undefined) updateData.complaint_summary = body.complaintSummary
    if (body.investigationSummary !== undefined) updateData.investigation_summary = body.investigationSummary
    if (body.rootCauseCategory !== undefined) updateData.root_cause_category = body.rootCauseCategory
    if (body.rootCauseNotes !== undefined) updateData.root_cause_notes = body.rootCauseNotes
    if (body.resolutionSummary !== undefined) updateData.resolution_summary = body.resolutionSummary
    if (body.resolutionDate !== undefined) updateData.resolution_date = body.resolutionDate || null
    if (body.timeToResolveDays !== undefined) updateData.time_to_resolve_days = body.timeToResolveDays
    if (body.withinPolicyTimeline !== undefined) updateData.within_policy_timeline = body.withinPolicyTimeline
    if (body.status !== undefined) updateData.status = body.status
    if (body.escalationLevel !== undefined) updateData.escalation_level = body.escalationLevel
    if (body.severity !== undefined) updateData.severity = body.severity
    if (body.udaapFlag !== undefined) updateData.udaap_flag = body.udaapFlag
    if (body.fairLendingFlag !== undefined) updateData.fair_lending_flag = body.fairLendingFlag
    if (body.documentationComplete !== undefined) updateData.documentation_complete = body.documentationComplete
    if (body.vendorInvolved !== undefined) updateData.vendor_involved = body.vendorInvolved
    if (body.vendorName !== undefined) updateData.vendor_name = body.vendorName
    if (body.loId !== undefined) updateData.lo_id = body.loId
    if (body.loName !== undefined) updateData.lo_name = body.loName
    if (body.branchName !== undefined) updateData.branch_name = body.branchName
    if (body.notes !== undefined) updateData.notes = body.notes

    const item = await serverApi.patch(
      `/clients/${clientId}/complaint-audits/${auditId}/items/${itemId}`,
      updateData
    )

    return NextResponse.json({ item })
  } catch (error: any) {
    console.error('Error updating complaint item:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update complaint item' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/clients/[id]/complaint-audits/[auditId]/items/[itemId]
 * Deletes a complaint item
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; auditId: string; itemId: string }> }
) {
  try {
    const { id: clientId, auditId, itemId } = await params

    await serverApi.delete(
      `/clients/${clientId}/complaint-audits/${auditId}/items/${itemId}`
    )

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error deleting complaint item:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to delete complaint item' },
      { status: 500 }
    )
  }
}
