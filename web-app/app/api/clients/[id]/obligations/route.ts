export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const { searchParams } = new URL(request.url)
  const per_page = searchParams.get('per_page') || '100'
  const page = searchParams.get('page') || '1'

  try {
    const data = await serverApi.get<any>(`/obligations/clients/${id}/obligations`, {
      per_page,
      page,
    })
    return NextResponse.json(data)
  } catch (err: any) {
    if (err?.status === 404) return NextResponse.json({ items: [], total: 0 })
    return NextResponse.json({ items: [], total: 0, error: err?.message })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const data = await serverApi.post<any>(`/obligations/clients/${id}/obligations`, body)
    return NextResponse.json(data, { status: 201 })
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Failed to create obligation' },
      { status: err?.status || 500 }
    )
  }
}
