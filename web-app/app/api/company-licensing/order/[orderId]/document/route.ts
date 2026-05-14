export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireAuth } from '@/lib/api-auth'

// POST /api/company-licensing/order/:orderId/document
// Creates a document record for an order
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
    // Get current user
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult
    const dbUserId = authResult.userId

    const resolvedParams = await params
    const orderId = resolvedParams.orderId
    const body = await request.json()

    const { fileName, fileType, url } = body

    if (!fileName || !url) {
      return NextResponse.json(
        { error: 'Missing required fields: fileName, url' },
        { status: 400 }
      )
    }

    const result = await serverApi.post(`/company-licensing/order/${orderId}/document`, {
      fileName,
      fileType,
      url,
      userId: dbUserId,
    })

    return NextResponse.json(result, { status: 201 })
  } catch (error: any) {
    console.error('Error creating document:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create document' },
      { status: 500 }
    )
  }
}
