export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/lo-comp-audits/[id]/loans
 * Returns all loans for an audit
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: auditId } = await params

    const loans = await serverApi.get(`/lo-comp-audits/${auditId}/loans`)

    return NextResponse.json(loans)
  } catch (error: any) {
    console.error('Error fetching audit loans:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch audit loans' },
      { status: error.status || 500 }
    )
  }
}

/**
 * POST /api/lo-comp-audits/[id]/loans
 * Creates a new loan entry for an audit
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: auditId } = await params
    const body = await request.json()

    const {
      loanId,
      loanNumber,
      loId,
      loName,
      planNameSnapshot,
      planEffectiveDate,
      expectedCompAmount,
      actualCompAmount,
      varianceType,
      varianceReason,
      varianceReasonNotes,
      variancePermissible,
      documentationComplete,
    } = body

    if (!loanNumber || !loName) {
      return NextResponse.json(
        { error: 'Loan number and LO name are required' },
        { status: 400 }
      )
    }

    const loan = await serverApi.post(`/lo-comp-audits/${auditId}/loans`, {
      loanId,
      loanNumber,
      loId,
      loName,
      planNameSnapshot,
      planEffectiveDate,
      expectedCompAmount,
      actualCompAmount,
      varianceType,
      varianceReason,
      varianceReasonNotes,
      variancePermissible,
      documentationComplete,
    })

    return NextResponse.json(loan, { status: 201 })
  } catch (error: any) {
    console.error('Error creating audit loan:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create audit loan' },
      { status: error.status || 500 }
    )
  }
}
