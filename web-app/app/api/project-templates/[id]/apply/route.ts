export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const body = await req.json().catch(() => ({}))
    const data = await serverApi.post(`/project-templates/${id}/apply`, body)
    return NextResponse.json(data, { status: 201 })
  } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e.status || 500 }) }
}
