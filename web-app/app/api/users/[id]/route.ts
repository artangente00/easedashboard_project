export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { createUserActivityLog } from '@/lib/user-activity'
import { requireAuth, requireRole } from '@/lib/api-auth'

// GET /api/users/[id] - Get a single user
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params
    const user = await serverApi.get(`/users/${id}`)

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Map snake_case to camelCase for frontend compatibility
    const userWithMappedClient = {
      ...user,
      clients: user.clients ? {
        id: user.clients.id,
        name: user.clients.name,
        nmlsId: user.clients.nmls_id,
      } : null,
    }

    return NextResponse.json(userWithMappedClient)
  } catch (error: any) {
    console.error('Error fetching user:', error)
    if (error?.status === 404) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }
    return NextResponse.json(
      { error: 'Failed to fetch user' },
      { status: 500 }
    )
  }
}

// PUT /api/users/[id] - Update a user
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params

    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
    if (!id || !uuidRegex.test(id)) {
      console.error('Invalid user ID format:', id)
      return NextResponse.json(
        { error: 'Invalid user ID format. Expected a valid UUID.' },
        { status: 400 }
      )
    }

    // Require authentication
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult
    const { userId: cognitoSub } = authResult

    // Get authenticated user to check permissions
    let authenticatedUser: any
    try {
      const authUsers = await serverApi.get('/users', { cognito_sub: cognitoSub })
      authenticatedUser = Array.isArray(authUsers) ? authUsers[0] : authUsers
    } catch (e) {
      authenticatedUser = null
    }

    // Fallback: look up by email if cognito_sub not linked yet (pre-migration users)
    if (!authenticatedUser && authResult.email) {
      try {
        const authUsers = await serverApi.get('/users', { email: authResult.email })
        authenticatedUser = Array.isArray(authUsers) ? authUsers[0] : authUsers
        // Auto-link cognito_sub so future lookups work
        if (authenticatedUser) {
          try {
            await serverApi.patch(`/users/${authenticatedUser.id}`, { cognito_sub: cognitoSub })
          } catch (e) { /* ignore auto-link errors */ }
        }
      } catch (e) {
        authenticatedUser = null
      }
    }

    if (!authenticatedUser) {
      return NextResponse.json(
        { error: 'User not found in database' },
        { status: 404 }
      )
    }

    // Allow if user is updating their own profile, or if they're an admin/super_admin
    const isOwnProfile = authenticatedUser.id === id
    const isAdmin = ['super_admin', 'admin'].includes(authenticatedUser.role)

    if (!isOwnProfile && !isAdmin) {
      return NextResponse.json(
        { error: 'Forbidden: You can only update your own profile' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const {
      username,
      email,
      firstName,
      lastName,
      role,
      clientId,
      title,
      department,
      phone,
      profilePicture,
    } = body

    // Check if user exists
    let existingUser: any
    try {
      existingUser = await serverApi.get(`/users/${id}`)
    } catch (e: any) {
      if (e?.status === 404) {
        return NextResponse.json({ error: 'User not found' }, { status: 404 })
      }
      throw e
    }

    if (!existingUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Check if username or email is being changed and conflicts with another user
    const usernameIsChanging = username !== undefined && username !== existingUser.username
    const emailIsChanging = email !== undefined && email !== existingUser.email

    if (usernameIsChanging || emailIsChanging) {
      // TODO: Replace with appropriate FastAPI endpoint for checking conflicts
      // The backend should enforce uniqueness constraints
    }

    // Determine if roles are client roles
    const clientRoles = ['client_admin', 'client_viewer']
    const easeTeamRoles = ['super_admin', 'admin', 'team_member']

    // Check if role is changing
    const roleIsChanging = role !== undefined && role !== existingUser.role
    const newRoleIsClientRole = role !== undefined ? clientRoles.includes(role) : clientRoles.includes(existingUser.role)
    const newRoleIsEaseTeam = role !== undefined ? easeTeamRoles.includes(role) : easeTeamRoles.includes(existingUser.role)

    // Build update data object, only including fields that are provided
    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    // Regular users can only update certain fields (not role, username, email, clientId)
    // Admins can update all fields
    if (username !== undefined) {
      if (!isAdmin) {
        return NextResponse.json(
          { error: 'Forbidden: You cannot change your username' },
          { status: 403 }
        )
      }
      updateData.username = username
    }
    if (email !== undefined) {
      // Only block if email is actually being changed (not just provided)
      const emailChanging = email !== existingUser.email
      if (emailChanging && !isAdmin) {
        return NextResponse.json(
          { error: 'Forbidden: You cannot change your email' },
          { status: 403 }
        )
      }
      // Only update if email is actually changing
      if (emailChanging) {
        updateData.email = email
      }
    }
    if (firstName !== undefined) updateData.first_name = firstName
    if (lastName !== undefined) updateData.last_name = lastName
    if (role !== undefined) {
      if (!isAdmin) {
        return NextResponse.json(
          { error: 'Forbidden: You cannot change your role' },
          { status: 403 }
        )
      }
      updateData.role = role

      // If changing to a non-client role, clear client assignments
      if (roleIsChanging && !newRoleIsClientRole) {
        updateData.client_id = null
        // Clear clerk_org_id if it was linked to a client (not EASE org)
        if (existingUser.clerk_org_id) {
          try {
            const clients = await serverApi.get('/clients', { clerk_org_id: existingUser.clerk_org_id })
            const clientWithOrg = Array.isArray(clients) ? clients[0] : clients
            if (clientWithOrg) {
              // This org belongs to a client, so clear it
              updateData.clerk_org_id = null
            }
          } catch (e) {
            // Ignore lookup errors
          }
        }
        // Set is_ease_team based on new role
        updateData.is_ease_team = newRoleIsEaseTeam
      }

      // If changing to a client role, ensure is_ease_team is false
      if (roleIsChanging && newRoleIsClientRole) {
        updateData.is_ease_team = false
      }
    }

    // Handle clientId assignment
    // Only admins can change clientId
    if (clientId !== undefined && !(roleIsChanging && !newRoleIsClientRole)) {
      if (!isAdmin) {
        return NextResponse.json(
          { error: 'Forbidden: You cannot change your client assignment' },
          { status: 403 }
        )
      }
      if (newRoleIsClientRole) {
        // Only set client_id if the role is (or will be) a client role
        updateData.client_id = clientId || null
      } else {
        // If current role is not a client role, clear client_id
        updateData.client_id = null
      }
    }

    if (title !== undefined) updateData.title = title || null
    if (department !== undefined) updateData.department = department || null
    if (phone !== undefined) updateData.phone = phone || null
    if (profilePicture !== undefined) updateData.profile_picture = profilePicture || null

    // Route self-edits through the new /users/me endpoint, which only
    // accepts safe fields (first/last/username/picture/title/department/
    // phone). Admin-on-another still uses /users/{id}, which now
    // requires admin server-side. Splitting these closed the
    // privilege-escalation hole in PR #220 — see the audit memo.
    let user: any
    if (isOwnProfile) {
      // Strip privileged fields the backend's SelfUpdate model rejects.
      // Username is admin-only at the proxy layer above (line 163-170)
      // for self too, but we keep the guard here in case that changes.
      const safeUpdate: Record<string, any> = {}
      if (updateData.first_name !== undefined) safeUpdate.first_name = updateData.first_name
      if (updateData.last_name !== undefined) safeUpdate.last_name = updateData.last_name
      if (updateData.profile_picture !== undefined) safeUpdate.profile_picture = updateData.profile_picture
      if (updateData.title !== undefined) safeUpdate.title = updateData.title
      if (updateData.department !== undefined) safeUpdate.department = updateData.department
      if (updateData.phone !== undefined) safeUpdate.phone = updateData.phone
      user = await serverApi.patch(`/users/me`, safeUpdate)
    } else {
      user = await serverApi.patch(`/users/${id}`, updateData)
    }

    // Map snake_case to camelCase for frontend compatibility
    const userWithMappedClient = {
      ...user,
      clients: user.clients ? {
        id: user.clients.id,
        name: user.clients.name,
        nmlsId: user.clients.nmls_id,
      } : null,
    }

    // Log activity: User update
    try {
      const targetUserName = `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.email
      const changedFields: string[] = []

      if (firstName !== undefined && firstName !== existingUser.first_name) changedFields.push('first name')
      if (lastName !== undefined && lastName !== existingUser.last_name) changedFields.push('last name')
      if (email !== undefined && email !== existingUser.email) changedFields.push('email')
      if (username !== undefined && username !== existingUser.username) changedFields.push('username')
      if (role !== undefined && role !== existingUser.role) changedFields.push('role')
      if (clientId !== undefined && clientId !== existingUser.client_id) {
        if (clientId) {
          changedFields.push(`client (${user.clients?.name || 'Unknown'})`)
        } else {
          changedFields.push('client (removed)')
        }
      }
      if (title !== undefined && title !== existingUser.title) changedFields.push('title')
      if (department !== undefined && department !== existingUser.department) changedFields.push('department')
      if (phone !== undefined && phone !== existingUser.phone) changedFields.push('phone')

      const changedFieldsText = changedFields.length > 0
        ? changedFields.join(', ')
        : 'profile information'

      const description = isOwnProfile
        ? `Updated their ${changedFieldsText}`
        : `${authenticatedUser.role === 'super_admin' ? 'Super Admin' : 'Admin'} updated ${changedFieldsText} for ${targetUserName}`

      await createUserActivityLog(request, {
        cognitoSub: cognitoSub,
        actionType: 'ACTION',
        action: 'UPDATE_USER',
        description: description,
        metadata: {
          targetUserId: id,
          targetUserEmail: user.email,
          changedFields: changedFields,
          isOwnProfile,
        },
      })
    } catch (logError) {
      // Don't fail the request if logging fails
      console.error('Error logging user update activity:', logError)
    }

    return NextResponse.json(userWithMappedClient)
  } catch (error: any) {
    console.error('Error updating user:', error)

    // Provide more detailed error information
    const errorMessage = error?.message || 'Unknown error'
    const statusCode = error?.status || 500

    // Handle specific API errors
    if (statusCode === 409 || errorMessage.includes('already exists') || errorMessage.includes('Unique constraint')) {
      return NextResponse.json(
        { error: 'Username or email already exists. Please choose a different value.' },
        { status: 409 }
      )
    }

    if (statusCode === 404 || errorMessage.includes('not found')) {
      return NextResponse.json(
        { error: 'User not found in database.' },
        { status: 404 }
      )
    }

    if (errorMessage.includes('Foreign key') || errorMessage.includes('Invalid client')) {
      return NextResponse.json(
        { error: 'Invalid client ID. The selected client does not exist.' },
        { status: 400 }
      )
    }

    // Surface 400 errors from the backend (e.g., "No patchable fields")
    if (statusCode === 400) {
      const detail = error?.body?.detail || errorMessage
      return NextResponse.json(
        { error: detail },
        { status: 400 }
      )
    }

    // Always surface the real error so we can debug
    return NextResponse.json(
      { error: `Failed to update user: ${errorMessage}` },
      { status: statusCode || 500 }
    )
  }
}

// DELETE /api/users/[id] - Delete a user
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Require admin or super_admin role to delete users
    const authResult = await requireRole(request, ['super_admin', 'admin'])
    if (authResult instanceof NextResponse) return authResult

    const { id } = params

    // Check if user exists
    let existingUser: any
    try {
      existingUser = await serverApi.get(`/users/${id}`)
    } catch (e: any) {
      if (e?.status === 404) {
        return NextResponse.json({ error: 'User not found' }, { status: 404 })
      }
      throw e
    }

    if (!existingUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Delete user from database via FastAPI
    await serverApi.delete(`/users/${id}`)

    console.log(`Deleted user ${existingUser.email} from database`)

    // Log activity: User deletion
    try {
      const deletedUserName = `${existingUser.first_name || ''} ${existingUser.last_name || ''}`.trim() || existingUser.email

      const { userId: cognitoSub } = authResult
      await createUserActivityLog(request, {
        cognitoSub: cognitoSub,
        actionType: 'ACTION',
        action: 'DELETE_USER',
        description: `Deleted user ${deletedUserName} (${existingUser.email})`,
        metadata: {
          deletedUserId: id,
          deletedUserEmail: existingUser.email,
          deletedUserRole: existingUser.role || null,
        },
      })
    } catch (logError) {
      // Don't fail the request if logging fails
      console.error('Error logging user deletion activity:', logError)
    }

    return NextResponse.json({
      message: 'User deleted successfully',
    })
  } catch (error: any) {
    console.error('Error deleting user:', error)
    return NextResponse.json(
      {
        error: 'Failed to delete user',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      },
      { status: 500 }
    )
  }
}
