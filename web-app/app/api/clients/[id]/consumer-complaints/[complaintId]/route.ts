export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/consumer-complaints/[complaintId]
 * Get a single consumer complaint with all details
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; complaintId: string }> }
) {
  try {
    const { id: clientId, complaintId } = await params

    const complaint = await serverApi.get(
      `/clients/${clientId}/consumer-complaints/${complaintId}`
    )

    if (!complaint) {
      return NextResponse.json(
        { error: 'Complaint not found' },
        { status: 404 }
      )
    }

    // Calculate days open
    const now = new Date()
    const dateReceived = new Date(complaint.date_received)
    const diffTime = now.getTime() - dateReceived.getTime()
    const daysOpen = Math.floor(diffTime / (1000 * 60 * 60 * 24))

    // Calculate resolution deadline status
    let daysToDeadline: string = ''
    let deadlineStatus: 'normal' | 'warning' | 'overdue' | 'resolved' = 'normal'

    if (complaint.date_resolved) {
      daysToDeadline = 'Resolved'
      deadlineStatus = 'resolved'
    } else if (complaint.resolution_deadline) {
      const deadline = new Date(complaint.resolution_deadline)
      const diffTime = deadline.getTime() - now.getTime()
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

      if (diffDays < 0) {
        daysToDeadline = `Overdue by ${Math.abs(diffDays)} day${Math.abs(diffDays) !== 1 ? 's' : ''}`
        deadlineStatus = 'overdue'
      } else if (diffDays <= 7) {
        daysToDeadline = `${diffDays} day${diffDays !== 1 ? 's' : ''} left`
        deadlineStatus = 'warning'
      } else {
        daysToDeadline = `${diffDays} days left`
        deadlineStatus = 'normal'
      }
    }

    return NextResponse.json({
      complaint: {
        ...complaint,
        daysOpen,
        daysToDeadline,
        deadlineStatus,
      },
    })
  } catch (error: any) {
    console.error('Error fetching consumer complaint:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch consumer complaint' },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/clients/[id]/consumer-complaints/[complaintId]
 * Update a consumer complaint
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; complaintId: string }> }
) {
  try {
    const { id: clientId, complaintId } = await params
    const body = await request.json()

    // Build update data
    const updateData: any = {}
    if (body.borrowerName !== undefined) updateData.borrower_name = body.borrowerName
    if (body.relationshipToCompany !== undefined) updateData.relationship_to_company = body.relationshipToCompany
    if (body.loanNumber !== undefined) updateData.loan_number = body.loanNumber
    if (body.channelReceived !== undefined) updateData.channel_received = body.channelReceived
    if (body.sourceType !== undefined) updateData.source_type = body.sourceType
    if (body.dateReceived !== undefined) updateData.date_received = body.dateReceived
    if (body.dateAcknowledged !== undefined) updateData.date_acknowledged = body.dateAcknowledged || null
    if (body.dateResolved !== undefined) updateData.date_resolved = body.dateResolved || null
    if (body.productType !== undefined) updateData.product_type = body.productType
    if (body.channelType !== undefined) updateData.channel_type = body.channelType
    if (body.propertyState !== undefined) updateData.property_state = body.propertyState
    if (body.issueCategory !== undefined) updateData.issue_category = body.issueCategory
    if (body.issueSubcategory !== undefined) updateData.issue_subcategory = body.issueSubcategory
    if (body.regulator !== undefined) updateData.regulator = body.regulator
    if (body.cfpbCaseId !== undefined) updateData.cfpb_case_id = body.cfpbCaseId
    if (body.assignedToId !== undefined) updateData.assigned_to_id = body.assignedToId
    if (body.priority !== undefined) updateData.priority = body.priority
    if (body.status !== undefined) updateData.status = body.status
    if (body.monetaryReliefAmount !== undefined) updateData.monetary_relief_amount = body.monetaryReliefAmount ? parseFloat(body.monetaryReliefAmount) : null
    if (body.nonMonetaryReliefDescription !== undefined) updateData.non_monetary_relief_description = body.nonMonetaryReliefDescription
    if (body.complaintDescription !== undefined) updateData.complaint_description = body.complaintDescription
    if (body.rootCause !== undefined) updateData.root_cause = body.rootCause
    if (body.correctiveAction !== undefined) updateData.corrective_action = body.correctiveAction
    if (body.resolutionSummary !== undefined) updateData.resolution_summary = body.resolutionSummary
    if (body.reportedToManagement !== undefined) updateData.reported_to_management = body.reportedToManagement
    if (body.reportedToBoard !== undefined) updateData.reported_to_board = body.reportedToBoard
    if (body.updatedById !== undefined) updateData.updated_by_id = body.updatedById

    const complaint = await serverApi.patch(
      `/clients/${clientId}/consumer-complaints/${complaintId}`,
      updateData
    )

    return NextResponse.json({ complaint })
  } catch (error: any) {
    console.error('Error updating consumer complaint:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update consumer complaint' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/clients/[id]/consumer-complaints/[complaintId]
 * Delete a consumer complaint
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; complaintId: string }> }
) {
  try {
    const { id: clientId, complaintId } = await params

    await serverApi.delete(`/clients/${clientId}/consumer-complaints/${complaintId}`)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error deleting consumer complaint:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to delete consumer complaint' },
      { status: 500 }
    )
  }
}
