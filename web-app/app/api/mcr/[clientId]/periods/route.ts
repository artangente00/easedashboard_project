export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

// GET /api/mcr/:clientId/periods
// Returns all MCR periods for a client with summary statistics
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ clientId: string }> }
) {
  try {
    const resolvedParams = await params
    const clientId = resolvedParams.clientId

    const result = await serverApi.get(`/mcr/${clientId}/periods`)

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error fetching MCR periods:', error)
    return NextResponse.json(
      {
        error: error.message || 'Failed to fetch MCR periods',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      },
      { status: error.status || 500 }
    )
  }
}
