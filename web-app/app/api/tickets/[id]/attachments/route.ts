export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireAuth } from '@/lib/api-auth'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult

    const data = await serverApi.get<any>(`/tickets/${id}/attachments`)
    const items = Array.isArray(data) ? data : (data?.items ?? [])
    return NextResponse.json(items)
  } catch (error: any) {
    console.error(`[GET /api/tickets/${id}/attachments] Error:`, error.message)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch attachments' },
      { status: 500 }
    )
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult

    const incoming = await request.formData()
    const file = incoming.get('file')
    if (!file || typeof file === 'string') {
      return NextResponse.json(
        { error: 'file field is required' },
        { status: 400 }
      )
    }

    // Rebuild the multipart so we forward only what the backend expects.
    const forwarded = new FormData()
    forwarded.append('file', file, (file as File).name)

    const result = await serverApi.upload<any>(
      `/tickets/${id}/attachments`,
      forwarded,
    )
    return NextResponse.json(result, { status: 201 })
  } catch (error: any) {
    console.error(`[POST /api/tickets/${id}/attachments] Error:`, error.message)
    return NextResponse.json(
      { error: error.message || 'Failed to upload attachment' },
      { status: error?.status || 500 }
    )
  }
}
