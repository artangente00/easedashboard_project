export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { storageClient } from '@/lib/server-storage'

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml']
const MAX_SIZE = 5 * 1024 * 1024 // 5 MB
const BUCKET = 'client-documents'

function sanitize(name: string): string {
  return name
    .replace(/[^a-zA-Z0-9._-]/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase()
}

/**
 * POST /api/clients/[id]/branding/logo — uploads a logo file to S3 and
 * persists the resulting signed URL on client_branding.primary_logo_url.
 * Returns { logoUrl } so callers can preview immediately.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const formData = await request.formData()
    const file = formData.get('file') as File | null
    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 })
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: 'Invalid file type. Only JPEG/PNG/GIF/WebP/SVG allowed.' },
        { status: 400 }
      )
    }
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: 'File too large. Max 5MB.' }, { status: 400 })
    }

    const ext = file.name.split('.').pop() || 'png'
    const filename = sanitize(`logo-${Date.now()}.${ext}`)
    const path = `${id}/branding/${filename}`

    const buffer = await file.arrayBuffer()
    await storageClient.upload(BUCKET, path, buffer, file.type)
    const logoUrl = await storageClient.createSignedUrl(BUCKET, path, 31536000)

    try {
      await serverApi.put(`/clients/${id}/profile-branding`, {
        primary_logo_url: logoUrl,
      })
    } catch (e: any) {
      console.error('Logo persisted but profile-branding update failed:', e)
      return NextResponse.json(
        { logoUrl, warning: 'Logo uploaded but DB update failed' },
        { status: 201 }
      )
    }

    return NextResponse.json({ logoUrl }, { status: 201 })
  } catch (e: any) {
    console.error('Logo upload error:', e)
    return NextResponse.json(
      { error: e.message || 'Logo upload failed' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/clients/[id]/branding/logo — clears primary_logo_url.
 * Does not delete the underlying S3 object (keeps for audit/restore).
 */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await serverApi.put(`/clients/${id}/profile-branding`, {
      primary_logo_url: null,
    })
    return new NextResponse(null, { status: 204 })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e.status || 500 })
  }
}
