export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/lo-comp-audits
 * Returns all LO Comp Audits across all clients (global view)
 * Supports filtering by client, status, lead auditor, risk rating, and date range
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const params: Record<string, string> = {}

    const clientId = searchParams.get('clientId')
    const status = searchParams.get('status')
    const leadAuditorId = searchParams.get('leadAuditorId')
    const riskRating = searchParams.get('riskRating')
    const dateFrom = searchParams.get('dateFrom')
    const dateTo = searchParams.get('dateTo')
    const dateType = searchParams.get('dateType') || 'created'

    if (clientId) params.clientId = clientId
    if (status) params.status = status
    if (leadAuditorId) params.leadAuditorId = leadAuditorId
    if (riskRating) params.riskRating = riskRating
    if (dateFrom) params.dateFrom = dateFrom
    if (dateTo) params.dateTo = dateTo
    if (dateType) params.dateType = dateType

    const audits = await serverApi.get('/lo-comp-audits', params)

    return NextResponse.json(audits)
  } catch (error: any) {
    console.error('Error fetching LO Comp Audits:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch LO Comp Audits' },
      { status: 500 }
    )
  }
}
