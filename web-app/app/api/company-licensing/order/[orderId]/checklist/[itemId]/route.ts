export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireAuth } from '@/lib/api-auth'

/**
 * PATCH /api/company-licensing/order/:orderId/checklist/:itemId
 * Update a checklist item (toggle completion, update title/description)
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string; itemId: string }> }
) {
  try {
    const resolvedParams = await params
    const { orderId, itemId } = resolvedParams
    const body = await request.json()

    // Get current user
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult
    const dbUserId = authResult.userId

    if (body.title !== undefined && (!body.title || body.title.trim() === '')) {
      return NextResponse.json(
        { error: 'Title cannot be empty' },
        { status: 400 }
      )
    }

    const result = await serverApi.patch(`/company-licensing/order/${orderId}/checklist/${itemId}`, {
      ...body,
      userId: dbUserId,
    })

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error updating checklist item:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update checklist item' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/company-licensing/order/:orderId/checklist/:itemId
 * Delete a checklist item
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string; itemId: string }> }
) {
  try {
    const resolvedParams = await params
    const { orderId, itemId } = resolvedParams

    // Get current user
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult
    const dbUserId = authResult.userId

    const result = await serverApi.delete(`/company-licensing/order/${orderId}/checklist/${itemId}`)

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error deleting checklist item:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to delete checklist item' },
      { status: 500 }
    )
  }
}
