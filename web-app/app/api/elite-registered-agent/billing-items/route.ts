export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import type { CreateBillingItemInput } from '@/lib/types/elite-registered-agent'

// GET /api/elite-registered-agent/billing-items
// Get all billing items (optionally filtered)
export async function GET(request: NextRequest) {
  // Extract query parameters outside try block so they're accessible in catch
  const { searchParams } = new URL(request.url)
  const clientId = searchParams.get('client_id')
  const invoiceId = searchParams.get('invoice_id')
  const type = searchParams.get('type')

  try {
    const params: Record<string, string> = {}
    if (clientId) params.client_id = clientId
    if (invoiceId) params.invoice_id = invoiceId
    if (type) params.type = type

    const billingItems = await serverApi.get<any[]>('/billing-items', params)

    // Map status values to display strings (handles both enum and text values)
    const statusDisplayMap: Record<string, string> = {
      'READY_FOR_BILLING': 'Ready for Billing',
      'INVOICE_CREATED': 'Invoice Created',
      'INVOICE_SENT': 'Invoice Sent',
      'PAYMENT_PENDING': 'Payment Pending',
      'PAID_CLOSED': 'Paid / Closed',
      'DISPUTED_ADJUSTMENT_NEEDED': 'Disputed / Adjustment Needed',
      'INTERNAL_REVIEW_HOLD': 'Internal Review / Hold',
      'Ready for Billing': 'Ready for Billing',
      'Invoice Created': 'Invoice Created',
      'Invoice Sent': 'Invoice Sent',
      'Payment Pending': 'Payment Pending',
      'Paid / Closed': 'Paid / Closed',
      'Disputed / Adjustment Needed': 'Disputed / Adjustment Needed',
      'Internal Review / Hold': 'Internal Review / Hold',
    }

    const itemsWithStatus = billingItems.map((item: any) => {
      const statusValue = item.billing_status
      const displayStatus = statusValue
        ? (statusDisplayMap[statusValue] || statusValue || 'Ready for Billing')
        : 'Ready for Billing'

      return {
        ...item,
        billing_status: displayStatus,
      }
    })

    return NextResponse.json(itemsWithStatus)
  } catch (error: any) {
    console.error('Error fetching billing items:', error)
    return NextResponse.json(
      {
        error: error.message || 'Failed to fetch billing items',
        details: process.env.NODE_ENV === 'development' ? {
          message: error.message,
          status: error.status,
        } : undefined
      },
      { status: 500 }
    )
  }
}

// POST /api/elite-registered-agent/billing-items
// Create a new billing item
export async function POST(request: NextRequest) {
  try {
    const body: CreateBillingItemInput = await request.json()

    // Validate required fields
    if (
      !body.client_id ||
      !body.description ||
      !body.type ||
      body.elite_margin === undefined ||
      body.total_amount === undefined
    ) {
      return NextResponse.json(
        {
          error:
            'client_id, description, type, elite_margin, and total_amount are required',
        },
        { status: 400 }
      )
    }

    const billingItem = await serverApi.post<any>('/billing-items', {
      client_id: body.client_id,
      filing_request_id: body.filing_request_id || null,
      ra_service_id: body.ra_service_id || null,
      description: body.description,
      type: body.type,
      provider_cost: body.provider_cost || null,
      state_fee: body.state_fee || null,
      elite_margin: body.elite_margin,
      total_amount: body.total_amount,
    })

    return NextResponse.json(billingItem)
  } catch (error: any) {
    console.error('Error creating billing item:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create billing item' },
      { status: 500 }
    )
  }
}
