export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const agents = await serverApi.get(`/clients/${id}/registered-agents`)
    const items = Array.isArray(agents) ? agents : (agents.items || [])
    return NextResponse.json(items)
  } catch (error: any) {
    console.error('Error fetching registered agents:', error)
    return NextResponse.json([], { status: error?.status || 500 })
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    if (!body.state) {
      return NextResponse.json({ error: 'State is required' }, { status: 400 })
    }
    const agent = await serverApi.post(`/clients/${id}/registered-agents`, {
      state: body.state,
      provider: body.agent_name || body.provider || '',
      agent_name: body.agent_name || '',
      agent_address: body.agent_address || '',
      is_elite_ra: body.is_ease_provided || false,
      annual_fee: body.annual_fee || null,
      renewal_date: body.renewal_date || null,
      notes: body.notes || '',
    })
    return NextResponse.json(agent, { status: 201 })
  } catch (error: any) {
    console.error('Error creating registered agent:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create registered agent' },
      { status: error?.status || 500 }
    )
  }
}
