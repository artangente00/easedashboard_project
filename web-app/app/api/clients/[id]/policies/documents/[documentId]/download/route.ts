export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; documentId: string }> }
) {
  const { id, documentId } = await params
  try {
    const data = await serverApi.get<any>(
      `/clients/${id}/policies/documents/${documentId}/download`
    )
    return NextResponse.json(data)
  } catch {
    return NextResponse.json({ error: 'Document not found or unavailable' }, { status: 404 })
  }
}
