'use client'

import { X } from 'lucide-react'
import { useMemo } from 'react'

interface MCREmailPreviewModalProps {
  clientName: string
  primaryContacts: Array<{ name: string; email: string }>
  ccEmails?: string[]
  year: number
  quarter: string
  periodStart: Date
  periodEnd: Date
  dueDate: Date
  acceptedStates: string[]
  onClose: () => void
}

export default function MCREmailPreviewModal({
  clientName,
  primaryContacts,
  ccEmails = [],
  year,
  quarter,
  periodStart,
  periodEnd,
  dueDate,
  acceptedStates,
  onClose,
}: MCREmailPreviewModalProps) {
  // Use first contact's name for the email greeting, or fallback
  const primaryContactName = primaryContacts.length > 0 ? primaryContacts[0]!.name : 'Valued Client'
  const recipientEmails = primaryContacts.map(c => c.email)
  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  const getStateNameFromCode = (code: string): string => {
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
    return stateMap[code] ?? code
  }

  const numberToWords = (num: number): string => {
    const ones = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
      'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen']
    const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']

    if (num === 0) return 'zero'
    if (num < 20) return ones[num] ?? ''
    if (num < 100) {
      const ten = Math.floor(num / 10)
      const one = num % 10
      return one === 0 ? (tens[ten] ?? '') : `${tens[ten] ?? ''}${one > 0 ? '-' + (ones[one] ?? '') : ''}`
    }
    return num.toString()
  }

  const replaceMCRMergeFields = (text: string): string => {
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

  const textToHtml = (text: string): string => {
    return text
      .split('\n')
      .map((line, index, array) => {
        const trimmed = line.trim()
        if (trimmed === '') {
          return index < array.length - 1 ? '<br>' : ''
        }
        const marginTop = index === 0 ? '0' : '8px'
        return `<p style="margin: ${marginTop} 0 0 0; line-height: 1.45; font-family: Arial, Helvetica, sans-serif;">${escapeHtml(trimmed)}</p>`
      })
      .filter(html => html !== '')
      .join('')
  }

  const escapeHtml = (text: string): string => {
    const map: { [key: string]: string } = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;',
    }
    return text.replace(/[&<>"']/g, m => map[m] ?? m)
  }

  // Generate email content
  const subject = `MCR Filing Confirmation - ${year} ${quarter}`
  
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

  // Generate the full email HTML
  const emailHtml = useMemo(() => {
    const previewSubject = replaceMCRMergeFields(subject)
    const previewBodyText = replaceMCRMergeFields(bodyText)
    const previewBodyHtml = textToHtml(previewBodyText)
    
    const fromEmail = process.env.NEXT_PUBLIC_RESEND_FROM_EMAIL || 'compliance@easeca.com'
    const logoUrl = process.env.NEXT_PUBLIC_EMAIL_LOGO_URL || 'https://i.imgur.com/GZgO6F7.png'
    const websiteUrl = 'https://easeca.com'
    
    return `
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <meta http-equiv="X-UA-Compatible" content="IE=edge">
          <title>${previewSubject}</title>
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
                      ${previewBodyHtml || '<p style="margin: 0; font-family: Arial, Helvetica, sans-serif;">(No body text)</p>'}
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
  }, [clientName, primaryContacts, year, quarter, periodStart, periodEnd, dueDate, acceptedStates])

  const previewSubject = replaceMCRMergeFields(subject)
  const fromEmail = process.env.NEXT_PUBLIC_RESEND_FROM_EMAIL || 'compliance@easeca.com'

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-5xl w-full max-h-[95vh] flex flex-col">
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Email Preview</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              This is how the MCR Filing Confirmation email will appear to the client
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-6 overflow-y-auto flex-1 bg-gray-100 dark:bg-gray-900">
          {/* Email Metadata */}
          <div className="mb-4 p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">From:</div>
                <div className="text-gray-900 dark:text-white font-medium">{fromEmail}</div>
              </div>
              <div className="col-span-2">
                <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">To:</div>
                <div className="space-y-1">
                  {primaryContacts.map((contact, idx) => (
                    <div key={idx} className="text-gray-900 dark:text-white text-xs break-all">
                      <span className="font-medium">{contact.name}</span>
                      <span className="text-gray-500 dark:text-gray-400"> &lt;{contact.email}&gt;</span>
                    </div>
                  ))}
                </div>
              </div>
              {ccEmails.length > 0 && (
                <div className="col-span-2">
                  <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">CC:</div>
                  <div className="space-y-1">
                    {ccEmails.map((email, idx) => (
                      <div key={idx} className="text-gray-900 dark:text-white text-xs break-all">
                        {email}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Client:</div>
                <div className="text-gray-900 dark:text-white font-medium">{clientName}</div>
              </div>
              <div className="col-span-2">
                <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Subject:</div>
                <div className="text-gray-900 dark:text-white font-medium">{previewSubject}</div>
              </div>
            </div>
          </div>

          {/* Email Preview */}
          <div className="bg-white rounded-lg shadow-lg overflow-hidden border border-gray-300">
            <iframe
              srcDoc={emailHtml}
              className="w-full"
              style={{ 
                height: '600px',
                border: 'none',
                minHeight: '600px'
              }}
              title="MCR Email Preview"
            />
          </div>
        </div>

        <div className="p-6 border-t border-gray-200 dark:border-gray-700 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-sm font-medium transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}

