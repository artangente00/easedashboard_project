import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { requireAuth, requireRole } from '@/lib/api-auth'
// Email import is lazy - only imported when needed to avoid initialization errors

// Force dynamic rendering
export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

// GET /api/users - List all users or search by username
export async function GET(request: NextRequest) {
  const authResult = await requireAuth(request)
  if (authResult instanceof NextResponse) return authResult

  try {
    // Check if username query parameter is provided
    const { searchParams } = new URL(request.url)
    const username = searchParams.get('username')
    const cognitoSub = searchParams.get('cognitoSub')

    if (cognitoSub) {
      // Search for user by cognito_sub
      try {
        const users = await serverApi.get('/users', { cognito_sub: cognitoSub })

        let user = Array.isArray(users) ? users[0] : users

        if (!user) {
          // User doesn't exist in database yet (webhook hasn't processed)
          // Return empty array - this is expected for new users
          return NextResponse.json([], { status: 200 })
        }

        // Auto-heal: if a client user has a Clerk org but no client_id, link them.
        if (!user.client_id && user.clerk_org_id && user.is_ease_team !== true) {
          try {
            const clients = await serverApi.get('/clients', { clerk_org_id: user.clerk_org_id })
            const client = Array.isArray(clients) ? clients[0] : clients

            if (client?.id) {
              user = await serverApi.patch(`/users/${user.id}`, { client_id: client.id, updated_at: new Date().toISOString() })
            }
          } catch (e) {
            // Ignore auto-heal errors
          }
        }

        // Get profile picture from database or storage
        let profilePicture = user.profile_picture || null
        if (!profilePicture) {
          try {
            const storageModule = await import('@/lib/storage')
            const getProfilePictureUrl = storageModule.getProfilePictureUrl
            if (getProfilePictureUrl) {
              profilePicture = await getProfilePictureUrl(user.id) || null
              // If found in storage, save to database for next time
              if (profilePicture) {
                try {
                  await serverApi.patch(`/users/${user.id}`, { profile_picture: profilePicture })
                } catch (e) {
                  // Ignore errors - non-critical
                }
              }
            }
          } catch (e) {
            // Ignore storage errors
          }
        }

        // Map snake_case to camelCase
        const mappedUser = {
          ...user,
          clients: user.clients ? {
            id: user.clients.id,
            name: user.clients.name,
            nmlsId: user.clients.nmls_id,
          } : null,
          profilePicture,
        }

        return NextResponse.json([mappedUser])
      } catch (error: any) {
        console.error('Error fetching user by cognito_sub:', error)
        // If there's a database error, return empty array
        return NextResponse.json([], { status: 200 })
      }
    }

    if (username) {
      // Search for user by username
      try {
        const users = await serverApi.get('/users', { username })
        const user = Array.isArray(users) ? users[0] : users

        if (!user) {
          return NextResponse.json([], { status: 200 })
        }

        // Get profile picture from database or storage
        let profilePicture = user.profile_picture || null
        if (!profilePicture) {
          try {
            const storageModule = await import('@/lib/storage')
            const getProfilePictureUrl = storageModule.getProfilePictureUrl
            if (getProfilePictureUrl) {
              profilePicture = await getProfilePictureUrl(user.id) || null
              // If found in storage, save to database for next time
              if (profilePicture) {
                try {
                  await serverApi.patch(`/users/${user.id}`, { profile_picture: profilePicture })
                } catch (e) {
                  // Ignore errors - non-critical
                }
              }
            }
          } catch (e) {
            // Ignore storage errors
          }
        }

        // Map snake_case to camelCase
        const mappedUser = {
          ...user,
          clients: user.clients ? {
            id: user.clients.id,
            name: user.clients.name,
            nmlsId: user.clients.nmls_id,
          } : null,
          profilePicture,
        }

        return NextResponse.json([mappedUser])
      } catch (error: any) {
        console.error('Error fetching user by username:', error)
        return NextResponse.json([], { status: 200 })
      }
    }

    let getProfilePictureUrl: any
    try {
      const storageModule = await import('@/lib/storage')
      getProfilePictureUrl = storageModule.getProfilePictureUrl
    } catch (importError) {
      console.error('Error importing storage module:', importError)
      // Continue without profile pictures if storage import fails
      getProfilePictureUrl = null
    }

    let users: any[]
    try {
      const result = await serverApi.get('/users', { sort_by: 'created_at', sort_order: 'desc' })
      users = Array.isArray(result) ? result : (result.items || [])
    } catch (apiError: any) {
      console.error('API query error:', apiError)
      const errorMessage = apiError?.body?.detail || apiError?.message || 'API query failed'

      return NextResponse.json(
        {
          error: `Failed to fetch users: ${errorMessage}`
        },
        { status: apiError?.status || 500 }
      )
    }

    console.log(`Found ${users.length} users from API`)

    // Add profile picture URLs from database (with storage fallback) and map field names
    const usersWithPictures = await Promise.all(
      users.map(async (user: any) => {
        try {
          // First, try to get profile picture from user data
          let profilePicture = user.profile_picture || null

          // If not in database, try to get from storage (for backward compatibility)
          if (!profilePicture && getProfilePictureUrl) {
            profilePicture = await getProfilePictureUrl(user.id) || null
            // If found in storage but not in database, save it to database for next time
            if (profilePicture) {
              try {
                await serverApi.patch(`/users/${user.id}`, { profile_picture: profilePicture })
              } catch (e) {
                // Ignore errors when updating - non-critical
                console.warn(`Could not save profile picture URL to database for user ${user.id}:`, e)
              }
            }
          }

          // Map snake_case to camelCase for frontend compatibility
          const mappedClient = user.clients ? {
            id: user.clients.id,
            name: user.clients.name,
            nmlsId: user.clients.nmls_id,
          } : null

          return {
            id: user.id,
            username: user.username,
            email: user.email,
            first_name: user.first_name,
            last_name: user.last_name,
            role: user.role,
            client_id: user.client_id,
            title: user.title,
            department: user.department,
            phone: user.phone,
            created_at: user.created_at,
            updated_at: user.updated_at,
            profilePicture,
            clients: mappedClient,
            billing_access: user.billing_access || false,
            fulfillment_contact: user.fulfillment_contact || false,
          }
        } catch (e) {
          console.error(`Error processing user ${user.id}:`, e)
          // Return user with minimal mapping on error
          return {
            id: user.id,
            username: user.username,
            email: user.email,
            first_name: user.first_name,
            last_name: user.last_name,
            role: user.role,
            client_id: user.client_id,
            title: user.title,
            department: user.department,
            phone: user.phone,
            created_at: user.created_at,
            updated_at: user.updated_at,
            profilePicture: null,
            clients: user.clients ? {
              id: user.clients.id,
              name: user.clients.name,
              nmlsId: user.clients.nmls_id,
            } : null,
            billing_access: user.billing_access || false,
            fulfillment_contact: user.fulfillment_contact || false,
          }
        }
      })
    )

    console.log(`Returning ${usersWithPictures.length} users`)
    return NextResponse.json(usersWithPictures)
  } catch (error: any) {
    console.error('Error fetching users:', error)
    console.error('Error stack:', error?.stack)
    console.error('Error name:', error?.name)
    console.error('Error code:', error?.code)

    // Provide more detailed error information
    const errorMessage = error?.message || 'Unknown error'

    // Generic error response with more details
    return NextResponse.json(
      {
        error: `Failed to fetch users: ${errorMessage}`
      },
      { status: 500 }
    )
  }
}

// POST /api/users - Create a new user
export async function POST(request: NextRequest) {
  // Require authentication and admin role
  const authResult = await requireRole(request, ['super_admin', 'admin'])
  if (authResult instanceof NextResponse) return authResult

  try {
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
    } = body

    // Validate required fields
    if (!username || !email || !firstName || !lastName || !role) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Check if username or email already exists
    try {
      const existingUsers = await serverApi.get('/users', { username, email })
      const existing = Array.isArray(existingUsers) ? existingUsers : (existingUsers.items || [])
      if (existing.length > 0) {
        return NextResponse.json(
          { error: 'Username or email already exists' },
          { status: 409 }
        )
      }
    } catch (e) {
      // If lookup fails, proceed with creation (the backend will enforce uniqueness)
    }

    // Generate a secure random password
    const generatePassword = (): string => {
      const length = 12
      const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*'
      let password = ''
      // Ensure at least one of each type
      password += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random() * 26)] // uppercase
      password += 'abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random() * 26)] // lowercase
      password += '0123456789'[Math.floor(Math.random() * 10)] // number
      password += '!@#$%^&*'[Math.floor(Math.random() * 8)] // special
      // Fill the rest randomly
      for (let i = password.length; i < length; i++) {
        password += charset[Math.floor(Math.random() * charset.length)]
      }
      // Shuffle the password
      return password.split('').sort(() => Math.random() - 0.5).join('')
    }

    const generatedPassword = generatePassword()

    console.log('Creating auth user for:', email)
    // Create auth user via FastAPI backend (replaces Supabase Auth admin)
    let authCreationResult: any
    try {
      authCreationResult = await serverApi.post('/auth/users', {
        email,
        password: generatedPassword,
        email_confirm: true,
        role,
        client_id: clientId || null,
        user_metadata: {
          username,
          first_name: firstName,
          last_name: lastName,
          temporary_password: true,
        },
      })
    } catch (authError: any) {
      console.error('Error creating auth user:', authError)
      const errorMessage = authError?.body?.detail || authError?.message || 'Unknown error creating auth user'
      return NextResponse.json(
        { error: `Failed to create user account: ${errorMessage}` },
        { status: 500 }
      )
    }

    const userId = authCreationResult.id || authCreationResult.user_id

    // Create user in database via FastAPI
    const user = await serverApi.post('/users', {
      cognito_sub: userId,
      username,
      email,
      first_name: firstName,
      last_name: lastName,
      role,
      client_id: clientId || null,
      is_ease_team: ['super_admin', 'admin', 'team_member'].includes(role),
      title: title || null,
      department: department || null,
      phone: phone || null,
    })

    // Map snake_case to camelCase for frontend compatibility
    const userWithMappedClient = {
      ...user,
      clients: user.clients ? {
        id: user.clients.id,
        name: user.clients.name,
        nmlsId: user.clients.nmls_id,
      } : null,
    }

    // Send password email (if email service is configured)
    let emailSent = false
    try {
      // Lazy import to avoid initialization errors if RESEND_API_KEY is not set
      const { sendPasswordEmail } = await import('@/lib/email')
      emailSent = await sendPasswordEmail({
        email,
        firstName,
        lastName,
        temporaryPassword: generatedPassword,
      })
    } catch (emailError) {
      console.error('Error sending password email:', emailError)
      // Continue even if email fails - password will be shown in UI
    }

    // Return user with password info (map snake_case to camelCase)
    return NextResponse.json({
      ...userWithMappedClient,
      temporaryPassword: generatedPassword, // Include password in response (shown if email fails)
      emailSent, // Indicate if email was sent successfully
      message: emailSent
        ? 'User created successfully. Password has been sent via email.'
        : 'User created successfully. Password email failed - please share the temporary password manually.',
    }, { status: 201 })
  } catch (error: any) {
    console.error('Error creating user:', error)
    console.error('Error details:', {
      message: error?.message,
      code: error?.code,
      stack: error?.stack,
    })

    const errorMessage = error?.message || 'Unknown error'
    const statusCode = error?.status || 500

    // Handle specific API errors
    if (statusCode === 409 || errorMessage.includes('already exists')) {
      return NextResponse.json(
        { error: 'Username or email already exists' },
        { status: 409 }
      )
    }

    return NextResponse.json(
      { error: `Failed to create user: ${errorMessage}` },
      { status: statusCode }
    )
  }
}
