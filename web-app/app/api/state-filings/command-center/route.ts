export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { computeIsLate } from '@/lib/state-filings-helpers'

// GET /api/state-filings/command-center
// Returns all clients with state-filings service and their filing status for current year
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const yearParam = searchParams.get('year')

    // Determine period - default to current year
    const currentYear = new Date().getFullYear()
    const year = yearParam ? parseInt(yearParam) : currentYear

    if (isNaN(year) || year < 2000 || year > 2100) {
      return NextResponse.json(
        { error: 'Invalid year. Must be between 2000 and 2100' },
        { status: 400 }
      )
    }

    // Get all clients with state-filings service
    const clientServicesData = await serverApi.get('/client-services', {
      service_id: 'state-filings'
    })
    const clientServices = clientServicesData.items || clientServicesData || []

    const clientIds = clientServices
      .filter((cs: any) => cs.client_id)
      .map((cs: any) => cs.client_id)

    console.log(`[State Filings Command Center] Found ${clientIds.length} clients with state-filings service`)

    if (clientIds.length === 0) {
      return NextResponse.json({
        clients: [],
        metrics: {
          totalClients: 0,
          clientsWithLateFilings: 0,
          clientsIncomplete: 0,
          overallCompletionRate: 0
        },
        currentPeriod: {
          year
        }
      })
    }

    // Get all state filing periods for these clients for the specified year
    // TODO: Replace with appropriate FastAPI endpoint that supports filtering by multiple client_ids
    const periods: any[] = []
    for (const clientId of clientIds) {
      try {
        const period = await serverApi.get(`/state-filing-periods/${clientId}/${year}`)
        if (period) {
          periods.push(period)
        }
      } catch (error: any) {
        // Period may not exist for this client/year, skip
        if (error.status !== 404) {
          console.warn(`Error fetching period for client ${clientId}:`, error.message)
        }
      }
    }

    // Build client data with filing status
    const clients = periods.map((period: any) => {
      const filings = period.filings || []
      const totalFilings = filings.length
      const acceptedFilings = filings.filter((f: any) => f.status === 'accepted').length
      const lateFilings = filings.filter((f: any) => f.is_late).length
      const hasLateFilings = lateFilings > 0
      const allAccepted = totalFilings > 0 && acceptedFilings === totalFilings

      // Determine overall status
      let overallStatus: 'complete' | 'in_progress' | 'late' | 'not_started'
      if (totalFilings === 0) {
        overallStatus = 'not_started'
      } else if (hasLateFilings) {
        overallStatus = 'late'
      } else if (allAccepted) {
        overallStatus = 'complete'
      } else {
        overallStatus = 'in_progress'
      }

      // Find earliest due date
      const dueDates = filings
        .map((f: any) => f.report_due_date)
        .filter((d: any) => d !== null)
        .map((d: string) => new Date(d))
        .sort((a: Date, b: Date) => a.getTime() - b.getTime())

      const earliestDueDate = dueDates.length > 0 ? dueDates[0].toISOString() : null

      return {
        clientId: period.client_id,
        clientName: period.client?.name || period.clients?.name || 'Unknown Client',
        clientLogo: period.client?.logo || period.clients?.logo || null,
        currentPeriod: {
          year: period.year
        },
        overallStatus,
        summary: {
          totalFilings,
          accepted: acceptedFilings,
          late: lateFilings,
          completionPercent: totalFilings > 0 ? Math.round((acceptedFilings / totalFilings) * 100) : 0
        },
        earliestDueDate,
        filings: filings.map((f: any) => ({
          id: f.id,
          licenseName: f.license_name,
          reportName: f.report_name,
          status: f.status,
          dueDate: typeof f.report_due_date === 'string' ? f.report_due_date.split('T')[0] : new Date(f.report_due_date).toISOString().split('T')[0],
          filedDate: f.filed_date ? (typeof f.filed_date === 'string' ? f.filed_date.split('T')[0] : new Date(f.filed_date).toISOString().split('T')[0]) : null,
          isLate: f.is_late
        }))
      }
    })

    // Calculate metrics
    const totalClients = clients.length
    const clientsWithLateFilings = clients.filter(c => c.overallStatus === 'late').length
    const clientsIncomplete = clients.filter(c =>
      c.overallStatus !== 'complete' && c.summary.totalFilings > 0
    ).length
    const completedClients = clients.filter(c => c.overallStatus === 'complete').length
    const overallCompletionRate = totalClients > 0
      ? Math.round((completedClients / totalClients) * 100)
      : 0

    return NextResponse.json({
      clients,
      metrics: {
        totalClients,
        clientsWithLateFilings,
        clientsIncomplete,
        overallCompletionRate
      },
      currentPeriod: {
        year
      }
    })
  } catch (error: any) {
    console.error('Error in state filings command center:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch command center data' },
      { status: 500 }
    )
  }
}
