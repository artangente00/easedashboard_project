export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  try {
    const params: Record<string, string> = {}
    for (const [key, value] of searchParams.entries()) {
      params[key] = value
    }
    const data = await serverApi.get<any>('/compliance-alerts/audience-preview', params)
    return NextResponse.json(data)
  } catch {
    return NextResponse.json({ clients: [], total: 0 })
  }
}
