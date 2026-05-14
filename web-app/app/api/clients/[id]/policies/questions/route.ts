export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  try {
    const data = await serverApi.get<any>(`/clients/${id}/policies/questions`)
    return NextResponse.json(data)
  } catch {
    return NextResponse.json({ sections: [], total: 0, answered: 0, completeness: 0 })
  }
}
