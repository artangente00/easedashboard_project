export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * POST /api/clients/[id]/vendors/[vendorId]/documents/upload
 * Upload a document for a vendor (contract, due diligence, monitoring, or offboarding)
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; vendorId: string }> }
) {
  try {
    const { id: clientId, vendorId } = await params

    // Parse form data and forward to FastAPI
    const formData = await request.formData()

    const result = await serverApi.upload(
      `/clients/${clientId}/vendors/${vendorId}/documents/upload`,
      formData
    )

    return NextResponse.json(result, { status: 201 })
  } catch (error: any) {
    console.error('Error uploading document:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to upload document' },
      { status: error.status || 500 }
    )
  }
}
