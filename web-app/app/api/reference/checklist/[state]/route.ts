export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(
  _request: NextRequest,
  { params }: { params: { state: string } }
) {
  try {
    const result = await serverApi.get(`/reference/checklist/${encodeURIComponent(params.state)}`)
    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error fetching checklist:', error)
    return NextResponse.json(
      { error: 'Failed to fetch checklist', details: error.message },
      { status: 500 }
    )
  }
}
