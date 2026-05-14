export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { sendTestEmail } from '@/lib/server/alertEmailService'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    
    // Check if Resend API key is configured
    if (!process.env.RESEND_API_KEY) {
      console.error('RESEND_API_KEY not set in environment variables')
      return NextResponse.json(
        { 
          error: 'Email service not configured. Please set RESEND_API_KEY in your environment variables and restart the server.',
          details: 'The RESEND_API_KEY environment variable is missing. Please check your .env.local file and restart your development server.'
        },
        { status: 500 }
      )
    }
    
    console.log('Sending test email to:', body.email)
    console.log('From:', body.from || process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev')
    console.log('Subject:', body.subject)
    
    const result = await sendTestEmail({
      to: body.email,
      from: body.from,
      subject: body.subject,
      bodyText: body.bodyText,
    })
    
    if (result.success) {
      console.log('Test email sent successfully to:', body.email)
      return NextResponse.json({ 
        message: 'Test email sent successfully',
        email: body.email
      })
    } else {
      console.error('Failed to send test email:', result.error)
      return NextResponse.json(
        { 
          error: result.error || 'Failed to send test email',
          details: 'Check server logs for more information'
        },
        { status: 500 }
      )
    }
  } catch (error: any) {
    console.error('Error in POST /api/client-compliance-alerts/test-email:', error)
    return NextResponse.json(
      { 
        error: 'Failed to send test email',
        details: error.message || 'Unknown error occurred'
      },
      { status: 500 }
    )
  }
}





