export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { resolveCompleteFee } from '@/lib/elite-registered-agent/fee-resolution-service'
import { handleFilingRequestStatusChange } from '@/lib/elite-registered-agent/ra-billing-service'
import { syncQueueItemWithFilingRequest } from '@/lib/elite-registered-agent/filing-queue-service'
import type { UpdateFilingRequestInput } from '@/lib/types/elite-registered-agent'

// GET /api/elite-registered-agent/filing-requests/[id]
// Get a single filing request
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const filingRequest = await serverApi.get<any>(`/filing-requests/${id}`)

    if (!filingRequest) {
      return NextResponse.json(
        { error: 'Filing request not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(filingRequest)
  } catch (error: any) {
    console.error('Error fetching filing request:', error)
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Filing request not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Failed to fetch filing request' },
      { status: 500 }
    )
  }
}

// PUT /api/elite-registered-agent/filing-requests/[id]
// Update a filing request
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body: UpdateFilingRequestInput = await request.json()

    // Get existing filing request
    const existing = await serverApi.get<any>(`/filing-requests/${id}`)

    if (!existing) {
      return NextResponse.json(
        { error: 'Filing request not found' },
        { status: 404 }
      )
    }

    // If key parameters changed, recalculate fees
    const needsRecalculation =
      body.filing_type !== undefined ||
      body.jurisdiction !== undefined ||
      body.entity_type !== undefined ||
      body.domestic_or_foreign !== undefined ||
      body.expedite_level !== undefined ||
      body.delivery_method !== undefined

    let updateData: any = {
      ...body,
      // Convert dates if provided
      submitted_date: body.submitted_date
        ? new Date(body.submitted_date)
        : undefined,
      accepted_date: body.accepted_date
        ? new Date(body.accepted_date)
        : undefined,
      rejected_date: body.rejected_date
        ? new Date(body.rejected_date)
        : undefined,
    }

    // Remove undefined values
    Object.keys(updateData).forEach(
      key => updateData[key] === undefined && delete updateData[key]
    )

    // Recalculate fees if needed
    if (needsRecalculation) {
      const updatedRequest = { ...existing, ...updateData } as any
      try {
        const feeResolution = await resolveCompleteFee(updatedRequest)

        if (feeResolution) {
          updateData.fee_scenario_key = feeResolution.resolvedFee.scenario_key
          updateData.state_fee = feeResolution.resolvedFee.total_state_fee
          updateData.elite_margin = feeResolution.eliteMargin
          updateData.total_client_charge = feeResolution.totalClientCharge
        }
      } catch (feeError) {
        console.warn('Fee recalculation failed:', feeError)
      }
    }

    const updated = await serverApi.put<any>(`/filing-requests/${id}`, updateData)

    // Handle status changes that trigger billing or queue updates
    if (body.status && body.status !== existing.status) {
      // Handle billing for annual filings
      if (
        body.status === 'IN_PREPARATION' ||
        body.status === 'SUBMITTED_TO_STATE'
      ) {
        try {
          await handleFilingRequestStatusChange(id)
        } catch (error) {
          console.error(
            `Error handling filing request status change for ${id}:`,
            error
          )
          // Don't fail the request update if billing fails
        }
      }

      // Sync queue item status
      try {
        await syncQueueItemWithFilingRequest(id)
      } catch (error) {
        console.error(
          `Error syncing queue item for filing request ${id}:`,
          error
        )
        // Don't fail the request update if queue sync fails
      }
    }

    return NextResponse.json(updated)
  } catch (error: any) {
    console.error('Error updating filing request:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update filing request' },
      { status: 500 }
    )
  }
}

// DELETE /api/elite-registered-agent/filing-requests/[id]
// Delete a filing request (only if in DRAFT status)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const existing = await serverApi.get<any>(`/filing-requests/${id}`)

    if (!existing) {
      return NextResponse.json(
        { error: 'Filing request not found' },
        { status: 404 }
      )
    }

    // Only allow deletion if in DRAFT status
    if (existing.status !== 'DRAFT') {
      return NextResponse.json(
        { error: 'Can only delete filing requests in DRAFT status' },
        { status: 400 }
      )
    }

    await serverApi.delete(`/filing-requests/${id}`)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error deleting filing request:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to delete filing request' },
      { status: 500 }
    )
  }
}
