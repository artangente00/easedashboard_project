export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { createAuditTrailEntry } from '@/lib/loan-audits/audit-trail'
import { requireAuth } from '@/lib/api-auth'

/**
 * GET /api/clients/[id]/loan-audits/[auditId]
 * Returns a single loan audit with all related data
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; auditId: string }> }
) {
  try {
    const { id: clientId, auditId } = await params

    const data = await serverApi.get(`/clients/${clientId}/loan-audits/${auditId}`)
    const audit = data.audit ?? data

    if (!audit) {
      return NextResponse.json(
        { error: 'Loan Audit not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ audit })
  } catch (error: any) {
    console.error('Error fetching Loan Audit:', error)
    console.error('Error details:', JSON.stringify(error, null, 2))
    return NextResponse.json(
      {
        error: error.message || 'Failed to fetch Loan Audit',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      },
      { status: error.status || 500 }
    )
  }
}

/**
 * PUT /api/clients/[id]/loan-audits/[auditId]
 * Updates a loan audit
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; auditId: string }> }
) {
  try {
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult
      const { userId } = authResult

    const { id: clientId, auditId } = await params
    const body = await request.json()

    const {
      loanNumber,
      status,
      assignedUserId,
      auditCompletionDate,
      dueDate,
      overallResult,
      riskScore,
      complianceScore,
      applicationDate,
      closingDate,
      borrowerNames,
      occupancy,
      brokerName,
      brokerNmlsId,
      lender,
      loanOfficerId,
      propertyAddress,
      reviewedByAm,
      auditsCompletedFromServiceOrders,
      internalComments,
    } = body

    const updateData: Record<string, any> = {}

    if (loanNumber !== undefined) updateData.loan_number = loanNumber
    if (status !== undefined) updateData.status = status
    if (assignedUserId !== undefined) updateData.assigned_user_id = assignedUserId || null
    if (auditCompletionDate !== undefined) updateData.audit_completion_date = auditCompletionDate || null
    if (dueDate !== undefined) updateData.due_date = dueDate || null
    if (overallResult !== undefined) updateData.overall_result = overallResult
    if (riskScore !== undefined) updateData.risk_score = riskScore
    if (complianceScore !== undefined) updateData.compliance_score = complianceScore
    if (applicationDate !== undefined) updateData.application_date = applicationDate || null
    if (closingDate !== undefined) updateData.closing_date = closingDate || null
    if (borrowerNames !== undefined) updateData.borrower_names = borrowerNames
    if (occupancy !== undefined) updateData.occupancy = occupancy
    if (brokerName !== undefined) updateData.broker_name = brokerName
    if (brokerNmlsId !== undefined) updateData.broker_nmls_id = brokerNmlsId
    if (lender !== undefined) updateData.lender = lender
    if (loanOfficerId !== undefined) updateData.loan_officer_id = loanOfficerId || null
    if (propertyAddress !== undefined) updateData.property_address = propertyAddress
    if (reviewedByAm !== undefined) updateData.reviewed_by_am = reviewedByAm
    if (auditsCompletedFromServiceOrders !== undefined) updateData.audits_completed_from_service_orders = auditsCompletedFromServiceOrders
    if (internalComments !== undefined) updateData.internal_comments = internalComments

    // Only update if there are actual changes
    if (Object.keys(updateData).length === 0) {
      const existing = await serverApi.get(`/clients/${clientId}/loan-audits/${auditId}`)
      return NextResponse.json({ audit: existing.audit ?? existing })
    }

    const data = await serverApi.patch(`/clients/${clientId}/loan-audits/${auditId}`, updateData)
    const audit = data.audit ?? data

    return NextResponse.json({ audit })
  } catch (error: any) {
    console.error('Error updating Loan Audit:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update Loan Audit' },
      { status: error.status || 500 }
    )
  }
}

/**
 * DELETE /api/clients/[id]/loan-audits/[auditId]
 * Deletes a loan audit
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; auditId: string }> }
) {
  try {
    const { id: clientId, auditId } = await params

    await serverApi.delete(`/clients/${clientId}/loan-audits/${auditId}`)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error deleting Loan Audit:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to delete Loan Audit' },
      { status: error.status || 500 }
    )
  }
}
