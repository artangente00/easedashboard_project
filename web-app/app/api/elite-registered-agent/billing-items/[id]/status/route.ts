export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

// Helper function to sync billing status to linked task
// This ensures that whenever billing_status changes, the task status is updated
async function syncBillingStatusToTask(
  raServiceId: string,
  billingStatus: string
): Promise<void> {
  try {
    console.log(`[syncBillingStatusToTask] Syncing billing status "${billingStatus}" to task for RA service ${raServiceId}`)

    // Get the RA service to find its task_id
    const raService = await serverApi.get<any>(`/ra-services/${raServiceId}`)

    if (!raService?.task_id) {
      console.log(`[syncBillingStatusToTask] RA service ${raServiceId} has no linked task_id, skipping sync`)
      return
    }

    // Get the task to check if it's a Compliance Operations task
    // TODO: Replace with appropriate FastAPI endpoint
    const task = await serverApi.get<any>(`/tasks/${raService.task_id}`)

    if (!task) {
      console.log(`[syncBillingStatusToTask] Task ${raService.task_id} not found, skipping sync`)
      return
    }

    // Only sync if it's a Compliance Operations task
    if (!task.isInternal || task.internalTaskType !== 'COMPLIANCE_OPERATIONS') {
      console.log(`[syncBillingStatusToTask] Task ${task.id} is not a Compliance Operations task, skipping sync`)
      return
    }

    // Map billing status to task status
    const billingToTaskStatusMap: Record<string, string> = {
      'Ready for Billing': 'READY_FOR_BILLING',
      'Invoice Created': 'INVOICE_CREATED',
      'Invoice Sent': 'INVOICE_SENT',
      'Payment Pending': 'PAYMENT_PENDING',
      'Paid / Closed': 'PAID_CLOSED',
      'Disputed / Adjustment Needed': 'DISPUTED_ADJUSTMENT_NEEDED',
      'Internal Review / Hold': 'INTERNAL_REVIEW_HOLD',
      // Also handle enum format
      'READY_FOR_BILLING': 'READY_FOR_BILLING',
      'INVOICE_CREATED': 'INVOICE_CREATED',
      'INVOICE_SENT': 'INVOICE_SENT',
      'PAYMENT_PENDING': 'PAYMENT_PENDING',
      'PAID_CLOSED': 'PAID_CLOSED',
      'DISPUTED_ADJUSTMENT_NEEDED': 'DISPUTED_ADJUSTMENT_NEEDED',
      'INTERNAL_REVIEW_HOLD': 'INTERNAL_REVIEW_HOLD',
    }

    const taskStatus = billingToTaskStatusMap[billingStatus] || null

    if (!taskStatus) {
      console.warn(`[syncBillingStatusToTask] No task status mapping found for billing status "${billingStatus}"`)
      return
    }

    if (taskStatus !== task.status) {
      await serverApi.patch(`/tasks/${task.id}`, { status: taskStatus })

      console.log(`[syncBillingStatusToTask] Successfully updated task ${task.id} status from "${task.status}" to "${taskStatus}" based on billing status "${billingStatus}"`)
    } else {
      console.log(`[syncBillingStatusToTask] Task ${task.id} status is already "${taskStatus}", no update needed`)
    }
  } catch (error: any) {
    console.error('[syncBillingStatusToTask] Error syncing billing status to task:', error)
    // Don't throw - this is a background sync operation
  }
}

// Valid status values (both enum and text formats)
const validStatuses = [
  'Ready for Billing',
  'Invoice Created',
  'Invoice Sent',
  'Payment Pending',
  'Paid / Closed',
  'Disputed / Adjustment Needed',
  'Internal Review / Hold',
  // Also accept enum values for backward compatibility
  'READY_FOR_BILLING',
  'INVOICE_CREATED',
  'INVOICE_SENT',
  'PAYMENT_PENDING',
  'PAID_CLOSED',
  'DISPUTED_ADJUSTMENT_NEEDED',
  'INTERNAL_REVIEW_HOLD',
]

// Map frontend status strings to database values (use text format since DB has TEXT column)
const statusToDbValue: Record<string, string> = {
  'Ready for Billing': 'Ready for Billing',
  'Invoice Created': 'Invoice Created',
  'Invoice Sent': 'Invoice Sent',
  'Payment Pending': 'Payment Pending',
  'Paid / Closed': 'Paid / Closed',
  'Disputed / Adjustment Needed': 'Disputed / Adjustment Needed',
  'Internal Review / Hold': 'Internal Review / Hold',
  // Map enum values to text (for backward compatibility)
  'READY_FOR_BILLING': 'Ready for Billing',
  'INVOICE_CREATED': 'Invoice Created',
  'INVOICE_SENT': 'Invoice Sent',
  'PAYMENT_PENDING': 'Payment Pending',
  'PAID_CLOSED': 'Paid / Closed',
  'DISPUTED_ADJUSTMENT_NEEDED': 'Disputed / Adjustment Needed',
  'INTERNAL_REVIEW_HOLD': 'Internal Review / Hold',
}

// PUT /api/elite-registered-agent/billing-items/[id]/status
// Update the billing status of a billing item
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { status } = body

    if (!status) {
      return NextResponse.json(
        { error: 'Status is required' },
        { status: 400 }
      )
    }

    // Validate status
    if (!validStatuses.includes(status)) {
      return NextResponse.json(
        { error: `Invalid status: ${status}` },
        { status: 400 }
      )
    }

    // Map to database value (text format)
    const dbStatusValue = statusToDbValue[status] || status

    // Update billing item status via FastAPI
    const billingItem = await serverApi.patch<any>(`/billing-items/${id}/status`, {
      billing_status: dbStatusValue,
    })

    if (!billingItem) {
      return NextResponse.json(
        { error: 'Billing item not found' },
        { status: 404 }
      )
    }

    // If this billing item is linked to an RA service, sync the billing status to the linked task
    if (billingItem.ra_service_id) {
      console.log(`[PUT /api/elite-registered-agent/billing-items/[id]/status] Billing item ${id} is linked to RA service ${billingItem.ra_service_id}, syncing to task...`)
      await syncBillingStatusToTask(billingItem.ra_service_id, dbStatusValue)
    } else {
      console.log(`[PUT /api/elite-registered-agent/billing-items/[id]/status] Billing item ${id} is not linked to an RA service, skipping task status sync`)
    }

    return NextResponse.json({
      success: true,
      billingItem,
      message: 'Status updated successfully'
    })
  } catch (error: any) {
    console.error('Error updating billing item status:', error)
    console.error('Error details:', {
      message: error.message,
      status: error.status,
    })

    return NextResponse.json(
      {
        error: error.message || 'Failed to update status',
        details: process.env.NODE_ENV === 'development' ? {
          message: error.message,
          status: error.status,
        } : undefined
      },
      { status: 500 }
    )
  }
}
