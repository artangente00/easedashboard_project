export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { sendAlertEmails } from '@/lib/server/clientComplianceAlerts'

/**
 * POST /api/client-compliance-alerts/[id]/send
 * Manually trigger email sending for an alert
 * Useful for retrying failed alerts or sending scheduled alerts
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    
    console.log(`📧 Manual send triggered for alert ${id}`)
    
    // Send emails (this will handle status updates)
    await sendAlertEmails(id)
    
    return NextResponse.json({ 
      message: 'Emails sent successfully',
      alertId: id 
    })
  } catch (error: any) {
    console.error('Error in POST /api/client-compliance-alerts/[id]/send:', error)
    return NextResponse.json(
      { 
        error: 'Failed to send emails',
        details: error.message || 'Unknown error'
      },
      { status: 500 }
    )
  }
}
