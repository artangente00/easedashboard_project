export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

// Helper: forward FastAPI error status (404, 403, etc.) instead of letting an
// unhandled throw from serverApi degrade to a generic Next.js 500. Mirrors
// the pattern used in /api/clients/[id]/route.ts.
function errorResponse(err: any, fallbackMessage: string) {
  return NextResponse.json(
    { error: err?.message || fallbackMessage, backend_status: err?.status, backend_body: err?.body ?? null },
    { status: err?.status || 500 }
  )
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    const data = await serverApi.get(`/leads/${id}`)
    return NextResponse.json(data)
  } catch (err: any) {
    return errorResponse(err, 'Failed to load lead')
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    const data = await serverApi.patch(`/leads/${id}`, await request.json())
    return NextResponse.json(data)
  } catch (err: any) {
    return errorResponse(err, 'Failed to update lead')
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    const data = await serverApi.delete(`/leads/${id}`)
    return NextResponse.json(data)
  } catch (err: any) {
    return errorResponse(err, 'Failed to delete lead')
  }
}
