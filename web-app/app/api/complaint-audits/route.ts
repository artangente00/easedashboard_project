export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/complaint-audits
 * Returns all Complaint Audits across all clients (global view)
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const clientId = searchParams.get('clientId')
    const riskRating = searchParams.get('riskRating')
    const leadAuditorId = searchParams.get('leadAuditorId')
    const dateFrom = searchParams.get('dateFrom')
    const dateTo = searchParams.get('dateTo')

    // Build query params for FastAPI
    const params: Record<string, string> = {}
    if (status) params.status = status
    if (clientId) params.client_id = clientId
    if (riskRating) params.risk_rating = riskRating
    if (leadAuditorId) params.lead_auditor_id = leadAuditorId
    if (dateFrom) params.date_from = dateFrom
    if (dateTo) params.date_to = dateTo

    const audits = await serverApi.get('/complaint-audits', params)

    return NextResponse.json({ audits })
  } catch (error: any) {
    console.error('Error fetching Complaint Audits:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch Complaint Audits' },
      { status: 500 }
    )
  }
}
