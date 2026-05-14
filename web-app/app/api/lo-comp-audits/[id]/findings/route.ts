export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/lo-comp-audits/[id]/findings
 * Returns all findings for an audit
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: auditId } = await params

    const findings = await serverApi.get(`/lo-comp-audits/${auditId}/findings`)

    return NextResponse.json(findings)
  } catch (error: any) {
    console.error('Error fetching audit findings:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch audit findings' },
      { status: error.status || 500 }
    )
  }
}

/**
 * POST /api/lo-comp-audits/[id]/findings
 * Creates a new finding
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: auditId } = await params
    const body = await request.json()

    const {
      category,
      severity,
      title,
      description,
      regCitation,
      policyRef,
      controlImpact,
      recommendation,
      loanAuditLoanId,
    } = body

    if (!category || !severity || !title || !description || !recommendation) {
      return NextResponse.json(
        { error: 'Category, severity, title, description, and recommendation are required' },
        { status: 400 }
      )
    }

    const finding = await serverApi.post(`/lo-comp-audits/${auditId}/findings`, {
      category,
      severity,
      title,
      description,
      regCitation,
      policyRef,
      controlImpact,
      recommendation,
      loanAuditLoanId,
    })

    return NextResponse.json(finding, { status: 201 })
  } catch (error: any) {
    console.error('Error creating finding:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create finding' },
      { status: error.status || 500 }
    )
  }
}
