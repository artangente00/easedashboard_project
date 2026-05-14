export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * POST /api/company-licensing-events/create - Create a new company license event
 * Body: { clientId, licenseId, entityName, jurisdiction, registrationNumber, eventName, eventType, eventDueDate, assignedToId, filingFee, notes }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      clientId,
      licenseId,
      entityName,
      jurisdiction,
      registrationNumber,
      eventName,
      eventType,
      eventDueDate,
      assignedToId,
      filingFee,
      notes,
    } = body

    if (!clientId || !entityName || !jurisdiction || !eventName || !eventType || !eventDueDate) {
      return NextResponse.json(
        { error: 'Missing required fields: clientId, entityName, jurisdiction, eventName, eventType, eventDueDate' },
        { status: 400 }
      )
    }

    const result = await serverApi.post('/company-licensing-events', {
      clientId,
      licenseId,
      entityName,
      jurisdiction,
      registrationNumber,
      eventName,
      eventType,
      eventDueDate,
      assignedToId,
      filingFee,
      notes,
    })

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error creating company license event:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create event' },
      { status: 500 }
    )
  }
}
