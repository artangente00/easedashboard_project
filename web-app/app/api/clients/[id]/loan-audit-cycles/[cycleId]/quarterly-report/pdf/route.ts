export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/loan-audit-cycles/[cycleId]/quarterly-report/pdf
 * Returns quarterly report data formatted for PDF generation
 * TODO: Implement actual PDF generation using PDFKit or similar
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; cycleId: string }> }
) {
  try {
    const { id: clientId, cycleId } = await params

    // Get quarterly report data from FastAPI
    const data = await serverApi.get(
      `/clients/${clientId}/loan-audit-cycles/${cycleId}/quarterly-report/pdf`
    )

    // For now, return JSON data
    // TODO: Implement actual PDF generation using PDFKit or similar library
    return NextResponse.json(data, {
      headers: {
        'Content-Type': 'application/json',
        // 'Content-Type': 'application/pdf', // When PDF generation is implemented
        // 'Content-Disposition': `attachment; filename="Quarterly_Loan_Audit_Report.pdf"`,
      },
    })
  } catch (error: any) {
    console.error('Error generating quarterly report PDF:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to generate PDF' },
      { status: error.status || 500 }
    )
  }
}
