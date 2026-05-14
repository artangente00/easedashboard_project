export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/dbas - Get all DBAs for a client
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    // Fetch DBAs from FastAPI
    const dbas = await serverApi.get(`/clients/${id}/dbas`)

    return NextResponse.json(dbas)
  } catch (error: any) {
    console.error('Error fetching DBAs:', error)

    // If resource not found or service unavailable, return empty array
    if (error.status === 404 || error.status === 503) {
      return NextResponse.json([])
    }

    return NextResponse.json(
      { error: error.message || 'Failed to fetch DBAs' },
      { status: error.status || 500 }
    )
  }
}

/**
 * POST /api/clients/[id]/dbas - Create a new DBA
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    // Create DBA via FastAPI
    const dba = await serverApi.post(`/clients/${id}/dbas`, {
      dba_name: body.dbaName,
      nmls_id: body.nmlsId || null,
      state_jurisdictions: body.stateJurisdictions || [],
      is_primary: body.isPrimary || false,
      is_active: body.isActive !== false,
      notes: body.notes || null,
    })

    return NextResponse.json(dba, { status: 201 })
  } catch (error: any) {
    console.error('Error creating DBA:', error)

    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Client not found' },
        { status: 404 }
      )
    }

    if (error.status === 503) {
      return NextResponse.json(
        { error: 'Service unavailable. Please try again later.' },
        { status: 503 }
      )
    }

    return NextResponse.json(
      { error: error.message || 'Failed to create DBA' },
      { status: error.status || 500 }
    )
  }
}
