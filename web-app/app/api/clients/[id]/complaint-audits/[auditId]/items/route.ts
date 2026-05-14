export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/complaint-audits/[auditId]/items
 * Returns all complaint items for an audit
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; auditId: string }> }
) {
  try {
    const { id: clientId, auditId } = await params
    const { searchParams } = new URL(request.url)
    const source = searchParams.get('source')
    const issueCategory = searchParams.get('issueCategory')
    const severity = searchParams.get('severity')
    const loId = searchParams.get('loId')
    const branchName = searchParams.get('branchName')
    const state = searchParams.get('state')

    // Build query params
    const query = new URLSearchParams()
    if (source) query.set('source', source)
    if (issueCategory) query.set('issue_category', issueCategory)
    if (severity) query.set('severity', severity)
    if (loId) query.set('lo_id', loId)
    if (branchName) query.set('branch_name', branchName)
    if (state) query.set('state', state)

    const queryString = query.toString() ? `?${query.toString()}` : ''
    const items = await serverApi.get(
      `/clients/${clientId}/complaint-audits/${auditId}/items${queryString}`
    )

    return NextResponse.json({ items })
  } catch (error: any) {
    console.error('Error fetching complaint items:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch complaint items' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/clients/[id]/complaint-audits/[auditId]/items
 * Creates a new complaint item
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; auditId: string }> }
) {
  try {
    const { id: clientId, auditId } = await params
    const body = await request.json()

    const item = await serverApi.post(`/clients/${clientId}/complaint-audits/${auditId}/items`, {
      complaint_log_id: body.complaintLogId || null,
      complaint_id: body.complaintId || null,
      received_date: body.receivedDate || null,
      source: body.source,
      channel: body.channel || null,
      consumer_name: body.consumerName || null,
      loan_id: body.loanId || null,
      loan_number: body.loanNumber || null,
      state: body.state || null,
      product_type: body.productType || null,
      issue_category: body.issueCategory,
      issue_subcategory: body.issueSubcategory || null,
      complaint_summary: body.complaintSummary,
      investigation_summary: body.investigationSummary || null,
      root_cause_category: body.rootCauseCategory || null,
      root_cause_notes: body.rootCauseNotes || null,
      resolution_summary: body.resolutionSummary || null,
      resolution_date: body.resolutionDate || null,
      time_to_resolve_days: body.timeToResolveDays || null,
      within_policy_timeline: body.withinPolicyTimeline || null,
      status: body.status || 'OPEN',
      escalation_level: body.escalationLevel || 'NONE',
      severity: body.severity || 'LOW',
      udaap_flag: body.udaapFlag || null,
      fair_lending_flag: body.fairLendingFlag || null,
      documentation_complete: body.documentationComplete || false,
      vendor_involved: body.vendorInvolved || null,
      vendor_name: body.vendorName || null,
      lo_id: body.loId || null,
      lo_name: body.loName || null,
      branch_name: body.branchName || null,
      notes: body.notes || null,
    })

    return NextResponse.json({ item }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating complaint item:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create complaint item' },
      { status: 500 }
    )
  }
}
