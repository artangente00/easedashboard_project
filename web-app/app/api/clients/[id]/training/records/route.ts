export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  const url = new URL(request.url)
  const qs = url.searchParams.toString()
  const data = await serverApi.get(`/training/${params.id}/records${qs ? `?${qs}` : ''}`)
  return NextResponse.json(data)
}
