export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/loan-audit-cycles
 * Returns all loan audit cycles for a specific client
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')

    const queryParams: Record<string, string> = {}
    if (status) queryParams.status = status

    const data = await serverApi.get(`/clients/${clientId}/loan-audit-cycles`, queryParams)

    return NextResponse.json({ cycles: data.cycles ?? data })
  } catch (error: any) {
    console.error('Error fetching Loan Audit Cycles:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch Loan Audit Cycles' },
      { status: error.status || 500 }
    )
  }
}

/**
 * POST /api/clients/[id]/loan-audit-cycles
 * Creates a new loan audit cycle for a client
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const body = await request.json()

    const {
      cyclePeriodStart,
      cyclePeriodEnd,
      cycleLabel,
      status,
    } = body

    if (!cyclePeriodStart || !cyclePeriodEnd) {
      return NextResponse.json(
        { error: 'Cycle period start and end dates are required' },
        { status: 400 }
      )
    }

    const data = await serverApi.post(`/clients/${clientId}/loan-audit-cycles`, {
      cycle_period_start: cyclePeriodStart,
      cycle_period_end: cyclePeriodEnd,
      cycle_label: cycleLabel || null,
      status: status || 'PLANNED',
    })

    return NextResponse.json({ cycle: data.cycle ?? data }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating Loan Audit Cycle:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create Loan Audit Cycle' },
      { status: error.status || 500 }
    )
  }
}
