export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(request: NextRequest, { params }: { params: { clientId: string } }) {
  const qs = new URL(request.url).searchParams.toString()
  const data = await serverApi.get(`/activity/client/${params.clientId}${qs ? `?${qs}` : ''}`)
  return NextResponse.json(data)
}
