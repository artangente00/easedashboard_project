export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

const API_PATH = '/clients/[id]/loan-audits/[auditId]/findings/[findingId]'

export async function GET(request: NextRequest, { params }: { params: Promise<any> }) {
  try {
    const p = await params
    const path = Object.values(p).reduce((s: string, v: any) => s.replace(/\[\w+\]/, String(v)), API_PATH)
    const qs = new URL(request.url).searchParams.toString()
    return NextResponse.json(await serverApi.get(path + (qs ? `?${qs}` : '')))
  } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e.status || 500 }) }
}

export async function POST(request: NextRequest, { params }: { params: Promise<any> }) {
  try {
    const p = await params
    const path = Object.values(p).reduce((s: string, v: any) => s.replace(/\[\w+\]/, String(v)), API_PATH)
    return NextResponse.json(await serverApi.post(path, await request.json().catch(() => ({}))))
  } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e.status || 500 }) }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<any> }) {
  try {
    const p = await params
    const path = Object.values(p).reduce((s: string, v: any) => s.replace(/\[\w+\]/, String(v)), API_PATH)
    return NextResponse.json(await serverApi.patch(path, await request.json().catch(() => ({}))))
  } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e.status || 500 }) }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<any> }) {
  try {
    const p = await params
    const path = Object.values(p).reduce((s: string, v: any) => s.replace(/\[\w+\]/, String(v)), API_PATH)
    return NextResponse.json(await serverApi.put(path, await request.json().catch(() => ({}))))
  } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e.status || 500 }) }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<any> }) {
  try {
    const p = await params
    const path = Object.values(p).reduce((s: string, v: any) => s.replace(/\[\w+\]/, String(v)), API_PATH)
    return NextResponse.json(await serverApi.delete(path))
  } catch (e: any) { return NextResponse.json({ error: e.message }, { status: e.status || 500 }) }
}
