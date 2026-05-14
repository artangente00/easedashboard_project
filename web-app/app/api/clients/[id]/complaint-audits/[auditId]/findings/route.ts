export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/complaint-audits/[auditId]/findings
 * Returns all findings for an audit
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; auditId: string }> }
) {
  try {
    const { id: clientId, auditId } = await params

    const findings = await serverApi.get(`/clients/${clientId}/complaint-audits/${auditId}/findings`)

    return NextResponse.json({ findings })
  } catch (error: any) {
    console.error('Error fetching findings:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch findings' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/clients/[id]/complaint-audits/[auditId]/findings
 * Creates a new finding
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; auditId: string }> }
) {
  try {
    const { id: clientId, auditId } = await params
    const body = await request.json()

    const finding = await serverApi.post(`/clients/${clientId}/complaint-audits/${auditId}/findings`, {
      category: body.category,
      severity: body.severity,
      title: body.title,
      description: body.description,
      reg_citation: body.regCitation || null,
      policy_ref: body.policyRef || null,
      control_impact: body.controlImpact || null,
      recommendation: body.recommendation,
      management_response: body.managementResponse || null,
      complaint_audit_item_id: body.complaintAuditItemId || null,
      resolved: body.resolved || false,
      resolved_at: body.resolved ? new Date().toISOString() : null,
    })

    return NextResponse.json({ finding }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating finding:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create finding' },
      { status: 500 }
    )
  }
}
