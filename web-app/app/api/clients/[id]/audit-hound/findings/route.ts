export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/audit-hound/findings
 * Get all audit findings for a client with filtering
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
    const cycleId = searchParams.get('cycleId')
    const entityId = searchParams.get('entityId')
    const entityType = searchParams.get('entityType')
    const severity = searchParams.get('severity')
    const category = searchParams.get('category')
    const status = searchParams.get('status')
    const assignedTo = searchParams.get('assignedTo')

    if (cycleId) queryParams.cycleId = cycleId
    if (entityId) queryParams.entityId = entityId
    if (entityType) queryParams.entityType = entityType
    if (severity) queryParams.severity = severity
    if (category) queryParams.category = category
    if (status) queryParams.status = status
    if (assignedTo) queryParams.assignedTo = assignedTo

    const data = await serverApi.get(`/clients/${clientId}/audit-hound/findings`, queryParams)

    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error fetching audit findings:', error)
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Client not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Failed to fetch audit findings' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/clients/[id]/audit-hound/findings
 * Create a new audit finding
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const body = await request.json()

    const {
      entityId,
      severity,
      category,
      findingType,
      description,
      cycleId,
      runId,
    } = body

    // Validate required fields
    if (!entityId || !severity || !category || !findingType || !description) {
      return NextResponse.json(
        { error: 'Missing required fields: entityId, severity, category, findingType, description' },
        { status: 400 }
      )
    }

    // Either cycleId or runId must be provided
    if (!cycleId && !runId) {
      return NextResponse.json(
        { error: 'Either cycleId or runId must be provided' },
        { status: 400 }
      )
    }

    const data = await serverApi.post(`/clients/${clientId}/audit-hound/findings`, body)

    return NextResponse.json(data, { status: 201 })
  } catch (error: any) {
    console.error('Error creating audit finding:', error)
    if (error.status === 404) {
      return NextResponse.json(
        { error: error.body?.error || 'Not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Failed to create audit finding' },
      { status: 500 }
    )
  }
}
