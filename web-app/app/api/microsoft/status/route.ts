export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/** GET /api/microsoft/status — check if user has connected Microsoft account */
export async function GET(request: NextRequest) {
  try {
    const data = await serverApi.get<any>('/microsoft/status')
    return NextResponse.json(data)
  } catch (error: any) {
    if (error.status === 404) return NextResponse.json({ connected: false })
    console.error('Error checking Microsoft status:', error)
    return NextResponse.json({ connected: false })
  }
}

/** POST /api/microsoft/status — disconnect Microsoft account */
export async function POST(request: NextRequest) {
  try {
    const data = await serverApi.post<any>('/microsoft/disconnect', {})
    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error disconnecting Microsoft:', error)
    return NextResponse.json({ error: error.message || 'Failed to disconnect' }, { status: 500 })
  }
}
