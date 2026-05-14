export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { jsonError } from '@/lib/api-error'

// Helper function to validate UUID and convert empty strings to null
function validateUUID(value: string | null | undefined): string | null {
  if (!value || typeof value !== 'string' || value.trim() === '') {
    return null
  }
  // Basic UUID validation (format: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx)
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  return uuidRegex.test(value.trim()) ? value.trim() : null
}

/**
 * GET /api/clients/[id]/suspicious-activity
 * List all suspicious activity reports for a client with optional filters
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const { searchParams } = new URL(request.url)

    // Build query params for FastAPI
    const queryParams: Record<string, any> = {}

    const status = searchParams.get('status')
    const sarFiled = searchParams.get('sarFiled')
    const propertyState = searchParams.get('propertyState')
    const dateFrom = searchParams.get('dateFrom')
    const dateTo = searchParams.get('dateTo')

    if (status && status !== 'all') queryParams.status = status
    if (sarFiled && sarFiled !== 'all') queryParams.sar_filed = sarFiled
    if (propertyState && propertyState !== 'all') queryParams.property_state = propertyState
    if (dateFrom) queryParams.date_from = dateFrom
    if (dateTo) queryParams.date_to = dateTo

    const result = await serverApi.get(`/clients/${clientId}/suspicious-activity`, queryParams)

    // FastAPI list endpoint returns PaginatedResponse: { items, total, page, ... }.
    // Older internal shapes sometimes return a plain array or a { reports } envelope.
    // Accept all three.
    const reports =
      result?.items
      ?? result?.reports
      ?? (Array.isArray(result) ? result : [])

    // Calculate days to deadline for each report
    const now = new Date()
    const reportsWithDeadline = reports.map((report: any) => {
      const deadline = new Date(report.sar_deadline)
      const diffTime = deadline.getTime() - now.getTime()
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

      let daysToDeadline: string
      let deadlineStatus: 'normal' | 'warning' | 'overdue' | 'filed'

      if (report.sar_filed) {
        daysToDeadline = 'Filed on time'
        deadlineStatus = 'filed'

        // Check if filed after deadline
        if (report.date_sar_filed && new Date(report.date_sar_filed) > deadline) {
          const overdueDays = Math.ceil((new Date(report.date_sar_filed).getTime() - deadline.getTime()) / (1000 * 60 * 60 * 24))
          daysToDeadline = `Filed ${overdueDays} day${overdueDays !== 1 ? 's' : ''} late`
          deadlineStatus = 'filed'
        }
      } else if (diffDays < 0) {
        daysToDeadline = `Overdue by ${Math.abs(diffDays)} day${Math.abs(diffDays) !== 1 ? 's' : ''}`
        deadlineStatus = 'overdue'
      } else if (diffDays <= 7) {
        daysToDeadline = `${diffDays} day${diffDays !== 1 ? 's' : ''} left`
        deadlineStatus = 'warning'
      } else {
        daysToDeadline = `${diffDays} days left`
        deadlineStatus = 'normal'
      }

      return {
        ...report,
        daysToDeadline,
        deadlineStatus,
      }
    })

    return NextResponse.json({ reports: reportsWithDeadline })
  } catch (error: any) {
    console.error('Error fetching suspicious activity reports:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch suspicious activity reports' },
      { status: error.status || 500 }
    )
  }
}

/**
 * POST /api/clients/[id]/suspicious-activity
 * Create a new suspicious activity report
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const body = await request.json()

    // Accept either snake_case (SAR wizard) or camelCase (legacy callers)
    const rawDate =
      body.date_of_suspicious_activity ?? body.dateOfSuspiciousActivity
    const rawDateSarFiled = body.date_sar_filed ?? body.dateSarFiled
    const sarFiled = body.sar_filed ?? body.sarFiled ?? false
    const sarRequired = body.sar_required ?? body.sarRequired ?? null

    if (!rawDate) {
      return NextResponse.json(
        { error: 'date_of_suspicious_activity is required' },
        { status: 400 }
      )
    }
    const dateOfActivity = new Date(rawDate)
    if (Number.isNaN(dateOfActivity.getTime())) {
      return NextResponse.json(
        { error: `Invalid date_of_suspicious_activity: ${rawDate}` },
        { status: 400 }
      )
    }

    // Calculate SAR deadline (30 days from date of suspicious activity)
    const sarDeadline = new Date(dateOfActivity)
    sarDeadline.setDate(sarDeadline.getDate() + 30)

    // Determine initial status
    let sarStatus = 'OPEN'
    if (sarRequired === false) sarStatus = 'NO_SAR_REQUIRED'
    else if (sarRequired === true) sarStatus = 'SAR_REQUIRED'
    const now = new Date()
    if (now > sarDeadline && !sarFiled) sarStatus = 'OVERDUE'
    if (sarFiled) sarStatus = 'SAR_FILED'

    // Forward snake_case body (wizard already uses snake_case), with computed
    // fields overlaid. Undefined keys are dropped by JSON.stringify.
    const payload: Record<string, any> = {
      ...body,
      date_of_suspicious_activity: dateOfActivity.toISOString(),
      sar_deadline: sarDeadline.toISOString(),
      sar_status: sarStatus,
      sar_filed: sarFiled,
      sar_required: sarRequired,
      date_sar_filed: rawDateSarFiled ? new Date(rawDateSarFiled).toISOString() : null,
      type_of_activity: body.type_of_activity ?? body.typeOfActivity ?? [],
      narrative_summary: body.narrative_summary ?? body.narrativeSummary ?? '',
      loan_number: body.loan_number ?? body.loanNumber ?? null,
      suspect_names: body.suspect_names ?? body.suspectNames ?? null,
      property_state: body.property_state ?? body.propertyState ?? null,
      reported_by_id: validateUUID(body.reported_by_id ?? body.reportedById),
      amount_involved:
        (body.amount_involved ?? body.amountInvolved)
          ? parseFloat(body.amount_involved ?? body.amountInvolved)
          : null,
      sar_id_number: body.sar_id_number ?? body.sarIdNumber ?? null,
      sar_filing_confirmation_number:
        body.sar_filing_confirmation_number ?? body.sarFilingConfirmationNumber ?? null,
      created_by_id: validateUUID(body.created_by_id ?? body.createdById),
    }

    // Strip camelCase duplicates so the backend only sees snake_case
    for (const k of Object.keys(payload)) {
      if (/[A-Z]/.test(k)) delete payload[k]
    }

    // Pydantic's Optional[UUID] rejects empty strings — coerce "" → null so
    // the wizard's unselected dropdowns don't trigger uuid_parsing 422s.
    const UUID_FIELDS = [
      'reported_by_id',
      'investigator_id',
      'co_reviewer_id',
      'second_level_reviewer_id',
      'created_by_id',
    ]
    for (const f of UUID_FIELDS) {
      if (payload[f] === '') payload[f] = null
    }

    const result = await serverApi.post(
      `/clients/${clientId}/suspicious-activity`,
      payload
    )

    const report = result.report || result

    let filedAfterDeadline = false
    if (rawDateSarFiled && sarFiled) {
      const filedDate = new Date(rawDateSarFiled)
      if (filedDate > sarDeadline) filedAfterDeadline = true
    }

    return NextResponse.json({ report, filedAfterDeadline }, { status: 201 })
  } catch (error: any) {
    if (error?.status === 404) {
      return NextResponse.json({ error: 'Client not found' }, { status: 404 })
    }
    return jsonError(error, 'Failed to create suspicious activity report')
  }
}
