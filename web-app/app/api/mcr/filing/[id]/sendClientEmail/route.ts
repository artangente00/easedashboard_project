export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

// POST /api/mcr/filing/:id/sendClientEmail
// Sets clientEmailSentAt = new Date()
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const filingId = params.id

    const result = await serverApi.post(`/mcr/filings/${filingId}/send-client-email`)

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error recording email sent:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to record email sent' },
      { status: error.status || 500 }
    )
  }
}
