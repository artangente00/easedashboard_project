export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/projects - Get all projects for a client
 * Proxies to FastAPI backend
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
  
    const { id: clientId } = await params
    const { searchParams } = new URL(request.url)

    const queryParams: Record<string, string> = {}
    const tab = searchParams.get('tab')
    const userId = searchParams.get('userId')
    const search = searchParams.get('search')
    if (tab) queryParams.tab = tab
    if (userId) queryParams.userId = userId
    if (search) queryParams.search = search

    const result = await serverApi.get(`/clients/${clientId}/projects`, queryParams)
    const projects = result?.items ?? (Array.isArray(result) ? result : [])

    return NextResponse.json(projects)
  } catch (error: any) {
    console.error('Error fetching client projects:', error)
    return NextResponse.json(
      { error: 'Failed to fetch projects' },
      { status: 500 }
    )
  }
}
