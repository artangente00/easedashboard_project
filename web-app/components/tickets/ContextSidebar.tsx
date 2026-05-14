'use client'

import { useState, useEffect, useRef } from 'react'
import { ChevronLeft, ChevronRight, User, Mail, Phone, Building, Link as LinkIcon, Clock, AlertCircle, Plus, X, FileText, Paperclip, Upload, Trash2 } from 'lucide-react'
import type { Ticket, TicketRelatedRecord, TicketAttachment } from '@/lib/tickets/domain/ticket.types'
import type { ActivityFeedItem } from '@/lib/tickets/domain/activity-feed.types'
import { formatRelativeTime, formatFileSize, formatActivityDate } from '@/lib/utils'
import { toastSuccess, toastError } from '@/components/ui/Toast'
import LinkRecordModal from './LinkRecordModal'

interface ContextSidebarProps {
  ticket: Ticket
  onLinkRecord?: (type: string, id: string) => void
  onUnlinkRecord?: (recordId: string) => void
}

export default function ContextSidebar({ ticket, onLinkRecord, onUnlinkRecord }: ContextSidebarProps) {
  const [collapsed, setCollapsed] = useState(false)
  const [relatedRecords, setRelatedRecords] = useState<TicketRelatedRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [clientContacts, setClientContacts] = useState<any[]>([])
  const [loadingContacts, setLoadingContacts] = useState(false)
  const [showLinkModal, setShowLinkModal] = useState(false)
  const [attachments, setAttachments] = useState<TicketAttachment[]>([])
  const [loadingAttachments, setLoadingAttachments] = useState(false)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [activityHistory, setActivityHistory] = useState<ActivityFeedItem[]>([])
  const [loadingActivityHistory, setLoadingActivityHistory] = useState(false)

  const fetchRelatedRecords = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/tickets/${ticket.id}/related`)
      if (response.ok) {
        const data = await response.json()
        setRelatedRecords(data || [])
      } else {
        const errorData = await response.json().catch(() => ({ error: `HTTP ${response.status}` }))
        console.warn('Failed to fetch related records:', errorData.error || response.status)
        setRelatedRecords([])
      }
    } catch (error: any) {
      console.error('Error fetching related records:', error)
      setRelatedRecords([])
    } finally {
      setLoading(false)
    }
  }

  const fetchClientContacts = async () => {
    if (!ticket.client_id) return
    setLoadingContacts(true)
    try {
      try {
        const response = await fetch(`/api/clients/${ticket.client_id}/contacts`)
        if (response.ok) {
          const data = await response.json()
          setClientContacts(data.contacts || [])
        } else {
          if (ticket.contact) {
            setClientContacts([ticket.contact])
          }
        }
      } catch {
        if (ticket.contact) {
          setClientContacts([ticket.contact])
        }
      }
    } catch (error) {
      console.error('Error fetching client contacts:', error)
      if (ticket.contact) {
        setClientContacts([ticket.contact])
      }
    } finally {
      setLoadingContacts(false)
    }
  }

  const fetchAttachments = async () => {
    setLoadingAttachments(true)
    try {
      const response = await fetch(`/api/tickets/${ticket.id}/attachments`)
      if (response.ok) {
        const data = await response.json()
        setAttachments(data || [])
      } else {
        console.warn('Failed to fetch attachments')
        setAttachments([])
      }
    } catch (error) {
      console.error('Error fetching attachments:', error)
      setAttachments([])
    } finally {
      setLoadingAttachments(false)
    }
  }

  const handleUploadClick = () => fileInputRef.current?.click()

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''  // allow selecting the same file again
    setUploading(true)
    try {
      const form = new FormData()
      form.append('file', file)
      const response = await fetch(`/api/tickets/${ticket.id}/attachments`, {
        method: 'POST',
        body: form,
      })
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || `Upload failed (${response.status})`)
      }
      toastSuccess(`${file.name} uploaded`)
      await fetchAttachments()
    } catch (err: any) {
      toastError(err.message || 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async (attachmentId: string) => {
    if (!confirm('Remove this attachment?')) return
    try {
      const response = await fetch(`/api/tickets/${ticket.id}/attachments/${attachmentId}`, {
        method: 'DELETE',
      })
      if (!response.ok && response.status !== 204) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || `Delete failed (${response.status})`)
      }
      toastSuccess('Attachment removed')
      setAttachments(prev => prev.filter(a => a.id !== attachmentId))
    } catch (err: any) {
      toastError(err.message || 'Delete failed')
    }
  }

  const fetchActivityHistory = async () => {
    setLoadingActivityHistory(true)
    try {
      const response = await fetch(`/api/tickets/${ticket.id}/activity`)
      if (response.ok) {
        const data = await response.json()
        // Limit to most recent 10 for sidebar
        setActivityHistory((data || []).slice(0, 10))
      } else {
        console.warn('Failed to fetch activity history')
        setActivityHistory([])
      }
    } catch (error) {
      console.error('Error fetching activity history:', error)
      setActivityHistory([])
    } finally {
      setLoadingActivityHistory(false)
    }
  }

  useEffect(() => {
    fetchRelatedRecords()
    fetchClientContacts()
    fetchAttachments()
    // activity history removed — was duplicative of the center feed
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ticket.id, ticket.client_id])

  const formatSLATime = (minutes: number | null | undefined) => {
    if (!minutes) return null
    if (minutes < 60) return `${minutes}m`
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`
  }

  const getFileIcon = (mimeType?: string | null) => {
    if (!mimeType) return <FileText className="w-4 h-4 text-gray-500" />
    if (mimeType.startsWith('image/')) return <FileText className="w-4 h-4 text-blue-500" />
    if (mimeType.includes('pdf')) return <FileText className="w-4 h-4 text-red-500" />
    return <FileText className="w-4 h-4 text-gray-500" />
  }

  if (collapsed) {
    return (
      <div className="w-10 border-l border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 flex flex-col items-center py-4">
        <button
          onClick={() => setCollapsed(false)}
          className="p-2 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-lg transition-colors"
          title="Expand sidebar"
        >
          <ChevronLeft className="w-5 h-5 text-gray-600 dark:text-gray-400" />
        </button>
      </div>
    )
  }

  return (
    <div className="w-80 border-l border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white">RELATED</h3>
        <button
          onClick={() => setCollapsed(true)}
          className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded transition-colors"
          title="Collapse sidebar"
        >
          <ChevronRight className="w-4 h-4 text-gray-600 dark:text-gray-400" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        <>
            {/* Attachments Section */}
            <div className="border-b border-gray-200 dark:border-gray-700">
              <div className="px-4 py-3 bg-gray-50 dark:bg-gray-900 flex items-center justify-between">
                <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                  Attachments ({attachments.length})
                </h3>
                <button
                  onClick={handleUploadClick}
                  disabled={uploading}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {uploading ? 'Uploading…' : 'Upload'}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  onChange={handleFileSelected}
                />
              </div>
              <div className="px-4 pb-4 space-y-2">
                {loadingAttachments ? (
                  <p className="text-xs text-gray-500 dark:text-gray-400">Loading attachments...</p>
                ) : attachments.length === 0 ? (
                  <p className="text-xs text-gray-500 dark:text-gray-400">No attachments — click Upload to add one</p>
                ) : (
                  <>
                    {attachments.map((attachment) => (
                      <div key={attachment.id} className="flex items-center justify-between py-2 group">
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          {getFileIcon(attachment.mime_type)}
                          <div className="flex-1 min-w-0">
                            <p className="text-sm text-gray-900 dark:text-white truncate">{attachment.filename}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                              {formatFileSize(attachment.size_bytes)} • {formatActivityDate(attachment.created_at)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 ml-2">
                          {attachment.signed_url && (
                            <a
                              href={attachment.signed_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                            >
                              Download
                            </a>
                          )}
                          <button
                            onClick={() => handleDelete(attachment.id)}
                            className="text-gray-400 hover:text-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                            title="Remove attachment"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </>
                )}
              </div>
            </div>

            {/* Activity History section removed — duplicated the center feed. */}

            {/* Client/Account Info - Static */}
            {ticket.client && (
              <div className="border-b border-gray-200 dark:border-gray-700">
                <div className="px-4 py-3 bg-gray-50 dark:bg-gray-900">
                  <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                    Client
                  </h3>
                </div>
                <div className="px-4 pb-4 space-y-2">
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{ticket.client.name}</p>
                  </div>
                  {ticket.client.email && (
                    <div className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-400">
                      <Mail className="w-3 h-3" />
                      <span>{ticket.client.email}</span>
                    </div>
                  )}
                  <a
                    href={`/clients/${ticket.client_id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs text-blue-600 dark:text-blue-400 hover:underline mt-2 inline-block"
                  >
                    View Client →
                  </a>
                </div>
              </div>
            )}

            {/* Primary Contact(s) - Static */}
            <div className="border-b border-gray-200 dark:border-gray-700">
              <div className="px-4 py-3 bg-gray-50 dark:bg-gray-900">
                <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                  Primary Contact{clientContacts.length !== 1 ? 's' : ''}
                  {clientContacts.length > 0 && (
                    <span className="ml-1 text-gray-400">({clientContacts.length})</span>
                  )}
                </h3>
              </div>
              <div className="px-4 pb-4 space-y-2">
                {loadingContacts ? (
                  <p className="text-xs text-gray-500 dark:text-gray-400">Loading contacts...</p>
                ) : clientContacts.length === 0 ? (
                  <p className="text-xs text-gray-500 dark:text-gray-400">No contacts found</p>
                ) : (
                  <>
                    {clientContacts.map((contact) => (
                      <div key={contact.id} className="p-2 bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700">
                        <p className="text-xs font-medium text-gray-900 dark:text-white">{contact.name}</p>
                        {contact.email && (
                          <p className="text-xs text-gray-600 dark:text-gray-400">{contact.email}</p>
                        )}
                        {contact.phone && (
                          <p className="text-xs text-gray-600 dark:text-gray-400 flex items-center gap-1">
                            <Phone className="w-3 h-3" />
                            {contact.phone}
                          </p>
                        )}
                      </div>
                    ))}
                    <a
                      href={`/clients/${ticket.client_id}?tab=contacts`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-blue-600 dark:text-blue-400 hover:underline mt-2 inline-block"
                    >
                      Manage Contacts →
                    </a>
                  </>
                )}
              </div>
            </div>

            {/* SLA Details - Static */}
            {ticket.sla && (
              <div className="border-b border-gray-200 dark:border-gray-700">
                <div className="px-4 py-3 bg-gray-50 dark:bg-gray-900">
                  <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                    SLA
                  </h3>
                </div>
                <div className="px-4 pb-4 space-y-3">
                  {ticket.sla.is_breached && (
                    <div className="flex items-center gap-2 p-2 bg-red-100 dark:bg-red-900/20 rounded border border-red-200 dark:border-red-800">
                      <AlertCircle className="w-4 h-4 text-red-600 dark:text-red-400" />
                      <span className="text-xs font-medium text-red-800 dark:text-red-200">SLA Breached</span>
                    </div>
                  )}
                  {ticket.sla.first_response_target && (
                    <div>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">First Response Target</p>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        {formatSLATime(ticket.sla.first_response_target)}
                      </p>
                      {ticket.sla.first_response_at && (
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                          Responded: {ticket.sla.first_response_at ? formatRelativeTime(
                            typeof ticket.sla.first_response_at === 'string' 
                              ? ticket.sla.first_response_at 
                              : String(ticket.sla.first_response_at)
                          ) : 'N/A'}
                        </p>
                      )}
                    </div>
                  )}
                  {ticket.sla.resolution_target && (
                    <div>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Resolution Target</p>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        {formatSLATime(ticket.sla.resolution_target)}
                      </p>
                      {ticket.sla.resolution_at && (
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                          Resolved: {ticket.sla.resolution_at ? formatRelativeTime(
                            typeof ticket.sla.resolution_at === 'string' 
                              ? ticket.sla.resolution_at 
                              : String(ticket.sla.resolution_at)
                          ) : 'N/A'}
                        </p>
                      )}
                    </div>
                  )}
                  {ticket.sla.time_remaining_minutes !== null && ticket.sla.time_remaining_minutes !== undefined && (
                    <div>
                      <p className="text-xs text-gray-600 dark:text-gray-400 mb-1">Time Remaining</p>
                      <p className={`text-sm font-medium ${
                        ticket.sla.time_remaining_minutes < 60 
                          ? 'text-red-600 dark:text-red-400' 
                          : 'text-gray-900 dark:text-white'
                      }`}>
                        {formatSLATime(ticket.sla.time_remaining_minutes)}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Related Records - Static */}
            <div className="border-b border-gray-200 dark:border-gray-700">
              <div className="px-4 py-3 bg-gray-50 dark:bg-gray-900">
                <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                  Related Records
                  {relatedRecords.length > 0 && (
                    <span className="ml-1 text-gray-400">({relatedRecords.length})</span>
                  )}
                </h3>
              </div>
              <div className="px-4 pb-4 space-y-3">
                {loading ? (
                  <p className="text-xs text-gray-500 dark:text-gray-400">Loading...</p>
                ) : relatedRecords.length === 0 ? (
                  <p className="text-xs text-gray-500 dark:text-gray-400">No related records</p>
                ) : (
                  (() => {
                    // Group by type
                    const grouped = relatedRecords.reduce((acc, record) => {
                      const type = record.related_type
                      if (!acc[type]) acc[type] = []
                      acc[type].push(record)
                      return acc
                    }, {} as Record<string, typeof relatedRecords>)

                    return Object.entries(grouped).map(([type, records]) => (
                      <div key={type} className="space-y-2">
                        <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wide">
                          {type.replace('_', ' ')} ({records.length})
                        </p>
                        {records.map(record => (
                          <div key={record.id} className="flex items-center justify-between p-2 bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700">
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-medium text-gray-900 dark:text-white truncate">
                                {record.related_name || `${type} ${record.related_id.substring(0, 8)}`}
                              </p>
                              <a
                                href={`/clients/${ticket.client_id}?tab=${type}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                                onClick={(e) => e.stopPropagation()}
                              >
                                View →
                              </a>
                            </div>
                            {onUnlinkRecord && (
                              <button
                                onClick={() => onUnlinkRecord(record.id)}
                                className="p-1 hover:bg-red-100 dark:hover:bg-red-900/20 rounded transition-colors ml-2"
                                title="Unlink"
                              >
                                <X className="w-3 h-3 text-red-600 dark:text-red-400" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    ))
                  })()
                )}
                {onLinkRecord && (
                  <>
                    <button
                      onClick={() => setShowLinkModal(true)}
                      className="w-full mt-2 px-3 py-2 text-xs text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded border border-blue-200 dark:border-blue-800 flex items-center justify-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      Link Record
                    </button>
                    <LinkRecordModal
                      isOpen={showLinkModal}
                      onClose={() => setShowLinkModal(false)}
                      onLink={(type, id, name) => {
                        if (onLinkRecord) {
                          onLinkRecord(type, id)
                        }
                        fetchRelatedRecords()
                      }}
                    />
                  </>
                )}
              </div>
            </div>
        </>
      </div>
    </div>
  )
}
