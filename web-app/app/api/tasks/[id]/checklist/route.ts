export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const data = await serverApi.get(`/tasks/${id}/checklist`)
    return NextResponse.json(data)
  } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e.status || 500 }) }
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await req.json().catch(() => ({}))
    const data = await serverApi.post(`/tasks/${id}/checklist`, body)
    return NextResponse.json(data, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e.status || 500 }) }
}
