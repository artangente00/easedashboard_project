export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

// PATCH /api/mcr/filing/:id
// Updates a filing and recomputes isLate
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const filingId = params.id
    const body = await request.json()

    const result = await serverApi.patch(`/mcr/filings/${filingId}`, body)

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error updating filing:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update filing' },
      { status: error.status || 500 }
    )
  }
}
