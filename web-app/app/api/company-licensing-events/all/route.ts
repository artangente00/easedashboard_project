export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

// GET /api/company-licensing-events/all
// Returns all Company Licensing Events across all clients
// Query params: entity, jurisdiction, eventName, dueDate, assignedTo, status, search
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)

    const queryParams: Record<string, string> = {}
    const entity = searchParams.get('entity')
    const jurisdiction = searchParams.get('jurisdiction')
    const eventName = searchParams.get('eventName')
    const dueDate = searchParams.get('dueDate')
    const assignedTo = searchParams.get('assignedTo')
    const status = searchParams.get('status')
    const search = searchParams.get('search')

    if (entity) queryParams.entity = entity
    if (jurisdiction) queryParams.jurisdiction = jurisdiction
    if (eventName) queryParams.eventName = eventName
    if (dueDate) queryParams.dueDate = dueDate
    if (assignedTo) queryParams.assignedTo = assignedTo
    if (status) queryParams.status = status
    if (search) queryParams.search = search

    const result = await serverApi.get('/company-licensing-events/all', queryParams)

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error fetching company license events:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch company license events' },
      { status: 500 }
    )
  }
}
