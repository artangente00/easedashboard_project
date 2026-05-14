export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/vendors/export
 * Export vendors data as CSV or JSON
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const { searchParams } = new URL(request.url)
    const format = searchParams.get('format') || 'csv'

    const result = await serverApi.get(
      `/clients/${clientId}/vendors/export`,
      { format }
    )

    if (format === 'json') {
      return NextResponse.json(result, {
        headers: {
          'Content-Type': 'application/json',
          'Content-Disposition': `attachment; filename="vendors-${clientId}-${Date.now()}.json"`,
        },
      })
    }

    // For CSV, the backend returns the CSV string
    return new NextResponse(result, {
      headers: {
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="vendors-${clientId}-${Date.now()}.csv"`,
      },
    })
  } catch (error: any) {
    console.error('Error exporting vendors:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to export vendors' },
      { status: error.status || 500 }
    )
  }
}
