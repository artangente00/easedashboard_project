/**
 * Email utility for sending transactional emails
 * Uses Resend for email delivery
 */

import { Resend } from 'resend'

// Lazy initialization of Resend client
let resend: Resend | null = null

function getResendClient(): Resend | null {
  if (!process.env.RESEND_API_KEY) {
    return null
  }
  
  if (!resend) {
    resend = new Resend(process.env.RESEND_API_KEY)
  }
  
  return resend
}

export interface SendPasswordEmailOptions {
  email: string
  firstName: string
  lastName: string
  temporaryPassword: string
  loginUrl?: string
}

export interface SendPasswordResetEmailOptions {
  email: string
  firstName: string
  resetLink: string
}

export interface SendInvitationEmailOptions {
  email: string
  inviterName: string
  loginUrl: string
  role: string
}

/**
 * Send welcome email with temporary password
 */
export async function sendPasswordEmail({
  email,
  firstName,
  lastName,
  temporaryPassword,
  loginUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://compliance-jowpixjb8-ease-compliance-advisors.vercel.app',
}: SendPasswordEmailOptions): Promise<boolean> {
  try {
    const client = getResendClient()
    if (!client) {
      console.warn('RESEND_API_KEY not set. Email will not be sent.')
      return false
    }

    const fromEmail = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev'
    const appName = 'EASE Dashboard'

    const { data, error } = await client.emails.send({
      from: fromEmail,
      to: email,
      subject: `Welcome to ${appName} - Your Account Credentials`,
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Welcome to ${appName}</title>
          </head>
          <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: #035F9E; padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
              <h1 style="color: white; margin: 0; font-size: 28px;">Welcome to ${appName}</h1>
            </div>
            
            <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 10px 10px;">
              <p style="font-size: 16px; margin-bottom: 20px;">Hello ${firstName} ${lastName},</p>
              
              <p style="font-size: 16px; margin-bottom: 20px;">
                Your account has been created. Below are your login credentials:
              </p>
              
              <div style="background: #f9fafb; border: 2px solid #e5e7eb; border-radius: 8px; padding: 20px; margin: 20px 0;">
                <p style="margin: 0 0 10px 0; font-weight: 600; color: #374151;">Email:</p>
                <p style="margin: 0 0 20px 0; font-family: monospace; font-size: 14px; color: #1f2937;">${email}</p>
                
                <p style="margin: 20px 0 10px 0; font-weight: 600; color: #374151;">Temporary Password:</p>
                <p style="margin: 0; font-family: monospace; font-size: 16px; color: #dc2626; font-weight: 600; letter-spacing: 1px;">${temporaryPassword}</p>
              </div>
              
              <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; border-radius: 4px;">
                <p style="margin: 0; font-size: 14px; color: #92400e;">
                  <strong>⚠️ Security Notice:</strong> This is a temporary password. Please change it immediately after your first login for security.
                </p>
              </div>
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${loginUrl}/login" style="display: inline-block; background: #3b82f6; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 16px;">
                  Log In to Your Account
                </a>
              </div>
              
              <p style="font-size: 14px; color: #6b7280; margin-top: 30px; border-top: 1px solid #e5e7eb; padding-top: 20px;">
                If you did not request this account, please contact your administrator immediately.
              </p>
              
              <p style="font-size: 14px; color: #6b7280; margin-top: 10px;">
                Best regards,<br>
                <strong>${appName} Team</strong>
              </p>
            </div>
          </body>
        </html>
      `,
      text: `
Welcome to ${appName}

Hello ${firstName} ${lastName},

Your account has been created. Below are your login credentials:

Email: ${email}
Temporary Password: ${temporaryPassword}

⚠️ Security Notice: This is a temporary password. Please change it immediately after your first login for security.

Log in here: ${loginUrl}/login

If you did not request this account, please contact your administrator immediately.

Best regards,
${appName} Team
      `,
    })

    if (error) {
      console.error('Error sending email:', error)
      return false
    }

    console.log('Password email sent successfully:', data)
    return true
  } catch (error) {
    console.error('Exception sending password email:', error)
    return false
  }
}

/**
 * Send password reset email
 */
export async function sendPasswordResetEmail({
  email,
  firstName,
  resetLink,
}: SendPasswordResetEmailOptions): Promise<boolean> {
  try {
    const client = getResendClient()
    if (!client) {
      console.warn('RESEND_API_KEY not set. Email will not be sent.')
      return false
    }

    const fromEmail = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev'
    const appName = 'EASE Dashboard'

    const { data, error } = await client.emails.send({
      from: fromEmail,
      to: email,
      subject: `Reset Your ${appName} Password`,
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Reset Your Password</title>
          </head>
          <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: #035F9E; padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
              <h1 style="color: white; margin: 0; font-size: 28px;">Password Reset Request</h1>
            </div>
            
            <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 10px 10px;">
              <p style="font-size: 16px; margin-bottom: 20px;">Hello ${firstName},</p>
              
              <p style="font-size: 16px; margin-bottom: 20px;">
                We received a request to reset your password for your ${appName} account.
              </p>
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${resetLink}" style="display: inline-block; background: #3b82f6; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 16px;">
                  Reset Your Password
                </a>
              </div>
              
              <p style="font-size: 14px; color: #6b7280; margin-top: 20px;">
                Or copy and paste this link into your browser:<br>
                <a href="${resetLink}" style="color: #3b82f6; word-break: break-all;">${resetLink}</a>
              </p>
              
              <div style="background: #fef3c7; border-left: 4px solid #f59e0b; padding: 15px; margin: 20px 0; border-radius: 4px;">
                <p style="margin: 0; font-size: 14px; color: #92400e;">
                  <strong>⚠️ Security Notice:</strong> This link will expire in 1 hour. If you did not request a password reset, please ignore this email or contact support.
                </p>
              </div>
              
              <p style="font-size: 14px; color: #6b7280; margin-top: 30px; border-top: 1px solid #e5e7eb; padding-top: 20px;">
                Best regards,<br>
                <strong>${appName} Team</strong>
              </p>
            </div>
          </body>
        </html>
      `,
      text: `
Password Reset Request

Hello ${firstName},

We received a request to reset your password for your ${appName} account.

Click here to reset your password: ${resetLink}

This link will expire in 1 hour. If you did not request a password reset, please ignore this email or contact support.

Best regards,
${appName} Team
      `,
    })

    if (error) {
      console.error('Error sending password reset email:', error)
      return false
    }

    console.log('Password reset email sent successfully:', data)
    return true
  } catch (error) {
    console.error('Exception sending password reset email:', error)
    return false
  }
}

/**
 * Send invitation email to new user
 */
export async function sendInvitationEmail({
  email,
  inviterName,
  loginUrl,
  role,
}: SendInvitationEmailOptions): Promise<boolean> {
  try {
    const client = getResendClient()
    if (!client) {
      console.warn('RESEND_API_KEY not set. Email will not be sent.')
      return false
    }

    const fromEmail = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev'
    const appName = 'EASE Dashboard'

    // Format role for display
    const roleDisplay = role
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ')

    const { data, error } = await client.emails.send({
      from: fromEmail,
      to: email,
      subject: `You've been invited to ${appName}`,
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>You've been invited to ${appName}</title>
          </head>
          <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: #035F9E; padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
              <h1 style="color: white; margin: 0; font-size: 28px;">You've been invited!</h1>
            </div>
            
            <div style="background: #ffffff; padding: 30px; border: 1px solid #e5e7eb; border-top: none; border-radius: 0 0 10px 10px;">
              <p style="font-size: 16px; margin-bottom: 20px;">Hello,</p>
              
              <p style="font-size: 16px; margin-bottom: 20px;">
                <strong>${inviterName}</strong> has invited you to join <strong>${appName}</strong> as a <strong>${roleDisplay}</strong>.
              </p>
              
              <p style="font-size: 16px; margin-bottom: 20px;">
                Your account has been created. To get started, please log in using your email address:
              </p>
              
              <div style="background: #f9fafb; border: 2px solid #e5e7eb; border-radius: 8px; padding: 20px; margin: 20px 0;">
                <p style="margin: 0; font-family: monospace; font-size: 14px; color: #1f2937; text-align: center;">${email}</p>
              </div>
              
              <p style="font-size: 16px; margin-bottom: 20px;">
                If this is your first time logging in, you'll need to set up your password. Click the button below to get started:
              </p>
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${loginUrl}" style="display: inline-block; background: #3b82f6; color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 16px;">
                  Accept Invitation & Log In
                </a>
              </div>
              
              <p style="font-size: 14px; color: #6b7280; margin-top: 20px;">
                Or copy and paste this link into your browser:<br>
                <a href="${loginUrl}" style="color: #3b82f6; word-break: break-all;">${loginUrl}</a>
              </p>
              
              <div style="background: #f0f9ff; border-left: 4px solid #3b82f6; padding: 15px; margin: 20px 0; border-radius: 4px;">
                <p style="margin: 0; font-size: 14px; color: #1e40af;">
                  <strong>💡 First time logging in?</strong> You'll be prompted to set up your password when you click the link above.
                </p>
              </div>
              
              <p style="font-size: 14px; color: #6b7280; margin-top: 30px; border-top: 1px solid #e5e7eb; padding-top: 20px;">
                If you did not expect this invitation, please contact your administrator or ignore this email.
              </p>
              
              <p style="font-size: 14px; color: #6b7280; margin-top: 10px;">
                Best regards,<br>
                <strong>${appName} Team</strong>
              </p>
            </div>
          </body>
        </html>
      `,
      text: `
You've been invited to ${appName}

Hello,

${inviterName} has invited you to join ${appName} as a ${roleDisplay}.

Your account has been created. To get started, please log in using your email address: ${email}

If this is your first time logging in, you'll need to set up your password.

Accept invitation and log in: ${loginUrl}

If you did not expect this invitation, please contact your administrator or ignore this email.

Best regards,
${appName} Team
      `,
    })

    if (error) {
      console.error('Error sending invitation email:', error)
      return false
    }

    console.log('Invitation email sent successfully:', data)
    return true
  } catch (error) {
    console.error('Exception sending invitation email:', error)
    return false
  }
}
