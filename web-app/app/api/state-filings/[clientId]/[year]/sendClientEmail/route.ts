export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'
import { sendStateFilingConfirmationEmail } from '@/lib/server/alertEmailService'

// POST /api/state-filings/:clientId/:year/sendClientEmail
// Sends State Filing confirmation email to client when all filings are accepted
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ clientId: string; year: string }> }
) {
  try {
    const resolvedParams = await params
    const clientId = resolvedParams.clientId
    const year = parseInt(resolvedParams.year)

    // Verify period exists and get filings
    let period: any
    try {
      period = await serverApi.get(`/state-filing-periods/${clientId}/${year}`)
    } catch (error: any) {
      if (error.status === 404) {
        return NextResponse.json(
          { error: 'Period not found' },
          { status: 404 }
        )
      }
      throw error
    }

    const filings = period.filings || []

    // Validate all filings are accepted
    if (filings.length === 0) {
      return NextResponse.json(
        { error: 'No filings found for this period' },
        { status: 400 }
      )
    }

    const allAccepted = filings.every((f: any) => f.status === 'accepted')
    if (!allAccepted) {
      const acceptedCount = filings.filter((f: any) => f.status === 'accepted').length
      return NextResponse.json(
        {
          error: `Not all filings are accepted. ${acceptedCount} of ${filings.length} filings are accepted. All filings must have "Accepted" status before sending confirmation email.`
        },
        { status: 400 }
      )
    }

    // Get client data
    const client = await serverApi.get(`/clients/${clientId}`)

    if (!client) {
      return NextResponse.json(
        { error: 'Client not found' },
        { status: 404 }
      )
    }

    // Get client contacts
    const contactsData = await serverApi.get('/client-contacts', { client_id: clientId })
    const contacts = contactsData.items || contactsData || []

    // Filter for Primary Compliance Contact role
    let primaryContacts = contacts
      .filter((c: any) => c.roles && Array.isArray(c.roles) && c.roles.includes('Primary Compliance Contact'))
      .map((c: any) => ({ name: c.name || 'Contact', email: c.email || '' }))
      .filter((c: any) => c.email)

    // Fallback to client's primary contact email if no primary compliance contacts
    if (primaryContacts.length === 0) {
      const fallbackEmail = client.primary_contact_email || client.email
      if (fallbackEmail) {
        primaryContacts = [{
          name: client.name || 'Valued Client',
          email: fallbackEmail
        }]
      }
    }

    if (primaryContacts.length === 0) {
      return NextResponse.json(
        { error: 'No primary compliance contacts found for this client. Please add at least one Primary Compliance Contact to the client profile.' },
        { status: 400 }
      )
    }

    const primaryContactName = primaryContacts[0]?.name || 'Valued Client'

    // Get CC emails from request body
    const body = await request.json().catch(() => ({}))
    const ccEmails = body.cc && Array.isArray(body.cc) ? body.cc.filter((email: string) => email && email.includes('@')) : []

    // Send email to all primary compliance contacts
    const fromEmail = process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev'
    const recipientEmails = primaryContacts.map((c: any) => c.email)

    // Prepare accepted reports list
    const acceptedReports = filings.map((f: any) => ({
      licenseName: f.license_name,
      reportName: f.report_name
    }))

    // Send email
    const emailResult = await sendStateFilingConfirmationEmail({
      to: recipientEmails,
      cc: ccEmails.length > 0 ? ccEmails : undefined,
      from: fromEmail,
      clientName: client.name,
      primaryContactName,
      year: period.year,
      periodStart: period.period_start,
      periodEnd: period.period_end,
      acceptedReports
    })

    if (!emailResult.success) {
      return NextResponse.json(
        { error: emailResult.error || 'Failed to send email' },
        { status: 500 }
      )
    }

    // Update all filings with email sent timestamp via FastAPI
    const now = new Date()
    // TODO: Replace with appropriate FastAPI endpoint for bulk updating filings email sent timestamp
    for (const filing of filings) {
      await serverApi.patch(`/state-filings/${filing.id}`, {
        client_email_sent_at: now.toISOString()
      })
    }

    // Create activity log entry (associate with first filing)
    if (filings.length > 0) {
      let details = `State Filing Confirmation email sent to ${recipientEmails.length} recipient(s) (${recipientEmails.join(', ')}) for ${year}. ${filings.length} filing(s) accepted.`

      // Add CC information if present
      if (ccEmails.length > 0) {
        details += ` CC: ${ccEmails.join(', ')}`
      }

      await serverApi.post('/state-filing-activities', {
        filing_id: filings[0].id,
        action: 'Client confirmation email sent for period',
        details: details
      })
    }

    return NextResponse.json({
      message: 'State Filing Confirmation email sent successfully',
      emailSentAt: now.toISOString()
    })
  } catch (error: any) {
    console.error('Error sending state filing confirmation email:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to send email' },
      { status: 500 }
    )
  }
}
