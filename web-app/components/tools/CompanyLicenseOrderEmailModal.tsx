'use client'

import React, { useState, useEffect } from 'react'
import { X, Send, Mail, Edit2, Eye, ChevronDown, ChevronUp, User, Check } from 'lucide-react'
import { toastSuccess, toastError } from '@/components/ui/Toast'

interface Contact {
  id: string
  name: string | null
  email: string
  roles?: string[] | null
}

interface EmailHistory {
  id: string
  timestamp: string | null
  userName: string | null
  message: string
}

interface CompanyLicenseOrderEmailModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
  orderId: string
  clientId: string
  order: {
    state: string
    licenseName: string
    overallStatus: string
    completionPercent: number
    dueDate: string | null
    clientNotes: string | null
    components: {
      mortgageLicense?: string | null
      nmlsAcn?: string | null
      sosNameChange?: string | null
      nonDelActivity?: string | null
      qualifiedIndividual?: string | null
      foreignEntity?: string | null
      suretyBond?: string | null
    }
  }
  clientName: string
}

export default function CompanyLicenseOrderEmailModal({
  isOpen,
  onClose,
  onSuccess,
  orderId,
  clientId,
  order,
  clientName,
}: CompanyLicenseOrderEmailModalProps) {
  const [contacts, setContacts] = useState<Contact[]>([])
  const [selectedContacts, setSelectedContacts] = useState<string[]>([])
  const [customEmails, setCustomEmails] = useState<string>('')
  const [ccEmails, setCcEmails] = useState<string>('')
  const [subject, setSubject] = useState('')
  const [bodyText, setBodyText] = useState('')
  const [isEditing, setIsEditing] = useState(false)
  const [showPreview, setShowPreview] = useState(true)
  const [emailHistory, setEmailHistory] = useState<EmailHistory[]>([])
  const [showHistory, setShowHistory] = useState(false)
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)

  const [actualClientName, setActualClientName] = useState(clientName)

  // Load client name and contacts
  useEffect(() => {
    if (isOpen) {
      loadClientName()
      loadContacts()
      loadEmailHistory()
    }
  }, [isOpen, clientId])

  // Generate default email when contacts and client name are loaded
  useEffect(() => {
    if (isOpen && contacts.length > 0 && actualClientName) {
      generateDefaultEmail()
    }
  }, [isOpen, contacts, order, actualClientName])

  const loadClientName = async () => {
    try {
      const response = await fetch(`/api/clients/${clientId}`)
      if (response.ok) {
        const client = await response.json()
        setActualClientName(client.name || client.client?.name || 'Client')
      }
    } catch (error) {
      console.error('Error loading client name:', error)
    }
  }

  const loadContacts = async () => {
    try {
      const response = await fetch(`/api/clients/${clientId}/contacts`)
      if (response.ok) {
        const contactsData = await response.json()
        const allContacts = Array.isArray(contactsData) ? contactsData : (contactsData.contacts || [])
        setContacts(allContacts.filter((c: any) => c.email))
        
        // Auto-select primary compliance contacts
        const primaryContacts = allContacts
          .filter((c: any) => 
            c.roles && Array.isArray(c.roles) && c.roles.includes('Primary Compliance Contact')
          )
          .map((c: any) => c.email)
          .filter((email: string) => email)
        
        if (primaryContacts.length > 0) {
          setSelectedContacts(primaryContacts)
        } else if (allContacts.length > 0) {
          // Fallback to first contact
          setSelectedContacts([allContacts[0].email])
        }
      }
    } catch (error) {
      console.error('Error loading contacts:', error)
    }
  }

  const loadEmailHistory = async () => {
    try {
      const response = await fetch(`/api/company-licensing/order/${orderId}/activities`)
      if (response.ok) {
        const activities = await response.json()
        const emailActivities = activities
          .filter((a: any) => a.event_type === 'client_update_sent')
          .map((a: any) => ({
            id: a.id,
            timestamp: a.timestamp,
            userName: a.userName,
            message: a.message,
          }))
        setEmailHistory(emailActivities)
      }
    } catch (error) {
      console.error('Error loading email history:', error)
    }
  }

  const generateDefaultEmail = () => {
    const primaryContactName = contacts.find(c => 
      c.roles && Array.isArray(c.roles) && c.roles.includes('Primary Compliance Contact')
    )?.name || 'Valued Client'

    const componentStatusList = [
      { label: 'Mortgage License', status: order.components.mortgageLicense },
      { label: 'NMLS ACN', status: order.components.nmlsAcn },
      { label: 'SOS Name Change', status: order.components.sosNameChange },
      { label: 'Non-Del Activity', status: order.components.nonDelActivity },
      { label: 'Qualified Individual', status: order.components.qualifiedIndividual },
      { label: 'Foreign Entity', status: order.components.foreignEntity },
      { label: 'Surety Bond', status: order.components.suretyBond },
    ]
      .filter((item) => item.status)
      .map(
        (item) =>
          `• ${item.label}: ${item.status?.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())}`
      )
      .join('\n')

    const defaultSubject = `License Order Update - ${order.licenseName} (${order.state})`
    
    const defaultBody = `Dear ${primaryContactName},

This email provides an update on the license order for ${actualClientName}.

License Order Details:
• State: ${order.state}
• License Name: ${order.licenseName}
• Overall Status: ${order.overallStatus.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
• Completion: ${order.completionPercent}%
${order.dueDate ? `• Due Date: ${new Date(order.dueDate).toLocaleDateString()}` : ''}

Component Status:
${componentStatusList || 'No component statuses available'}

${order.clientNotes ? `\nNotes:\n${order.clientNotes}\n` : ''}

If you have any questions or need additional information, please don't hesitate to contact us.

Best regards,
EASE Compliance Advisors`

    setSubject(defaultSubject)
    setBodyText(defaultBody)
  }

  const toggleContact = (email: string) => {
    setSelectedContacts(prev => 
      prev.includes(email)
        ? prev.filter(e => e !== email)
        : [...prev, email]
    )
  }

  const renderEmailPreview = () => {
    const selectedContactName = contacts.find(c => selectedContacts.includes(c.email))?.name || 'Valued Client'
    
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

    const previewBodyHtml = textToHtml(bodyText)
    const logoUrl = process.env.NEXT_PUBLIC_EMAIL_LOGO_URL || 'https://i.imgur.com/GZgO6F7.png'
    const websiteUrl = 'https://easeca.com'
    const fromEmail = process.env.NEXT_PUBLIC_RESEND_FROM_EMAIL || 'compliance@easeca.com'

    const emailHtml = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>${escapeHtml(subject)}</title>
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
</html>`

    return (
      <div className="bg-white rounded-lg shadow-lg overflow-hidden border border-gray-300">
        <iframe
          srcDoc={emailHtml}
          className="w-full"
          style={{ 
            height: '600px',
            border: 'none',
            minHeight: '600px'
          }}
          title="Email Preview"
        />
      </div>
    )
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

  const handleSend = async () => {
    // Parse custom emails
    const customEmailList = customEmails
      .split(',')
      .map(email => email.trim())
      .filter(email => email.length > 0 && email.includes('@'))

    // Combine selected contacts and custom emails
    const allRecipients = [...selectedContacts, ...customEmailList]

    if (allRecipients.length === 0) {
      toastError('Please select at least one recipient or add an email address')
      return
    }

    if (!subject.trim()) {
      toastError('Please enter a subject')
      return
    }

    if (!bodyText.trim()) {
      toastError('Please enter email content')
      return
    }

    setSending(true)
    try {
      const ccEmailList = ccEmails
        .split(',')
        .map(email => email.trim())
        .filter(email => email.length > 0 && email.includes('@'))

      const response = await fetch(`/api/company-licensing/order/${orderId}/send-update`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipients: allRecipients,
          cc: ccEmailList,
          subject: subject.trim(),
          bodyText: bodyText.trim(),
        }),
      })

      if (response.ok) {
        const data = await response.json()
        toastSuccess(`Update email sent successfully to ${data.recipients?.length || selectedContacts.length} recipient(s)`)
        onSuccess()
        onClose()
      } else {
        const error = await response.json()
        toastError(error.error || 'Failed to send update email')
      }
    } catch (error: any) {
      console.error('Error sending update:', error)
      toastError(error.message || 'Failed to send update email')
    } finally {
      setSending(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center gap-3">
            <Mail className="w-6 h-6 text-blue-600" />
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Send Update to Client</h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Contact Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Select Recipients *
            </label>
            <div className="border border-gray-300 dark:border-gray-600 rounded-lg p-3 max-h-48 overflow-y-auto mb-3">
              {contacts.length === 0 ? (
                <p className="text-sm text-gray-500">No contacts found. Please add contacts to the client profile.</p>
              ) : (
                <div className="space-y-2">
                  {contacts.map((contact) => (
                    <label
                      key={contact.email}
                      className="flex items-center gap-3 p-2 hover:bg-gray-50 dark:hover:bg-gray-700 rounded cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedContacts.includes(contact.email)}
                        onChange={() => toggleContact(contact.email)}
                        className="w-4 h-4 text-blue-600 rounded"
                      />
                      <User className="w-4 h-4 text-gray-400" />
                      <div className="flex-1">
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {contact.name || 'Unnamed Contact'}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">{contact.email}</div>
                        {contact.roles && Array.isArray(contact.roles) && contact.roles.length > 0 && (
                          <div className="text-xs text-blue-600 dark:text-blue-400 mt-1">
                            {contact.roles.join(', ')}
                          </div>
                        )}
                      </div>
                      {selectedContacts.includes(contact.email) && (
                        <Check className="w-4 h-4 text-blue-600" />
                      )}
                    </label>
                  ))}
                </div>
              )}
            </div>
            {/* Custom Email Input */}
            <div>
              <label className="block text-xs text-gray-600 dark:text-gray-400 mb-1">
                Add Additional Recipients (comma-separated emails)
              </label>
              <input
                type="text"
                value={customEmails}
                onChange={(e) => setCustomEmails(e.target.value)}
                placeholder="email1@example.com, email2@example.com"
                className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                These will be added to the selected contacts above
              </p>
            </div>
          </div>

          {/* CC Emails */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              CC (comma-separated)
            </label>
            <input
              type="text"
              value={ccEmails}
              onChange={(e) => setCcEmails(e.target.value)}
              placeholder="email1@example.com, email2@example.com"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>

          {/* Subject */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Subject *
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>

          {/* Email Body */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Email Content *
              </label>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowPreview(!showPreview)}
                  className="flex items-center gap-1 px-2 py-1 text-xs border border-gray-300 dark:border-gray-600 rounded hover:bg-gray-50 dark:hover:bg-gray-700"
                >
                  {showPreview ? <Eye className="w-3 h-3" /> : <Edit2 className="w-3 h-3" />}
                  {showPreview ? 'Hide Preview' : 'Show Preview'}
                </button>
              </div>
            </div>
            {showPreview ? (
              <div className="space-y-4">
                <textarea
                  value={bodyText}
                  onChange={(e) => setBodyText(e.target.value)}
                  rows={12}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white font-mono text-sm"
                  placeholder="Enter email content..."
                />
                {/* Email Metadata */}
                <div className="p-4 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">From:</div>
                      <div className="text-gray-900 dark:text-white font-medium">
                        {process.env.NEXT_PUBLIC_RESEND_FROM_EMAIL || 'compliance@easeca.com'}
                      </div>
                    </div>
                    <div className="col-span-2">
                      <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">To:</div>
                      <div className="space-y-1">
                        {selectedContacts.map((email) => {
                          const contact = contacts.find(c => c.email === email)
                          return (
                            <div key={email} className="text-gray-900 dark:text-white text-xs break-all">
                              {contact ? (
                                <>
                                  <span className="font-medium">{contact.name || 'Unnamed Contact'}</span>
                                  <span className="text-gray-500 dark:text-gray-400"> &lt;{email}&gt;</span>
                                </>
                              ) : (
                                email
                              )}
                            </div>
                          )
                        })}
                        {customEmails.split(',').map((email) => {
                          const trimmed = email.trim()
                          if (!trimmed || !trimmed.includes('@')) return null
                          return (
                            <div key={trimmed} className="text-gray-900 dark:text-white text-xs break-all">
                              {trimmed}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                    {ccEmails.trim() && (
                      <div className="col-span-2">
                        <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">CC:</div>
                        <div className="space-y-1">
                          {ccEmails.split(',').map((email) => {
                            const trimmed = email.trim()
                            if (!trimmed || !trimmed.includes('@')) return null
                            return (
                              <div key={trimmed} className="text-gray-900 dark:text-white text-xs break-all">
                                {trimmed}
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    )}
                    <div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Client:</div>
                      <div className="text-gray-900 dark:text-white font-medium">{actualClientName}</div>
                    </div>
                    <div className="col-span-2">
                      <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">Subject:</div>
                      <div className="text-gray-900 dark:text-white font-medium">{subject || '(No subject)'}</div>
                    </div>
                  </div>
                </div>
                {renderEmailPreview()}
              </div>
            ) : (
              <textarea
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                rows={15}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white font-mono text-sm"
                placeholder="Enter email content..."
              />
            )}
          </div>

          {/* Email History */}
          {emailHistory.length > 0 && (
            <div>
              <button
                onClick={() => setShowHistory(!showHistory)}
                className="flex items-center justify-between w-full p-3 bg-gray-50 dark:bg-gray-900 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Email History ({emailHistory.length})
                </span>
                {showHistory ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
              {showHistory && (
                <div className="mt-2 space-y-2 max-h-64 overflow-y-auto">
                  {emailHistory.map((email) => (
                    <div
                      key={email.id}
                      className="p-3 bg-gray-50 dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700"
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-medium text-gray-600 dark:text-gray-400">
                          {email.userName || 'System'}
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-500">
                          {email.timestamp ? new Date(email.timestamp).toLocaleString() : 'Unknown date'}
                        </span>
                      </div>
                      <p className="text-sm text-gray-700 dark:text-gray-300">{email.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-6 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700"
          >
            Cancel
          </button>
          <button
            onClick={handleSend}
            disabled={sending || (selectedContacts.length === 0 && !customEmails.trim())}
            className="flex items-center gap-2 px-4 py-2 text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send className="w-4 h-4" />
            {sending ? 'Sending...' : 'Send Email'}
          </button>
        </div>
      </div>
    </div>
  )
}

