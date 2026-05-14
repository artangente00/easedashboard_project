export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const type = new URL(req.url).searchParams.get('type') ?? ''
  try {
    const data = await serverApi.get<any>(`/clients/${id}/assessments${type ? `?assessment_type=${type}` : ''}`)
    return NextResponse.json(Array.isArray(data) ? data : data?.items ?? [])
  } catch { return NextResponse.json([]) }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    const body = await req.json()
    const data = await serverApi.post<any>(`/clients/${id}/assessments`, body)
    return NextResponse.json(data)
  } catch { return NextResponse.json({ error: 'Failed' }, { status: 500 }) }
}
