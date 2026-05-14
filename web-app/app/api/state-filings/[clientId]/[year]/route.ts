export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { getPeriodDates, generateFilingsForPeriod, computeIsLate } from '@/lib/state-filings-helpers'

// GET /api/state-filings/:clientId/:year
// Returns StateFilingPeriod and all associated StateFilings
// Auto-creates period if missing
// Auto-generates filings based on client's company licenses that match requirements
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ clientId: string; year: string }> }
) {
  try {
    const resolvedParams = await params
    const clientId = resolvedParams.clientId
    const year = parseInt(resolvedParams.year)

    if (isNaN(year) || year < 2000 || year > 2100) {
      return NextResponse.json(
        { error: 'Invalid year. Must be between 2000 and 2100' },
        { status: 400 }
      )
    }

    // Get period dates for the year
    const { periodStart, periodEnd } = getPeriodDates(year)

    // Try to get existing period from FastAPI
    let period: any = null
    try {
      period = await serverApi.get(`/state-filing-periods/${clientId}/${year}`)
    } catch (error: any) {
      if (error.status !== 404) throw error
    }

    // Auto-create period if missing
    if (!period) {
      period = await serverApi.post('/state-filing-periods', {
        client_id: clientId,
        year: year,
        period_start: periodStart.toISOString(),
        period_end: periodEnd.toISOString()
      })
    }

    // Get client's company license orders
    const companyLicenseOrders = await serverApi.get(`/company-license-orders`, {
      client_id: clientId
    })
    const licenseOrders = companyLicenseOrders.items || companyLicenseOrders || []

    // Get existing filings for this period
    const existingFilings = period.filings || []
    const existingLicenseNames = new Set(existingFilings.map((f: any) => f.license_name))

    // Generate filings for matching licenses
    const filingsToCreate = generateFilingsForPeriod(
      clientId,
      year,
      period.id,
      licenseOrders.map((lo: any) => ({
        license_name: lo.license_name,
        id: lo.id,
        state: lo.state
      }))
    )

    // Filter out filings that already exist
    const newFilings = filingsToCreate.filter(
      f => !existingLicenseNames.has(f.license_name)
    )

    // Create new filings one by one so we can create activity logs
    if (newFilings.length > 0) {
      for (const filingData of newFilings) {
        const createdFiling = await serverApi.post('/state-filings', {
          period_id: filingData.period_id,
          client_id: filingData.client_id,
          license_name: filingData.license_name,
          license_order_id: filingData.license_order_id,
          report_name: filingData.report_name,
          report_due_date: filingData.report_due_date,
          status: filingData.status,
          is_late: filingData.is_late
        })

        // Create activity log entry
        await serverApi.post('/state-filing-activities', {
          filing_id: createdFiling.id,
          action: 'Filing created',
          details: `Auto-generated filing for ${filingData.license_name} - ${filingData.report_name}`
        })
      }
    }

    // Re-fetch period with all filings (including newly created ones)
    const finalPeriod = await serverApi.get(`/state-filing-periods/${clientId}/${year}`)

    if (!finalPeriod) {
      return NextResponse.json(
        { error: 'Failed to fetch period' },
        { status: 500 }
      )
    }

    // Update is_late for all filings (in case dates have changed)
    const filings = finalPeriod.filings || []
    for (const filing of filings) {
      const shouldBeLate = computeIsLate(filing.report_due_date, filing.status)

      if (filing.is_late !== shouldBeLate) {
        await serverApi.patch(`/state-filings/${filing.id}`, { is_late: shouldBeLate })
      }
    }

    // Fetch final version with updated is_late values
    const refreshedPeriod = await serverApi.get(`/state-filing-periods/${clientId}/${year}`)

    // Map to response format
    const mappedFilings = (refreshedPeriod?.filings || []).map((f: any) => ({
      id: f.id,
      periodId: f.period_id,
      clientId: f.client_id,
      licenseName: f.license_name,
      licenseOrderId: f.license_order_id,
      reportName: f.report_name,
      reportDueDate: typeof f.report_due_date === 'string' ? f.report_due_date.split('T')[0] : new Date(f.report_due_date).toISOString().split('T')[0],
      status: f.status,
      filedDate: f.filed_date ? (typeof f.filed_date === 'string' ? f.filed_date.split('T')[0] : new Date(f.filed_date).toISOString().split('T')[0]) : null,
      isLate: f.is_late,
      confirmationNumber: f.confirmation_number,
      ownerUserId: f.owner_user_id,
      ownerName: f.owner ? `${f.owner.first_name || ''} ${f.owner.last_name || ''}`.trim() : null,
      clientEmailSentAt: f.client_email_sent_at || null,
      notes: f.notes,
      attachments: (f.attachments || []).map((a: any) => ({
        id: a.id,
        filingId: a.filing_id,
        type: a.type,
        fileName: a.file_name,
        filePath: a.file_path,
        fileSize: a.file_size,
        fileType: a.file_type,
        uploadedAt: a.created_at || null
      })),
      activityLog: (f.activities || []).map((a: any) => ({
        id: a.id,
        filingId: a.filing_id,
        timestamp: a.timestamp || null,
        action: a.action,
        details: a.details,
        userId: a.user_id,
        userName: a.user ? `${a.user.first_name || ''} ${a.user.last_name || ''}`.trim() : null
      })),
      createdAt: f.created_at || null,
      updatedAt: f.updated_at || null
    }))

    const periodStart2 = typeof refreshedPeriod.period_start === 'string' ? refreshedPeriod.period_start.split('T')[0] : new Date(refreshedPeriod.period_start).toISOString().split('T')[0]
    const periodEnd2 = typeof refreshedPeriod.period_end === 'string' ? refreshedPeriod.period_end.split('T')[0] : new Date(refreshedPeriod.period_end).toISOString().split('T')[0]

    return NextResponse.json({
      period: {
        id: refreshedPeriod.id,
        clientId: refreshedPeriod.client_id,
        year: refreshedPeriod.year,
        periodStart: periodStart2,
        periodEnd: periodEnd2,
        createdAt: refreshedPeriod.created_at || null,
        updatedAt: refreshedPeriod.updated_at || null
      },
      filings: mappedFilings
    })
  } catch (error: any) {
    console.error('Error in GET /api/state-filings/[clientId]/[year]:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch state filings' },
      { status: 500 }
    )
  }
}
