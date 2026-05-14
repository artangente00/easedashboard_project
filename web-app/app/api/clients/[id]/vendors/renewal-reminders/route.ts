export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/vendors/renewal-reminders
 * Get vendors with contracts expiring soon (30/60/90 days)
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const { searchParams } = new URL(request.url)
    const days = searchParams.get('days') || '30'

    const result = await serverApi.get(
      `/clients/${clientId}/vendors/renewal-reminders`,
      { days }
    )

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error fetching renewal reminders:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch renewal reminders' },
      { status: error.status || 500 }
    )
  }
}
