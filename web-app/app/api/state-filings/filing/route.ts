export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { computeIsLate } from '@/lib/state-filings-helpers'

// POST /api/state-filings/filing
// Creates a manual filing (for edge cases)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      periodId,
      clientId,
      licenseName,
      licenseOrderId,
      reportName,
      reportDueDate,
      ownerUserId,
      notes
    } = body

    if (!periodId || !clientId || !licenseName || !reportName || !reportDueDate) {
      return NextResponse.json(
        { error: 'Missing required fields: periodId, clientId, licenseName, reportName, reportDueDate' },
        { status: 400 }
      )
    }

    // Verify period exists
    let period: any
    try {
      period = await serverApi.get(`/state-filing-periods/${periodId}`)
    } catch (error: any) {
      if (error.status === 404) {
        return NextResponse.json(
          { error: 'Period not found' },
          { status: 404 }
        )
      }
      throw error
    }

    // Check if filing already exists for this license name in this period
    // TODO: Replace with appropriate FastAPI endpoint for checking existing filings
    const existingFilingsData = await serverApi.get('/state-filings', {
      period_id: periodId,
      license_name: licenseName
    })
    const existingFilings = existingFilingsData.items || existingFilingsData || []

    if (existingFilings.length > 0) {
      return NextResponse.json(
        { error: 'Filing already exists for this license in this period' },
        { status: 400 }
      )
    }

    // Always default to 'not_started' for new filings
    const filingStatus = 'not_started'

    // Compute isLate
    const isLate = computeIsLate(
      new Date(reportDueDate),
      filingStatus
    )

    // Create filing via FastAPI
    const filing = await serverApi.post('/state-filings', {
      period_id: periodId,
      client_id: clientId,
      license_name: licenseName,
      license_order_id: licenseOrderId || null,
      report_name: reportName,
      report_due_date: reportDueDate,
      status: filingStatus,
      is_late: isLate,
      owner_user_id: ownerUserId || null,
      notes: notes || null
    })

    // Create initial activity log entry
    await serverApi.post('/state-filing-activities', {
      filing_id: filing.id,
      action: `Filing created for ${licenseName} - ${period.year}`,
      details: 'Manual filing created'
    })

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
        createdAt: filing.created_at || null,
        updatedAt: filing.updated_at || null
      }
    }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating filing:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create filing' },
      { status: 500 }
    )
  }
}
