export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ stateCode: string }> }
) {
  try {
    const { stateCode } = await params
    const data = await serverApi.get(`/sos-filings/state/${stateCode}`)
    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error fetching state filings:', error)
    return NextResponse.json(
      { error: error?.body?.detail || error.message || 'Failed to fetch state filings' },
      { status: error?.status || 500 }
    )
  }
}
