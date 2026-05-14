export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/lo-comp-audits/[id]/documents
 * Returns all documents for an audit
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: auditId } = await params

    const documents = await serverApi.get(`/lo-comp-audits/${auditId}/documents`)

    return NextResponse.json(documents)
  } catch (error: any) {
    console.error('Error fetching audit documents:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch audit documents' },
      { status: error.status || 500 }
    )
  }
}

/**
 * POST /api/lo-comp-audits/[id]/documents
 * Creates a new document entry
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: auditId } = await params
    const body = await request.json()

    const {
      type,
      label,
      url,
      loId,
      loName,
      notes,
    } = body

    if (!type || !label || !url) {
      return NextResponse.json(
        { error: 'Type, label, and URL are required' },
        { status: 400 }
      )
    }

    const document = await serverApi.post(`/lo-comp-audits/${auditId}/documents`, {
      type,
      label,
      url,
      loId,
      loName,
      notes,
    })

    return NextResponse.json(document, { status: 201 })
  } catch (error: any) {
    console.error('Error creating document:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create document' },
      { status: error.status || 500 }
    )
  }
}
