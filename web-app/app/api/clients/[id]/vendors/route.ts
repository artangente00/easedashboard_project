export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { jsonError } from '@/lib/api-error'

// AddVendorModal submits camelCase; backend Pydantic expects snake_case.
// Map only the keys we know — pass anything else through untouched.
const CAMEL_TO_SNAKE: Record<string, string> = {
  riskTier: 'risk_tier',
  accessPII: 'access_pii',
  systemAccess: 'system_access',
  ownerId: 'owner_id',
  ownerName: 'owner_name',
  nextReviewDate: 'next_review_date',
  primaryContactName: 'primary_contact_name',
  primaryContactEmail: 'primary_contact_email',
  primaryContactPhone: 'primary_contact_phone',
  einFein: 'ein_fein',
  businessType: 'business_type',
  dataTypesShared: 'data_types_shared',
  subProcessors: 'sub_processors',
  regulatoryLicenses: 'regulatory_licenses',
  dateOnboarded: 'date_onboarded',
  inherentRiskScore: 'inherent_risk_score',
  residualRiskScore: 'residual_risk_score',
  riskScoreRationale: 'risk_score_rationale',
  annualReviewDueDate: 'annual_review_due_date',
  annualReviewCompletedDate: 'annual_review_completed_date',
  boardReported: 'board_reported',
  boardReportPeriod: 'board_report_period',
}

function normalizePayload(body: any): Record<string, any> {
  const out: Record<string, any> = {}
  for (const [k, v] of Object.entries(body)) {
    const key = CAMEL_TO_SNAKE[k] ?? k
    // Drop empty strings so backend defaults kick in (e.g. empty category
    // becomes null → Pydantic default applies).
    out[key] = v === '' ? null : v
  }
  return out
}

/**
 * GET /api/clients/[id]/vendors
 * Get all vendors for a client with optional filters
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const { searchParams } = new URL(request.url)

    const queryParams: Record<string, string> = {}
    const search = searchParams.get('search')
    const riskTier = searchParams.get('riskTier')
    const category = searchParams.get('category')
    const status = searchParams.get('status')

    if (search) queryParams.search = search
    if (riskTier) queryParams.riskTier = riskTier
    if (category) queryParams.category = category
    if (status) queryParams.status = status

    const result = await serverApi.get(`/clients/${clientId}/vendors`, queryParams)

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error fetching vendors:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch vendors' },
      { status: error.status || 500 }
    )
  }
}

/**
 * POST /api/clients/[id]/vendors
 * Create a new vendor
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const body = await request.json()
    if (!body.name || !String(body.name).trim()) {
      return NextResponse.json(
        { error: 'Vendor name is required' },
        { status: 400 }
      )
    }
    const payload = normalizePayload(body)
    const result = await serverApi.post(`/clients/${clientId}/vendors`, payload)
    return NextResponse.json(result, { status: 201 })
  } catch (error: any) {
    return jsonError(error, 'Failed to create vendor')
  }
}
