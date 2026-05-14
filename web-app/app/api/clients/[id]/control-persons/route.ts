import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export const dynamic = 'force-dynamic'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    const data = await serverApi.get(`/clients/${id}/control-persons`)
    return NextResponse.json(data)
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: err.status ?? 500 })
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    const body = await req.json()

    // Validate required fields
    if (!body.person_name || !body.person_name.trim()) {
      return NextResponse.json({ error: 'person_name is required' }, { status: 400 })
    }
    if (!body.role_type) {
      return NextResponse.json({ error: 'role_type is required' }, { status: 400 })
    }

    // Ensure client_id is set and clean empty strings to null
    const cleaned: Record<string, any> = {
      client_id: id,
      person_name: body.person_name.trim(),
      role_type: body.role_type,
      status: body.status || 'active',
    }
    if (body.nmls_id) cleaned.nmls_id = body.nmls_id.trim()
    if (body.title) cleaned.title = body.title.trim()
    if (body.ownership_pct != null && body.ownership_pct !== '') cleaned.ownership_pct = Number(body.ownership_pct)
    if (body.background_check_status) cleaned.background_check_status = body.background_check_status.trim()
    if (body.credit_report_date) cleaned.credit_report_date = body.credit_report_date

    const data = await serverApi.post(`/clients/${id}/control-persons`, cleaned)
    return NextResponse.json(data, { status: 201 })
  } catch (err: any) {
    const status = err.status ?? 500
    const message = err.message || 'Failed to create control person'
    console.error(`POST /clients/${id}/control-persons error:`, err)
    return NextResponse.json({ error: message }, { status })
  }
}
