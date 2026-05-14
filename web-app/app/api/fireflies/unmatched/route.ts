export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/fireflies/unmatched
 * List Fireflies transcripts with no matched client.
 */
export async function GET(request: NextRequest) {
  try {
    const result = await serverApi.get('/fireflies/unmatched')
    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error fetching unmatched Fireflies meetings:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch unmatched meetings' },
      { status: error.status || 500 }
    )
  }
}
