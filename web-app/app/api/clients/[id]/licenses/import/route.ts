export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * POST /api/clients/[id]/licenses/import - Bulk import licenses from Excel
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    const result = await serverApi.post(`/clients/${id}/licenses/import`, body)

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error importing licenses:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to import licenses' },
      { status: error.status || 500 }
    )
  }
}
