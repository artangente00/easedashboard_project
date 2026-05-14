export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/audit-hound/entities/[entityId]/attachments
 * Get all attachments for an entity
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; entityId: string }> }
) {
  try {
    const { id: clientId, entityId } = await params

    const data = await serverApi.get(`/clients/${clientId}/audit-hound/entities/${entityId}/attachments`)

    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error fetching entity attachments:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch attachments' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/clients/[id]/audit-hound/entities/[entityId]/attachments
 * Upload an attachment for an entity
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; entityId: string }> }
) {
  try {
    const { id: clientId, entityId } = await params
    const body = await request.json()

    const {
      fileName,
      fileUrl,
      uploadedById,
    } = body

    if (!fileName || !fileUrl || !uploadedById) {
      return NextResponse.json(
        { error: 'Missing required fields: fileName, fileUrl, uploadedById' },
        { status: 400 }
      )
    }

    const data = await serverApi.post(`/clients/${clientId}/audit-hound/entities/${entityId}/attachments`, body)

    return NextResponse.json(data, { status: 201 })
  } catch (error: any) {
    console.error('Error creating entity attachment:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create attachment' },
      { status: 500 }
    )
  }
}
