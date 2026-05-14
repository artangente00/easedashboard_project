export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/hr/pto-balances/[employeeId] - Get PTO balance for specific employee
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ employeeId: string }> }
) {
  try {
    const { employeeId } = await params
    const { searchParams } = new URL(request.url)
    const year = searchParams.get('year') ? parseInt(searchParams.get('year')!) : new Date().getFullYear()
    const balance = await serverApi.get(`/pto-balances/${employeeId}`, { year })
    return NextResponse.json(balance)
  } catch (error: any) {
    console.error('Error fetching PTO balance:', error)
    return NextResponse.json(
      { error: 'Failed to fetch PTO balance', details: error.message },
      { status: 500 }
    )
  }
}

/**
 * PATCH /api/hr/pto-balances/[employeeId] - Update PTO balance for specific employee
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ employeeId: string }> }
) {
  try {
    const { employeeId } = await params
    const { searchParams } = new URL(request.url)
    const year = searchParams.get('year') ? parseInt(searchParams.get('year')!) : new Date().getFullYear()
    const body = await request.json()

    const updatedBalance = await serverApi.patch(`/pto-balances/${employeeId}`, {
      ...body,
      year,
    })
    return NextResponse.json(updatedBalance)
  } catch (error: any) {
    console.error('Error updating PTO balance:', error)
    return NextResponse.json(
      { error: 'Failed to update PTO balance', details: error.message },
      { status: 500 }
    )
  }
}
