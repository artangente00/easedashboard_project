export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/audit-hound/runs/[runId]/attachments
 * Get all attachments for a specific run
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; runId: string }> }
) {
  try {
    const { id: clientId, runId } = await params

    const data = await serverApi.get(`/clients/${clientId}/audit-hound/runs/${runId}/attachments`)

    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error fetching run attachments:', error)
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Run not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Failed to fetch run attachments' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/clients/[id]/audit-hound/runs/[runId]/attachments
 * Upload an attachment for a run
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; runId: string }> }
) {
  try {
    const { id: clientId, runId } = await params
    const formData = await request.formData()

    const file = formData.get('file') as File
    const uploadedById = formData.get('uploadedById') as string

    if (!file || !uploadedById) {
      return NextResponse.json(
        { error: 'Missing required fields: file, uploadedById' },
        { status: 400 }
      )
    }

    // Validate UUID format
    const isValidUUID = (str: string): boolean => {
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
      return uuidRegex.test(str)
    }

    if (!isValidUUID(uploadedById)) {
      return NextResponse.json(
        { error: 'Invalid uploadedById format' },
        { status: 400 }
      )
    }

    // Forward the form data to the FastAPI backend
    const uploadFormData = new FormData()
    uploadFormData.append('file', file)
    formData.forEach((value, key) => {
      if (key !== 'file') {
        uploadFormData.append(key, value)
      }
    })

    const data = await serverApi.upload(`/clients/${clientId}/audit-hound/runs/${runId}/attachments`, uploadFormData)

    return NextResponse.json(data, { status: 201 })
  } catch (error: any) {
    console.error('Error uploading run attachment:', error)
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Run not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Failed to upload run attachment' },
      { status: 500 }
    )
  }
}
