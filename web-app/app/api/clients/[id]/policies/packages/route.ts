export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    const data = await serverApi.get<any>(`/clients/${id}/policies/packages`)
    return NextResponse.json(data)
  } catch {
    return NextResponse.json({ items: [], total: 0 })
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    const body = await req.json()
    const data = await serverApi.post<any>(`/clients/${id}/policies/generate`, body)
    return NextResponse.json(data, { status: 202 })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Failed to start generation' }, { status: 500 })
  }
}
