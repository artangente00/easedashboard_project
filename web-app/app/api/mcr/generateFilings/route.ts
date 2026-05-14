export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

// POST /api/mcr/generateFilings
// Creates missing filings for a period based on licenses
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { periodId, licenses } = body

    if (!periodId) {
      return NextResponse.json(
        { error: 'periodId is required' },
        { status: 400 }
      )
    }

    const result = await serverApi.post('/mcr/generate-filings', {
      periodId,
      licenses
    })

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error generating filings:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to generate filings' },
      { status: error.status || 500 }
    )
  }
}
