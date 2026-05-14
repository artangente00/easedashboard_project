export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
// Email import is lazy - only imported when needed to avoid initialization errors

// POST /api/users/[id]/reset-password - Send password reset email or generate new password
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    const { sendEmail = false } = body

    if (sendEmail) {
      // Get user from FastAPI
      let authUser: any
      try {
        authUser = await serverApi.get(`/auth/users/${params.id}`)
      } catch {
        return NextResponse.json(
          { error: 'User not found or has no email' },
          { status: 404 }
        )
      }

      const userEmail = authUser?.email
      if (!userEmail) {
        return NextResponse.json(
          { error: 'User not found or has no email' },
          { status: 404 }
        )
      }

      // Get user details from database for email
      let userDetails: any = null
      try {
        userDetails = await serverApi.get(`/users/${params.id}`)
      } catch {
        // Continue without user details
      }

      // Generate password reset link via FastAPI
      let resetLink = ''
      try {
        const result = await serverApi.post<{ action_link: string }>(`/auth/users/${params.id}/generate-reset-link`, {
          email: userEmail,
        })
        resetLink = result.action_link || ''
      } catch {
        return NextResponse.json(
          { error: 'Failed to generate password reset link' },
          { status: 500 }
        )
      }

      // Send password reset email
      let emailSent = false
      try {
        const { sendPasswordResetEmail } = await import('@/lib/email')
        emailSent = await sendPasswordResetEmail({
          email: userEmail,
          firstName: userDetails?.first_name || userEmail.split('@')[0],
          resetLink,
        })
      } catch (emailError) {
        console.error('Error sending password reset email:', emailError)
      }

      return NextResponse.json({
        message: emailSent
          ? 'Password reset email sent successfully'
          : 'Password reset link generated, but email failed to send',
        resetLink: emailSent ? undefined : resetLink,
        email: userEmail,
        emailSent,
      })
    } else {
      // Generate a new temporary password
      const generatePassword = (): string => {
        const length = 12
        const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*'
        let password = ''
        password += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random() * 26)]
        password += 'abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random() * 26)]
        password += '0123456789'[Math.floor(Math.random() * 10)]
        password += '!@#$%^&*'[Math.floor(Math.random() * 8)]
        for (let i = password.length; i < length; i++) {
          password += charset[Math.floor(Math.random() * charset.length)]
        }
        return password.split('').sort(() => Math.random() - 0.5).join('')
      }

      const newPassword = generatePassword()

      // Get user details from database for email
      let userDetails: any = null
      try {
        userDetails = await serverApi.get(`/users/${params.id}`)
      } catch {
        // Continue without user details
      }

      // Update user password via FastAPI
      try {
        await serverApi.patch(`/auth/users/${params.id}`, {
          password: newPassword,
        })
      } catch {
        return NextResponse.json(
          { error: 'Failed to reset password' },
          { status: 500 }
        )
      }

      // Get user email for notification
      let userEmail = userDetails?.email || ''
      if (!userEmail) {
        try {
          const authUser = await serverApi.get<{ email: string }>(`/auth/users/${params.id}`)
          userEmail = authUser.email || ''
        } catch {
          // Continue without email
        }
      }

      let emailSent = false
      if (userEmail) {
        try {
          const { sendPasswordEmail } = await import('@/lib/email')
          emailSent = await sendPasswordEmail({
            email: userEmail,
            firstName: userDetails?.first_name || '',
            lastName: userDetails?.last_name || '',
            temporaryPassword: newPassword,
          })
        } catch (emailError) {
          console.error('Error sending password email:', emailError)
        }
      }

      return NextResponse.json({
        message: emailSent
          ? 'Password reset successfully. New password has been sent via email.'
          : 'Password reset successfully. Please share the new password manually.',
        temporaryPassword: emailSent ? undefined : newPassword,
        emailSent,
        email: userEmail,
      })
    }
  } catch (error: any) {
    console.error('Error resetting password:', error)
    return NextResponse.json(
      { error: 'Failed to reset password' },
      { status: 500 }
    )
  }
}
