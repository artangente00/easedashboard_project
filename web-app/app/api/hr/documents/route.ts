export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { storageClient } from '@/lib/server-storage'
import { requireAuth, requireRole } from '@/lib/api-auth'

/**
 * GET /api/hr/documents - List HR documents
 */
export async function GET(request: NextRequest) {

  try {
    const { searchParams } = new URL(request.url)
    const employeeId = searchParams.get('employeeId')
    const documentType = searchParams.get('documentType')
    const isActive = searchParams.get('isActive')

    const params: Record<string, any> = {}

    if (employeeId) {
      params.employee_id = employeeId
    }

    if (documentType) {
      params.document_type = documentType
    }

    if (isActive !== null && isActive !== undefined) {
      params.is_active = isActive
    }

    const documents = await serverApi.get('/hr-documents', params)

    return NextResponse.json(documents)
  } catch (error: any) {
    console.error('Error fetching HR documents:', error)
    return NextResponse.json(
      { error: 'Failed to fetch HR documents', details: error.message },
      { status: 500 }
    )
  }
}

/**
 * POST /api/hr/documents - Upload HR document
 */
export async function POST(request: NextRequest) {
  const authResult = await requireRole(request, ['admin', 'super_admin'])

  try {
    const formData = await request.formData()
    const file = formData.get('file') as File
    const employeeId = formData.get('employeeId') as string | null
    const documentType = formData.get('documentType') as string
    const title = formData.get('title') as string
    const description = formData.get('description') as string | null
    const requiresSignature = formData.get('requiresSignature') === 'true'
    const agreementStartDate = formData.get('agreementStartDate') as string | null
    const agreementEndDate = formData.get('agreementEndDate') as string | null

    if (!file || !documentType || !title) {
      return NextResponse.json(
        { error: 'Missing required fields: file, documentType, title' },
        { status: 400 }
      )
    }

    // Upload to storage
    const fileName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`
    const filePath = employeeId ? `${employeeId}/${fileName}` : `company/${fileName}`

    const fileBuffer = await file.arrayBuffer()
    const uploadResult = await storageClient.upload('hr-documents', filePath, fileBuffer, file.type)

    // Get signed URL
    const signedUrl = await storageClient.createSignedUrl('hr-documents', filePath, 31536000) // 1 year expiry

    const fileUrl = signedUrl || filePath

    // Create document record via FastAPI
    const document = await serverApi.post('/hr-documents', {
      employee_id: employeeId || null,
      document_type: documentType,
      title,
      description: description || null,
      file_path: filePath,
      file_url: fileUrl,
      requires_signature: requiresSignature,
      agreement_start_date: agreementStartDate || null,
      agreement_end_date: agreementEndDate || null,
      agreement_status: (agreementStartDate || agreementEndDate) ? 'PENDING' : null,
      is_active: true,
    })

    // If this is an employment/contractor agreement and employeeId is provided, link it
    if (employeeId && (documentType === 'EMPLOYMENT_AGREEMENT' || documentType === 'INDEPENDENT_CONTRACTOR_AGREEMENT')) {
      await serverApi.patch(`/employees/${employeeId}`, {
        employment_agreement_document_id: document.id,
      })
    }

    return NextResponse.json(document, { status: 201 })
  } catch (error: any) {
    console.error('Error uploading HR document:', error)
    return NextResponse.json(
      { error: 'Failed to upload HR document', details: error.message },
      { status: 500 }
    )
  }
}
