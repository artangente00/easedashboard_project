export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { storageClient } from '@/lib/server-storage'
import { requireAuth } from '@/lib/api-auth'

/**
 * GET /api/clients/[id]/forms-resources
 * Get all forms resources for a client with optional filtering
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const { searchParams } = new URL(request.url)

    // Get current user to determine if they're a client user
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult
    const isClientUser = authResult && !authResult.isEaseTeam

    // Build query params for FastAPI
    const queryParams: Record<string, any> = {}
    const search = searchParams.get('search')
    const category = searchParams.get('category')
    const status = searchParams.get('status')

    if (search) queryParams.search = search
    if (category) queryParams.category = category
    if (status) queryParams.status = status
    if (isClientUser) queryParams.is_internal = false

    // Fetch resources from FastAPI
    const allResources = await serverApi.get(`/clients/${clientId}/forms-resources`, queryParams)

    // Ensure we get an array
    let resources = Array.isArray(allResources) ? allResources : (allResources.items || [])

    // CRITICAL: Additional safety filter - ensure NO internal documents are ever returned to client users
    if (isClientUser) {
      resources = resources.filter((r: any) => !r.is_internal)
    }

    // Filter by JSON array tags in JavaScript (tag filtering may not be supported in FastAPI yet)
    const topicTags = searchParams.get('topicTags')
    if (topicTags) {
      const tags = topicTags.split(',')
      resources = resources.filter((r: any) => {
        const resourceTags = Array.isArray(r.topic_tags) ? r.topic_tags : []
        return tags.some(tag => resourceTags.includes(tag))
      })
    }

    const stateTags = searchParams.get('stateTags')
    if (stateTags) {
      const tags = stateTags.split(',')
      resources = resources.filter((r: any) => {
        const resourceTags = Array.isArray(r.state_tags) ? r.state_tags : []
        return tags.some(tag => resourceTags.includes(tag))
      })
    }

    const audienceTags = searchParams.get('audienceTags')
    if (audienceTags) {
      const tags = audienceTags.split(',')
      resources = resources.filter((r: any) => {
        const resourceTags = Array.isArray(r.audience_tags) ? r.audience_tags : []
        return tags.some(tag => resourceTags.includes(tag))
      })
    }

    const docTypeTags = searchParams.get('docTypeTags')
    if (docTypeTags) {
      const tags = docTypeTags.split(',')
      resources = resources.filter((r: any) => {
        const resourceTags = Array.isArray(r.doc_type_tags) ? r.doc_type_tags : []
        return tags.some(tag => resourceTags.includes(tag))
      })
    }

    const serviceLineTags = searchParams.get('serviceLineTags')
    if (serviceLineTags) {
      const tags = serviceLineTags.split(',')
      resources = resources.filter((r: any) => {
        const resourceTags = Array.isArray(r.service_line_tags) ? r.service_line_tags : []
        return tags.some(tag => resourceTags.includes(tag))
      })
    }

    // Generate signed URLs for files
    const resourcesWithUrls = await Promise.all(
      resources.map(async (resource: any) => {
        try {
          let signedUrl = resource.file_url

          if (resource.file_url && !resource.file_url.startsWith('http')) {
            // Assume it's a storage path, generate signed URL
            signedUrl = await storageClient.createSignedUrl('forms-resources', resource.file_url, 3600) // 1 hour expiry
          }

          return {
            ...resource,
            signedUrl,
          }
        } catch (error) {
          console.error(`Error generating signed URL for resource ${resource.id}:`, error)
          return {
            ...resource,
            signedUrl: resource.file_url,
          }
        }
      })
    )

    return NextResponse.json(resourcesWithUrls)
  } catch (error: any) {
    console.error('Error fetching forms resources:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch forms resources' },
      { status: error.status || 500 }
    )
  }
}

/**
 * POST /api/clients/[id]/forms-resources
 * Create a new forms resource
 * Expects multipart/form-data with file and metadata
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

    // Validate category and status are valid enum values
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
    const owner = formData.get('owner') as string | null
    const effectiveDate = formData.get('effectiveDate') as string | null
    const nextReviewDate = formData.get('nextReviewDate') as string | null

    // Parse tag arrays from JSON strings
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

    // Extract is_internal flag
    const isInternal = formData.get('isInternal') === 'true'

    // Upload file to storage
    const fileName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`
    const filePath = `${clientId}/${fileName}`

    const fileBuffer = await file.arrayBuffer()
    await storageClient.upload('forms-resources', filePath, fileBuffer, file.type)

    // Create database record via FastAPI
    try {
      console.log('[API] Creating forms resource via FastAPI:', {
        client_id: clientId,
        title,
        category,
        statusTag,
        filePath,
        fileName: file.name,
      })

      const resource = await serverApi.post(`/clients/${clientId}/forms-resources`, {
        title,
        description: description || null,
        category,
        topic_tags: topicTags && topicTags.length > 0 ? topicTags : undefined,
        state_tags: stateTags && stateTags.length > 0 ? stateTags : undefined,
        audience_tags: audienceTags && audienceTags.length > 0 ? audienceTags : undefined,
        doc_type_tags: docTypeTags && docTypeTags.length > 0 ? docTypeTags : undefined,
        service_line_tags: serviceLineTags && serviceLineTags.length > 0 ? serviceLineTags : undefined,
        internal_document_tags: internalDocumentTags && internalDocumentTags.length > 0 ? internalDocumentTags : undefined,
        status_tag: statusTag,
        is_internal: isInternal,
        owner: owner || null,
        effective_date: effectiveDate || null,
        next_review_date: nextReviewDate || null,
        file_url: filePath,
        original_file_name: file.name,
      })

      console.log('[API] Created forms resource:', resource.id, resource.title)
      return NextResponse.json(resource, { status: 201 })
    } catch (dbError: any) {
      console.error('[API] FastAPI error creating resource:', {
        message: dbError.message,
        status: dbError.status,
        body: dbError.body,
      })
      // If API insert fails, try to clean up the uploaded file
      try {
        await storageClient.remove('forms-resources', [filePath])
        console.log('[API] Cleaned up uploaded file after API error')
      } catch (cleanupError) {
        console.error('[API] Error cleaning up file:', cleanupError)
      }
      return NextResponse.json(
        {
          error: 'Failed to create database record',
          details: dbError.message,
        },
        { status: dbError.status || 500 }
      )
    }
  } catch (error: any) {
    console.error('[API] Exception creating forms resource:', {
      message: error.message,
      stack: error.stack,
      name: error.name,
    })
    return NextResponse.json(
      {
        error: 'Failed to create forms resource',
        details: error.message || 'Unknown error',
      },
      { status: 500 }
    )
  }
}
