export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const { searchParams } = new URL(request.url)
    const data = await serverApi.get<any>(`/clients/${id}/licenses`, {
      per_page: searchParams.get('per_page') || '200',
      state: searchParams.get('state') || '',
      status: searchParams.get('status') || '',
    })
    return NextResponse.json(data)
  } catch {
    return NextResponse.json({ items: [], total: 0 })
  }
}
