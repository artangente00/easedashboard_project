export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireAuth, requireRole } from '@/lib/api-auth'

/**
 * GET /api/settings/sla - Get SLA settings for all services
 * Requires: super_admin or admin role
 */
export async function GET(request: NextRequest) {
  const authResult = await requireRole(request, ['super_admin', 'admin'])

  try {
    const settings = await serverApi.get('/ticket-sla-service-settings')

    return NextResponse.json({ settings: settings.items || settings })
  } catch (error: any) {
    console.error('Error fetching SLA settings:', error)
    return NextResponse.json(
      { error: 'Failed to fetch SLA settings' },
      { status: 500 }
    )
  }
}

/**
 * PUT /api/settings/sla - Update SLA settings for services
 * Requires: super_admin or admin role
 * Body: { settings: Array<{ service_id: string, first_response_target_minutes: number, resolution_target_minutes: number }> }
 */
export async function PUT(request: NextRequest) {
  const authResult = await requireRole(request, ['super_admin', 'admin'])

  try {
    const body = await request.json()
    const { settings } = body

    if (!Array.isArray(settings)) {
      return NextResponse.json(
        { error: 'Settings must be an array' },
        { status: 400 }
      )
    }

    // Validate each setting
    for (const setting of settings) {
      if (!setting.service_id || setting.first_response_target_minutes === undefined || setting.resolution_target_minutes === undefined) {
        return NextResponse.json(
          { error: 'Each setting must have service_id, first_response_target_minutes, and resolution_target_minutes' },
          { status: 400 }
        )
      }

      if (setting.first_response_target_minutes < 0 || setting.resolution_target_minutes < 0) {
        return NextResponse.json(
          { error: 'SLA targets must be non-negative' },
          { status: 400 }
        )
      }
    }

    // Send bulk upsert to FastAPI
    await serverApi.put('/ticket-sla-service-settings/bulk', { settings })

    return NextResponse.json({
      success: true,
      message: 'SLA settings updated successfully'
    })
  } catch (error: any) {
    console.error('Error updating SLA settings:', error)
    return NextResponse.json(
      { error: 'Failed to update SLA settings' },
      { status: 500 }
    )
  }
}
