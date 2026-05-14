export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireAuth } from '@/lib/api-auth'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const clientId = searchParams.get('clientId') || searchParams.get('client_id')
    const params: Record<string,string> = {
      per_page: searchParams.get('per_page') || '50',
      page: searchParams.get('page') || '1',
    }
    // Pass every known filter through verbatim — the backend ignores
    // params it doesn't care about, and forgetting to forward one silently
    // breaks filter UIs (as category did before this line landed).
    for (const key of [
      'status', 'priority', 'category', 'search',
      'inbox_key', 'unassigned', 'high_priority_only',
      'sla_breached_only', 'relatedType', 'assignedTo',
    ]) {
      const v = searchParams.get(key)
      if (v) params[key] = v
    }

    const path = clientId ? `/clients/${clientId}/tickets` : '/tickets'
    const data = await serverApi.get<any>(path, params)
    return NextResponse.json(data)
  } catch (e: any) {
    return NextResponse.json({ items: [], total: 0, error: e.message }, { status: 200 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult

    const body = await request.json()
    const clientId = body.client_id

    // Route to client-specific endpoint if client_id provided, otherwise global
    let data: any
    if (clientId) {
      data = await serverApi.post<any>(`/clients/${clientId}/tickets`, {
        subject: body.subject,
        description: body.description,
        priority: body.priority?.toLowerCase() || 'medium',
        category: body.category?.toLowerCase() || 'general',
        status: body.status?.toLowerCase() || 'open',
      })
    } else {
      data = await serverApi.post<any>('/tickets', body)
    }

    // Normalize response
    if (data) {
      if (data.title && !data.subject) data.subject = data.title
      if (data.status) data.status = data.status.toUpperCase()
      if (data.priority) data.priority = data.priority.toUpperCase()
    }

    return NextResponse.json(data, { status: 201 })
  } catch (e: any) {
    console.error('[POST /api/tickets] Error:', e.message)
    return NextResponse.json(
      { error: e.message || 'Failed to create ticket' },
      { status: 500 }
    )
  }
}
