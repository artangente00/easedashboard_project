export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/audit-hound/findings/[findingId]
 * Get a single audit finding with full details
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; findingId: string }> }
) {
  try {
    const { id: clientId, findingId } = await params

    const data = await serverApi.get(`/clients/${clientId}/audit-hound/findings/${findingId}`)

    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error fetching audit finding:', error)
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Audit finding not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Failed to fetch audit finding' },
      { status: 500 }
    )
  }
}

/**
 * PUT /api/clients/[id]/audit-hound/findings/[findingId]
 * Update an audit finding
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; findingId: string }> }
) {
  try {
    const { id: clientId, findingId } = await params
    const body = await request.json()

    const data = await serverApi.put(`/clients/${clientId}/audit-hound/findings/${findingId}`, body)

    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error updating audit finding:', error)
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Audit finding not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Failed to update audit finding' },
      { status: 500 }
    )
  }
}
