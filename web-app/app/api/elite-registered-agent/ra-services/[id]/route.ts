export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import {
  calculateNextBillingDate,
  advanceNextBillingDate,
} from '@/lib/elite-registered-agent/ra-billing-service'
import type { UpdateRAServiceInput, RABillingAnchorType } from '@/lib/types/elite-registered-agent'
import { serverApi } from '@/lib/api-client'

// GET /api/elite-registered-agent/ra-services/[id]
// Get a single RA service with client info and billing items
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    if (!id) {
      return NextResponse.json(
        { error: 'RA service ID is required' },
        { status: 400 }
      )
    }

    const raService = await serverApi.get<any>(`/ra-services/${id}`)
    return NextResponse.json(raService)
  } catch (error: any) {
    console.error('Error fetching RA service:', error)
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'RA service not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Failed to fetch RA service' },
      { status: 500 }
    )
  }
}

// PUT /api/elite-registered-agent/ra-services/[id]
// Update an RA service
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body: UpdateRAServiceInput = await request.json()

    // Fetch existing service for billing date recalculation
    const existing = await serverApi.get<any>(`/ra-services/${id}`)

    const updateData: Record<string, any> = { ...body }

    // If billing anchor changed, recalculate next_billing_date
    if (
      body.billing_anchor_type !== undefined ||
      body.billing_anchor_value !== undefined ||
      body.started_ra_on !== undefined
    ) {
      const startedRaOn = body.started_ra_on
        ? new Date(body.started_ra_on)
        : new Date(existing.started_ra_on)
      const billingAnchorType: RABillingAnchorType =
        (body.billing_anchor_type as RABillingAnchorType) ||
        existing.billing_anchor_type
      const billingAnchorValue =
        body.billing_anchor_value !== undefined
          ? body.billing_anchor_value
          : existing.billing_anchor_value

      updateData.next_billing_date = calculateNextBillingDate(
        startedRaOn,
        billingAnchorType,
        billingAnchorValue
      )
    }

    // Convert dates to ISO strings for the API
    if (updateData.started_ra_on) {
      updateData.started_ra_on = new Date(updateData.started_ra_on)
        .toISOString()
        .split('T')[0]
    }
    if (updateData.next_billing_date) {
      const d = new Date(updateData.next_billing_date)
      updateData.next_billing_date = d.toISOString().split('T')[0]
    }

    // Remove undefined values
    Object.keys(updateData).forEach(
      (key) => updateData[key] === undefined && delete updateData[key]
    )

    const updated = await serverApi.patch<any>(`/ra-services/${id}`, updateData)
    return NextResponse.json(updated)
  } catch (error: any) {
    console.error('Error updating RA service:', error)
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'RA service not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Failed to update RA service' },
      { status: 500 }
    )
  }
}

// DELETE /api/elite-registered-agent/ra-services/[id]
// Soft-delete an RA service
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const result = await serverApi.delete<any>(`/ra-services/${id}`)
    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error deleting RA service:', error)
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'RA service not found' },
        { status: 404 }
      )
    }
    if (error.status === 400) {
      return NextResponse.json(
        {
          error:
            error.message ||
            'Cannot delete RA service with billing items on invoices.',
        },
        { status: 400 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Failed to delete RA service' },
      { status: 500 }
    )
  }
}

// POST /api/elite-registered-agent/ra-services/[id]
// Advance next_billing_date by one year (called after payment)
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    // Fetch the current service to get next_billing_date
    const raService = await serverApi.get<any>(`/ra-services/${id}`)

    const newNextBillingDate = advanceNextBillingDate(
      raService.next_billing_date
    )

    const updated = await serverApi.patch<any>(`/ra-services/${id}`, {
      next_billing_date: new Date(newNextBillingDate).toISOString().split('T')[0],
    })

    return NextResponse.json(updated)
  } catch (error: any) {
    console.error('Error advancing RA service billing date:', error)
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'RA service not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Failed to advance billing date' },
      { status: 500 }
    )
  }
}
