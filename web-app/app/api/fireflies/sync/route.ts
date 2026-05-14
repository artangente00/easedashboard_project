export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * POST /api/fireflies/sync
 * Trigger a manual Fireflies transcript sync.
 */
export async function POST(request: NextRequest) {
  try {
    const result = await serverApi.post('/fireflies/sync', {})
    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error triggering Fireflies sync:', error)
    return NextResponse.json(
      { error: error.message || 'Sync failed' },
      { status: error.status || 500 }
    )
  }
}
