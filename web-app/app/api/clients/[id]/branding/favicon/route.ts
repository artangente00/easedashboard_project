export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { storageClient } from '@/lib/server-storage'

const ALLOWED_TYPES = [
  'image/x-icon', 'image/vnd.microsoft.icon', 'image/png', 'image/svg+xml',
  'image/jpeg', 'image/jpg', 'image/gif', 'image/webp',
]
const MAX_SIZE = 2 * 1024 * 1024 // 2 MB — favicons should be tiny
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
 * POST /api/clients/[id]/branding/favicon — uploads a favicon to S3 and
 * persists the URL on client_branding.primary_favicon_url.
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
        { error: 'Invalid file type. Use ICO, PNG, or SVG.' },
        { status: 400 }
      )
    }
    if (file.size > MAX_SIZE) {
      return NextResponse.json({ error: 'File too large. Max 2MB.' }, { status: 400 })
    }

    const ext = file.name.split('.').pop() || 'ico'
    const filename = sanitize(`favicon-${Date.now()}.${ext}`)
    const path = `${id}/branding/${filename}`

    const buffer = await file.arrayBuffer()
    await storageClient.upload(BUCKET, path, buffer, file.type)
    const faviconUrl = await storageClient.createSignedUrl(BUCKET, path, 31536000)

    try {
      await serverApi.put(`/clients/${id}/profile-branding`, {
        primary_favicon_url: faviconUrl,
      })
    } catch (e: any) {
      console.error('Favicon persisted but profile-branding update failed:', e)
      return NextResponse.json(
        { faviconUrl, warning: 'Favicon uploaded but DB update failed' },
        { status: 201 }
      )
    }

    return NextResponse.json({ faviconUrl }, { status: 201 })
  } catch (e: any) {
    console.error('Favicon upload error:', e)
    return NextResponse.json(
      { error: e.message || 'Favicon upload failed' },
      { status: 500 }
    )
  }
}

/**
 * DELETE /api/clients/[id]/branding/favicon — clears primary_favicon_url.
 */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    await serverApi.put(`/clients/${id}/profile-branding`, {
      primary_favicon_url: null,
    })
    return new NextResponse(null, { status: 204 })
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: e.status || 500 })
  }
}
