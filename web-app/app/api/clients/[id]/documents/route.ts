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
    const qp: Record<string,string> = { per_page: '100' }
    if (searchParams.get('category')) qp.category = searchParams.get('category')!
    const data = await serverApi.get<any>(`/clients/${id}/documents`, qp)
    return NextResponse.json(data)
  } catch {
    return NextResponse.json({ items: [], total: 0 })
  }
}
