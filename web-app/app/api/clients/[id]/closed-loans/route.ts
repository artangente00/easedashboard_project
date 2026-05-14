export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/closed-loans
 * Fetch closed loans with optional filters
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
  
    const { id: clientId } = await params
    const { searchParams } = new URL(request.url)

    const start = searchParams.get('start')
    const end = searchParams.get('end')
    const audited = searchParams.get('audited')

    // Build query params for FastAPI
    const queryParams: Record<string, any> = {}
    if (start) queryParams.start = start
    if (end) queryParams.end = end
    if (audited !== null && audited !== undefined) queryParams.audited = audited

    // Fetch closed loans from FastAPI
    const result = await serverApi.get(`/clients/${clientId}/closed-loans`, queryParams)

    const closedLoans = Array.isArray(result) ? result : (result?.closedLoans || result?.items || [])

    return NextResponse.json({ closedLoans })
  } catch (error: any) {
    if (error?.status === 404) {
      return NextResponse.json(
        { error: 'Client not found' },
        { status: 404 }
      )
    }
    console.error('Error fetching closed loans:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch closed loans' },
      { status: 500 }
    )
  }
}
