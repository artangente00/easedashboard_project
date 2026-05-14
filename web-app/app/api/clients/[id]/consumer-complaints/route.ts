export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { jsonError } from '@/lib/api-error'

/**
 * GET /api/clients/[id]/consumer-complaints
 * List all consumer complaints for a client with optional filters
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const { searchParams } = new URL(request.url)

    // Filters
    const status = searchParams.get('status')
    const sourceType = searchParams.get('sourceType')
    const channelReceived = searchParams.get('channelReceived')
    const productType = searchParams.get('productType')
    const propertyState = searchParams.get('propertyState')
    const dateFrom = searchParams.get('dateFrom')
    const dateTo = searchParams.get('dateTo')

    // Build query params
    const query = new URLSearchParams()
    if (status && status !== 'all') query.set('status', status)
    if (sourceType && sourceType !== 'all') query.set('source_type', sourceType)
    if (channelReceived && channelReceived !== 'all') query.set('channel_received', channelReceived)
    if (productType && productType !== 'all') query.set('product_type', productType)
    if (propertyState && propertyState !== 'all') query.set('property_state', propertyState)
    if (dateFrom) query.set('date_from', dateFrom)
    if (dateTo) query.set('date_to', dateTo)

    const queryString = query.toString() ? `?${query.toString()}` : ''
    const result = await serverApi.get(`/clients/${clientId}/consumer-complaints${queryString}`)

    // FastAPI list endpoint returns PaginatedResponse: { items, total, page, ... }.
    // Older shapes may return a plain array. Accept either.
    const complaints =
      result?.items
      ?? (Array.isArray(result) ? result : [])

    // Calculate days open and deadline status for each complaint
    const now = new Date()
    const complaintsWithCalculations = (Array.isArray(complaints) ? complaints : []).map((complaint: any) => {
      // Calculate days open
      const dateReceived = new Date(complaint.date_received)
      const diffTime = now.getTime() - dateReceived.getTime()
      const daysOpen = Math.floor(diffTime / (1000 * 60 * 60 * 24))

      // Calculate resolution deadline status
      let deadlineStatus: 'normal' | 'warning' | 'overdue' | 'resolved' = 'normal'
      let daysToDeadline: string = ''

      if (complaint.date_resolved) {
        deadlineStatus = 'resolved'
        daysToDeadline = 'Resolved'
      } else if (complaint.resolution_deadline) {
        const deadline = new Date(complaint.resolution_deadline)
        const diffTime = deadline.getTime() - now.getTime()
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

        if (diffDays < 0) {
          daysToDeadline = `Overdue by ${Math.abs(diffDays)} day${Math.abs(diffDays) !== 1 ? 's' : ''}`
          deadlineStatus = 'overdue'
        } else if (diffDays <= 7) {
          daysToDeadline = `${diffDays} day${diffDays !== 1 ? 's' : ''} left`
          deadlineStatus = 'warning'
        } else {
          daysToDeadline = `${diffDays} days left`
          deadlineStatus = 'normal'
        }
      }

      return {
        ...complaint,
        daysOpen,
        daysToDeadline,
        deadlineStatus,
      }
    })

    return NextResponse.json({ complaints: complaintsWithCalculations })
  } catch (error: any) {
    console.error('Error fetching consumer complaints:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch consumer complaints' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/clients/[id]/consumer-complaints
 * Create a new consumer complaint
 */
// Map camelCase keys → snake_case. Used when caller sends camelCase (DetailView).
// The wizard (NewComplaintWizard) already sends snake_case, so we prefer that.
const CAMEL_TO_SNAKE: Record<string, string> = {
  borrowerName: 'borrower_name',
  relationshipToCompany: 'relationship_to_company',
  loanNumber: 'loan_number',
  channelReceived: 'channel_received',
  sourceType: 'source_type',
  dateReceived: 'date_received',
  dateAcknowledged: 'date_acknowledged',
  dateResolved: 'date_resolved',
  productType: 'product_type',
  channelType: 'channel_type',
  propertyState: 'property_state',
  issueCategory: 'issue_category',
  issueSubcategory: 'issue_subcategory',
  cfpbCaseId: 'cfpb_case_id',
  assignedToId: 'assigned_to_id',
  monetaryReliefAmount: 'monetary_relief_amount',
  nonMonetaryReliefDescription: 'non_monetary_relief_description',
  complaintDescription: 'complaint_description',
  rootCause: 'root_cause',
  correctiveAction: 'corrective_action',
  resolutionSummary: 'resolution_summary',
  reportedToManagement: 'reported_to_management',
  reportedToBoard: 'reported_to_board',
  createdById: 'created_by_id',
}

const DATE_FIELDS = new Set([
  'date_received',
  'date_acknowledged',
  'date_resolved',
  'response_sent_date',
  'escalation_date',
  'validation_date',
])

// Fields typed as Optional[UUID] on the backend. Pydantic rejects "" for these
// (uuid_parsing error), so the proxy coerces empty strings → null.
const UUID_FIELDS = new Set([
  'assigned_to_id',
  'created_by_id',
  'updated_by_id',
  'related_prior_complaint_id',
])

function normalizePayload(body: any): Record<string, any> {
  const out: Record<string, any> = {}
  for (const [k, v] of Object.entries(body)) {
    const key = CAMEL_TO_SNAKE[k] ?? k
    out[key] = v
  }
  // Convert empty strings on date fields → null (Postgres DATE cast fails on "")
  for (const f of DATE_FIELDS) {
    if (out[f] === '') out[f] = null
  }
  // Convert empty strings on UUID fields → null (Pydantic rejects "")
  for (const f of UUID_FIELDS) {
    if (out[f] === '') out[f] = null
  }
  // Numeric coercion for relief amount
  if (typeof out.monetary_relief_amount === 'string' && out.monetary_relief_amount !== '') {
    const n = parseFloat(out.monetary_relief_amount)
    out.monetary_relief_amount = Number.isFinite(n) ? n : null
  } else if (out.monetary_relief_amount === '') {
    out.monetary_relief_amount = null
  }
  return out
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const body = await request.json()
    const payload = normalizePayload(body)

    const complaint = await serverApi.post(
      `/clients/${clientId}/consumer-complaints`,
      payload
    )

    return NextResponse.json({ complaint }, { status: 201 })
  } catch (error: any) {
    return jsonError(error, 'Failed to create consumer complaint')
  }
}
