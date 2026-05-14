export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { jsonError } from '@/lib/api-error'

/**
 * GET  /api/clients/{id}/loan-audits  → backend GET /loan-audits/client/{id}
 * POST /api/clients/{id}/loan-audits  → backend POST /loan-audits?client_id={id}
 */

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const qs = new URL(request.url).searchParams.toString()
    const path = `/loan-audits/client/${clientId}${qs ? `?${qs}` : ''}`
    return NextResponse.json(await serverApi.get(path))
  } catch (e: any) {
    return jsonError(e, 'Failed to fetch loan audits')
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const body = await request.json().catch(() => ({}))
    return NextResponse.json(
      await serverApi.post(`/loan-audits?client_id=${clientId}`, body),
      { status: 201 }
    )
  } catch (e: any) {
    return jsonError(e, 'Failed to create loan audit')
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const body = await request.json().catch(() => ({}))
    // Expects body to include audit id for patch; this is a fallback proxy
    const auditId = body.id || body.audit_id
    if (!auditId) {
      return NextResponse.json({ error: 'audit id required' }, { status: 422 })
    }
    return NextResponse.json(
      await serverApi.patch(`/loan-audits/${auditId}`, body)
    )
  } catch (e: any) {
    return jsonError(e, 'Failed to update loan audit')
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const { searchParams } = new URL(request.url)
    const auditId = searchParams.get('auditId')
    if (!auditId) {
      return NextResponse.json(
        { error: 'auditId query parameter is required' },
        { status: 422 }
      )
    }
    await serverApi.delete(`/loan-audits/${auditId}`)
    return NextResponse.json({ success: true })
  } catch (e: any) {
    return jsonError(e, 'Failed to delete loan audit')
  }
}
