export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/complaint-audits
 * Returns all Complaint Audits for a specific client
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const dateFrom = searchParams.get('dateFrom')
    const dateTo = searchParams.get('dateTo')
    const riskRating = searchParams.get('riskRating')

    // Build query params
    const query = new URLSearchParams()
    if (status) query.set('status', status)
    if (riskRating) query.set('risk_rating', riskRating)
    if (dateFrom) query.set('date_from', dateFrom)
    if (dateTo) query.set('date_to', dateTo)

    const queryString = query.toString() ? `?${query.toString()}` : ''
    const audits = await serverApi.get(`/clients/${clientId}/complaint-audits${queryString}`)

    return NextResponse.json({ audits })
  } catch (error: any) {
    console.error('Error fetching Complaint Audits:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch Complaint Audits' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/clients/[id]/complaint-audits
 * Creates a new Complaint Audit for a client
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const body = await request.json()

    const {
      name,
      periodStart,
      periodEnd,
      periodLabel,
      objective,
      scopeSummary,
      leadAuditorId,
    } = body

    if (!name) {
      return NextResponse.json(
        { error: 'Audit name is required' },
        { status: 400 }
      )
    }

    const audit = await serverApi.post(`/clients/${clientId}/complaint-audits`, {
      name,
      period_start: periodStart || null,
      period_end: periodEnd || null,
      period_label: periodLabel || null,
      objective: objective || null,
      scope_summary: scopeSummary || null,
      lead_auditor_id: leadAuditorId || null,
      status: 'DRAFT',
    })

    return NextResponse.json({ audit }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating Complaint Audit:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create Complaint Audit' },
      { status: 500 }
    )
  }
}
