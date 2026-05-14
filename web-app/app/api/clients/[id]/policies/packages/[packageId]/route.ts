export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; packageId: string }> }
) {
  const { id, packageId } = await params
  try {
    const data = await serverApi.get<any>(`/clients/${id}/policies/packages/${packageId}`)
    return NextResponse.json(data)
  } catch {
    return NextResponse.json({ error: 'Package not found' }, { status: 404 })
  }
}
