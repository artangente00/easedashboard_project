export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * PUT /api/lo-comp-audits/[id]/loans/[loanId]
 * Updates a loan entry
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; loanId: string }> }
) {
  try {
    const { id: auditId, loanId } = await params
    const body = await request.json()

    const loan = await serverApi.put(`/lo-comp-audits/${auditId}/loans/${loanId}`, body)

    return NextResponse.json(loan)
  } catch (error: any) {
    console.error('Error updating audit loan:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update audit loan' },
      { status: error.status || 500 }
    )
  }
}

/**
 * DELETE /api/lo-comp-audits/[id]/loans/[loanId]
 * Deletes a loan entry
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; loanId: string }> }
) {
  try {
    const { id: auditId, loanId } = await params

    await serverApi.delete(`/lo-comp-audits/${auditId}/loans/${loanId}`)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error deleting audit loan:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to delete audit loan' },
      { status: error.status || 500 }
    )
  }
}
