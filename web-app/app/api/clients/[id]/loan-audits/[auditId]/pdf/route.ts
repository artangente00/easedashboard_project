export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/loan-audits/[auditId]/pdf
 * Returns loan audit data formatted for PDF generation (Loan-Level Audit Report)
 * TODO: Implement actual PDF generation using PDFKit or similar
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; auditId: string }> }
) {
  try {
    const { id: clientId, auditId } = await params

    const data = await serverApi.get(
      `/clients/${clientId}/loan-audits/${auditId}/pdf`
    )

    // For now, return JSON data from FastAPI
    // TODO: Implement actual PDF generation using PDFKit or similar library
    return NextResponse.json(data, {
      headers: {
        'Content-Type': 'application/json',
        // 'Content-Type': 'application/pdf', // When PDF generation is implemented
        // 'Content-Disposition': `attachment; filename="Loan_Audit_${auditId}.pdf"`,
      },
    })
  } catch (error: any) {
    console.error('Error generating loan audit PDF:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to generate PDF' },
      { status: error.status || 500 }
    )
  }
}
