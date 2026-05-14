'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { 
  RefreshCw, 
  User, 
  Clock, 
  AlertCircle, 
  ChevronDown,
  ArrowUp,
  ArrowRight,
  X,
  CheckCircle,
  Loader2
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import type { Ticket } from '@/lib/tickets/domain/ticket.types'
import { getServiceName } from '@/lib/tickets/utils/service-helpers'

interface CaseConsoleHeaderProps {
  ticket: Ticket
  onStatusChange: (newStatus: string) => void
  onAssign: (userId: string | null) => void
  onEscalate: () => void
  onClose: () => void
  onRefresh: () => void
  refreshing: boolean
}

interface TeamMember {
  id: string
  first_name: string | null
  last_name: string | null
  email: string
}

export default function CaseConsoleHeader({
  ticket,
  onStatusChange,
  onAssign,
  onEscalate,
  onClose,
  onRefresh,
  refreshing
}: CaseConsoleHeaderProps) {
  const { user } = useAuth()
  const [showStatusMenu, setShowStatusMenu] = useState(false)
  const [showAssignMenu, setShowAssignMenu] = useState(false)
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])
  const [loadingTeamMembers, setLoadingTeamMembers] = useState(false)
  const assignMenuRef = useRef<HTMLDivElement>(null)
  const isEase = user?.isEaseTeam || false

  const fetchTeamMembers = useCallback(async () => {
    setLoadingTeamMembers(true)
    try {
      const response = await fetch('/api/users')
      if (response.ok) {
        const users = await response.json()
        // Filter to only EASE team members
        const easeTeam = users
          .filter((u: any) => u.is_ease_team === true)
          .map((u: any) => ({
            id: u.id,
            first_name: u.first_name,
            last_name: u.last_name,
            email: u.email,
          }))
        setTeamMembers(easeTeam)
      }
    } catch (error) {
      console.error('Error fetching team members:', error)
    } finally {
      setLoadingTeamMembers(false)
    }
  }, [])

  // Fetch EASE team members when menu opens
  useEffect(() => {
    if (showAssignMenu && teamMembers.length === 0 && !loadingTeamMembers) {
      fetchTeamMembers()
    }
  }, [showAssignMenu, teamMembers.length, loadingTeamMembers, fetchTeamMembers])

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (assignMenuRef.current && !assignMenuRef.current.contains(event.target as Node)) {
        setShowAssignMenu(false)
      }
      if (showStatusMenu) {
        setShowStatusMenu(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showAssignMenu, showStatusMenu])

  const getTeamMemberName = (member: TeamMember) => {
    if (member.first_name && member.last_name) {
      return `${member.first_name} ${member.last_name}`
    }
    return member.email || 'Unknown'
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'NEW':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
      case 'OPEN':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
      case 'PENDING_ASSIGNMENT':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200'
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
        return 'text-red-600 dark:text-red-400 font-semibold'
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
    PENDING_ASSIGNMENT: ['NEW', 'OPEN'], // Can only move to NEW/OPEN after assignment
    NEW: ['OPEN', 'PENDING_CLIENT'],
    OPEN: ['PENDING_CLIENT', 'PENDING_INTERNAL', 'ESCALATED', 'RESOLVED'],
    PENDING_CLIENT: ['OPEN', 'RESOLVED', 'CLOSED'],
    PENDING_INTERNAL: ['OPEN', 'ESCALATED', 'RESOLVED'],
    ESCALATED: ['OPEN', 'RESOLVED'],
    RESOLVED: ['REOPENED', 'CLOSED'],
    CLOSED: ['REOPENED'],
    REOPENED: ['OPEN', 'PENDING_CLIENT', 'PENDING_INTERNAL', 'RESOLVED']
  }

  const formatTicketId = (id: string) => {
    return `T-${id.substring(0, 8).toUpperCase()}`
  }

  const formatSLATime = (minutes: number | null | undefined) => {
    if (!minutes) return null
    if (minutes < 60) return `${minutes}m`
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`
  }

  const slaTimeRemaining = ticket.sla?.time_remaining_minutes
  const isSLABreached = ticket.sla?.is_breached || false

  const isUnassigned = !ticket.owner

  return (
    <div className="sticky top-0 z-50 bg-gradient-to-b from-white to-gray-50 dark:from-gray-800 dark:to-gray-900 border-b border-gray-200 dark:border-gray-700 shadow-sm">
      <div className="px-4 py-2.5">
        {/* Title and ID Row */}
        <div className="flex items-center justify-between mb-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h1 className="text-lg font-semibold text-gray-900 dark:text-white truncate">
                {ticket.subject}
              </h1>
              <span className="text-xs text-gray-500 dark:text-gray-400 font-mono bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded flex-shrink-0">
                {formatTicketId(ticket.id)}
              </span>
            </div>
            {ticket.description && (
              <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-1">
                {ticket.description}
              </p>
            )}
          </div>
          <div className="flex items-center gap-1 flex-shrink-0 ml-2">
            <button
              onClick={onRefresh}
              disabled={refreshing}
              aria-label="Refresh ticket"
              className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 text-gray-600 dark:text-gray-400 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Metadata Group - Status, Priority, Category, Assignment, SLA - All in one row */}
        <div className="flex items-center gap-2 flex-wrap pb-2 border-b border-gray-200 dark:border-gray-700">
          {/* Status with progression */}
          <div className="relative">
            <button
              onClick={() => isEase && setShowStatusMenu(!showStatusMenu)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  if (isEase) setShowStatusMenu(!showStatusMenu)
                }
              }}
              aria-label={`Ticket status: ${ticket.status}. ${isEase ? 'Click to change status' : ''}`}
              aria-expanded={showStatusMenu}
              className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(ticket.status)} ${
                isEase ? 'cursor-pointer hover:opacity-80 flex items-center gap-1 focus:outline-none focus:ring-2 focus:ring-blue-500' : 'cursor-default'
              }`}
            >
              {ticket.status.replace('_', ' ')}
              {isEase && <ChevronDown className="w-3 h-3" />}
            </button>
            {isEase && showStatusMenu && (
              <div className="absolute top-full left-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-10 min-w-[200px]">
                <div className="px-3 py-2 text-xs font-medium text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-gray-700">
                  Next Status Options:
                </div>
                {validNextStatuses[ticket.status as keyof typeof validNextStatuses]?.map((status) => (
                  <button
                    key={status}
                    onClick={() => {
                      onStatusChange(status)
                      setShowStatusMenu(false)
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 text-sm flex items-center gap-2"
                  >
                    <ArrowRight className="w-3 h-3 text-gray-400" />
                    {status.replace('_', ' ')}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Priority */}
          <span className={`px-2 py-1 text-xs font-medium rounded-full bg-gray-100 dark:bg-gray-700 ${getPriorityColor(ticket.priority)}`}>
            {ticket.priority}
          </span>

          {/* Category */}
          <span className="px-2 py-1 text-xs font-medium rounded-full bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300">
            {getServiceName(ticket.category)}
          </span>

          {/* Assigned To - with warning for unassigned */}
          <div className="relative" ref={assignMenuRef}>
            <button
              onClick={() => isEase && setShowAssignMenu(!showAssignMenu)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  if (isEase) setShowAssignMenu(!showAssignMenu)
                }
              }}
              aria-label={`Assigned to: ${ticket.owner ? `${ticket.owner.first_name} ${ticket.owner.last_name}` : 'Unassigned'}. ${isEase ? 'Click to reassign' : ''}`}
              aria-expanded={showAssignMenu}
              className={`flex items-center gap-1.5 px-2 py-1 text-xs rounded transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                isUnassigned
                  ? 'bg-orange-100 dark:bg-orange-900/20 text-orange-800 dark:text-orange-200 border border-orange-300 dark:border-orange-700'
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
              }`}
            >
              {isUnassigned && <AlertCircle className="w-3 h-3 text-orange-600 dark:text-orange-400" />}
              <User className="w-3 h-3" />
              {ticket.owner ? (
                <span className="truncate max-w-[100px]">{ticket.owner.first_name} {ticket.owner.last_name}</span>
              ) : (
                <span className="font-medium">Unassigned</span>
              )}
              {isEase && <ChevronDown className="w-3 h-3" />}
            </button>
            {isEase && showAssignMenu && (
              <div className="absolute top-full left-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-10 min-w-[250px] max-h-[300px] overflow-y-auto">
                {loadingTeamMembers ? (
                  <div className="flex items-center justify-center px-4 py-8">
                    <Loader2 className="w-5 h-5 animate-spin text-gray-400" />
                    <span className="ml-2 text-sm text-gray-600 dark:text-gray-400">Loading team members...</span>
                  </div>
                ) : (
                  <>
                    <button
                      onClick={() => {
                        onAssign(null)
                        setShowAssignMenu(false)
                      }}
                      className={`w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 text-sm ${
                        !ticket.owner ? 'bg-blue-50 dark:bg-blue-900/20 font-medium' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <X className="w-4 h-4 text-gray-400" />
                        <span>Unassign</span>
                      </div>
                    </button>
                    <div className="border-t border-gray-200 dark:border-gray-700" />
                    {teamMembers.length === 0 ? (
                      <div className="px-4 py-8 text-center text-sm text-gray-500 dark:text-gray-400">
                        No team members found
                      </div>
                    ) : (
                      teamMembers.map((member) => (
                        <button
                          key={member.id}
                          onClick={() => {
                            onAssign(member.id)
                            setShowAssignMenu(false)
                          }}
                          className={`w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 text-sm ${
                            ticket.owner?.id === member.id ? 'bg-blue-50 dark:bg-blue-900/20 font-medium' : ''
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <User className="w-4 h-4 text-gray-400" />
                            <div className="flex-1">
                              <div className="font-medium">{getTeamMemberName(member)}</div>
                              <div className="text-xs text-gray-500 dark:text-gray-400">{member.email}</div>
                            </div>
                            {ticket.owner?.id === member.id && (
                              <CheckCircle className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                            )}
                          </div>
                        </button>
                      ))
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          {/* SLA Countdown - Compact */}
          {ticket.sla ? (
            <div className={`flex items-center gap-1.5 px-2 py-1 rounded border ${
              isSLABreached 
                ? 'bg-red-100 dark:bg-red-900/30 border-red-300 dark:border-red-700 text-red-800 dark:text-red-200' 
                : slaTimeRemaining && slaTimeRemaining < 60
                ? 'bg-yellow-100 dark:bg-yellow-900/30 border-yellow-300 dark:border-yellow-700 text-yellow-800 dark:text-yellow-200'
                : 'bg-gray-100 dark:bg-gray-700 border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300'
            }`}>
              <Clock className={`w-3 h-3 ${isSLABreached ? 'text-red-600 dark:text-red-400' : ''}`} />
              <span className="text-xs font-medium">
                {isSLABreached 
                  ? 'BREACHED' 
                  : slaTimeRemaining 
                  ? `${formatSLATime(slaTimeRemaining)}`
                  : 'No SLA'}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400">
              <Clock className="w-3 h-3" />
              <span className="text-xs">No SLA</span>
            </div>
          )}

          {/* Primary Actions - Inline */}
          {isEase && (
            <>
              <div className="h-4 w-px bg-gray-300 dark:bg-gray-600" />
              <button
                onClick={() => onAssign(null)}
                aria-label="Assign ticket"
                className="px-2 py-1 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                Assign
              </button>
              <button
                onClick={onEscalate}
                disabled={ticket.status === 'ESCALATED'}
                aria-label="Escalate ticket"
                className="px-2 py-1 text-xs text-orange-700 dark:text-orange-300 hover:bg-orange-50 dark:hover:bg-orange-900/20 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1 focus:outline-none focus:ring-2 focus:ring-orange-500"
              >
                <ArrowUp className="w-3 h-3" />
                Escalate
              </button>
              <button
                onClick={onClose}
                disabled={ticket.status === 'CLOSED'}
                aria-label="Close ticket"
                className="px-2 py-1 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <CheckCircle className="w-3 h-3" />
                Close
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

