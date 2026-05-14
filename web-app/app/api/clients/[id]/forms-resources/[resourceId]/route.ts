export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { storageClient } from '@/lib/server-storage'
import { FormsResourceStatus } from '@/lib/types/forms-resources'
import { requireAuth } from '@/lib/api-auth'

/**
 * GET /api/clients/[id]/forms-resources/[resourceId]
 * Get a single forms resource
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; resourceId: string }> }
) {
  try {
    const { id: clientId, resourceId } = await params

    // Get current user to determine if they're a client user
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult
    const isClientUser = authResult && !authResult.isEaseTeam

    const resource = await serverApi.get(`/clients/${clientId}/forms-resources/${resourceId}`)

    if (!resource) {
      return NextResponse.json(
        { error: 'Resource not found' },
        { status: 404 }
      )
    }

    // If client user and resource is internal, return 404 (not found)
    if (isClientUser && resource.is_internal) {
      return NextResponse.json(
        { error: 'Resource not found' },
        { status: 404 }
      )
    }

    // Generate signed URL
    let signedUrl = resource.file_url

    if (resource.file_url && !resource.file_url.startsWith('http')) {
      try {
        signedUrl = await storageClient.createSignedUrl('forms-resources', resource.file_url, 3600)
      } catch (error) {
        console.error('Error generating signed URL:', error)
      }
    }

    return NextResponse.json({
      ...resource,
      signedUrl,
    })
  } catch (error: any) {
    console.error('Error fetching forms resource:', error)

    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Resource not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(
      { error: error.message || 'Failed to fetch forms resource' },
      { status: error.status || 500 }
    )
  }
}

/**
 * PUT /api/clients/[id]/forms-resources/[resourceId]
 * Update a forms resource
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; resourceId: string }> }
) {
  try {
    const { id: clientId, resourceId } = await params

    // Get existing resource to check for file replacement
    let existingResource: any
    try {
      existingResource = await serverApi.get(`/clients/${clientId}/forms-resources/${resourceId}`)
    } catch (fetchError: any) {
      if (fetchError.status === 404) {
        return NextResponse.json(
          { error: 'Resource not found' },
          { status: 404 }
        )
      }
      throw fetchError
    }

    // Parse form data
    const formData = await request.formData()
    const file = formData.get('file') as File | null

    // Extract metadata
    const title = formData.get('title') as string | null
    const description = formData.get('description') as string | null
    const category = formData.get('category') as string | null
    const statusTag = formData.get('statusTag') as string | null
    const owner = formData.get('owner') as string | null
    const effectiveDate = formData.get('effectiveDate') as string | null
    const nextReviewDate = formData.get('nextReviewDate') as string | null

    // Parse tag arrays
    const topicTags = formData.get('topicTags') ? JSON.parse(formData.get('topicTags') as string) : undefined
    const stateTags = formData.get('stateTags') ? JSON.parse(formData.get('stateTags') as string) : undefined
    const audienceTags = formData.get('audienceTags') ? JSON.parse(formData.get('audienceTags') as string) : undefined
    const docTypeTags = formData.get('docTypeTags') ? JSON.parse(formData.get('docTypeTags') as string) : undefined
    const serviceLineTags = formData.get('serviceLineTags') ? JSON.parse(formData.get('serviceLineTags') as string) : undefined
    const internalDocumentTags = formData.get('internalDocumentTags') ? JSON.parse(formData.get('internalDocumentTags') as string) : undefined

    // Extract is_internal flag
    const isInternal = formData.get('isInternal')

    let fileUrl = existingResource.file_url
    let originalFileName = existingResource.original_file_name

    // If new file provided, upload it
    if (file) {
      // Delete old file if it exists
      if (existingResource.file_url && !existingResource.file_url.startsWith('http')) {
        try {
          await storageClient.remove('forms-resources', [existingResource.file_url])
        } catch (error) {
          console.warn('Error deleting old file:', error)
        }
      }

      // Upload new file
      const fileName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`
      const filePath = `${clientId}/${fileName}`

      const fileBuffer = await file.arrayBuffer()
      await storageClient.upload('forms-resources', filePath, fileBuffer, file.type)

      fileUrl = filePath
      originalFileName = file.name
    }

    // Build update data
    const updateData: any = {}
    if (title !== null) updateData.title = title
    if (description !== null) updateData.description = description
    if (category !== null) updateData.category = category
    if (statusTag !== null) updateData.status_tag = statusTag
    if (owner !== null) updateData.owner = owner
    if (effectiveDate !== null) updateData.effective_date = effectiveDate || null
    if (nextReviewDate !== null) updateData.next_review_date = nextReviewDate || null
    if (topicTags !== undefined) updateData.topic_tags = topicTags
    if (stateTags !== undefined) updateData.state_tags = stateTags
    if (audienceTags !== undefined) updateData.audience_tags = audienceTags
    if (docTypeTags !== undefined) updateData.doc_type_tags = docTypeTags
    if (serviceLineTags !== undefined) updateData.service_line_tags = serviceLineTags
    if (internalDocumentTags !== undefined) updateData.internal_document_tags = internalDocumentTags
    if (isInternal !== null) updateData.is_internal = isInternal === 'true'
    if (file) {
      updateData.file_url = fileUrl
      updateData.original_file_name = originalFileName
    }

    // Update resource via FastAPI
    const resource = await serverApi.put(`/clients/${clientId}/forms-resources/${resourceId}`, updateData)

    return NextResponse.json(resource)
  } catch (error: any) {
    console.error('Error updating forms resource:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update forms resource' },
      { status: error.status || 500 }
    )
  }
}

/**
 * DELETE /api/clients/[id]/forms-resources/[resourceId]
 * Delete a forms resource (soft delete by setting status to ARCHIVED)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; resourceId: string }> }
) {
  try {
    const { id: clientId, resourceId } = await params

    // Soft delete by updating status to ARCHIVED via FastAPI
    const deletedResource = await serverApi.put(`/clients/${clientId}/forms-resources/${resourceId}`, {
      status_tag: 'ARCHIVED',
    })

    return NextResponse.json({ message: 'Resource archived successfully', resource: deletedResource })
  } catch (error: any) {
    console.error('Error deleting forms resource:', error)

    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Resource not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(
      { error: error.message || 'Failed to delete forms resource' },
      { status: error.status || 500 }
    )
  }
}
