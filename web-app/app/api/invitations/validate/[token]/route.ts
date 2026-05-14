export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'https://easecompliance.ai/api/v1'

interface Params {
  params: Promise<{ token: string }>
}

export async function GET(_request: NextRequest, { params }: Params) {
  const { token } = await params
  try {
    const res = await fetch(
      `${API_BASE}/invitations/token/${encodeURIComponent(token)}`,
      { cache: 'no-store' },
    )
    const data = await res.json().catch(() => ({}))
    return NextResponse.json(data, { status: res.status })
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message ?? 'Failed to validate invitation' },
      { status: 500 },
    )
  }
}
