export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireAuth, requireRole } from '@/lib/api-auth'

// PATCH /api/users/[id]/roles - Update user roles (billing_access, fulfillment_contact)
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params

    // Require authentication and admin role
    const authResult = await requireRole(request, ['super_admin', 'admin'])
  
    const body = await request.json()
    const { billingAccess, fulfillmentContact } = body

    // Validate that at least one field is provided
    if (billingAccess === undefined && fulfillmentContact === undefined) {
      return NextResponse.json(
        { error: 'At least one role field (billingAccess or fulfillmentContact) must be provided' },
        { status: 400 }
      )
    }

    // Check if user exists
    let user: any
    try {
      user = await serverApi.get(`/users/${id}`)
    } catch (e: any) {
      if (e?.status === 404) {
        return NextResponse.json(
          { error: 'User not found' },
          { status: 404 }
        )
      }
      throw e
    }

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      )
    }

    // Only allow updating roles for client_admin and client_viewer
    if (!['client_admin', 'client_viewer'].includes(user.role)) {
      return NextResponse.json(
        { error: 'Billing Access and Fulfillment Contact roles can only be assigned to Client Administrator and Client Viewer users' },
        { status: 400 }
      )
    }

    // Build update data
    const updateData: any = {}
    if (billingAccess !== undefined) {
      updateData.billing_access = billingAccess
    }
    if (fulfillmentContact !== undefined) {
      updateData.fulfillment_contact = fulfillmentContact
    }

    // Update user roles via FastAPI
    const updatedUser = await serverApi.patch(`/users/${id}`, updateData)

    // Map snake_case to camelCase for frontend compatibility
    const mappedUser = {
      ...updatedUser,
      billingAccess: updatedUser.billing_access || false,
      fulfillmentContact: updatedUser.fulfillment_contact || false,
      clients: updatedUser.clients ? {
        id: updatedUser.clients.id,
        name: updatedUser.clients.name,
        nmlsId: updatedUser.clients.nmls_id,
      } : null,
    }

    return NextResponse.json(mappedUser)
  } catch (error: any) {
    console.error('Error updating user roles:', error)
    return NextResponse.json(
      { error: `Failed to update user roles: ${error.message || 'Unknown error'}` },
      { status: 500 }
    )
  }
}
