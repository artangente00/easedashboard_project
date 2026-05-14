export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireAuth, requireRole } from '@/lib/api-auth'

/**
 * GET /api/service-management/fees - Get all service fees by state
 */
export async function GET(request: NextRequest) {
  try {
    // Require authentication - only admins can view service fees
    const authResult = await requireRole(request, ['super_admin', 'admin'])
  
    try {
      const data = await serverApi.get('/service-fees')

      // Transform to nested object structure:
      // { serviceId: { stateCode: { entityType: { domesticOrForeign: { expediteLevel: { deliveryMethod: fee } } } } } }
      const serviceFees: Array<{
        service_id: string
        state_code: string
        entity_type: string | null
        domestic_or_foreign: string | null
        expedite_level: string | null
        delivery_method: string | null
        fee: number
      }> = data.items || data

      const feesMap: Record<string, Record<string, Record<string, Record<string, Record<string, Record<string, number>>>>>> = {}
      serviceFees.forEach(fee => {
        if (!feesMap[fee.service_id]) {
          feesMap[fee.service_id] = {}
        }
        const serviceLevel = feesMap[fee.service_id]!
        if (!serviceLevel[fee.state_code]) {
          serviceLevel[fee.state_code] = {}
        }
        const stateLevel = serviceLevel[fee.state_code]!
        const entityType = fee.entity_type || 'ALL'
        if (!stateLevel[entityType]) {
          stateLevel[entityType] = {}
        }
        const entityLevel = stateLevel[entityType]!
        const domesticOrForeign = fee.domestic_or_foreign || 'ALL'
        if (!entityLevel[domesticOrForeign]) {
          entityLevel[domesticOrForeign] = {}
        }
        const domesticLevel = entityLevel[domesticOrForeign]!
        const expediteLevel = fee.expedite_level || 'ALL'
        if (!domesticLevel[expediteLevel]) {
          domesticLevel[expediteLevel] = {}
        }
        const expediteMap = domesticLevel[expediteLevel]!
        const deliveryMethod = fee.delivery_method || 'ALL'
        expediteMap[deliveryMethod] = Number(fee.fee)
      })

      return NextResponse.json({ fees: feesMap })
    } catch (error: any) {
      // If endpoint returns 404 or table doesn't exist, return empty fees map
      if (error.status === 404) {
        console.warn('service-fees endpoint not found, returning empty fees map')
        return NextResponse.json({ fees: {} })
      }
      throw error
    }
  } catch (error: any) {
    console.error('Error fetching service fees:', error)
    return NextResponse.json(
      { error: 'Failed to fetch service fees' },
      { status: 500 }
    )
  }
}

/**
 * PUT /api/service-management/fees - Update service fees by state
 */
export async function PUT(request: NextRequest) {
  try {
    // Require authentication - only admins can update service fees
    const authResult = await requireRole(request, ['super_admin', 'admin'])
  
    const body = await request.json()
    const { fees } = body as { fees: Array<{
      serviceId: string
      stateCode: string
      entityType?: string | null
      domesticOrForeign?: string | null
      expediteLevel?: string | null
      deliveryMethod?: string | null
      fee: number
    }> }

    if (!Array.isArray(fees)) {
      return NextResponse.json(
        { error: 'Invalid request: fees must be an array' },
        { status: 400 }
      )
    }

    console.log(`Attempting to save ${fees.length} service fees`)

    try {
      // Send bulk update to FastAPI
      await serverApi.put('/service-fees/bulk', { fees })
    } catch (error: any) {
      console.error('API error:', {
        message: error.message,
        status: error.status,
        body: error.body
      })

      // If endpoint not found
      if (error.status === 404) {
        return NextResponse.json(
          { error: 'Service fees endpoint not available. Please ensure the API is running.' },
          { status: 500 }
        )
      }

      // If duplicate/conflict
      if (error.status === 409) {
        return NextResponse.json(
          { error: 'Duplicate fee entry. A fee for this service, state, entity type, domestic/foreign, expedite level, and delivery method combination already exists.' },
          { status: 400 }
        )
      }

      throw error
    }

    return NextResponse.json({ success: true, message: 'Service fees updated successfully' })
  } catch (error: any) {
    console.error('Error updating service fees:', {
      message: error.message,
      status: error.status,
      details: error,
      stack: error.stack
    })

    // Return more specific error message
    const errorMessage = error.message || 'Failed to update service fees'
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    )
  }
}
