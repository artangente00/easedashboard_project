export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { storageClient } from '@/lib/server-storage'
import { requireAuth, requireRole } from '@/lib/api-auth'

// Increase body size limit for file uploads (default is 4.5MB, increase to 10MB)
export const maxDuration = 30
export const runtime = 'nodejs'

/**
 * GET /api/hr/employees - List all employees
 * Query params: department, status, classification, search
 */
export async function GET(request: NextRequest) {

  try {
    const { searchParams } = new URL(request.url)
    const department = searchParams.get('department')
    const status = searchParams.get('status')
    const classification = searchParams.get('classification')
    const search = searchParams.get('search')

    const params: Record<string, any> = {}

    if (department) {
      params.department = department
    }

    if (status) {
      params.employment_status = status
    }

    if (classification) {
      params.worker_classification = classification
    }

    if (search) {
      params.search = search
    }

    const employees = await serverApi.get('/employees', params)

    return NextResponse.json(employees)
  } catch (error: any) {
    console.error('Error fetching employees:', error)
    return NextResponse.json(
      { error: 'Failed to fetch employees', details: error.message },
      { status: 500 }
    )
  }
}

/**
 * POST /api/hr/employees - Create a new employee
 * Handles FormData with optional file upload
 */
export async function POST(request: NextRequest) {
  // Require HR admin or super admin role
  const authResult = await requireRole(request, ['admin', 'super_admin'])

  try {
    // Parse FormData
    const formData = await request.formData()

    // Extract all fields
    const employee_id = formData.get('employee_id') as string
    const first_name = formData.get('first_name') as string
    const last_name = formData.get('last_name') as string
    const email = (formData.get('email') as string)?.toLowerCase()
    const phone = formData.get('phone') as string | null
    const address = formData.get('address') as string | null

    const worker_classification = formData.get('worker_classification') as string
    const employment_type = formData.get('employment_type') as string
    const employment_status = formData.get('employment_status') as string || 'ACTIVE'
    const position = formData.get('position') as string | null
    const department = formData.get('department') as string | null
    const manager_id = formData.get('manager_id') as string | null
    const hire_date = formData.get('hire_date') as string

    const expected_hours_per_week = formData.get('expected_hours_per_week') as string | null
    const min_hours_per_week = formData.get('min_hours_per_week') as string | null
    const max_hours_per_week = formData.get('max_hours_per_week') as string | null

    const agreement_file = formData.get('agreement_file') as File | null
    const agreement_start_date = formData.get('agreement_start_date') as string | null
    const agreement_end_date = formData.get('agreement_end_date') as string | null

    // Validate required fields
    if (!employee_id || !first_name || !last_name || !email || !hire_date) {
      return NextResponse.json(
        { error: 'Missing required fields: employee_id, first_name, last_name, email, hire_date' },
        { status: 400 }
      )
    }

    // Validate email domain for EASE employees
    if (worker_classification === 'EMPLOYEE') {
      const emailDomain = email.split('@')[1]?.toLowerCase()
      if (emailDomain !== 'easeca.com') {
        return NextResponse.json(
          { error: 'EASE employees must use @easeca.com email address' },
          { status: 400 }
        )
      }
    }

    // Create employee record via FastAPI
    const employee = await serverApi.post('/employees', {
      employee_id,
      first_name,
      last_name,
      email: email.toLowerCase(),
      phone: phone || null,
      address: address || null,
      hire_date,
      employment_type: employment_type || 'FULL_TIME',
      employment_status: employment_status || 'ACTIVE',
      worker_classification: worker_classification || 'EMPLOYEE',
      position: position || null,
      department: department || null,
      manager_id: manager_id || null,
      expected_hours_per_week: expected_hours_per_week ? parseFloat(expected_hours_per_week) : null,
      min_hours_per_week: min_hours_per_week ? parseFloat(min_hours_per_week) : null,
      max_hours_per_week: max_hours_per_week ? parseFloat(max_hours_per_week) : null,
    })

    let agreementDocument = null

    // Handle agreement file upload
    if (agreement_file && agreement_file.size > 0) {
      // Validate file size (4MB limit to account for Vercel's 4.5MB request body limit)
      const maxSize = 4 * 1024 * 1024 // 4MB
      if (agreement_file.size > maxSize) {
        return NextResponse.json(
          { error: 'File size too large. Maximum file size is 4MB. Please compress or use a smaller file.' },
          { status: 400 }
        )
      }

      // Validate file type
      const allowedTypes = [
        'application/pdf',
        'application/msword',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      ]
      if (!allowedTypes.includes(agreement_file.type)) {
        return NextResponse.json(
          { error: 'Invalid file type. Only PDF and Word documents (.pdf, .doc, .docx) are allowed.' },
          { status: 400 }
        )
      }

      try {
        const fileName = `${Date.now()}-${agreement_file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`
        const filePath = `${employee.id}/${fileName}`

        const fileBuffer = await agreement_file.arrayBuffer()
        const uploadResult = await storageClient.upload('hr-documents', filePath, fileBuffer, agreement_file.type)

        // Get signed URL
        const signedUrl = await storageClient.createSignedUrl('hr-documents', filePath, 31536000) // 1 year expiry

        const fileUrl = signedUrl || filePath

        // Determine document type based on worker classification
        const documentType = worker_classification === 'EMPLOYEE'
          ? 'EMPLOYMENT_AGREEMENT'
          : 'INDEPENDENT_CONTRACTOR_AGREEMENT'

        // Determine agreement status
        let agreementStatus = 'PENDING'
        if (agreement_start_date) {
          const startDate = new Date(agreement_start_date)
          const now = new Date()
          if (startDate > now) {
            agreementStatus = 'PENDING'
          } else if (agreement_end_date) {
            const endDate = new Date(agreement_end_date)
            if (endDate < now) {
              agreementStatus = 'EXPIRED'
            } else {
              agreementStatus = 'ACTIVE'
            }
          } else {
            agreementStatus = 'ACTIVE'
          }
        }

        // Create document record via FastAPI
        agreementDocument = await serverApi.post('/hr-documents', {
          employee_id: employee.id,
          document_type: documentType,
          title: worker_classification === 'EMPLOYEE'
            ? 'Employment Agreement'
            : 'Independent Contractor Agreement',
          file_path: filePath,
          file_url: fileUrl,
          requires_signature: true,
          agreement_start_date: agreement_start_date || null,
          agreement_end_date: agreement_end_date || null,
          agreement_status: agreementStatus,
          is_active: true,
        })

        // Link agreement to employee
        await serverApi.patch(`/employees/${employee.id}`, {
          employment_agreement_document_id: agreementDocument.id,
        })
      } catch (uploadError: any) {
        console.error('Error uploading agreement:', uploadError)
        // Don't fail employee creation
      }
    }

    // Fetch complete employee data with relations
    const completeEmployee = await serverApi.get(`/employees/${employee.id}`)

    return NextResponse.json({
      employee: completeEmployee,
      agreement: agreementDocument ? {
        id: agreementDocument.id,
        title: agreementDocument.title,
        file_url: agreementDocument.file_url,
      } : null,
    }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating employee:', error)
    return NextResponse.json(
      { error: 'Failed to create employee', details: error.message },
      { status: 500 }
    )
  }
}
