export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET  /api/loan-audits          → backend GET /loan-audits/all
 * POST /api/loan-audits          → backend POST /loan-audits?client_id=...
 * PATCH /api/loan-audits/{id}    → not handled here; see /api/loan-audits/[id]/route.ts
 */

export async function GET(request: NextRequest) {
  try {
    const qs = new URL(request.url).searchParams.toString()
    return NextResponse.json(await serverApi.get(`/loan-audits/all${qs ? `?${qs}` : ''}`))
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e.status || 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const clientId = searchParams.get('client_id')
    const body = await request.json().catch(() => ({}))
    const path = clientId ? `/loan-audits?client_id=${clientId}` : '/loan-audits'
    return NextResponse.json(await serverApi.post(path, body), { status: 201 })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e.status || 500 })
  }
}
