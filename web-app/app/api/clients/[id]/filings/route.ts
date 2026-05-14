export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  try {
    const [mcr, state] = await Promise.all([
      serverApi.get<any>(`/clients/${id}/mcr/filings`).catch(() => ({ items: [] })),
      serverApi.get<any>('/state-filings', { client_id: id }).catch(() => ({ items: [] })),
    ])
    const mcrItems = (mcr.items || []).map((f: any) => ({ ...f, filing_source: 'MCR' }))
    const stateItems = (state.items || []).map((f: any) => ({ ...f, filing_source: 'State' }))
    const items = [...mcrItems, ...stateItems].sort((a: any, b: any) =>
      new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
    )
    return NextResponse.json({ items, total: items.length })
  } catch {
    return NextResponse.json({ items: [], total: 0 })
  }
}
