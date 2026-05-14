export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/training-audits
 * Returns all Training Audits for a specific client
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

    // Build query params for FastAPI
    const queryParams: Record<string, any> = {}
    if (status) queryParams.status = status
    if (dateFrom) queryParams.date_from = dateFrom
    if (dateTo) queryParams.date_to = dateTo

    const result = await serverApi.get(`/clients/${clientId}/training-audits`, queryParams)

    // Normalize response - FastAPI may return { audits: [...] } or just [...]
    const audits = result.audits || (Array.isArray(result) ? result : [])

    return NextResponse.json({ audits })
  } catch (error: any) {
    console.error('Error fetching Training Audits:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch Training Audits' },
      { status: error.status || 500 }
    )
  }
}

/**
 * POST /api/clients/[id]/training-audits
 * Creates a new Training Audit for a client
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

    // Create audit via FastAPI
    const result = await serverApi.post(`/clients/${clientId}/training-audits`, {
      name,
      period_start: periodStart || null,
      period_end: periodEnd || null,
      period_label: periodLabel || null,
      objective: objective || null,
      scope_summary: scopeSummary || null,
      lead_auditor_id: leadAuditorId || null,
      status: 'DRAFT',
    })

    // Normalize response
    const audit = result.audit || result

    return NextResponse.json({ audit }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating Training Audit:', error)

    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Client not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(
      { error: error.message || 'Failed to create Training Audit' },
      { status: error.status || 500 }
    )
  }
}
