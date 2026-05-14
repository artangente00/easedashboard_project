export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/audit-hound/reports
 * Get all audit reports for a client
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const { searchParams } = new URL(request.url)

    // Get filter parameters
    const queryParams: Record<string, string> = {}
    const cycleId = searchParams.get('cycleId')
    const entityId = searchParams.get('entityId')
    const entityType = searchParams.get('entityType')
    const reportType = searchParams.get('reportType')

    if (cycleId) queryParams.cycleId = cycleId
    if (entityId) queryParams.entityId = entityId
    if (entityType) queryParams.entityType = entityType
    if (reportType) queryParams.reportType = reportType

    const data = await serverApi.get(`/clients/${clientId}/audit-hound/reports`, queryParams)

    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error fetching audit reports:', error)
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Client not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Failed to fetch audit reports' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/clients/[id]/audit-hound/reports
 * Upload a new audit report PDF
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params

    // Parse form data
    const formData = await request.formData()
    const file = formData.get('file') as File
    const title = formData.get('title') as string
    const reportType = formData.get('reportType') as string
    const uploadedByUserId = formData.get('uploadedByUserId') as string

    if (!file || !title || !reportType || !uploadedByUserId) {
      return NextResponse.json(
        { error: 'Missing required fields: file, title, reportType, uploadedByUserId' },
        { status: 400 }
      )
    }

    // Validate file type (PDF only)
    if (file.type !== 'application/pdf') {
      return NextResponse.json(
        { error: 'Invalid file type. Only PDF files are allowed.' },
        { status: 400 }
      )
    }

    // Validate file size (max 50MB)
    const maxSize = 50 * 1024 * 1024 // 50MB
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: 'File size too large. Maximum size is 50MB.' },
        { status: 400 }
      )
    }

    // Validate report type
    if (!['full_cycle', 'targeted', 'manual'].includes(reportType)) {
      return NextResponse.json(
        { error: 'Invalid reportType. Must be "full_cycle", "targeted", or "manual"' },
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

    const data = await serverApi.upload(`/clients/${clientId}/audit-hound/reports`, uploadFormData)

    return NextResponse.json(data, { status: 201 })
  } catch (error: any) {
    console.error('Error uploading audit report:', error)
    if (error.status === 404) {
      return NextResponse.json(
        { error: error.body?.error || 'Not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Failed to upload audit report' },
      { status: 500 }
    )
  }
}
