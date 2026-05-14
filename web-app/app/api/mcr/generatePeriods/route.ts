export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

// POST /api/mcr/generatePeriods
// Creates missing periods for a given client + year
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { clientId, year } = body

    if (!clientId || !year) {
      return NextResponse.json(
        { error: 'clientId and year are required' },
        { status: 400 }
      )
    }

    const result = await serverApi.post('/mcr/generate-periods', {
      clientId,
      year
    })

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error generating periods:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to generate periods' },
      { status: error.status || 500 }
    )
  }
}
