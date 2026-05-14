export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/audit-hound/entities
 * Get all audit entities for a client
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const { searchParams } = new URL(request.url)

    // Get filter parameters
    const queryParams: Record<string, string> = {}
    const entityType = searchParams.get('entityType')
    const isActive = searchParams.get('isActive')
    if (entityType) queryParams.entityType = entityType
    if (isActive !== null) queryParams.isActive = isActive

    const data = await serverApi.get(`/clients/${clientId}/audit-hound/entities`, queryParams)

    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error fetching audit entities:', error)
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Client not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Failed to fetch audit entities' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/clients/[id]/audit-hound/entities
 * Create a new audit entity
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const body = await request.json()

    const {
      entityType,
      name,
    } = body

    // Validate required fields
    if (!entityType || !name) {
      return NextResponse.json(
        { error: 'Missing required fields: entityType, name' },
        { status: 400 }
      )
    }

    // Validate entity type
    const validTypes = ['company', 'branch', 'team', 'dba', 'corporate_team', 'person']
    if (!validTypes.includes(entityType)) {
      return NextResponse.json(
        { error: `Invalid entityType. Must be one of: ${validTypes.join(', ')}` },
        { status: 400 }
      )
    }

    const data = await serverApi.post(`/clients/${clientId}/audit-hound/entities`, body)

    return NextResponse.json(data, { status: 201 })
  } catch (error: any) {
    console.error('Error creating audit entity:', error)
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Client not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Failed to create audit entity' },
      { status: 500 }
    )
  }
}
