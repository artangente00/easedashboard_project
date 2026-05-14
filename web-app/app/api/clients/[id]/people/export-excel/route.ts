export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/people/export-excel - Export people data as branded Excel file
 * Note: The FastAPI backend generates the Excel file; this route proxies the request.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params

    // TODO: Replace with appropriate FastAPI endpoint that returns Excel binary
    // The FastAPI backend should handle Excel generation with branding
    const result = await serverApi.get(`/clients/${clientId}/people/export-excel`)

    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Error exporting people to Excel:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to export people' },
      { status: error.status || 500 }
    )
  }
}
