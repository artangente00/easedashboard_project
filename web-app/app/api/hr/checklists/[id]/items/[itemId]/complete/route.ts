export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * POST /api/hr/checklists/[id]/items/[itemId]/complete - Complete checklist item
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; itemId: string }> }
) {

  try {
    const { id: checklistId, itemId } = await params
    const body = await request.json()
    const { notes } = body

    // Complete the checklist item via FastAPI
    const item = await serverApi.post(`/employee-checklists/${checklistId}/items/${itemId}/complete`, {
      notes: notes || null,
    })

    return NextResponse.json(item)
  } catch (error: any) {
    console.error('Error completing checklist item:', error)
    return NextResponse.json(
      { error: 'Failed to complete checklist item', details: error.message },
      { status: 500 }
    )
  }
}
