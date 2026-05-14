export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

// GET /api/mlo-licensing?clientId=...
// Returns MLO state licenses for a client. Falls back to empty if backend endpoint not available.
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const clientId = searchParams.get('clientId')

  if (!clientId) {
    return NextResponse.json({ mlos: [], total: 0 })
  }

  try {
    const result = await serverApi.get(`/mlo-licensing/${clientId}/state-licenses`)
    const mlos = Array.isArray(result) ? result : result?.mlos ?? []
    return NextResponse.json({ mlos, total: mlos.length })
  } catch {
    // Backend endpoint not yet available — return empty stub
    return NextResponse.json({ mlos: [], total: 0 })
  }
}

// POST /api/mlo-licensing
// Creates a new MLO Licensing Order
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      clientId,
      stateCode,
      stateName,
      orderType,
      loanOfficerName,
      loanOfficerNmlsId,
      loanOfficerEmail,
      loanOfficerPhone,
      dueDate,
      easeOwnerId
    } = body

    if (!clientId || !stateCode || !stateName || !orderType || !loanOfficerName || !loanOfficerNmlsId) {
      return NextResponse.json(
        { error: 'Missing required fields: clientId, stateCode, stateName, orderType, loanOfficerName, loanOfficerNmlsId' },
        { status: 400 }
      )
    }

    const result = await serverApi.post('/mlo-licensing/orders', {
      clientId,
      stateCode,
      stateName,
      orderType,
      loanOfficerName,
      loanOfficerNmlsId,
      loanOfficerEmail,
      loanOfficerPhone,
      dueDate,
      easeOwnerId,
      userId: body.userId
    })

    return NextResponse.json(result, { status: 201 })
  } catch (error: any) {
    console.error('Error creating MLO license order:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create MLO license order' },
      { status: error.status || 500 }
    )
  }
}
