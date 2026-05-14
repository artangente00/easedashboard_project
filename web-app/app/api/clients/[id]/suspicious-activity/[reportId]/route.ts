export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

// Helper function to validate UUID and convert empty strings to null
function validateUUID(value: string | null | undefined): string | null {
  if (!value || typeof value !== 'string' || value.trim() === '') {
    return null
  }
  // Basic UUID validation (format: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx)
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
  return uuidRegex.test(value.trim()) ? value.trim() : null
}

/**
 * GET /api/clients/[id]/suspicious-activity/[reportId]
 * Get a single suspicious activity report with all details
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; reportId: string }> }
) {
  try {
    const { id: clientId, reportId } = await params

    const result = await serverApi.get(`/clients/${clientId}/suspicious-activity/${reportId}`)
    const report = result.report || result

    if (!report) {
      return NextResponse.json(
        { error: 'Report not found' },
        { status: 404 }
      )
    }

    // Calculate days to deadline
    const now = new Date()
    const deadline = new Date(report.sar_deadline)
    const diffTime = deadline.getTime() - now.getTime()
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

    let daysToDeadline: string
    let deadlineStatus: 'normal' | 'warning' | 'overdue' | 'filed'
    let filedAfterDeadline = false

    if (report.sar_filed) {
      daysToDeadline = 'Filed on time'
      deadlineStatus = 'filed'

      if (report.date_sar_filed && new Date(report.date_sar_filed) > deadline) {
        const overdueDays = Math.ceil((new Date(report.date_sar_filed).getTime() - deadline.getTime()) / (1000 * 60 * 60 * 24))
        daysToDeadline = `Filed ${overdueDays} day${overdueDays !== 1 ? 's' : ''} late`
        filedAfterDeadline = true
      }
    } else if (diffDays < 0) {
      daysToDeadline = `Overdue by ${Math.abs(diffDays)} day${Math.abs(diffDays) !== 1 ? 's' : ''}`
      deadlineStatus = 'overdue'
    } else if (diffDays <= 7) {
      daysToDeadline = `${diffDays} day${diffDays !== 1 ? 's' : ''} left`
      deadlineStatus = 'warning'
    } else {
      daysToDeadline = `${diffDays} days left`
      deadlineStatus = 'normal'
    }

    return NextResponse.json({
      report: {
        ...report,
        daysToDeadline,
        deadlineStatus,
        filedAfterDeadline,
      },
    })
  } catch (error: any) {
    console.error('Error fetching suspicious activity report:', error)

    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Report not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(
      { error: error.message || 'Failed to fetch suspicious activity report' },
      { status: error.status || 500 }
    )
  }
}

/**
 * PUT /api/clients/[id]/suspicious-activity/[reportId]
 * Update a suspicious activity report
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; reportId: string }> }
) {
  try {
    const { id: clientId, reportId } = await params
    const body = await request.json()

    // Get existing report to track changes
    let existingReport: any
    try {
      const existingResult = await serverApi.get(`/clients/${clientId}/suspicious-activity/${reportId}`)
      existingReport = existingResult.report || existingResult
    } catch (fetchError: any) {
      if (fetchError.status === 404) {
        return NextResponse.json(
          { error: 'Report not found' },
          { status: 404 }
        )
      }
      throw fetchError
    }

    // Recalculate SAR deadline if date of activity changed
    let sarDeadline = new Date(existingReport.sar_deadline)
    if (body.dateOfSuspiciousActivity) {
      const dateOfActivity = new Date(body.dateOfSuspiciousActivity)
      sarDeadline = new Date(dateOfActivity)
      sarDeadline.setDate(sarDeadline.getDate() + 30)
    }

    // Determine status
    let sarStatus = existingReport.sar_status
    const sarFiled = body.sarFiled !== undefined ? body.sarFiled : existingReport.sar_filed
    const sarRequired = body.sarRequired !== undefined ? body.sarRequired : existingReport.sar_required

    if (sarFiled) {
      sarStatus = 'SAR_FILED'
    } else if (sarRequired === false) {
      sarStatus = 'NO_SAR_REQUIRED'
    } else if (sarRequired === true) {
      sarStatus = 'SAR_REQUIRED'
    } else {
      sarStatus = 'OPEN'
    }

    const now = new Date()
    if (now > sarDeadline && !sarFiled) {
      sarStatus = 'OVERDUE'
    }

    // Build update data with snake_case for FastAPI
    const updateData: any = {}
    if (body.loanNumber !== undefined) updateData.loan_number = body.loanNumber
    if (body.dateOfSuspiciousActivity !== undefined) updateData.date_of_suspicious_activity = new Date(body.dateOfSuspiciousActivity).toISOString()
    if (body.suspectNames !== undefined) updateData.suspect_names = body.suspectNames
    if (body.propertyState !== undefined) updateData.property_state = body.propertyState
    if (body.reportedById !== undefined) {
      updateData.reported_by_id = validateUUID(body.reportedById)
    }
    if (body.typeOfActivity !== undefined) updateData.type_of_activity = body.typeOfActivity
    if (body.amountInvolved !== undefined) updateData.amount_involved = body.amountInvolved ? parseFloat(body.amountInvolved) : null
    if (body.narrativeSummary !== undefined) updateData.narrative_summary = body.narrativeSummary
    if (body.sarFiled !== undefined) updateData.sar_filed = body.sarFiled
    if (body.sarRequired !== undefined) updateData.sar_required = body.sarRequired
    if (body.dateSarFiled !== undefined) updateData.date_sar_filed = body.dateSarFiled ? new Date(body.dateSarFiled).toISOString() : null
    if (body.sarIdNumber !== undefined) updateData.sar_id_number = body.sarIdNumber
    if (body.sarFilingConfirmationNumber !== undefined) updateData.sar_filing_confirmation_number = body.sarFilingConfirmationNumber

    updateData.sar_deadline = sarDeadline.toISOString()
    updateData.sar_status = sarStatus

    // Pass updatedById for log tracking on the backend
    if (body.updatedById) updateData.updated_by_id = validateUUID(body.updatedById)

    // Update report via FastAPI
    const result = await serverApi.put(`/clients/${clientId}/suspicious-activity/${reportId}`, updateData)
    const report = result.report || result

    // Check if SAR was filed after deadline
    let filedAfterDeadline = false
    if (report.date_sar_filed && report.sar_filed) {
      if (new Date(report.date_sar_filed) > sarDeadline) {
        filedAfterDeadline = true
      }
    }

    return NextResponse.json({
      report,
      filedAfterDeadline,
    })
  } catch (error: any) {
    console.error('Error updating suspicious activity report:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update suspicious activity report' },
      { status: error.status || 500 }
    )
  }
}

/**
 * DELETE /api/clients/[id]/suspicious-activity/[reportId]
 * Delete a suspicious activity report
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; reportId: string }> }
) {
  try {
    const { id: clientId, reportId } = await params

    // Delete report via FastAPI (cascade will handle documents and logs)
    await serverApi.delete(`/clients/${clientId}/suspicious-activity/${reportId}`)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error deleting suspicious activity report:', error)

    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Report not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(
      { error: error.message || 'Failed to delete suspicious activity report' },
      { status: error.status || 500 }
    )
  }
}
