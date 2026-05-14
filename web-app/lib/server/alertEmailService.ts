/**
 * Email service for sending Client Compliance Alerts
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

/**
 * Replace merge fields in email content
 */
function replaceMergeFields(
  text: string,
  clientName: string,
  primaryContactName: string,
  stateList: string[],
  licenseTypeList: string[]
): string {
  const today = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  return text
    .replace(/\{\{client_name\}\}/g, clientName)
    .replace(/\{\{primary_contact_name\}\}/g, primaryContactName)
    .replace(/\{\{state_list\}\}/g, stateList.join(', '))
    .replace(/\{\{license_type_list\}\}/g, licenseTypeList.join(', '))
    .replace(/\{\{today_date\}\}/g, today)
}

/**
 * Get state name from state code
 */
function getStateNameFromCode(code: string): string {
  const stateMap: Record<string, string> = {
    'AL': 'Alabama', 'AK': 'Alaska', 'AZ': 'Arizona', 'AR': 'Arkansas',
    'CA': 'California', 'CO': 'Colorado', 'CT': 'Connecticut', 'DE': 'Delaware',
    'FL': 'Florida', 'GA': 'Georgia', 'HI': 'Hawaii', 'ID': 'Idaho',
    'IL': 'Illinois', 'IN': 'Indiana', 'IA': 'Iowa', 'KS': 'Kansas',
    'KY': 'Kentucky', 'LA': 'Louisiana', 'ME': 'Maine', 'MD': 'Maryland',
    'MA': 'Massachusetts', 'MI': 'Michigan', 'MN': 'Minnesota', 'MS': 'Mississippi',
    'MO': 'Missouri', 'MT': 'Montana', 'NE': 'Nebraska', 'NV': 'Nevada',
    'NH': 'New Hampshire', 'NJ': 'New Jersey', 'NM': 'New Mexico', 'NY': 'New York',
    'NC': 'North Carolina', 'ND': 'North Dakota', 'OH': 'Ohio', 'OK': 'Oklahoma',
    'OR': 'Oregon', 'PA': 'Pennsylvania', 'RI': 'Rhode Island', 'SC': 'South Carolina',
    'SD': 'South Dakota', 'TN': 'Tennessee', 'TX': 'Texas', 'UT': 'Utah',
    'VT': 'Vermont', 'VA': 'Virginia', 'WA': 'Washington', 'WV': 'West Virginia',
    'WI': 'Wisconsin', 'WY': 'Wyoming', 'DC': 'District of Columbia'
  }
  return stateMap[code] || code
}

/**
 * Convert number to spelled out word (1-99)
 */
function numberToWords(num: number): string {
  const ones = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
    'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
  const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']

  if (num === 0) return 'zero'
  if (num < 20) return ones[num] ?? num.toString()
  if (num < 100) {
    const ten = Math.floor(num / 10)
    const one = num % 10
    return one === 0 ? (tens[ten] ?? num.toString()) : `${tens[ten] ?? ''}${one > 0 ? '-' + (ones[one] ?? '') : ''}`
  }
  // For numbers 100+, just return the number as fallback
  return num.toString()
}

/**
 * Replace MCR-specific merge fields in email content
 */
function replaceMCRMergeFields(
  text: string,
  clientName: string,
  primaryContactName: string,
  year: number,
  quarter: string,
  periodStart: Date,
  periodEnd: Date,
  dueDate: Date,
  acceptedStates: string[]
): string {
  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  // Convert state codes to full names
  const stateNames = acceptedStates.map(code => getStateNameFromCode(code))
  const stateCount = acceptedStates.length
  const statesList = stateNames.join(', ')
  const stateCountSpelled = numberToWords(stateCount)
  const stateCountFormatted = `${stateCountSpelled} (${stateCount})`

  return text
    .replace(/\{\{client_name\}\}/g, clientName)
    .replace(/\{\{primary_contact_name\}\}/g, primaryContactName)
    .replace(/\{\{year\}\}/g, year.toString())
    .replace(/\{\{quarter\}\}/g, quarter)
    .replace(/\{\{period_start\}\}/g, formatDate(periodStart))
    .replace(/\{\{period_end\}\}/g, formatDate(periodEnd))
    .replace(/\{\{due_date\}\}/g, formatDate(dueDate))
    .replace(/\{\{accepted_states_count\}\}/g, stateCountFormatted)
    .replace(/\{\{accepted_states\}\}/g, statesList)
}

/**
 * Convert plain text to HTML (preserving line breaks)
 */
function textToHtml(text: string): string {
  return text
    .split('\n')
    .map((line, index, array) => {
      const trimmed = line.trim()
      if (trimmed === '') {
        // Only add <br> if it's not the last empty line
        return index < array.length - 1 ? '<br>' : ''
      }
      // First paragraph has no top margin, others have 8px top margin
      const marginTop = index === 0 ? '0' : '8px'
      return `<p style="margin: ${marginTop} 0 0 0; line-height: 1.45; font-family: Arial, Helvetica, sans-serif;">${escapeHtml(trimmed)}</p>`
    })
    .filter(html => html !== '') // Remove empty strings
    .join('')
}

function escapeHtml(text: string): string {
  const map: { [key: string]: string } = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;',
  }
  return text.replace(/[&<>"']/g, m => map[m] ?? m)
}

/**
 * Send a single compliance alert email
 */
export async function sendComplianceAlertEmail({
  to,
  from,
  subject,
  bodyText,
  clientName,
  primaryContactName,
  stateList,
  licenseTypeList,
}: {
  to: string
  from: string
  subject: string
  bodyText: string
  clientName: string
  primaryContactName: string
  stateList: string[]
  licenseTypeList: string[]
}): Promise<{ success: boolean; error?: string }> {
  try {
    console.log(`📧 Attempting to send email to ${to} from ${from || 'default'}`)
    
    const client = getResendClient()
    if (!client) {
      const errorMsg = 'RESEND_API_KEY not set. Email will not be sent.'
      console.error(`❌ ${errorMsg}`)
      console.error('Environment check:', {
        hasResendKey: !!process.env.RESEND_API_KEY,
        fromEmail: process.env.RESEND_FROM_EMAIL,
      })
      return { success: false, error: 'Email service not configured - RESEND_API_KEY missing' }
    }
    
    console.log('✅ Resend client initialized successfully')

    // Replace merge fields
    const processedSubject = replaceMergeFields(
      subject,
      clientName,
      primaryContactName,
      stateList,
      licenseTypeList
    )
    const processedBodyText = replaceMergeFields(
      bodyText,
      clientName,
      primaryContactName,
      stateList,
      licenseTypeList
    )
    const processedBodyHtml = textToHtml(processedBodyText)

    // Use the provided "from" address, or fallback to env variable
    const fromEmail = from || process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev'

    // Get app URL for logo and links
    // Use Imgur direct image URL for logo (more reliable for email clients)
    // You can set EMAIL_LOGO_URL in environment variables, or it will use the Imgur URL
    const logoUrl = process.env.EMAIL_LOGO_URL || 'https://i.imgur.com/GZgO6F7.png'
    const websiteUrl = 'https://easeca.com'
    
    console.log(`📤 Logo URL: ${logoUrl}`)
    console.log(`📤 Sending via Resend: from=${fromEmail}, to=${to}, subject=${processedSubject.substring(0, 50)}...`)
    
    const { data, error } = await client.emails.send({
      from: fromEmail,
      to,
      subject: processedSubject,
      // Add reply-to for better deliverability
      replyTo: fromEmail,
      // Add headers to improve deliverability
      headers: {
        'X-Entity-Ref-ID': `compliance-alert-${Date.now()}`,
        'List-Unsubscribe': `<mailto:${fromEmail}?subject=unsubscribe>`,
      },
      html: `
        <!DOCTYPE html>
        <html lang="en">
          <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <meta http-equiv="X-UA-Compatible" content="IE=edge">
            <title>${processedSubject}</title>
            <!--[if mso]>
            <style type="text/css">
              body, table, td {font-family: Arial, Helvetica, sans-serif !important;}
            </style>
            <![endif]-->
          </head>
          <body style="margin: 0; padding: 32px 0; background-color: #eef1f4; font-family: Arial, Helvetica, sans-serif;">
            <!-- Email Wrapper -->
            <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #eef1f4; padding: 32px 0;">
              <tr>
                <td align="center" style="padding: 0;">
                  <!-- OUTER CARD -->
                  <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="600" style="max-width: 600px; background-color: #ffffff; border: 2px solid #cbd3da; border-radius: 10px; box-shadow: 0 6px 20px rgba(0, 0, 0, 0.12); overflow: hidden;">
                    <!-- HEADER -->
                    <tr>
                      <td style="background-color: #035f9e; text-align: center; padding: 16px 0;">
                        <img src="${logoUrl}" width="240" alt="EASE Compliance Advisors" style="max-width: 240px; height: auto; display: block; margin: 0 auto; border: 0;" />
                      </td>
                    </tr>
                  <!-- BODY -->
                  <tr>
                    <td style="padding: 16px 24px 18px 24px; font-size: 14px; line-height: 1.45; color: #222; font-family: Arial, Helvetica, sans-serif;">
                      ${processedBodyHtml}
                    </td>
                  </tr>
                    <!-- FOOTER -->
                    <tr>
                      <td style="background-color: #f7f9fb; border-top: 1px solid #d9dfe5; padding: 16px 14px; font-size: 11px; line-height: 1.4; color: #707070; text-align: center; font-family: Arial, Helvetica, sans-serif;">
                        <p style="margin: 0; font-family: Arial, Helvetica, sans-serif;">
                          EASE Compliance Advisors • 401 N Main St, Royal Oak, MI 48067<br>
                          <a href="${websiteUrl}" style="color: #035f9e; text-decoration: none; font-family: Arial, Helvetica, sans-serif;">www.easeca.com</a> • 
                          <a href="mailto:helpdesk@easeca.com" style="color: #035f9e; text-decoration: none; font-family: Arial, Helvetica, sans-serif;">helpdesk@easeca.com</a> • 
                          <a href="tel:+18777803273" style="color: #035f9e; text-decoration: none; font-family: Arial, Helvetica, sans-serif;">(877) 780-3273</a>
                          <br><br>
                          You're receiving this message because you are a client or have opted in to receive compliance alerts from EASE Compliance Advisors.
                        </p>
                      </td>
                    </tr>
                  </table>
                </td>
              </tr>
            </table>
          </body>
        </html>
      `,
      text: processedBodyText, // Plain text fallback
    })

    if (error) {
      console.error(`❌ Resend API error sending to ${to}:`, error)
      console.error('Error details:', {
        message: error.message,
        name: error.name,
        statusCode: (error as any).statusCode,
      })
      return { success: false, error: error.message || 'Failed to send email via Resend' }
    }

    if (data) {
      console.log(`✅ Email sent successfully to ${to}. Resend ID: ${data.id}`)
    } else {
      console.warn(`⚠️ Email send returned no data or error for ${to}`)
    }

    return { success: true }
  } catch (error: any) {
    console.error(`❌ Exception sending compliance alert email to ${to}:`, error)
    
    // Detect network connectivity issues
    const isNetworkError = 
      error.code === 'ECONNREFUSED' ||
      error.code === 'ETIMEDOUT' ||
      error.code === 'ENOTFOUND' ||
      error.code === 'EAI_AGAIN' ||
      error.message?.includes('network') ||
      error.message?.includes('ECONNREFUSED') ||
      error.message?.includes('ETIMEDOUT') ||
      error.message?.includes('ENOTFOUND') ||
      error.message?.includes('fetch failed') ||
      error.message?.includes('getaddrinfo')
    
    if (isNetworkError) {
      console.error('🌐 NETWORK CONNECTIVITY ERROR DETECTED:', {
        code: error.code,
        message: error.message,
        name: error.name,
        hint: 'Check your internet connection. The server cannot reach Resend API.',
      })
    }
    
    console.error('Exception details:', {
      message: error.message,
      name: error.name,
      code: error.code,
      stack: error.stack?.substring(0, 500), // Limit stack trace length
    })
    
    const errorMessage = isNetworkError
      ? `Network error: Cannot connect to Resend API. Check your internet connection. (${error.message})`
      : error.message || 'Unknown error occurred while sending email'
    
    return { success: false, error: errorMessage }
  }
}

/**
 * Send MCR Filing Confirmation email
 */
export async function sendMCRConfirmationEmail({
  to,
  cc,
  from,
  clientName,
  primaryContactName,
  year,
  quarter,
  periodStart,
  periodEnd,
  dueDate,
  acceptedStates,
}: {
  to: string | string[]
  cc?: string | string[]
  from: string
  clientName: string
  primaryContactName: string
  year: number
  quarter: string
  periodStart: Date
  periodEnd: Date
  dueDate: Date
  acceptedStates: string[]
}): Promise<{ success: boolean; error?: string }> {
  try {
    // Normalize to array
    const recipientEmails = Array.isArray(to) ? to : [to]
    console.log(`📧 Attempting to send MCR confirmation email to ${recipientEmails.length} recipient(s): ${recipientEmails.join(', ')} from ${from || 'default'}`)
    
    const client = getResendClient()
    if (!client) {
      const errorMsg = 'RESEND_API_KEY not set. Email will not be sent.'
      console.error(`❌ ${errorMsg}`)
      console.error('Environment check:', {
        hasResendKey: !!process.env.RESEND_API_KEY,
        fromEmail: process.env.RESEND_FROM_EMAIL,
      })
      return { success: false, error: 'Email service not configured - RESEND_API_KEY missing' }
    }
    
    console.log('✅ Resend client initialized successfully')

    // Create email content
    const subject = `MCR Filing Confirmation - ${year} ${quarter}`
    
    const formatDate = (date: Date) => {
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    }

    const bodyText = `Dear {{primary_contact_name}},

This email confirms that all Mortgage Call Report (MCR) filings for {{client_name}} have been successfully accepted for the {{year}} {{quarter}} reporting period.

Period Details:
• Reporting Period: {{period_start}} through {{period_end}}
• Quarter: {{quarter}}
• Due Date: {{due_date}}

The following {{accepted_states_count}} filing(s) have been accepted:
{{accepted_states}}

All filings for this period have been completed and accepted by the respective regulatory authorities. This confirmation serves as documentation that your MCR obligations for {{year}} {{quarter}} have been fulfilled.

If you have any questions or need additional information, please don't hesitate to contact us.

Best regards,
EASE Compliance Advisors`

    // Replace merge fields
    const processedSubject = replaceMCRMergeFields(
      subject,
      clientName,
      primaryContactName,
      year,
      quarter,
      periodStart,
      periodEnd,
      dueDate,
      acceptedStates
    )
    const processedBodyText = replaceMCRMergeFields(
      bodyText,
      clientName,
      primaryContactName,
      year,
      quarter,
      periodStart,
      periodEnd,
      dueDate,
      acceptedStates
    )
    const processedBodyHtml = textToHtml(processedBodyText)

    // Use the provided "from" address, or fallback to env variable
    const fromEmail = from || process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev'

    // Get app URL for logo and links
    const logoUrl = process.env.EMAIL_LOGO_URL || 'https://i.imgur.com/GZgO6F7.png'
    const websiteUrl = 'https://easeca.com'
    
    // Normalize CC to array
    const ccEmails = cc ? (Array.isArray(cc) ? cc : [cc]) : []
    
    console.log(`📤 Logo URL: ${logoUrl}`)
    console.log(`📤 Sending via Resend: from=${fromEmail}, to=${recipientEmails.join(', ')}, cc=${ccEmails.length > 0 ? ccEmails.join(', ') : 'none'}, subject=${processedSubject}`)
    
    const emailPayload: any = {
      from: fromEmail,
      to: recipientEmails,
      subject: processedSubject,
      replyTo: fromEmail,
      headers: {
        'X-Entity-Ref-ID': `mcr-confirmation-${Date.now()}`,
        'List-Unsubscribe': `<mailto:${fromEmail}?subject=unsubscribe>`,
      },
    }
    
    // Add CC if provided
    if (ccEmails.length > 0) {
      emailPayload.cc = ccEmails
    }
    
    emailPayload.html = `
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <meta http-equiv="X-UA-Compatible" content="IE=edge">
          <title>${processedSubject}</title>
          <!--[if mso]>
          <style type="text/css">
            body, table, td {font-family: Arial, Helvetica, sans-serif !important;}
          </style>
          <![endif]-->
        </head>
        <body style="margin: 0; padding: 32px 0; background-color: #eef1f4; font-family: Arial, Helvetica, sans-serif;">
          <!-- Email Wrapper -->
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #eef1f4; padding: 32px 0;">
            <tr>
              <td align="center" style="padding: 0;">
                <!-- OUTER CARD -->
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="600" style="max-width: 600px; background-color: #ffffff; border: 2px solid #cbd3da; border-radius: 10px; box-shadow: 0 6px 20px rgba(0, 0, 0, 0.12); overflow: hidden;">
                  <!-- HEADER -->
                  <tr>
                    <td style="background-color: #035f9e; text-align: center; padding: 16px 0;">
                      <img src="${logoUrl}" width="240" alt="EASE Compliance Advisors" style="max-width: 240px; height: auto; display: block; margin: 0 auto; border: 0;" />
                    </td>
                  </tr>
                <!-- BODY -->
                <tr>
                  <td style="padding: 16px 24px 18px 24px; font-size: 14px; line-height: 1.45; color: #222; font-family: Arial, Helvetica, sans-serif;">
                    ${processedBodyHtml}
                  </td>
                </tr>
                  <!-- FOOTER -->
                  <tr>
                    <td style="background-color: #f7f9fb; border-top: 1px solid #d9dfe5; padding: 16px 14px; font-size: 11px; line-height: 1.4; color: #707070; text-align: center; font-family: Arial, Helvetica, sans-serif;">
                      <p style="margin: 0; font-family: Arial, Helvetica, sans-serif;">
                        EASE Compliance Advisors • 401 N Main St, Royal Oak, MI 48067<br>
                        <a href="${websiteUrl}" style="color: #035f9e; text-decoration: none; font-family: Arial, Helvetica, sans-serif;">www.easeca.com</a> • 
                        <a href="mailto:helpdesk@easeca.com" style="color: #035f9e; text-decoration: none; font-family: Arial, Helvetica, sans-serif;">helpdesk@easeca.com</a> • 
                        <a href="tel:+18777803273" style="color: #035f9e; text-decoration: none; font-family: Arial, Helvetica, sans-serif;">(877) 780-3273</a>
                        <br><br>
                        You're receiving this message because you are a client or have opted in to receive compliance alerts from EASE Compliance Advisors.
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `
    emailPayload.text = processedBodyText
    
    const { data, error } = await client.emails.send(emailPayload)

    if (error) {
      console.error(`❌ Resend API error sending MCR confirmation to ${to}:`, error)
      console.error('Error details:', {
        message: error.message,
        name: error.name,
        statusCode: (error as any).statusCode,
      })
      return { success: false, error: error.message || 'Failed to send email via Resend' }
    }

    if (data) {
      console.log(`✅ MCR confirmation email sent successfully to ${to}. Resend ID: ${data.id}`)
    } else {
      console.warn(`⚠️ MCR confirmation email send returned no data or error for ${to}`)
    }

    return { success: true }
  } catch (error: any) {
    console.error(`❌ Exception sending MCR confirmation email to ${to}:`, error)
    
    const isNetworkError = 
      error.code === 'ECONNREFUSED' ||
      error.code === 'ETIMEDOUT' ||
      error.code === 'ENOTFOUND' ||
      error.message?.includes('fetch failed')
    
    const errorMessage = isNetworkError
      ? `Network error: Cannot connect to Resend API. Check your internet connection. (${error.message})`
      : error.message || 'Unknown error occurred while sending email'
    
    return { success: false, error: errorMessage }
  }
}

/**
 * Replace State Filing-specific merge fields in email content
 */
function replaceStateFilingMergeFields(
  text: string,
  clientName: string,
  primaryContactName: string,
  year: number,
  periodStart: Date,
  periodEnd: Date,
  acceptedReports: Array<{ licenseName: string; reportName: string }>
): string {
  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  const reportCount = acceptedReports.length
  const reportCountSpelled = numberToWords(reportCount)
  const reportCountFormatted = `${reportCountSpelled} (${reportCount})`
  
  // Format reports list
  const reportsList = acceptedReports
    .map(r => `• ${r.licenseName}: ${r.reportName}`)
    .join('\n')

  return text
    .replace(/\{\{client_name\}\}/g, clientName)
    .replace(/\{\{primary_contact_name\}\}/g, primaryContactName)
    .replace(/\{\{year\}\}/g, year.toString())
    .replace(/\{\{period_start\}\}/g, formatDate(periodStart))
    .replace(/\{\{period_end\}\}/g, formatDate(periodEnd))
    .replace(/\{\{accepted_reports_count\}\}/g, reportCountFormatted)
    .replace(/\{\{accepted_reports\}\}/g, reportsList)
}

/**
 * Send State Filing Confirmation email
 */
export async function sendStateFilingConfirmationEmail({
  to,
  cc,
  from,
  clientName,
  primaryContactName,
  year,
  periodStart,
  periodEnd,
  acceptedReports,
}: {
  to: string | string[]
  cc?: string | string[]
  from: string
  clientName: string
  primaryContactName: string
  year: number
  periodStart: Date
  periodEnd: Date
  acceptedReports: Array<{ licenseName: string; reportName: string }>
}): Promise<{ success: boolean; error?: string }> {
  try {
    // Normalize to array
    const recipientEmails = Array.isArray(to) ? to : [to]
    console.log(`📧 Attempting to send State Filing confirmation email to ${recipientEmails.length} recipient(s): ${recipientEmails.join(', ')} from ${from || 'default'}`)
    
    const client = getResendClient()
    if (!client) {
      const errorMsg = 'RESEND_API_KEY not set. Email will not be sent.'
      console.error(`❌ ${errorMsg}`)
      console.error('Environment check:', {
        hasResendKey: !!process.env.RESEND_API_KEY,
        fromEmail: process.env.RESEND_FROM_EMAIL,
      })
      return { success: false, error: 'Email service not configured - RESEND_API_KEY missing' }
    }
    
    console.log('✅ Resend client initialized successfully')

    // Create email content
    const subject = `State Filing Confirmation - ${year}`
    
    const formatDate = (date: Date) => {
      return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    }

    const bodyText = `Dear {{primary_contact_name}},

This email confirms that all state filing requirements for {{client_name}} have been successfully accepted for the {{year}} reporting period.

Period Details:
• Reporting Period: {{period_start}} through {{period_end}}
• Year: {{year}}

The following {{accepted_reports_count}} filing(s) have been accepted:
{{accepted_reports}}

All filings for this period have been completed and accepted by the respective regulatory authorities. This confirmation serves as documentation that your state filing obligations for {{year}} have been fulfilled.

If you have any questions or need additional information, please don't hesitate to contact us.

Best regards,
EASE Compliance Advisors`

    // Replace merge fields
    const processedSubject = replaceStateFilingMergeFields(
      subject,
      clientName,
      primaryContactName,
      year,
      periodStart,
      periodEnd,
      acceptedReports
    )
    const processedBodyText = replaceStateFilingMergeFields(
      bodyText,
      clientName,
      primaryContactName,
      year,
      periodStart,
      periodEnd,
      acceptedReports
    )
    const processedBodyHtml = textToHtml(processedBodyText)

    // Use the provided "from" address, or fallback to env variable
    const fromEmail = from || process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev'

    // Get app URL for logo and links
    const logoUrl = process.env.EMAIL_LOGO_URL || 'https://i.imgur.com/GZgO6F7.png'
    const websiteUrl = 'https://easeca.com'
    
    // Normalize CC to array
    const ccEmails = cc ? (Array.isArray(cc) ? cc : [cc]) : []
    
    console.log(`📤 Logo URL: ${logoUrl}`)
    console.log(`📤 Sending via Resend: from=${fromEmail}, to=${recipientEmails.join(', ')}, cc=${ccEmails.length > 0 ? ccEmails.join(', ') : 'none'}, subject=${processedSubject}`)
    
    const emailPayload: any = {
      from: fromEmail,
      to: recipientEmails,
      subject: processedSubject,
      replyTo: fromEmail,
      headers: {
        'X-Entity-Ref-ID': `state-filing-confirmation-${Date.now()}`,
        'List-Unsubscribe': `<mailto:${fromEmail}?subject=unsubscribe>`,
      },
    }
    
    // Add CC if provided
    if (ccEmails.length > 0) {
      emailPayload.cc = ccEmails
    }
    
    emailPayload.html = `
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <meta http-equiv="X-UA-Compatible" content="IE=edge">
          <title>${processedSubject}</title>
          <!--[if mso]>
          <style type="text/css">
            body, table, td {font-family: Arial, Helvetica, sans-serif !important;}
          </style>
          <![endif]-->
        </head>
        <body style="margin: 0; padding: 32px 0; background-color: #eef1f4; font-family: Arial, Helvetica, sans-serif;">
          <!-- Email Wrapper -->
          <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #eef1f4; padding: 32px 0;">
            <tr>
              <td align="center" style="padding: 0;">
                <!-- OUTER CARD -->
                <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="600" style="max-width: 600px; background-color: #ffffff; border: 2px solid #cbd3da; border-radius: 10px; box-shadow: 0 6px 20px rgba(0, 0, 0, 0.12); overflow: hidden;">
                  <!-- HEADER -->
                  <tr>
                    <td style="background-color: #035f9e; text-align: center; padding: 16px 0;">
                      <img src="${logoUrl}" width="240" alt="EASE Compliance Advisors" style="max-width: 240px; height: auto; display: block; margin: 0 auto; border: 0;" />
                    </td>
                  </tr>
                <!-- BODY -->
                <tr>
                  <td style="padding: 16px 24px 18px 24px; font-size: 14px; line-height: 1.45; color: #222; font-family: Arial, Helvetica, sans-serif;">
                    ${processedBodyHtml}
                  </td>
                </tr>
                  <!-- FOOTER -->
                  <tr>
                    <td style="background-color: #f7f9fb; border-top: 1px solid #d9dfe5; padding: 16px 14px; font-size: 11px; line-height: 1.4; color: #707070; text-align: center; font-family: Arial, Helvetica, sans-serif;">
                      <p style="margin: 0; font-family: Arial, Helvetica, sans-serif;">
                        EASE Compliance Advisors • 401 N Main St, Royal Oak, MI 48067<br>
                        <a href="${websiteUrl}" style="color: #035f9e; text-decoration: none; font-family: Arial, Helvetica, sans-serif;">www.easeca.com</a> • 
                        <a href="mailto:helpdesk@easeca.com" style="color: #035f9e; text-decoration: none; font-family: Arial, Helvetica, sans-serif;">helpdesk@easeca.com</a> • 
                        <a href="tel:+18777803273" style="color: #035f9e; text-decoration: none; font-family: Arial, Helvetica, sans-serif;">(877) 780-3273</a>
                        <br><br>
                        You're receiving this message because you are a client or have opted in to receive compliance alerts from EASE Compliance Advisors.
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `
    emailPayload.text = processedBodyText
    
    const { data, error } = await client.emails.send(emailPayload)

    if (error) {
      console.error(`❌ Resend API error sending State Filing confirmation to ${to}:`, error)
      console.error('Error details:', {
        message: error.message,
        name: error.name,
        statusCode: (error as any).statusCode,
      })
      return { success: false, error: error.message || 'Failed to send email via Resend' }
    }

    if (data) {
      console.log(`✅ State Filing confirmation email sent successfully to ${to}. Resend ID: ${data.id}`)
    } else {
      console.warn(`⚠️ State Filing confirmation email send returned no data or error for ${to}`)
    }

    return { success: true }
  } catch (error: any) {
    console.error(`❌ Exception sending State Filing confirmation email to ${to}:`, error)
    
    const isNetworkError = 
      error.code === 'ECONNREFUSED' ||
      error.code === 'ETIMEDOUT' ||
      error.code === 'ENOTFOUND' ||
      error.message?.includes('fetch failed')
    
    const errorMessage = isNetworkError
      ? `Network error: Cannot connect to Resend API. Check your internet connection. (${error.message})`
      : error.message || 'Unknown error occurred while sending email'
    
    return { success: false, error: errorMessage }
  }
}

/**
 * Send test email (for preview/testing)
 */
export async function sendTestEmail({
  to,
  from,
  subject,
  bodyText,
}: {
  to: string
  from: string
  subject: string
  bodyText: string
}): Promise<{ success: boolean; error?: string }> {
  // Use sample data for merge fields in test email
  return sendComplianceAlertEmail({
    to,
    from,
    subject,
    bodyText,
    clientName: 'Sample Client',
    primaryContactName: 'John Doe',
    stateList: ['CA', 'TX'],
    licenseTypeList: ['Mortgage Broker', 'Mortgage Lender'],
  })
}





