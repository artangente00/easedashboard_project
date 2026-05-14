export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/loan-audit-cycles/[cycleId]/responses
 * Returns all client responses for a quarterly report
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; cycleId: string }> }
) {
  try {
    const { id: clientId, cycleId } = await params

    const data = await serverApi.get(
      `/clients/${clientId}/loan-audit-cycles/${cycleId}/responses`
    )

    return NextResponse.json({ responses: data.responses ?? data })
  } catch (error: any) {
    console.error('Error fetching client responses:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch client responses' },
      { status: error.status || 500 }
    )
  }
}

/**
 * POST /api/clients/[id]/loan-audit-cycles/[cycleId]/responses
 * Creates a new client response
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; cycleId: string }> }
) {
  try {
    const { id: clientId, cycleId } = await params
    const body = await request.json()

    const {
      findingId,
      category,
      responseType,
      responseText,
      remediationPlan,
      targetDate,
      acknowledgedBy,
    } = body

    if (!responseText || !responseType) {
      return NextResponse.json(
        { error: 'Response text and type are required' },
        { status: 400 }
      )
    }

    const data = await serverApi.post(
      `/clients/${clientId}/loan-audit-cycles/${cycleId}/responses`,
      {
        finding_id: findingId || null,
        category: category || null,
        response_type: responseType,
        response_text: responseText,
        remediation_plan: remediationPlan || null,
        target_date: targetDate || null,
        acknowledged_by: acknowledgedBy || null,
      }
    )

    return NextResponse.json({ response: data.response ?? data }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating client response:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create client response' },
      { status: error.status || 500 }
    )
  }
}
