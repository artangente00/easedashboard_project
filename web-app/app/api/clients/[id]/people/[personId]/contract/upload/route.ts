export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * POST /api/clients/[id]/people/[personId]/contract/upload
 * Upload or update contract document for a person
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; personId: string }> }
) {
  try {
    const { id: clientId, personId } = await params

    // Parse form data and forward to FastAPI
    const formData = await request.formData()

    const result = await serverApi.upload(
      `/clients/${clientId}/people/${personId}/contract/upload`,
      formData
    )

    return NextResponse.json(result, { status: 201 })
  } catch (error: any) {
    console.error('Error uploading contract:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to upload contract' },
      { status: error.status || 500 }
    )
  }
}
