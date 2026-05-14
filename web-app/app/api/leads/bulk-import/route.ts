export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function POST(request: NextRequest) {
  const data = await serverApi.post('/leads/bulk-import', await request.json())
  return NextResponse.json(data)
}
