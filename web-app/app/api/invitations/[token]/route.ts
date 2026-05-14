export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

interface Params {
  params: Promise<{ token: string }>
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const { token } = await params
  try {
    await serverApi.delete(`/invitations/${encodeURIComponent(token)}`)
    return new NextResponse(null, { status: 204 })
  } catch (err: any) {
    const status = err?.status ?? 500
    const message = err?.body?.detail ?? err?.message ?? 'Failed to revoke invitation'
    return NextResponse.json({ error: message }, { status })
  }
}

export async function POST(_request: NextRequest, { params }: Params) {
  const { token } = await params
  try {
    const data = await serverApi.post(
      `/invitations/${encodeURIComponent(token)}/resend`,
    )
    return NextResponse.json(data)
  } catch (err: any) {
    const status = err?.status ?? 500
    const message = err?.body?.detail ?? err?.message ?? 'Failed to resend invitation'
    return NextResponse.json({ error: message }, { status })
  }
}
