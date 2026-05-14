export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireRole } from '@/lib/api-auth'

export async function POST(request: NextRequest) {
  const authResult = await requireRole(request, ['super_admin', 'admin'])
  if (authResult instanceof NextResponse) return authResult

  try {
    const { searchParams } = new URL(request.url)
    const table = searchParams.get('table') || ''
    const mode = searchParams.get('mode') || ''
    const action = searchParams.get('action') || 'preview'

    const formData = await request.formData()

    const endpoint = action === 'apply'
      ? `/requirements/bulk-import/apply?table=${table}&mode=${mode}`
      : `/requirements/bulk-import/preview?table=${table}`

    const data = await serverApi.upload(endpoint, formData)
    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error in bulk import:', error)
    return NextResponse.json(
      { error: error?.body?.detail || error.message || 'Bulk import failed' },
      { status: error?.status || 500 }
    )
  }
}
