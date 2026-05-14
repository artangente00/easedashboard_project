export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const data = await serverApi.post('/sos-filings', body)
    return NextResponse.json(data, { status: 201 })
  } catch (error: any) {
    console.error('Error creating SoS filing:', error)
    return NextResponse.json(
      { error: error?.body?.detail || error.message || 'Failed to create filing' },
      { status: error?.status || 500 }
    )
  }
}
