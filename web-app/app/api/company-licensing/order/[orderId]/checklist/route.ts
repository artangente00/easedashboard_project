export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireAuth } from '@/lib/api-auth'

/**
 * GET /api/company-licensing/order/:orderId/checklist
 * Get all checklist items for an order
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
    const resolvedParams = await params
    const orderId = resolvedParams.orderId

    const result = await serverApi.get(`/company-licensing/order/${orderId}/checklist`)

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error fetching checklist items:', error)
    return NextResponse.json(
      {
        error: error.message || 'Failed to fetch checklist items',
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      },
      { status: 500 }
    )
  }
}

/**
 * POST /api/company-licensing/order/:orderId/checklist
 * Create a new checklist item
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
    const resolvedParams = await params
    const orderId = resolvedParams.orderId
    const body = await request.json()

    // Get current user
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult
    const dbUserId = authResult.userId

    if (!body.title || body.title.trim() === '') {
      return NextResponse.json(
        { error: 'Title is required' },
        { status: 400 }
      )
    }

    const result = await serverApi.post(`/company-licensing/order/${orderId}/checklist`, {
      title: body.title.trim(),
      description: body.description?.trim() || null,
      userId: dbUserId,
    })

    return NextResponse.json(result, { status: 201 })
  } catch (error: any) {
    console.error('Error creating checklist item:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create checklist item' },
      { status: 500 }
    )
  }
}
