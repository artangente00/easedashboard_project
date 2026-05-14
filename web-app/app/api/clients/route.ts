export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

// GET /api/clients - List all clients (admin access)
export async function GET(request: NextRequest) {
  try {
    // Forward query params from the frontend (page, per_page, search, sort, etc.)
    const { searchParams } = request.nextUrl
    const params: Record<string, string> = {}
    searchParams.forEach((value, key) => { params[key] = value })

    // Default to a large page if no pagination specified (for backwards compat)
    if (!params.per_page) params.per_page = '500'
    if (!params.page) params.page = '1'
    if (!params.sort_by) params.sort_by = 'name'
    if (!params.sort_order) params.sort_order = 'asc'

    const rawData = await serverApi.get<any>('/clients', params)
    const items: any[] = Array.isArray(rawData) ? rawData : (rawData?.items ?? [])

    // Normalize: ensure every client has a `name` field (FastAPI returns company_name)
    const normalized = items.map((c: any) => ({
      ...c,
      name: c.name || c.company_name,
      statesLicensed: (c.license_count ?? 0),
      company_name: c.company_name || c.name || '',
      updatedAt: c.last_activity_at || c.updated_at || null,
    }))

    return NextResponse.json(normalized, {
      headers: {
        'Cache-Control': 'private, max-age=300, stale-while-revalidate=600',
      },
    })
  } catch (err: any) {
    console.error('Error in GET /api/clients:', err?.message)
    return NextResponse.json({
      error: 'Failed to fetch clients',
      message: err?.message || 'Unknown error',
    }, { status: 500 })
  }
}

// POST /api/clients - Create a new client (admin access)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Create client via FastAPI backend
    const data = await serverApi.post<any>('/clients', body)

    // Auto-create Stripe customer via FastAPI billing endpoint
    try {
      await serverApi.get(`/billing/summary/${data.id}`)
    } catch (stripeError: any) {
      console.error('Error creating Stripe customer:', stripeError?.message)
    }

    return NextResponse.json(data)
  } catch (err: any) {
    console.error('Error in POST /api/clients:', err?.message)
    return NextResponse.json(
      { error: err.message || 'Internal server error' },
      { status: 500 }
    )
  }
}
