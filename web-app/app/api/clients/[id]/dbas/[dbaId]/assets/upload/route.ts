export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { storageClient } from '@/lib/server-storage'

/**
 * POST /api/clients/[id]/dbas/[dbaId]/assets/upload - Upload a branding asset file
 * Expects multipart/form-data with file and assetType (styleGuide, letterhead, brandFolder)
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; dbaId: string }> }
) {
  try {
    const { id, dbaId } = await params

    // Verify DBA exists via FastAPI
    try {
      await serverApi.get(`/clients/${id}/dbas/${dbaId}`)
    } catch (verifyError: any) {
      if (verifyError.status === 404) {
        return NextResponse.json(
          { error: 'DBA not found' },
          { status: 404 }
        )
      }
      throw verifyError
    }

    // Parse form data
    const formData = await request.formData()
    const file = formData.get('file') as File
    const assetType = formData.get('assetType') as string

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      )
    }

    if (!assetType || !['styleGuide', 'letterhead', 'brandFolder'].includes(assetType)) {
      return NextResponse.json(
        { error: 'Invalid asset type. Must be one of: styleGuide, letterhead, brandFolder' },
        { status: 400 }
      )
    }

    // Validate file size (max 10MB for documents)
    const maxSize = 10 * 1024 * 1024 // 10MB
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: 'File size too large. Maximum size is 10MB.' },
        { status: 400 }
      )
    }

    // Sanitize filename
    const sanitizeFileName = (name: string): string => {
      return name
        .replace(/[^a-zA-Z0-9._-]/g, '-')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '')
        .toLowerCase()
    }

    // Get file extension
    const fileExtension = file.name.split('.').pop() || 'pdf'
    const sanitizedFileName = sanitizeFileName(`${assetType}-${Date.now()}.${fileExtension}`)
    const filePath = `${id}/branding/dbas/${dbaId}/assets/${sanitizedFileName}`

    // Use client-documents bucket
    const bucketName = 'client-documents'

    // Upload file
    const fileBuffer = await file.arrayBuffer()
    try {
      await storageClient.upload(bucketName, filePath, fileBuffer, file.type)
    } catch (uploadError: any) {
      console.error('Storage upload error:', uploadError)
      return NextResponse.json(
        { error: `Failed to upload file: ${uploadError.message}` },
        { status: 500 }
      )
    }

    // Generate signed URL
    const signedUrl = await storageClient.createSignedUrl(bucketName, filePath, 31536000) // 1 year expiry
    const fileUrl = signedUrl || filePath

    // Map asset type to API field names
    const updateData: Record<string, string | null> = {}
    if (assetType === 'styleGuide') {
      updateData.style_guide_url = fileUrl
    } else if (assetType === 'letterhead') {
      updateData.letterhead_url = fileUrl
    } else if (assetType === 'brandFolder') {
      updateData.brand_folder_url = fileUrl
    }

    // Update branding assets record via FastAPI
    try {
      await serverApi.put(`/clients/${id}/dbas/${dbaId}/assets`, updateData)

      return NextResponse.json({
        url: fileUrl,
        fileName: file.name,
        assetType,
        message: 'File uploaded successfully',
      }, { status: 201 })
    } catch (dbError: any) {
      console.error('API error updating branding assets:', dbError)
      // File was uploaded but API update failed
      return NextResponse.json({
        url: fileUrl,
        fileName: file.name,
        assetType,
        message: 'File uploaded but database update failed. Please try saving again.',
        warning: dbError?.message,
      }, { status: 201 })
    }
  } catch (error: any) {
    console.error('Error uploading branding asset:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to upload file' },
      { status: 500 }
    )
  }
}
