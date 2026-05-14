import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/api-auth'
import { serverApi } from '@/lib/api-client'

export async function GET(request: NextRequest) {
  const authResult = await requireAuth(request)
  if (authResult instanceof NextResponse) return authResult
  const { userId } = authResult

  const url = new URL(request.url)
  const clientId = url.searchParams.get('client_id')
  const status = url.searchParams.get('status')
  const state = url.searchParams.get('state')
  const page = parseInt(url.searchParams.get('page') || '1')
  const perPage = parseInt(url.searchParams.get('per_page') || '50')

  try {
    const params: Record<string, any> = {
      page,
      per_page: perPage,
    }
    if (clientId) params.client_id = clientId
    if (status) params.status = status.toUpperCase()
    if (state) params.state = state.toUpperCase()

    const result = await serverApi.get('/elite-ra/dba-registrations', params)

    return NextResponse.json(result)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const authResult = await requireAuth(request)
  if (authResult instanceof NextResponse) return authResult

  try {
    const body = await request.json()
    const { client_id, dba_name, state, county, entity_type, domestic_or_foreign,
            filing_date, expiration_date, renewal_date, state_fee, service_fee, notes } = body

    const created = await serverApi.post('/elite-ra/dba-registrations', {
      client_id,
      dba_name,
      state: state ? state.toUpperCase() : state,
      county,
      entity_type,
      domestic_or_foreign,
      filing_date: filing_date || null,
      expiration_date: expiration_date || null,
      renewal_date: renewal_date || null,
      state_fee: state_fee ?? null,
      service_fee: service_fee ?? 100,
      publication_required: body.publication_required || false,
      notes,
    })

    return NextResponse.json(created, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
