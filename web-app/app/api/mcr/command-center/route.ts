export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

// GET /api/mcr/command-center
// Returns all clients with MCR_STATE_FILING service and their filing status for current period
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const params: Record<string, string> = {}

    const yearParam = searchParams.get('year')
    const quarterParam = searchParams.get('quarter')

    if (yearParam) params.year = yearParam
    if (quarterParam) params.quarter = quarterParam

    const result = await serverApi.get('/mcr/command-center', params)

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error in GET /api/mcr/command-center:', error)
    return NextResponse.json(
      {
        error: error.message || 'Failed to fetch MCR command center data',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      },
      { status: error.status || 500 }
    )
  }
}
