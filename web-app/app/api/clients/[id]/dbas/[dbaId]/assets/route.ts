export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/dbas/[dbaId]/assets - Get branding assets for a DBA
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; dbaId: string }> }
) {
  try {
    const { id, dbaId } = await params

    // Fetch branding assets from FastAPI
    const assets = await serverApi.get(`/clients/${id}/dbas/${dbaId}/assets`)

    return NextResponse.json(assets)
  } catch (error: any) {
    console.error('Error fetching branding assets:', error)

    if (error.status === 404) {
      return NextResponse.json(null)
    }

    return NextResponse.json(
      { error: error.message || 'Failed to fetch branding assets' },
      { status: error.status || 500 }
    )
  }
}

/**
 * PUT /api/clients/[id]/dbas/[dbaId]/assets - Update branding assets for a DBA
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; dbaId: string }> }
) {
  try {
    const { id, dbaId } = await params
    const body = await request.json()

    // Update branding assets via FastAPI
    const assets = await serverApi.put(`/clients/${id}/dbas/${dbaId}/assets`, {
      style_guide_url: body.styleGuideUrl || null,
      letterhead_url: body.letterheadUrl || null,
      brand_folder_url: body.brandFolderUrl || null,
      notes: body.notes || null,
    })

    return NextResponse.json(assets)
  } catch (error: any) {
    console.error('Error updating branding assets:', error)

    if (error.status === 404) {
      return NextResponse.json(
        { error: 'DBA not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(
      { error: error.message || 'Failed to update branding assets' },
      { status: error.status || 500 }
    )
  }
}
