export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const params: Record<string,string> = { per_page: '500', cross_client: 'true' }
    if (searchParams.get('clientId')) params.client_id = searchParams.get('clientId')!
    if (searchParams.get('state')) params.state = searchParams.get('state')!
    if (searchParams.get('status')) params.status = searchParams.get('status')!
    const data = await serverApi.get<any>('/licenses', params)
    return NextResponse.json(data)
  } catch {
    return NextResponse.json({ items: [], total: 0 })
  }
}
