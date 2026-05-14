import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const data = await serverApi.get<any[]>('/revenue/trend')
    return NextResponse.json(Array.isArray(data) ? data : [])
  } catch {
    return NextResponse.json([])
  }
}
