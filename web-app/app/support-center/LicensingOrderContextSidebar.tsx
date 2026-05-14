'use client'

import { useState, useEffect } from 'react'
import { ChevronLeft, ChevronRight, FileText, Paperclip, AlertCircle } from 'lucide-react'
import { formatFileSize, formatActivityDate } from '@/lib/utils'
import type { Ticket } from '@/lib/tickets/domain/ticket.types'
import Link from 'next/link'

interface CompanyLicenseOrder {
  id: string
  clientId: string
  documents?: Array<{
    id: string
    fileName: string
    fileType: string
    url: string
    uploadedAt: string | null
    uploadedByName: string | null
  }>
}

interface LicensingOrderContextSidebarProps {
  order: CompanyLicenseOrder
}

export default function LicensingOrderContextSidebar({ order }: LicensingOrderContextSidebarProps) {
  const [collapsed, setCollapsed] = useState(false)
  const [linkedTickets, setLinkedTickets] = useState<Ticket[]>([])
  const [loadingTickets, setLoadingTickets] = useState(false)
  const [attachments, setAttachments] = useState(order.documents || [])

  useEffect(() => {
    fetchLinkedTickets()
  }, [order.id])

  const fetchLinkedTickets = async () => {
    setLoadingTickets(true)
    try {
      const response = await fetch(
        `/api/tickets?relatedType=AUTO_COMPANY_LICENSE_ORDER&relatedId=${order.id}`
      )
      if (response.ok) {
        const data = await response.json()
        setLinkedTickets(data || [])
      }
    } catch (error) {
      console.error('Error fetching linked tickets:', error)
    } finally {
      setLoadingTickets(false)
    }
  }

  const getFileIcon = (fileType?: string | null) => {
    if (!fileType) return <FileText className="w-4 h-4 text-gray-500" />
    if (fileType.includes('pdf')) return <FileText className="w-4 h-4 text-red-500" />
    if (fileType.startsWith('image/')) return <FileText className="w-4 h-4 text-blue-500" />
    return <FileText className="w-4 h-4 text-gray-500" />
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'NEW':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
      case 'OPEN':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
      case 'CLOSED':
      case 'RESOLVED':
        return 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
      case 'ESCALATED':
        return 'bg-red-100 dark:bg-red-900/20 text-red-800 dark:text-red-200'
      default:
        return 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
    }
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

  const openTickets = linkedTickets.filter(t => 
    ['NEW', 'OPEN', 'PENDING_CLIENT', 'PENDING_INTERNAL', 'ESCALATED', 'REOPENED'].includes(t.status)
  )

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
        {/* Attachments Section */}
        <div className="border-b border-gray-200 dark:border-gray-700">
          <div className="px-4 py-3 bg-gray-50 dark:bg-gray-900">
            <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
              Attachments ({attachments.length})
            </h3>
          </div>
          <div className="px-4 pb-4 space-y-2">
            {attachments.length === 0 ? (
              <p className="text-xs text-gray-500 dark:text-gray-400">No attachments</p>
            ) : (
              <>
                {attachments.slice(0, 5).map((attachment) => (
                  <div key={attachment.id} className="flex items-center justify-between py-2">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      {getFileIcon(attachment.fileType)}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-gray-900 dark:text-white truncate">
                          {attachment.fileName}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {attachment.uploadedAt && formatActivityDate(attachment.uploadedAt)}
                          {attachment.uploadedByName && ` • ${attachment.uploadedByName}`}
                        </p>
                      </div>
                    </div>
                    {attachment.url && (
                      <a
                        href={attachment.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-blue-600 dark:text-blue-400 hover:underline ml-2"
                      >
                        Download
                      </a>
                    )}
                  </div>
                ))}
                {attachments.length > 5 && (
                  <p className="text-xs text-blue-600 dark:text-blue-400 hover:underline">
                    View All ({attachments.length})
                  </p>
                )}
              </>
            )}
          </div>
        </div>

        {/* Linked Tickets Section */}
        <div className="border-b border-gray-200 dark:border-gray-700">
          <div className="px-4 py-3 bg-gray-50 dark:bg-gray-900">
            <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
              Linked Tickets ({linkedTickets.length})
              {openTickets.length > 0 && (
                <span className="ml-2 px-2 py-0.5 text-xs font-medium rounded-full bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200">
                  {openTickets.length} Open
                </span>
              )}
            </h3>
          </div>
          <div className="px-4 pb-4 space-y-2">
            {loadingTickets ? (
              <p className="text-xs text-gray-500 dark:text-gray-400">Loading tickets...</p>
            ) : linkedTickets.length === 0 ? (
              <p className="text-xs text-gray-500 dark:text-gray-400">No linked tickets</p>
            ) : (
              <>
                {linkedTickets.slice(0, 5).map((ticket) => (
                  <Link
                    key={ticket.id}
                    href={`/support-center?ticketId=${ticket.id}`}
                    className="block p-2 bg-white dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <FileText className="w-3 h-3 text-gray-400" />
                      <span className="text-xs font-mono text-gray-600 dark:text-gray-400">
                        {ticket.id.substring(0, 8).toUpperCase()}
                      </span>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${getStatusColor(ticket.status)}`}>
                        {ticket.status.replace('_', ' ')}
                      </span>
                      {ticket.sla?.is_breached && (
                        <AlertCircle className="w-3 h-3 text-red-500" />
                      )}
                    </div>
                    <p className="text-xs text-gray-900 dark:text-white truncate">{ticket.subject}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      {formatActivityDate(ticket.last_activity_at || ticket.created_at)}
                    </p>
                  </Link>
                ))}
                {linkedTickets.length > 5 && (
                  <p className="text-xs text-blue-600 dark:text-blue-400 hover:underline">
                    View All ({linkedTickets.length})
                  </p>
                )}
              </>
            )}
          </div>
        </div>

        {/* Activity History Section */}
        <div className="border-b border-gray-200 dark:border-gray-700">
          <div className="px-4 py-3 bg-gray-50 dark:bg-gray-900">
            <h3 className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
              Activity History
            </h3>
          </div>
          <div className="px-4 pb-4 space-y-2">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              See activity feed in main panel
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}




