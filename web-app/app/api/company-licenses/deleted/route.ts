export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/company-licenses/deleted - Get all deleted (soft-deleted) licenses
 * Query params: state, status, search
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)

    const params: Record<string, string> = {}
    const state = searchParams.get('state')
    const status = searchParams.get('status')
    const search = searchParams.get('search')

    if (state) params.state = state
    if (status) params.status = status
    if (search) params.search = search

    const licenses = await serverApi.get('/company-licenses/deleted', params)

    return NextResponse.json(licenses)
  } catch (error: any) {
    console.error('Error fetching deleted licenses:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch deleted licenses' },
      { status: 500 }
    )
  }
}
