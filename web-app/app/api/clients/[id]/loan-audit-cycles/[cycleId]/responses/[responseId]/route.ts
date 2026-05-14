export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * PUT /api/clients/[id]/loan-audit-cycles/[cycleId]/responses/[responseId]
 * Updates a client response (for verification)
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; cycleId: string; responseId: string }> }
) {
  try {
    const { id: clientId, cycleId, responseId } = await params
    const body = await request.json()

    const {
      responseText,
      remediationPlan,
      targetDate,
      verifiedBy,
      verificationNotes,
    } = body

    const updateData: Record<string, any> = {}
    if (responseText !== undefined) updateData.response_text = responseText
    if (remediationPlan !== undefined) updateData.remediation_plan = remediationPlan
    if (targetDate !== undefined) updateData.target_date = targetDate || null
    if (verifiedBy !== undefined) updateData.verified_by = verifiedBy || null
    if (verificationNotes !== undefined) updateData.verification_notes = verificationNotes

    const data = await serverApi.patch(
      `/clients/${clientId}/loan-audit-cycles/${cycleId}/responses/${responseId}`,
      updateData
    )

    return NextResponse.json({ response: data.response ?? data })
  } catch (error: any) {
    console.error('Error updating client response:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update client response' },
      { status: error.status || 500 }
    )
  }
}

/**
 * DELETE /api/clients/[id]/loan-audit-cycles/[cycleId]/responses/[responseId]
 * Deletes a client response
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; cycleId: string; responseId: string }> }
) {
  try {
    const { id: clientId, cycleId, responseId } = await params

    await serverApi.delete(
      `/clients/${clientId}/loan-audit-cycles/${cycleId}/responses/${responseId}`
    )

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error deleting client response:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to delete client response' },
      { status: error.status || 500 }
    )
  }
}
