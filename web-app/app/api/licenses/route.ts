export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  try {
    const data = await serverApi.get<any>('/licenses', {
      per_page: searchParams.get('per_page') || '500',
      cross_client: searchParams.get('cross_client') || 'true',
      state: searchParams.get('state') || '',
      status: searchParams.get('status') || '',
    })
    return NextResponse.json(data)
  } catch { return NextResponse.json({ items: [], total: 0 }) }
}
