export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { uploadProfilePicture, getProfilePictureUrl } from '@/lib/storage'
import { serverApi } from '@/lib/api-client'
import { createUserActivityLog } from '@/lib/user-activity'
import { requireAuth } from '@/lib/api-auth'

// POST /api/users/[id]/profile-picture - Upload profile picture
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // Require authentication
    const authResult = await requireAuth(request)
    if (authResult instanceof NextResponse) return authResult
    const { userId: cognitoSub } = authResult

    // Verify that the authenticated user matches the user ID in the URL
    // or is an admin/super_admin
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

    // Allow if user is updating their own profile picture, or if they're an admin
    const isOwnProfile = authenticatedUser.id === params.id
    const isAdmin = ['super_admin', 'admin'].includes(authenticatedUser.role)

    if (!isOwnProfile && !isAdmin) {
      return NextResponse.json(
        { error: 'Forbidden: You can only upload your own profile picture' },
        { status: 403 }
      )
    }

    const formData = await request.formData()
    const rawFile = formData.get('file') as File

    if (!rawFile) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      )
    }

    // Reconstruct File with explicit content type to survive server-to-server
    // forwarding (Next.js can lose the MIME type when re-encoding multipart).
    const fileBuffer = Buffer.from(await rawFile.arrayBuffer())
    const fileType = rawFile.type || 'image/jpeg'
    const fileName = rawFile.name || 'profile.jpg'
    const file = new File([fileBuffer], fileName, { type: fileType })

    // Delete old profile pictures first to avoid accumulating files
    try {
      const { deleteProfilePicture } = await import('@/lib/storage')
      await deleteProfilePicture(params.id)
    } catch (deleteError) {
      // Ignore delete errors - it's okay if there's no old file to delete
      console.log('No old profile picture to delete or delete failed (non-critical):', deleteError)
    }

    let url: string | null = null
    try {
      url = await uploadProfilePicture(file, params.id)
    } catch (uploadError: any) {
      console.error('Profile picture upload error:', uploadError)
      // Surface the actual backend error detail (e.g. "File must be an image")
      // instead of the generic ApiError message ("API Error: 400 Bad Request")
      const detail = uploadError?.body?.detail || uploadError.message || 'Failed to upload profile picture'
      return NextResponse.json(
        {
          error: detail,
          details: process.env.NODE_ENV === 'development' ? uploadError.message : undefined
        },
        { status: 500 }
      )
    }

    if (!url) {
      return NextResponse.json(
        { error: 'Failed to upload profile picture: No URL returned' },
        { status: 500 }
      )
    }

    // CRITICAL: Save the profile picture URL to the database
    console.log('Saving profile picture URL to database:', {
      userId: params.id,
      url: url,
      urlLength: url.length,
    })

    try {
      // First, check if user exists
      let existingUser: any
      try {
        existingUser = await serverApi.get(`/users/${params.id}`)
      } catch (e: any) {
        if (e?.status === 404) {
          console.error('User not found in database:', params.id)
          return NextResponse.json(
            {
              error: 'User not found in database',
              url,
            },
            { status: 404 }
          )
        }
        throw e
      }

      if (!existingUser) {
        console.error('User not found in database:', params.id)
        return NextResponse.json(
          {
            error: 'User not found in database',
            url,
          },
          { status: 404 }
        )
      }

      console.log('Current profile_picture in database:', existingUser.profile_picture)

      // Update the database with the new URL via FastAPI
      const updatedUser = await serverApi.patch(`/users/${params.id}`, {
        profile_picture: url,
        updated_at: new Date().toISOString(),
      })

      console.log('Database update completed:', {
        userId: updatedUser.id,
        savedUrl: updatedUser.profile_picture,
        urlMatches: updatedUser.profile_picture === url,
      })

      // Verification: read back to confirm
      await new Promise(resolve => setTimeout(resolve, 100))

      const verifyUser = await serverApi.get(`/users/${params.id}`)

      if (!verifyUser) {
        console.error('User not found during verification')
        return NextResponse.json(
          {
            error: 'User not found in database during verification',
            url,
          },
          { status: 404 }
        )
      }

      console.log('Verification read:', {
        expected: url,
        actual: verifyUser.profile_picture,
        matches: verifyUser.profile_picture === url,
      })

      if (verifyUser.profile_picture !== url) {
        console.error('CRITICAL: Profile picture URL verification FAILED:', {
          expected: url,
          actual: verifyUser.profile_picture,
          userId: params.id,
        })
        // Try one more time
        await serverApi.patch(`/users/${params.id}`, {
          profile_picture: url,
          updated_at: new Date().toISOString(),
        })

        return NextResponse.json(
          {
            error: 'Failed to save profile picture URL to database. URL mismatch after save. Please try again.',
            url,
          },
          { status: 500 }
        )
      }

      console.log('Profile picture URL saved and verified successfully!', {
        userId: params.id,
        url: verifyUser.profile_picture,
      })

      // Log activity: Profile picture upload
      try {
        const targetUser = await serverApi.get(`/users/${params.id}`)

        const targetUserName = targetUser
          ? `${targetUser.first_name || ''} ${targetUser.last_name || ''}`.trim() || targetUser.email
          : 'Unknown User'

        await createUserActivityLog(request, {
          cognitoSub: cognitoSub,
          actionType: 'ACTION',
          action: 'UPLOAD_PROFILE_PICTURE',
          description: isOwnProfile
            ? `Uploaded their profile picture`
            : `${authenticatedUser.role === 'super_admin' ? 'Super Admin' : 'Admin'} uploaded profile picture for ${targetUserName}`,
          metadata: {
            targetUserId: params.id,
            targetUserEmail: targetUser?.email || null,
            isOwnProfile,
          },
        })
      } catch (logError) {
        // Don't fail the request if logging fails
        console.error('Error logging profile picture upload activity:', logError)
      }

      // Return the URL (it will be different each time due to timestamp in filename)
      return NextResponse.json({
        url,
        success: true,
        message: 'Profile picture uploaded and saved to database successfully'
      })
    } catch (dbError: any) {
      console.error('CRITICAL ERROR saving profile picture URL to database:', {
        error: dbError,
        message: dbError?.message,
        userId: params.id,
        url,
      })
      // Return error - DO NOT return success if database update fails
      return NextResponse.json(
        {
          error: 'Profile picture uploaded but FAILED to save URL to database. The image was uploaded but the database was not updated. Please try again.',
          details: process.env.NODE_ENV === 'development' ? dbError?.message : undefined,
          url, // Return URL so user can see it, but make it clear there was an error
        },
        { status: 500 }
      )
    }
  } catch (error: any) {
    console.error('Error uploading profile picture:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to upload profile picture' },
      { status: 500 }
    )
  }
}

// GET /api/users/[id]/profile-picture - Get profile picture URL
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const url = await getProfilePictureUrl(params.id)

    if (!url) {
      return NextResponse.json(
        { error: 'Profile picture not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ url })
  } catch (error: any) {
    console.error('Error getting profile picture:', error)
    return NextResponse.json(
      { error: 'Failed to get profile picture' },
      { status: 500 }
    )
  }
}
