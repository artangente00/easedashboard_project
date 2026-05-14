export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(_request: NextRequest) {
  try {
    const data = await serverApi.get('/invitations')
    return NextResponse.json(data)
  } catch (err: any) {
    const status = err?.status ?? 500
    const message = err?.body?.detail ?? err?.message ?? 'Failed to list invitations'
    return NextResponse.json({ error: message }, { status })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const payload: Record<string, any> = {
      email: body.email,
      role: body.role,
    }
    if (body.firstName || body.first_name) payload.first_name = body.firstName ?? body.first_name
    if (body.lastName || body.last_name) payload.last_name = body.lastName ?? body.last_name
    if (body.clientId || body.client_id) payload.client_id = body.clientId ?? body.client_id
    if (body.isEaseTeam !== undefined || body.is_ease_team !== undefined) {
      payload.is_ease_team = body.isEaseTeam ?? body.is_ease_team
    }
    const data = await serverApi.post('/invitations', payload)
    return NextResponse.json(data, { status: 201 })
  } catch (err: any) {
    const status = err?.status ?? 500
    const message = err?.body?.detail ?? err?.message ?? 'Failed to create invitation'
    return NextResponse.json({ error: message }, { status })
  }
}
