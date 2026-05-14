export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * POST /api/clients/[id]/audit-hound/export-exam-package
 * Generate an exam-ready package (ZIP) with PDFs and CSV summaries
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const body = await request.json()

    // TODO: Replace with appropriate FastAPI endpoint for exam package export
    // The backend should handle data aggregation, CSV generation, and packaging
    const data = await serverApi.post(`/clients/${clientId}/audit-hound/export-exam-package`, body)

    return NextResponse.json(data, {
      headers: {
        'Content-Type': 'application/json',
        'Content-Disposition': `attachment; filename="exam-package-${clientId}-${Date.now()}.json"`,
      },
    })
  } catch (error: any) {
    console.error('Error exporting exam package:', error)
    if (error.status === 404) {
      return NextResponse.json(
        { error: 'Client not found' },
        { status: 404 }
      )
    }
    return NextResponse.json(
      { error: error.message || 'Failed to export exam package' },
      { status: 500 }
    )
  }
}
