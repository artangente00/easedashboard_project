export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * POST /api/client-compliance-alerts/fix-stuck-alerts
 * Fix alerts stuck in SENDING status (mark as FAILED if stuck for more than 10 minutes)
 */
export async function POST(request: NextRequest) {
  try {
    const result = await serverApi.post('/client-compliance-alerts/fix-stuck-alerts')

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error fixing stuck alerts:', error)
    return NextResponse.json(
      {
        error: 'Failed to fix stuck alerts',
        details: error.message
      },
      { status: 500 }
    )
  }
}



