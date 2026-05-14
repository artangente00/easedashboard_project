'use client'

import { useState } from 'react'
import { RefreshCw, MoreVertical, User, Calendar, Tag, AlertCircle } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import type { Ticket } from '@/lib/tickets/domain/ticket.types'
import { getServiceName } from '@/lib/tickets/utils/service-helpers'

interface TicketHeaderProps {
  ticket: Ticket
  onStatusChange: (newStatus: string) => void
  onRefresh: () => void
  refreshing: boolean
}

export default function TicketHeader({
  ticket,
  onStatusChange,
  onRefresh,
  refreshing
}: TicketHeaderProps) {
  const { user } = useAuth()
  const [showStatusMenu, setShowStatusMenu] = useState(false)
  const isEase = user?.isEaseTeam || false

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'NEW':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
      case 'OPEN':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
      case 'PENDING_CLIENT':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
      case 'PENDING_INTERNAL':
        return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200'
      case 'ESCALATED':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
      case 'RESOLVED':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
      case 'CLOSED':
        return 'bg-gray-200 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'URGENT':
        return 'text-red-600 dark:text-red-400'
      case 'HIGH':
        return 'text-orange-600 dark:text-orange-400'
      case 'NORMAL':
        return 'text-blue-600 dark:text-blue-400'
      case 'LOW':
        return 'text-gray-600 dark:text-gray-400'
      default:
        return 'text-gray-600 dark:text-gray-400'
    }
  }

  const validNextStatuses = {
    NEW: ['OPEN', 'PENDING_CLIENT'],
    OPEN: ['PENDING_CLIENT', 'PENDING_INTERNAL', 'ESCALATED', 'RESOLVED'],
    PENDING_CLIENT: ['OPEN', 'RESOLVED', 'CLOSED'],
    PENDING_INTERNAL: ['OPEN', 'ESCALATED', 'RESOLVED'],
    ESCALATED: ['OPEN', 'RESOLVED'],
    RESOLVED: ['REOPENED', 'CLOSED'],
    CLOSED: ['REOPENED'],
    REOPENED: ['OPEN', 'PENDING_CLIENT', 'PENDING_INTERNAL', 'RESOLVED']
  }

  function formatRelativeTime(dateString: string | null): string {
    if (!dateString) return 'Never'
    const date = new Date(dateString)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMs / 3600000)
    const diffDays = Math.floor(diffMs / 86400000)

    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    if (diffDays < 7) return `${diffDays}d ago`
    return date.toLocaleDateString()
  }

  return (
    <div className="space-y-4">
      {/* Title and Actions */}
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">
            {ticket.subject}
          </h1>
          {ticket.description && (
            <p className="text-gray-600 dark:text-gray-400">{ticket.description}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onRefresh}
            disabled={refreshing}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            title="Refresh"
          >
            <RefreshCw className={`w-5 h-5 text-gray-600 dark:text-gray-400 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Status, Priority, Category Badges */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <button
            onClick={() => isEase && setShowStatusMenu(!showStatusMenu)}
            className={`px-3 py-1 text-sm font-medium rounded-full ${getStatusColor(ticket.status)} ${
              isEase ? 'cursor-pointer hover:opacity-80' : 'cursor-default'
            }`}
          >
            {ticket.status.replace('_', ' ')}
          </button>
          {isEase && showStatusMenu && (
            <div className="absolute top-full left-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-10 min-w-[200px]">
              {validNextStatuses[ticket.status as keyof typeof validNextStatuses]?.map((status) => (
                <button
                  key={status}
                  onClick={() => {
                    onStatusChange(status)
                    setShowStatusMenu(false)
                  }}
                  className="w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 text-sm"
                >
                  {status.replace('_', ' ')}
                </button>
              ))}
            </div>
          )}
        </div>
        <span className={`px-3 py-1 text-sm font-medium rounded-full bg-gray-100 dark:bg-gray-700 ${getPriorityColor(ticket.priority)}`}>
          {ticket.priority}
        </span>
        <span className="px-3 py-1 text-sm font-medium rounded-full bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300">
          {getServiceName(ticket.category)}
        </span>
        {ticket.sla?.is_breached && (
          <span className="px-3 py-1 text-sm font-medium rounded-full bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 flex items-center gap-1">
            <AlertCircle className="w-4 h-4" />
            SLA Breached
          </span>
        )}
      </div>

      {/* Metadata */}
      <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 dark:text-gray-400">
        {ticket.owner && (
          <div className="flex items-center gap-2">
            <User className="w-4 h-4" />
            <span>
              {ticket.owner.first_name} {ticket.owner.last_name}
            </span>
          </div>
        )}
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4" />
          <span>Created {formatRelativeTime(ticket.created_at)}</span>
        </div>
        {ticket.last_activity_at && (
          <div className="flex items-center gap-2">
            <Tag className="w-4 h-4" />
            <span>Last activity {formatRelativeTime(ticket.last_activity_at)}</span>
          </div>
        )}
      </div>
    </div>
  )
}

