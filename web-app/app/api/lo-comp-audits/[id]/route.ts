export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/lo-comp-audits/[id]
 * Returns a single LO Comp Audit with all related data
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const audit = await serverApi.get(`/lo-comp-audits/${id}`)

    if (!audit) {
      return NextResponse.json(
        { error: 'LO Comp Audit not found' },
        { status: 404 }
      )
    }

    return NextResponse.json(audit)
  } catch (error: any) {
    console.error('Error fetching LO Comp Audit:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch LO Comp Audit' },
      { status: error.status || 500 }
    )
  }
}

/**
 * PUT /api/lo-comp-audits/[id]
 * Updates an LO Comp Audit
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    const audit = await serverApi.put(`/lo-comp-audits/${id}`, body)

    return NextResponse.json(audit)
  } catch (error: any) {
    console.error('Error updating LO Comp Audit:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to update LO Comp Audit' },
      { status: error.status || 500 }
    )
  }
}

/**
 * DELETE /api/lo-comp-audits/[id]
 * Deletes an LO Comp Audit (only if in DRAFT status)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    await serverApi.delete(`/lo-comp-audits/${id}`)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Error deleting LO Comp Audit:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to delete LO Comp Audit' },
      { status: error.status || 500 }
    )
  }
}
