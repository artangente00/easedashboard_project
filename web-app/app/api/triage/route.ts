export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  try {
    const data = await serverApi.get<any>('/triage', {
      status: searchParams.get('status') || 'open',
      limit: searchParams.get('limit') || '50',
    })
    return NextResponse.json(data)
  } catch {
    return NextResponse.json({ items: [], total: 0 })
  }
}
