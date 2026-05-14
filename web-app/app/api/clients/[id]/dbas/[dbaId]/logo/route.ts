export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { storageClient } from '@/lib/server-storage'

/**
 * POST /api/clients/[id]/dbas/[dbaId]/logo - Upload a logo file for a DBA
 * Expects multipart/form-data with file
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

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      )
    }

    // Validate file type (images only)
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml']
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: 'Invalid file type. Only image files (JPEG, PNG, GIF, WebP, SVG) are allowed.' },
        { status: 400 }
      )
    }

    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024 // 5MB
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: 'File size too large. Maximum size is 5MB.' },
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
    const fileExtension = file.name.split('.').pop() || 'png'
    const sanitizedFileName = sanitizeFileName(`dba-logo-${Date.now()}.${fileExtension}`)
    const filePath = `${id}/branding/dbas/${dbaId}/${sanitizedFileName}`

    // Use client-documents bucket
    const bucketName = 'client-documents'

    // Upload file
    const fileBuffer = await file.arrayBuffer()
    await storageClient.upload(bucketName, filePath, fileBuffer, file.type)

    // Generate signed URL
    const logoUrl = await storageClient.createSignedUrl(bucketName, filePath, 31536000)

    // Update DBA record with logo URL via FastAPI
    try {
      await serverApi.patch(`/clients/${id}/dbas/${dbaId}`, {
        logo_url: logoUrl,
      })

      return NextResponse.json({
        logoUrl,
        message: 'Logo uploaded successfully',
      }, { status: 201 })
    } catch (dbError: any) {
      console.error('API error updating DBA:', dbError)
      // File was uploaded but API update failed
      return NextResponse.json({
        logoUrl,
        message: 'Logo uploaded but database update failed. Please try saving the DBA again.',
        warning: dbError?.message,
      }, { status: 201 })
    }
  } catch (error: any) {
    console.error('Error uploading DBA logo:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to upload logo' },
      { status: 500 }
    )
  }
}
