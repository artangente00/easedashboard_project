export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/tickets/related - Get tickets related to an object
 * Query params:
 *   - type: related_type (task, project, service, etc.)
 *   - id: related_id
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const relatedType = searchParams.get('type')
    const relatedId = searchParams.get('id')

    if (!relatedType || !relatedId) {
      return NextResponse.json(
        { error: 'type and id query parameters are required' },
        { status: 400 }
      )
    }

    const data = await serverApi.get<any>('/tickets/by-related', {
      type: relatedType,
      id: relatedId,
    })
    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error fetching related tickets:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch related tickets' },
      { status: error.status || 500 }
    )
  }
}
