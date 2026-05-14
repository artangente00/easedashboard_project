export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/**
 * GET /api/clients/[id]/people - Get all people for a client
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const people = await serverApi.get(`/clients/${id}/people`)

    return NextResponse.json(people)
  } catch (error: any) {
    console.error('Error fetching people:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to fetch people' },
      { status: error.status || 500 }
    )
  }
}

/**
 * POST /api/clients/[id]/people - Create a new person
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()

    // Validate required fields
    if (!body.fullName) {
      return NextResponse.json(
        { error: 'Full name is required' },
        { status: 400 }
      )
    }

    const person = await serverApi.post(`/clients/${id}/people`, body)

    return NextResponse.json(person, { status: 201 })
  } catch (error: any) {
    console.error('Error creating person:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to create person' },
      { status: error.status || 500 }
    )
  }
}
