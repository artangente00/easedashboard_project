export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * PATCH /api/clients/[id]/complaint-audits/[auditId]/findings/[findingId]
 * Updates a finding
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; auditId: string; findingId: string }> }
) {
  try {
    const { id: clientId, auditId, findingId } = await params
    const body = await request.json()

    const updateData: any = {}
    if (body.category !== undefined) updateData.category = body.category
    if (body.severity !== undefined) updateData.severity = body.severity
    if (body.title !== undefined) updateData.title = body.title
    if (body.description !== undefined) updateData.description = body.description
    if (body.regCitation !== undefined) updateData.reg_citation = body.regCitation
    if (body.policyRef !== undefined) updateData.policy_ref = body.policyRef
    if (body.controlImpact !== undefined) updateData.control_impact = body.controlImpact
    if (body.recommendation !== undefined) updateData.recommendation = body.recommendation
    if (body.managementResponse !== undefined) updateData.management_response = body.managementResponse
    if (body.complaintAuditItemId !== undefined) updateData.complaint_audit_item_id = body.complaintAuditItemId
    if (body.resolved !== undefined) {
      updateData.resolved = body.resolved
      updateData.resolved_at = body.resolved ? new Date().toISOString() : null
    }

    const finding = await serverApi.patch(
      `/clients/${clientId}/complaint-audits/${auditId}/findings/${findingId}`,
      updateData
    )

    return NextResponse.json({ finding })
  } catch (error: any) {
    console.error('Error updating finding:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update finding' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/clients/[id]/complaint-audits/[auditId]/findings/[findingId]
 * Deletes a finding
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; auditId: string; findingId: string }> }
) {
  try {
    const { id: clientId, auditId, findingId } = await params

    await serverApi.delete(
      `/clients/${clientId}/complaint-audits/${auditId}/findings/${findingId}`
    )

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error deleting finding:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to delete finding' },
      { status: 500 }
    )
  }
}
