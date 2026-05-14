export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * POST /api/hr/documents/[id]/sign - Sign/acknowledge document
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json().catch(() => ({}))
    const updated = await serverApi.post(`/hr-documents/${id}/sign`, body)
    return NextResponse.json(updated)
  } catch (error: any) {
    console.error('Error signing document:', error)
    return NextResponse.json(
      { error: 'Failed to sign document', details: error.message },
      { status: 500 }
    )
  }
}
