export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { storageClient } from '@/lib/server-storage'
import { FormsResourceCategory, FormsResourceStatus } from '@/lib/types/forms-resources'
import { serverApi } from '@/lib/api-client'
import { requireAuth } from '@/lib/api-auth'

/**
 * GET /api/forms-resources
 * Get all forms resources across all clients (company-wide view)
 * Only accessible to EASE team members
 */

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult

    // Client users get redirected to their own scoped endpoint
    if (!authResult.isEaseTeam && authResult.clientId) {
      const redirectUrl = new URL(`/api/clients/${authResult.clientId}/forms-resources`, request.url)
      searchParams.forEach((value, key) => { redirectUrl.searchParams.append(key, value) })
      return NextResponse.redirect(redirectUrl)
    }

    // Build query params for FastAPI
    const queryParams: Record<string, string> = {}
    const search = searchParams.get('search')
    const category = searchParams.get('category')
    const status = searchParams.get('status')
    if (search) queryParams.search = search
    if (category) queryParams.category = category
    if (status) queryParams.status = status

    const resources = await serverApi.get('/forms-resources', queryParams)
    const list = Array.isArray(resources) ? resources : (resources?.items || [])

    // Client-side tag filtering (FastAPI doesn't filter JSON arrays)
    let filtered = list
    const topicTags = searchParams.get('topicTags')
    if (topicTags) {
      const tags = topicTags.split(',')
      filtered = filtered.filter((r: any) => (r.topic_tags || []).some((t: string) => tags.includes(t)))
    }
    const stateTags = searchParams.get('stateTags')
    if (stateTags) {
      const tags = stateTags.split(',')
      filtered = filtered.filter((r: any) => (r.state_tags || []).some((t: string) => tags.includes(t)))
    }
    const audienceTags = searchParams.get('audienceTags')
    if (audienceTags) {
      const tags = audienceTags.split(',')
      filtered = filtered.filter((r: any) => (r.audience_tags || []).some((t: string) => tags.includes(t)))
    }
    const docTypeTags = searchParams.get('docTypeTags')
    if (docTypeTags) {
      const tags = docTypeTags.split(',')
      filtered = filtered.filter((r: any) => (r.doc_type_tags || []).some((t: string) => tags.includes(t)))
    }
    const serviceLineTags = searchParams.get('serviceLineTags')
    if (serviceLineTags) {
      const tags = serviceLineTags.split(',')
      filtered = filtered.filter((r: any) => (r.service_line_tags || []).some((t: string) => tags.includes(t)))
    }

    return NextResponse.json(filtered)
  } catch (error: any) {
    console.error('Error fetching forms resources:', error)
    return NextResponse.json({ error: error.message || 'Failed to fetch forms resources' }, { status: 500 })
  }
}


/**
 * POST /api/forms-resources
 * Create forms resources for ALL active clients (company-wide upload)
 * Only accessible to EASE team members
 */
export async function POST(request: NextRequest) {
  try {
    // Get current user
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult
    
    // Only EASE team can upload company-wide
    if (!authResult.isEaseTeam) {
      return NextResponse.json(
        { error: 'Forbidden: Only EASE team can upload company-wide resources' },
        { status: 403 }
      )
    }
    
    // Parse form data
    const formData = await request.formData()
    const file = formData.get('file') as File
    
    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      )
    }
    
    // Extract metadata
    const title = formData.get('title') as string
    if (!title) {
      return NextResponse.json(
        { error: 'Title is required' },
        { status: 400 }
      )
    }
    
    const description = formData.get('description') as string | null
    const category = formData.get('category') as string
    const statusTag = (formData.get('statusTag') as string) || 'DRAFT'
    const isInternal = formData.get('isInternal') === 'true'
    const owner = formData.get('owner') as string | null
    const effectiveDate = formData.get('effectiveDate') as string | null
    const nextReviewDate = formData.get('nextReviewDate') as string | null
    
    // Validate category and status
    const validCategories = ['COMPANY_GOVERNANCE', 'LICENSING_NMLS', 'POLICIES_PROCEDURES', 'LOAN_OPERATIONS_DISCLOSURES', 'COMPLIANCE_AUDIT_TOOLS', 'MARKETING_ADVERTISING', 'BSA_AML_FRAUD', 'COMPLAINTS_ESCALATIONS', 'HR_TRAINING_LO_COMP', 'IT_SECURITY_VENDOR_MGMT', 'STATE_SPECIFIC', 'TOOLS_CALCULATORS_JOB_AIDS']
    const validStatuses = ['DRAFT', 'IN_REVIEW', 'APPROVED', 'ARCHIVED']
    
    if (!validCategories.includes(category)) {
      return NextResponse.json(
        { error: `Invalid category: ${category}` },
        { status: 400 }
      )
    }
    
    if (!validStatuses.includes(statusTag)) {
      return NextResponse.json(
        { error: `Invalid status: ${statusTag}` },
        { status: 400 }
      )
    }
    
    // Parse tag arrays
    const parseTags = (raw: string | null): string[] | null => {
      if (!raw) return null
      try {
        const parsed = JSON.parse(raw)
        return Array.isArray(parsed) && parsed.length > 0 ? parsed : null
      } catch {
        return null
      }
    }
    
    const topicTags = parseTags(formData.get('topicTags') as string | null)
    const stateTags = parseTags(formData.get('stateTags') as string | null)
    const audienceTags = parseTags(formData.get('audienceTags') as string | null)
    const docTypeTags = parseTags(formData.get('docTypeTags') as string | null)
    const serviceLineTags = parseTags(formData.get('serviceLineTags') as string | null)
    const internalDocumentTags = parseTags(formData.get('internalDocumentTags') as string | null)
    
    // Get all active clients
    const allClients = await serverApi.get('/clients', { is_active: 'true' })
    const activeClients = (Array.isArray(allClients) ? allClients : (allClients.items || [])).map((c: any) => ({ id: c.id }))
    
    if (activeClients.length === 0) {
      return NextResponse.json(
        { error: 'No active clients found' },
        { status: 400 }
      )
    }
    
    // Upload file to storage once (we'll reuse the same file path for all clients)
    const fileName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`
    const fileBuffer = await file.arrayBuffer()

    // Upload to a shared company-wide location (use first client's folder as the base)
    // All clients will reference the same file, but we'll create separate DB records
    const firstClientId = activeClients[0].id
    const sharedFilePath = `company-wide/${fileName}`

    const uploadResult = await storageClient.upload('forms-resources', sharedFilePath, fileBuffer, file.type)
    
    // Create documents for all active clients (all pointing to the same file)
    const createdResources = []
    const errors = []
    
    for (const client of activeClients) {
      try {
        // Create database record for this client (all use the same file path)
        // Build data object, conditionally including internal_document_tags if it exists
        const createData: any = {
          client_id: client.id,
          title,
          description: description || null,
          category: category as FormsResourceCategory,
          topic_tags: topicTags || null,
          state_tags: stateTags || null,
          audience_tags: audienceTags || null,
          doc_type_tags: docTypeTags || null,
          service_line_tags: serviceLineTags || null,
          status_tag: statusTag as FormsResourceStatus,
          is_internal: isInternal,
          owner: owner || null,
          effective_date: effectiveDate ? new Date(effectiveDate) : null,
          next_review_date: nextReviewDate ? new Date(nextReviewDate) : null,
          file_url: sharedFilePath,
          original_file_name: file.name,
        }
        
        // Only include internal_document_tags if we have values (field may not exist in DB yet)
        if (internalDocumentTags && internalDocumentTags.length > 0) {
          createData.internal_document_tags = internalDocumentTags
        }
        
        const resource = await serverApi.post(`/clients/${client.id}/forms-resources`, createData)
        
        createdResources.push(resource)
      } catch (error: any) {
        console.error(`Error creating resource for client ${client.id}:`, error)
        console.error(`Error details:`, {
          message: error.message,
          code: error.code,
          meta: error.meta,
          stack: error.stack,
        })
        errors.push({ 
          clientId: client.id, 
          error: error.message,
          code: error.code,
          details: error.meta,
        })
      }
    }
    
    // If no resources were created, clean up the uploaded file
    if (createdResources.length === 0) {
      try {
        await storageClient.remove('forms-resources', [sharedFilePath])
      } catch (cleanupError) {
        console.error('Error cleaning up file:', cleanupError)
      }
    }
    
    if (createdResources.length === 0) {
      console.error('Failed to create resources for any client. Errors:', errors)
      return NextResponse.json(
        { 
          error: 'Failed to create resources for any client',
          details: errors,
          message: errors.length > 0 && errors[0]?.code === 'P2002' 
            ? 'Database constraint violation. This may indicate a duplicate entry or missing migration.'
            : errors.length > 0 && errors[0]?.code === 'P2011'
            ? 'Missing required field. Please ensure all required fields are provided.'
            : errors.length > 0 && (errors[0]?.error as string)?.includes('column')
            ? 'Database column not found. Please run the migration: 067_add_forms_resource_internal_document_tags.sql'
            : 'Check server console for detailed error information.',
        },
        { status: 500 }
      )
    }
    
    // Return success with count and any errors
    return NextResponse.json({
      message: `Created ${createdResources.length} resource(s) for ${activeClients.length} client(s)`,
      created: createdResources.length,
      total: activeClients.length,
      errors: errors.length > 0 ? errors : undefined,
      resources: createdResources,
    }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating company-wide forms resource:', error)
    return NextResponse.json(
      { 
        error: 'Failed to create forms resource',
        details: error.message || 'Unknown error',
      },
      { status: 500 }
    )
  }
}

