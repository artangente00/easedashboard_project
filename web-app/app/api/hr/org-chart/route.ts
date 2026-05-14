export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/hr/org-chart - Get organizational chart tree structure
 * Query params: department, status, classification, search
 */
export async function GET(request: NextRequest) {

  try {
    const { searchParams } = new URL(request.url)
    const department = searchParams.get('department')
    const status = searchParams.get('status')
    const classification = searchParams.get('classification')
    const search = searchParams.get('search')

    const params: Record<string, any> = {}

    if (department && department !== 'all') {
      params.department = department
    }

    if (status && status !== 'all') {
      params.employment_status = status
    }

    if (classification && classification !== 'all') {
      params.worker_classification = classification
    }

    if (search) {
      params.search = search
    }

    // TODO: Replace with appropriate FastAPI endpoint
    const orgChart = await serverApi.get('/hr/org-chart', params)

    return NextResponse.json(orgChart)
  } catch (error: any) {
    console.error('Error fetching org chart:', error)
    return NextResponse.json(
      { error: 'Failed to fetch org chart', details: error.message },
      { status: 500 }
    )
  }
}
