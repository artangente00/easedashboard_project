export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { createRAServiceData } from '@/lib/elite-registered-agent/ra-billing-service'
import { createBillingItemFromRAService } from '@/lib/elite-registered-agent/invoice-service'
import type { CreateRAServiceInput } from '@/lib/types/elite-registered-agent'
import { serverApi } from '@/lib/api-client'

// GET /api/elite-registered-agent/ra-services
// Get all RA services (optionally filtered by client_id and status)
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const clientId = searchParams.get('client_id')
    const status = searchParams.get('status')

    const params: Record<string, string> = {}
    if (clientId) params.client_id = clientId
    if (status) params.status = status

    const raServices = await serverApi.get<any[]>('/ra-services', params)
    return NextResponse.json(raServices)
  } catch (error: any) {
    console.error('Error fetching RA services:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch RA services' },
      { status: 500 }
    )
  }
}

// POST /api/elite-registered-agent/ra-services
// Create a new RA service
export async function POST(request: NextRequest) {
  try {
    const body: CreateRAServiceInput = await request.json()

    // Validate required fields
    if (
      !body.client_id ||
      !body.entity_name ||
      !body.entity_type ||
      !body.jurisdiction ||
      !body.domestic_or_foreign ||
      !body.started_ra_on
    ) {
      return NextResponse.json(
        {
          error:
            'client_id, entity_name, entity_type, jurisdiction, domestic_or_foreign, and started_ra_on are required',
        },
        { status: 400 }
      )
    }

    // Calculate next_billing_date and defaults
    const raServiceData = createRAServiceData(body)

    // Create RA service via FastAPI
    const raService = await serverApi.post<any>('/ra-services', {
      client_id: body.client_id,
      entity_name: body.entity_name,
      entity_type: body.entity_type,
      jurisdiction: body.jurisdiction,
      domestic_or_foreign: body.domestic_or_foreign,
      provider_cost: raServiceData.provider_cost,
      elite_margin: raServiceData.elite_margin,
      client_annual_fee: raServiceData.client_annual_fee,
      billing_cycle: raServiceData.billing_cycle,
      started_ra_on: body.started_ra_on,
      billing_anchor_type: raServiceData.billing_anchor_type,
      billing_anchor_value: raServiceData.billing_anchor_value,
      next_billing_date: raServiceData.next_billing_date,
      status: raServiceData.status,
      filing_type: body.filing_type || 'PERIODIC_REPORT',
      dba_name: body.dba_name || null,
      expedite_level: body.expedite_level || 'STANDARD',
      delivery_method: body.delivery_method || 'ONLINE',
      notes: raServiceData.notes,
      task_id: body.task_id || null,
    })

    // Auto-create billing item if service status is PENDING
    if (raService.status === 'PENDING') {
      try {
        const billingItemData = await createBillingItemFromRAService(raService)
        await serverApi.post('/billing-items', {
          client_id: billingItemData.client_id,
          ra_service_id: raService.ra_service_id,
          description: billingItemData.description,
          type: billingItemData.type,
          provider_cost: billingItemData.provider_cost,
          state_fee: billingItemData.state_fee,
          elite_margin: billingItemData.elite_margin,
          total_amount: billingItemData.total_amount,
        })
        console.log(
          `✅ Created billing item for RA service ${raService.ra_service_id}`
        )
      } catch (billingError: any) {
        console.error(
          `Error creating billing item for RA service ${raService.ra_service_id}:`,
          billingError?.message
        )
        // Service is still created successfully, billing item can be created manually later
      }
    }

    return NextResponse.json(raService)
  } catch (error: any) {
    console.error('Error creating RA service:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create RA service' },
      { status: 500 }
    )
  }
}
