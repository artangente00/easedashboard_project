export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function PATCH(request: NextRequest) {
  const data = await serverApi.patch('/leads/bulk', await request.json())
  return NextResponse.json(data)
}
