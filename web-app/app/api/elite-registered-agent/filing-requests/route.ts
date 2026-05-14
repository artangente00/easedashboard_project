export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { resolveCompleteFee } from '@/lib/elite-registered-agent/fee-resolution-service'
import type {
  CreateFilingRequestInput,
} from '@/lib/types/elite-registered-agent'

// GET /api/elite-registered-agent/filing-requests
// Get all filing requests (optionally filtered by client_id)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const clientId = searchParams.get('client_id')
    const status = searchParams.get('status')

    const params: Record<string, string> = {}
    if (clientId) params.client_id = clientId
    if (status) params.status = status

    const filingRequests = await serverApi.get<any[]>('/filing-requests', params)

    return NextResponse.json(filingRequests)
  } catch (error: any) {
    console.error('Error fetching filing requests:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch filing requests' },
      { status: 500 }
    )
  }
}

// POST /api/elite-registered-agent/filing-requests
// Create a new filing request
export async function POST(request: NextRequest) {
  try {
    const body: CreateFilingRequestInput = await request.json()

    // Validate required fields
    if (!body.client_id || !body.filing_type || !body.jurisdiction) {
      return NextResponse.json(
        { error: 'client_id, filing_type, and jurisdiction are required' },
        { status: 400 }
      )
    }

    // Create filing request in DRAFT status first
    const filingRequest = await serverApi.post<any>('/filing-requests', {
      client_id: body.client_id,
      filing_type: body.filing_type,
      jurisdiction: body.jurisdiction,
      entity_name: body.entity_name || null,
      entity_type: body.entity_type || null,
      domestic_or_foreign: body.domestic_or_foreign || null,
      expedite_level: body.expedite_level,
      delivery_method: body.delivery_method,
      additional_parameters: body.additional_parameters || undefined,
      created_by: body.created_by || null,
      assigned_to: body.assigned_to || null,
      status: 'DRAFT',
    })

    // Auto-calculate fees if possible
    try {
      const feeResolution = await resolveCompleteFee(filingRequest as any)

      if (feeResolution) {
        // Update with resolved fees and move to PENDING_INTERNAL_APPROVAL
        const updated = await serverApi.patch<any>(`/filing-requests/${filingRequest.filing_request_id}`, {
          fee_scenario_key: feeResolution.resolvedFee.scenario_key,
          state_fee: feeResolution.resolvedFee.total_state_fee,
          elite_margin: feeResolution.eliteMargin,
          total_client_charge: feeResolution.totalClientCharge,
          status: 'PENDING_INTERNAL_APPROVAL',
        })

        return NextResponse.json(updated)
      }
    } catch (feeError) {
      console.warn('Fee resolution failed, keeping as DRAFT:', feeError)
      // Continue with DRAFT status if fee resolution fails
    }

    return NextResponse.json(filingRequest)
  } catch (error: any) {
    console.error('Error creating filing request:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create filing request' },
      { status: 500 }
    )
  }
}
