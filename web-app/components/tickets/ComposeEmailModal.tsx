'use client'

import { useState, useEffect } from 'react'
import { X, Send, Paperclip, Loader2, Search, Mail } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import dynamic from 'next/dynamic'

const RichTextEditor = dynamic(() => import('./RichTextEditor'), { ssr: false })

interface ComposeEmailModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess?: () => void
  clientId?: string
  clientName?: string
  recipientEmail?: string
  recipientName?: string
  relatedType?: 'license' | 'obligation' | 'service' | 'filing' | 'complaint' | 'exam' | 'general'
  relatedId?: string
  relatedName?: string
  defaultSubject?: string
  defaultBody?: string
}

function getCategory(relatedType?: string): string {
  switch (relatedType) {
    case 'license': return 'LICENSING'
    case 'obligation': return 'LICENSING'
    case 'filing': return 'FILINGS'
    case 'complaint': return 'COMPLAINTS'
    case 'exam': return 'EXAMS'
    default: return 'HELPDESK'
  }
}

function getInbox(relatedType?: string): string {
  switch (relatedType) {
    case 'license': return 'licensing'
    case 'obligation': return 'licensing'
    case 'filing': return 'filings'
    case 'complaint': return 'complaints'
    case 'exam': return 'exams'
    default: return 'support'
  }
}

function getTypeLabel(relatedType?: string): string {
  switch (relatedType) {
    case 'license': return 'License'
    case 'obligation': return 'Obligation'
    case 'service': return 'Service'
    case 'filing': return 'Filing'
    case 'complaint': return 'Complaint'
    case 'exam': return 'Exam'
    default: return 'Item'
  }
}

export default function ComposeEmailModal({
  isOpen,
  onClose,
  onSuccess,
  clientId: initialClientId,
  clientName: initialClientName,
  recipientEmail: initialRecipientEmail,
  recipientName: initialRecipientName,
  relatedType,
  relatedId,
  relatedName,
  defaultSubject = '',
  defaultBody = ''
}: ComposeEmailModalProps) {
  const { user, isLoading: authLoading } = useAuth()
  const isClientViewer = !authLoading && user?.role === 'client_viewer'
  const [subject, setSubject] = useState(defaultSubject)
  const [body, setBody] = useState(defaultBody)
  const [cc, setCc] = useState('')
  const [attachments, setAttachments] = useState<File[]>([])
  const [sending, setSending] = useState(false)
  const [recipientEmail, setRecipientEmail] = useState(initialRecipientEmail || '')
  const [recipientName, setRecipientName] = useState(initialRecipientName || '')
  const [loadingClient, setLoadingClient] = useState(false)
  const [clientContacts, setClientContacts] = useState<Array<{ id: string; name: string; email: string }>>([])

  // Client picker state (when no clientId is provided)
  const [clientId, setClientId] = useState(initialClientId || '')
  const [selectedClientName, setSelectedClientName] = useState(initialClientName || '')
  const [clients, setClients] = useState<Array<{ id: string; name: string }>>([])
  const [clientSearch, setClientSearch] = useState('')
  const [loadingClients, setLoadingClients] = useState(false)
  const [showClientDropdown, setShowClientDropdown] = useState(false)

  // Fetch clients list for picker
  useEffect(() => {
    if (isOpen && !initialClientId) {
      fetchClients()
    }
  }, [isOpen, initialClientId])

  useEffect(() => {
    if (isOpen && clientId) {
      fetchClientInfo()
    }
  }, [isOpen, clientId])

  const fetchClients = async () => {
    try {
      setLoadingClients(true)
      const response = await fetch('/api/clients')
      if (response.ok) {
        const data = await response.json()
        setClients(Array.isArray(data) ? data : data.items || [])
      }
    } catch (error) {
      console.error('Error fetching clients:', error)
    } finally {
      setLoadingClients(false)
    }
  }

  const filteredClients = clients.filter(c =>
    c.name?.toLowerCase().includes(clientSearch.toLowerCase())
  )

  useEffect(() => {
    if (isOpen) {
      setSubject(defaultSubject || buildDefaultSubject())
      setBody(defaultBody)
    }
  }, [isOpen, defaultSubject, defaultBody])

  // Reset all form state when modal closes
  useEffect(() => {
    if (!isOpen) {
      setSubject('')
      setBody('')
      setCc('')
      setAttachments([])
      setRecipientEmail(initialRecipientEmail || '')
      setRecipientName(initialRecipientName || '')
      setClientContacts([])
      setClientId(initialClientId || '')
      setSelectedClientName(initialClientName || '')
      setClientSearch('')
      setShowClientDropdown(false)
    }
  }, [isOpen, initialClientId, initialClientName, initialRecipientEmail, initialRecipientName])

  const fetchClientInfo = async () => {
    try {
      setLoadingClient(true)
      let defaultEmail = ''
      let defaultName = ''

      // Fetch client details
      const clientResponse = await fetch(`/api/clients/${clientId}`)
      if (clientResponse.ok) {
        const client = await clientResponse.json()

        if (!selectedClientName) {
          setSelectedClientName(client.name || '')
        }

        if (client.primary_contact_email || client.primaryContactEmail) {
          defaultEmail = client.primary_contact_email || client.primaryContactEmail
          defaultName = client.primary_contact || client.primaryContact || ''
        } else if (client.email) {
          defaultEmail = client.email
          defaultName = client.name || ''
        }
      }

      // Fetch client contacts
      const contactsResponse = await fetch(`/api/clients/${clientId}/contacts`)
      if (contactsResponse.ok) {
        const contacts = await contactsResponse.json()
        setClientContacts(contacts || [])

        if (!defaultEmail && contacts && contacts.length > 0) {
          defaultEmail = contacts[0].email
          defaultName = contacts[0].name
        }
      }

      if (defaultEmail) {
        setRecipientEmail(defaultEmail)
        if (defaultName) {
          setRecipientName(defaultName)
        }
      } else if (initialRecipientEmail) {
        setRecipientEmail(initialRecipientEmail)
        if (initialRecipientName) {
          setRecipientName(initialRecipientName)
        }
      }
    } catch (error) {
      console.error('Error fetching client info:', error)
      if (initialRecipientEmail) {
        setRecipientEmail(initialRecipientEmail)
        if (initialRecipientName) {
          setRecipientName(initialRecipientName)
        }
      }
    } finally {
      setLoadingClient(false)
    }
  }

  const buildDefaultSubject = () => {
    if (relatedName) {
      return `${getTypeLabel(relatedType)}: ${relatedName}`
    }
    return ''
  }

  const stripHtml = (html: string) => html.replace(/<[^>]*>/g, '').trim()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const bodyText = stripHtml(body)
    if (!subject.trim() || !bodyText || !recipientEmail.trim()) {
      const { toastWarning } = await import('@/components/ui/Toast')
      toastWarning('Please fill in all required fields')
      return
    }
    if (!clientId) {
      const { toastWarning } = await import('@/components/ui/Toast')
      toastWarning('Please select a client')
      return
    }

    try {
      setSending(true)

      // 1. Create ticket with related object
      const ticketResponse = await fetch('/api/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_id: clientId,
          subject: subject.trim(),
          description: bodyText,
          priority: 'NORMAL',
          category: getCategory(relatedType),
          related_type: relatedType || null,
          related_id: relatedId || null
        })
      })

      if (!ticketResponse.ok) {
        const error = await ticketResponse.json()
        throw new Error(error.error || 'Failed to create ticket')
      }

      const ticket = await ticketResponse.json()

      // 2. Create outbound message
      const messageResponse = await fetch(`/api/tickets/${ticket.id}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          body_text: bodyText,
          body_html: body,
          direction: 'OUTBOUND',
          is_client_visible: true
        })
      })

      if (!messageResponse.ok) {
        const error = await messageResponse.json()
        throw new Error(error.error || 'Failed to create message')
      }

      const message = await messageResponse.json()

      // 3. Upload attachments if any
      if (attachments.length > 0) {
        for (const file of attachments) {
          const formData = new FormData()
          formData.append('file', file)
          formData.append('messageId', message.id)

          await fetch(`/api/tickets/${ticket.id}/attachments`, {
            method: 'POST',
            body: formData
          })
        }
      }

      // 4. Send email via API with inbox routing
      const emailPayload: Record<string, unknown> = {
        messageId: message.id,
        recipientEmail: recipientEmail.trim(),
        recipientName: recipientName || undefined,
        from_inbox: getInbox(relatedType)
      }
      if (cc.trim()) {
        emailPayload.cc = cc.trim()
      }

      const emailResponse = await fetch(`/api/tickets/${ticket.id}/send-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(emailPayload)
      })

      if (!emailResponse.ok) {
        const error = await emailResponse.json()
        throw new Error(error.error || 'Failed to send email')
      }

      const { toastSuccess } = await import('@/components/ui/Toast')
      toastSuccess('Email sent successfully')
      onSuccess?.()
      onClose()
    } catch (error: any) {
      console.error('Error sending email:', error)
      const { toastError } = await import('@/components/ui/Toast')
      toastError(error.message || 'Failed to send email. Please try again.', {
        action: {
          label: 'Retry',
          onClick: () => handleSubmit(e as any)
        }
      })
    } finally {
      setSending(false)
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    setAttachments(prev => [...prev, ...files])
  }

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index))
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Mail className="w-5 h-5 text-blue-600" />
            <h2 className="text-xl font-semibold">Compose Email</h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            disabled={sending}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
          {loadingClient ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
              <span className="ml-2 text-gray-600">Loading client information...</span>
            </div>
          ) : (
            <>
              {/* Client picker (when opened without a pre-selected client) */}
              {!initialClientId && (
                <div className="relative">
                  <label className="block text-sm font-medium mb-1">Client *</label>
                  {clientId ? (
                    <div className="flex items-center gap-2">
                      <span className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-gray-50 dark:bg-gray-700 text-sm">
                        {selectedClientName || clients.find(c => c.id === clientId)?.name || 'Selected client'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setClientId('')
                          setSelectedClientName('')
                          setRecipientEmail('')
                          setRecipientName('')
                          setClientContacts([])
                        }}
                        className="text-gray-400 hover:text-gray-600 text-sm"
                        disabled={sending}
                      >
                        Change
                      </button>
                    </div>
                  ) : (
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        value={clientSearch}
                        onChange={(e) => {
                          setClientSearch(e.target.value)
                          setShowClientDropdown(true)
                        }}
                        onFocus={() => setShowClientDropdown(true)}
                        placeholder="Search clients..."
                        className="w-full pl-9 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700"
                        disabled={sending}
                      />
                      {showClientDropdown && filteredClients.length > 0 && (
                        <div className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-lg max-h-48 overflow-y-auto">
                          {filteredClients.slice(0, 20).map(client => (
                            <button
                              key={client.id}
                              type="button"
                              onClick={() => {
                                setClientId(client.id)
                                setSelectedClientName(client.name)
                                setClientSearch('')
                                setShowClientDropdown(false)
                              }}
                              className="w-full text-left px-3 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-600"
                            >
                              {client.name}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Show pre-selected client name */}
              {initialClientId && initialClientName && (
                <div>
                  <label className="block text-sm font-medium mb-1">Client</label>
                  <span className="block px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-gray-50 dark:bg-gray-700 text-sm">
                    {initialClientName}
                  </span>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium mb-1">To *</label>
                {clientContacts.length > 0 ? (
                  <select
                    value={recipientEmail}
                    onChange={(e) => {
                      const selected = clientContacts.find(c => c.email === e.target.value)
                      setRecipientEmail(e.target.value)
                      setRecipientName(selected?.name || '')
                    }}
                    required
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700"
                    disabled={sending}
                  >
                    {clientContacts.map(contact => (
                      <option key={contact.id} value={contact.email}>
                        {contact.name} ({contact.email})
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="email"
                    value={recipientEmail}
                    onChange={(e) => setRecipientEmail(e.target.value)}
                    required
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700"
                    placeholder="client@example.com"
                    disabled={sending}
                  />
                )}
                {recipientName && (
                  <p className="text-sm text-gray-500 mt-1">{recipientName}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">CC</label>
                <input
                  type="email"
                  value={cc}
                  onChange={(e) => setCc(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700"
                  placeholder="cc@example.com"
                  disabled={sending}
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Subject *</label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  required
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700"
                  placeholder="Email subject"
                  disabled={sending}
                />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Message *</label>
                <RichTextEditor
                  content={body}
                  onChange={setBody}
                  placeholder="Your message..."
                  editable={!sending}
                />
              </div>

              {!isClientViewer && (
                <div>
                  <label className="block text-sm font-medium mb-1">Attachments</label>
                  <input
                    type="file"
                    multiple
                    onChange={handleFileSelect}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700"
                    disabled={sending || isClientViewer}
                  />
                  {attachments.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {attachments.map((file, i) => (
                        <div key={i} className="text-sm text-gray-600 dark:text-gray-400 flex items-center justify-between bg-gray-50 dark:bg-gray-700/50 p-2 rounded">
                          <span className="flex items-center gap-2">
                            <Paperclip className="w-4 h-4" />
                            {file.name} ({(file.size / 1024).toFixed(1)} KB)
                          </span>
                          <button
                            type="button"
                            onClick={() => removeAttachment(i)}
                            className="text-red-500 hover:text-red-700 text-xs"
                            disabled={sending}
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {relatedType && relatedName && (
                <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-md text-sm">
                  <strong>Linked to:</strong> {relatedName} ({getTypeLabel(relatedType)})
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-700"
                  disabled={sending}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={sending || !subject.trim() || !stripHtml(body) || !recipientEmail.trim()}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {sending ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Sending...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      Send Email
                    </>
                  )}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  )
}
