export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/complaint-audits/[auditId]/governance
 * Returns governance review for an audit
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; auditId: string }> }
) {
  try {
    const { id: clientId, auditId } = await params

    const governance = await serverApi.get(
      `/clients/${clientId}/complaint-audits/${auditId}/governance`
    )

    return NextResponse.json({ governance })
  } catch (error: any) {
    console.error('Error fetching governance:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch governance' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/clients/[id]/complaint-audits/[auditId]/governance
 * Creates or updates governance review
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; auditId: string }> }
) {
  try {
    const { id: clientId, auditId } = await params
    const body = await request.json()

    const data = {
      has_complaint_policy: body.hasComplaintPolicy || false,
      complaint_policy_adequate: body.complaintPolicyAdequate || null,
      complaint_policy_comments: body.complaintPolicyComments || null,
      has_documented_procedures: body.hasDocumentedProcedures || false,
      procedures_adequate: body.proceduresAdequate || null,
      procedures_comments: body.proceduresComments || null,
      has_centralized_log: body.hasCentralizedLog || false,
      log_completeness_adequate: body.logCompletenessAdequate || null,
      log_comments: body.logComments || null,
      has_multiple_intake_channels: body.hasMultipleIntakeChannels || false,
      intake_channels_comments: body.intakeChannelsComments || null,
      has_defined_response_timelines: body.hasDefinedResponseTimelines || false,
      response_timeline_comments: body.responseTimelineComments || null,
      has_escalation_process: body.hasEscalationProcess || false,
      escalation_comments: body.escalationComments || null,
      mgmt_reporting_in_place: body.mgmtReportingInPlace || false,
      board_reporting_in_place: body.boardReportingInPlace || false,
      reporting_comments: body.reportingComments || null,
      trend_analysis_performed: body.trendAnalysisPerformed || false,
      trend_analysis_comments: body.trendAnalysisComments || null,
      remediation_process_documented: body.remediationProcessDocumented || false,
      remediation_comments: body.remediationComments || null,
      program_reviewed_annually: body.programReviewedAnnually || false,
      last_review_date: body.lastReviewDate || null,
      governance_overall_comments: body.governanceOverallComments || null,
    }

    const governance = await serverApi.post(
      `/clients/${clientId}/complaint-audits/${auditId}/governance`,
      data
    )

    return NextResponse.json({ governance })
  } catch (error: any) {
    console.error('Error saving governance:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to save governance' },
      { status: 500 }
    )
  }
}
