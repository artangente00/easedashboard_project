export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

// GET /api/mcr/:clientId/:year/:quarter
// Returns McrPeriod and all associated McrFilings
// Auto-creates period if missing
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ clientId: string; year: string; quarter: string }> }
) {
  try {
    const resolvedParams = await params
    const clientId = resolvedParams.clientId
    const year = resolvedParams.year
    const quarter = resolvedParams.quarter

    if (!['Q1', 'Q2', 'Q3', 'Q4'].includes(quarter)) {
      return NextResponse.json(
        { error: 'Invalid quarter. Must be Q1, Q2, Q3, or Q4' },
        { status: 400 }
      )
    }

    const result = await serverApi.get(`/mcr/${clientId}/${year}/${quarter}`)

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error fetching MCR data:', error)
    return NextResponse.json(
      {
        error: error.message || 'Failed to fetch MCR data',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      },
      { status: error.status || 500 }
    )
  }
}
