import { NextRequest, NextResponse } from 'next/server'
import { requireAuth } from '@/lib/api-auth'
import { serverApi } from '@/lib/api-client'

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAuth(request)
  if (authResult instanceof NextResponse) return authResult

  const { id } = await params
  try {
    const body = await request.json()
    const updated = await serverApi.put(`/elite-ra/dba-registrations/${id}`, {
      ...body,
      state: body.state ? body.state.toUpperCase() : undefined,
      filing_date: body.filing_date || undefined,
      expiration_date: body.expiration_date || undefined,
      renewal_date: body.renewal_date || undefined,
    })
    return NextResponse.json(updated)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authResult = await requireAuth(request)
  if (authResult instanceof NextResponse) return authResult

  const { id } = await params
  try {
    await serverApi.delete(`/elite-ra/dba-registrations/${id}`)
    return NextResponse.json({ deleted: true })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
