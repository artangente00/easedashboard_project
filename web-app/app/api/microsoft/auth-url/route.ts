export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/** GET /api/microsoft/auth-url — get Microsoft OAuth consent URL */
export async function GET(request: NextRequest) {
  try {
    const data = await serverApi.get<any>('/microsoft/auth-url')
    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error getting Microsoft auth URL:', error)
    // Forward actual backend error detail, not just generic "500 Internal Server Error"
    const detail = error.body?.detail || error.body?.error || error.message || 'Failed to get auth URL'
    return NextResponse.json({ error: detail }, { status: 500 })
  }
}
