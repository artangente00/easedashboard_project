export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

// POST /api/mlo-licensing/order/:orderId/document
// Creates a document record for an order
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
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

    const result = await serverApi.post(`/mlo-licensing/orders/${orderId}/documents`, {
      fileName,
      fileType,
      url,
      uploadedBy: body.uploadedBy,
      userId: body.userId
    })

    return NextResponse.json(result, { status: 201 })
  } catch (error: any) {
    console.error('Error creating document:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create document' },
      { status: error.status || 500 }
    )
  }
}
