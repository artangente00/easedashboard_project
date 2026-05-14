'use client'

import { useState, useEffect, useRef } from 'react'
import { RefreshCw, User, ChevronDown, AlertCircle, CheckCircle, X, Loader2 } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'

interface LicensingOrderConsoleHeaderProps {
  order: {
    id: string
    title: string
    overallStatus: string
    easeOwner?: string | null
    easeOwnerId?: string | null
    dueDate?: string | null
    completionPercent: number
  }
  onStatusChange: (newStatus: string) => void
  onAssign: (userId: string | null) => void
  onRefresh: () => void
  refreshing: boolean
}

interface TeamMember {
  id: string
  first_name: string | null
  last_name: string | null
  email: string
}

export default function LicensingOrderConsoleHeader({
  order,
  onStatusChange,
  onAssign,
  onRefresh,
  refreshing
}: LicensingOrderConsoleHeaderProps) {
  const { user } = useAuth()
  const [showStatusMenu, setShowStatusMenu] = useState(false)
  const [showAssignMenu, setShowAssignMenu] = useState(false)
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])
  const [loadingTeamMembers, setLoadingTeamMembers] = useState(false)
  const assignMenuRef = useRef<HTMLDivElement>(null)
  const isEase = user?.isEaseTeam || false

  const fetchTeamMembers = async () => {
    setLoadingTeamMembers(true)
    try {
      const response = await fetch('/api/users')
      if (response.ok) {
        const users = await response.json()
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
  }

  useEffect(() => {
    if (showAssignMenu && teamMembers.length === 0 && !loadingTeamMembers) {
      fetchTeamMembers()
    }
  }, [showAssignMenu, teamMembers.length, loadingTeamMembers])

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

  const formatOrderId = (id: string) => {
    return id.substring(0, 8).toUpperCase()
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Not Started':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200'
      case 'In Progress':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
      case 'Deficiency':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200'
      case 'Submitted':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200'
      case 'Approved':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200'
      case 'Closed':
        return 'bg-gray-200 text-gray-600 dark:bg-gray-800 dark:text-gray-400'
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200'
    }
  }

  const validNextStatuses: Record<string, string[]> = {
    'Not Started': ['In Progress', 'Closed'],
    'In Progress': ['Deficiency', 'Submitted', 'Closed'],
    'Deficiency': ['In Progress', 'Submitted', 'Closed'],
    'Submitted': ['Approved', 'Deficiency', 'Closed'],
    'Approved': ['Closed'],
    'Closed': []
  }

  const isUnassigned = !order.easeOwner

  const getTeamMemberName = (member: TeamMember) => {
    if (member.first_name && member.last_name) {
      return `${member.first_name} ${member.last_name}`
    }
    return member.email
  }

  return (
    <div className="sticky top-0 z-50 bg-gradient-to-b from-white to-gray-50 dark:from-gray-800 dark:to-gray-900 border-b border-gray-200 dark:border-gray-700 shadow-sm">
      <div className="px-4 py-2.5">
        {/* Title and ID Row */}
        <div className="flex items-center justify-between mb-2">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h1 className="text-lg font-semibold text-gray-900 dark:text-white truncate">
                {order.title}
              </h1>
              <span className="text-xs text-gray-500 dark:text-gray-400 font-mono bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded flex-shrink-0">
                L-{formatOrderId(order.id)}
              </span>
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-400">
              {order.completionPercent}% Complete
            </p>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0 ml-2">
            <button
              onClick={onRefresh}
              disabled={refreshing}
              aria-label="Refresh order"
              className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 text-gray-600 dark:text-gray-400 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Metadata Group - Status, Priority, Category, Assignment */}
        <div className="flex items-center gap-2 flex-wrap pb-2 border-b border-gray-200 dark:border-gray-700">
          {/* Status */}
          <div className="relative">
            <button
              onClick={() => isEase && setShowStatusMenu(!showStatusMenu)}
              className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(order.overallStatus)} ${
                isEase ? 'cursor-pointer hover:opacity-80 flex items-center gap-1 focus:outline-none focus:ring-2 focus:ring-blue-500' : 'cursor-default'
              }`}
            >
              {order.overallStatus}
              {isEase && <ChevronDown className="w-3 h-3" />}
            </button>
            {isEase && showStatusMenu && (
              <div className="absolute top-full left-0 mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-10 min-w-[200px]">
                {validNextStatuses[order.overallStatus]?.map((status) => (
                  <button
                    key={status}
                    onClick={() => {
                      onStatusChange(status)
                      setShowStatusMenu(false)
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 text-sm"
                  >
                    {status}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Priority - static for now */}
          <span className="px-2 py-1 text-xs font-medium rounded-full bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300">
            NORMAL
          </span>

          {/* Category */}
          <span className="px-2 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
            Company Licensing Orders
          </span>

          {/* Assigned To */}
          <div className="relative" ref={assignMenuRef}>
            <button
              onClick={() => isEase && setShowAssignMenu(!showAssignMenu)}
              className={`flex items-center gap-1.5 px-2 py-1 text-xs rounded transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                isUnassigned
                  ? 'bg-orange-100 dark:bg-orange-900/20 text-orange-800 dark:text-orange-200 border border-orange-300 dark:border-orange-700'
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
              }`}
            >
              {isUnassigned && <AlertCircle className="w-3 h-3 text-orange-600 dark:text-orange-400" />}
              <User className="w-3 h-3" />
              {order.easeOwner ? (
                <span className="truncate max-w-[100px]">{order.easeOwner}</span>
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
                        !order.easeOwnerId ? 'bg-blue-50 dark:bg-blue-900/20 font-medium' : ''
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
                            order.easeOwnerId === member.id ? 'bg-blue-50 dark:bg-blue-900/20 font-medium' : ''
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <User className="w-4 h-4 text-gray-400" />
                            <div className="flex-1">
                              <div className="font-medium">{getTeamMemberName(member)}</div>
                              <div className="text-xs text-gray-500 dark:text-gray-400">{member.email}</div>
                            </div>
                            {order.easeOwnerId === member.id && (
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

          {/* Actions */}
          {isEase && (
            <>
              <div className="h-4 w-px bg-gray-300 dark:bg-gray-600" />
              <button
                onClick={() => onAssign(null)}
                aria-label="Assign order"
                className="px-2 py-1 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                Assign
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}




