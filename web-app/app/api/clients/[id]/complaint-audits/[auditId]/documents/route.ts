export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/complaint-audits/[auditId]/documents
 * Returns all documents for an audit
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; auditId: string }> }
) {
  try {
    const { id: clientId, auditId } = await params

    const documents = await serverApi.get(`/clients/${clientId}/complaint-audits/${auditId}/documents`)

    return NextResponse.json({ documents })
  } catch (error: any) {
    console.error('Error fetching documents:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch documents' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/clients/[id]/complaint-audits/[auditId]/documents
 * Creates a new document
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; auditId: string }> }
) {
  try {
    const { id: clientId, auditId } = await params
    const body = await request.json()

    const document = await serverApi.post(`/clients/${clientId}/complaint-audits/${auditId}/documents`, {
      type: body.type,
      label: body.label,
      url: body.url,
      notes: body.notes || null,
    })

    return NextResponse.json({ document }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating document:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create document' },
      { status: 500 }
    )
  }
}
