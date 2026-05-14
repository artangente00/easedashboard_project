export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

// POST /api/mcr/:clientId/:year/:quarter/sendClientEmail
// Sends MCR confirmation email to client when all filings are accepted
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ clientId: string; year: string; quarter: string }> }
) {
  try {
    const resolvedParams = await params
    const clientId = resolvedParams.clientId
    const year = resolvedParams.year
    const quarter = resolvedParams.quarter

    // Forward the request body (may contain cc emails)
    const body = await request.json().catch(() => ({}))

    const result = await serverApi.post(`/mcr/${clientId}/${year}/${quarter}/send-client-email`, body)

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error sending MCR confirmation email:', error)
    return NextResponse.json(
      {
        error: error.message || 'Failed to send email',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      },
      { status: error.status || 500 }
    )
  }
}
