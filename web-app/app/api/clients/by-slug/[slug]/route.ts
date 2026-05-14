export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(request: NextRequest, { params }: { params: { slug: string } }) {
  try {
    const data = await serverApi.get(`/clients/by-slug/${params.slug}`)
    return NextResponse.json(data)
  } catch (e: any) {
    return NextResponse.json({ error: 'Client not found' }, { status: 404 })
  }
}
