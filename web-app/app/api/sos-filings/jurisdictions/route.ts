export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(request: NextRequest) {
  try {
    const data = await serverApi.get('/sos-filings/jurisdictions')
    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error fetching SoS filing jurisdictions:', error)
    return NextResponse.json(
      { error: error?.body?.detail || error.message || 'Failed to fetch jurisdictions' },
      { status: error?.status || 500 }
    )
  }
}
