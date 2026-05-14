export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { computeIsLate } from '@/lib/state-filings-helpers'

// GET /api/state-filings/filing/:id
// Get single filing details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const resolvedParams = await params
    const filingId = resolvedParams.id

    let filing: any
    try {
      filing = await serverApi.get(`/state-filings/${filingId}`)
    } catch (error: any) {
      if (error.status === 404) {
        return NextResponse.json(
          { error: 'Filing not found' },
          { status: 404 }
        )
      }
      throw error
    }

    return NextResponse.json({
      filing: {
        id: filing.id,
        periodId: filing.period_id,
        clientId: filing.client_id,
        licenseName: filing.license_name,
        licenseOrderId: filing.license_order_id,
        reportName: filing.report_name,
        reportDueDate: typeof filing.report_due_date === 'string' ? filing.report_due_date.split('T')[0] : new Date(filing.report_due_date).toISOString().split('T')[0],
        status: filing.status,
        filedDate: filing.filed_date ? (typeof filing.filed_date === 'string' ? filing.filed_date.split('T')[0] : new Date(filing.filed_date).toISOString().split('T')[0]) : null,
        isLate: filing.is_late,
        confirmationNumber: filing.confirmation_number,
        ownerUserId: filing.owner_user_id,
        ownerName: filing.owner ? `${filing.owner.first_name || ''} ${filing.owner.last_name || ''}`.trim() : null,
        clientEmailSentAt: filing.client_email_sent_at || null,
        notes: filing.notes,
        attachments: (filing.attachments || []).map((a: any) => ({
          id: a.id,
          filingId: a.filing_id,
          type: a.type,
          fileName: a.file_name,
          filePath: a.file_path,
          fileSize: a.file_size,
          fileType: a.file_type,
          uploadedAt: a.created_at || null
        })),
        activityLog: (filing.activities || []).map((a: any) => ({
          id: a.id,
          filingId: a.filing_id,
          timestamp: a.timestamp || null,
          action: a.action,
          details: a.details,
          userId: a.user_id,
          userName: a.user ? `${a.user.first_name || ''} ${a.user.last_name || ''}`.trim() : null
        })),
        createdAt: filing.created_at || null,
        updatedAt: filing.updated_at || null
      }
    })
  } catch (error: any) {
    console.error('Error fetching filing:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch filing' },
      { status: 500 }
    )
  }
}

// PATCH /api/state-filings/filing/:id
// Updates a filing and recomputes isLate
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const resolvedParams = await params
    const filingId = resolvedParams.id
    const body = await request.json()

    // Get current filing
    let currentFiling: any
    try {
      currentFiling = await serverApi.get(`/state-filings/${filingId}`)
    } catch (error: any) {
      if (error.status === 404) {
        return NextResponse.json(
          { error: 'Filing not found' },
          { status: 404 }
        )
      }
      throw error
    }

    // Prepare update data
    const updateData: any = {}

    if (body.status !== undefined) updateData.status = body.status
    if (body.filedDate !== undefined) updateData.filed_date = body.filedDate || null
    if (body.confirmationNumber !== undefined) updateData.confirmation_number = body.confirmationNumber || null
    if (body.notes !== undefined) updateData.notes = body.notes || null
    if (body.ownerUserId !== undefined) updateData.owner_user_id = body.ownerUserId || null
    if (body.reportDueDate !== undefined) {
      updateData.report_due_date = body.reportDueDate
    }

    // Compute isLate
    const newStatus = body.status || currentFiling.status
    const dueDate = body.reportDueDate ? new Date(body.reportDueDate) : currentFiling.report_due_date
    updateData.is_late = computeIsLate(dueDate, newStatus)

    // Update filing via FastAPI
    const updatedFiling = await serverApi.patch(`/state-filings/${filingId}`, updateData)

    // Log status change if status changed
    if (body.status && body.status !== currentFiling.status) {
      const statusLabel = getStatusLabel(body.status)
      await serverApi.post('/state-filing-activities', {
        filing_id: filingId,
        user_id: body.userId || null,
        action: `Status changed to "${statusLabel}"`,
        details: body.statusChangeDetails || null
      })
    }

    return NextResponse.json({
      filing: {
        id: updatedFiling.id,
        periodId: updatedFiling.period_id,
        clientId: updatedFiling.client_id,
        licenseName: updatedFiling.license_name,
        licenseOrderId: updatedFiling.license_order_id,
        reportName: updatedFiling.report_name,
        reportDueDate: typeof updatedFiling.report_due_date === 'string' ? updatedFiling.report_due_date.split('T')[0] : new Date(updatedFiling.report_due_date).toISOString().split('T')[0],
        status: updatedFiling.status,
        filedDate: updatedFiling.filed_date ? (typeof updatedFiling.filed_date === 'string' ? updatedFiling.filed_date.split('T')[0] : new Date(updatedFiling.filed_date).toISOString().split('T')[0]) : null,
        isLate: updatedFiling.is_late,
        confirmationNumber: updatedFiling.confirmation_number,
        ownerUserId: updatedFiling.owner_user_id,
        ownerName: updatedFiling.owner ? `${updatedFiling.owner.first_name || ''} ${updatedFiling.owner.last_name || ''}`.trim() : null,
        clientEmailSentAt: updatedFiling.client_email_sent_at || null,
        notes: updatedFiling.notes,
        attachments: (updatedFiling.attachments || []).map((a: any) => ({
          id: a.id,
          filingId: a.filing_id,
          type: a.type,
          fileName: a.file_name,
          filePath: a.file_path,
          fileSize: a.file_size,
          fileType: a.file_type,
          uploadedAt: a.created_at || null
        })),
        activityLog: (updatedFiling.activities || []).map((a: any) => ({
          id: a.id,
          filingId: a.filing_id,
          timestamp: a.timestamp || null,
          action: a.action,
          details: a.details,
          userId: a.user_id,
          userName: a.user ? `${a.user.first_name || ''} ${a.user.last_name || ''}`.trim() : null
        })),
        createdAt: updatedFiling.created_at || null,
        updatedAt: updatedFiling.updated_at || null
      }
    })
  } catch (error: any) {
    console.error('Error updating filing:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update filing' },
      { status: 500 }
    )
  }
}

function getStatusLabel(status: string): string {
  const statusMap: Record<string, string> = {
    not_required: 'Not Required',
    not_started: 'Not Started',
    in_progress_data: 'In Progress - Data Collection',
    internal_sanity_check: 'Sanity Check / Internal Review',
    awaiting_client_confirmation: 'Awaiting Client Confirmation',
    ready_to_file: 'Ready to File',
    filed_pending_acceptance: 'Filed - Pending Acceptance',
    accepted: 'Accepted',
    rejected_needs_correction: 'Rejected / Needs Correction',
    late: 'Late'
  }
  return statusMap[status] || status
}
