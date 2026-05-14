'use client'

import React, { useState, useEffect } from 'react'
import { User, Clock, Users } from 'lucide-react'

interface LoanAuditAssignmentPanelProps {
  clientId: string
  auditId: string
  currentAssignee: {
    id: string
    first_name: string | null
    last_name: string | null
    email: string
  } | null
  onAssignmentChange?: () => void
  isClientViewer?: boolean
}

interface TeamMember {
  id: string
  first_name: string | null
  last_name: string | null
  email: string
  role: string
}

export default function LoanAuditAssignmentPanel({
  clientId,
  auditId,
  currentAssignee,
  onAssignmentChange,
  isClientViewer = false,
}: LoanAuditAssignmentPanelProps) {
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])
  const [selectedAssignee, setSelectedAssignee] = useState<string>(currentAssignee?.id || '')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [workload, setWorkload] = useState<Record<string, number>>({})

  useEffect(() => {
    loadTeamMembers()
    loadWorkload()
  }, [clientId])

  const loadTeamMembers = async () => {
    try {
      const response = await fetch(`/api/clients/${clientId}/loan-audits/team-members`)
      if (response.ok) {
        const data = await response.json()
        setTeamMembers(data.teamMembers || [])
      }
    } catch (error) {
      console.error('Error loading team members:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const loadWorkload = async () => {
    try {
      const response = await fetch(`/api/loan-audits/all?includeMetrics=true`)
      if (response.ok) {
        const data = await response.json()
        setWorkload(data.metrics?.assigneeWorkload || {})
      }
    } catch (error) {
      console.error('Error loading workload:', error)
    }
  }

  const handleAssignmentChange = async (newAssigneeId: string) => {
    if (newAssigneeId === currentAssignee?.id) return

    setIsSaving(true)
    try {
      const response = await fetch(`/api/clients/${clientId}/loan-audits/${auditId}/assign`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assignedUserId: newAssigneeId || null,
        }),
      })

      if (response.ok) {
        setSelectedAssignee(newAssigneeId)
        // Refresh activity log to show assignment change
        window.dispatchEvent(new CustomEvent('loan-audit-activity-refresh'))
        onAssignmentChange?.()
        await loadWorkload() // Refresh workload
      } else {
        const error = await response.json()
        alert(`Failed to update assignment: ${error.error || 'Unknown error'}`)
        setSelectedAssignee(currentAssignee?.id || '')
      }
    } catch (error) {
      console.error('Error updating assignment:', error)
      alert('Failed to update assignment')
      setSelectedAssignee(currentAssignee?.id || '')
    } finally {
      setIsSaving(false)
    }
  }

  const formatName = (member: TeamMember) => {
    if (member.first_name || member.last_name) {
      return `${member.first_name || ''} ${member.last_name || ''}`.trim()
    }
    return member.email
  }

  const getWorkloadCount = (memberId: string) => {
    return workload[memberId] || 0
  }

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/3 mb-2"></div>
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
      <div className="flex items-center gap-2 mb-3">
        <User className="w-5 h-5 text-gray-600 dark:text-gray-400" />
        <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Assignment</h3>
      </div>

      <div className="space-y-3">
        <div>
          <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
            Assigned To
          </label>
          {isClientViewer ? (
            <div className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-900/50 text-gray-900 dark:text-white">
              {currentAssignee ? formatName(currentAssignee as any) : 'Unassigned'}
            </div>
          ) : (
            <select
              value={selectedAssignee}
              onChange={(e) => {
                setSelectedAssignee(e.target.value)
                handleAssignmentChange(e.target.value)
              }}
              disabled={isSaving}
              className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white disabled:opacity-50"
            >
              <option value="">Unassigned</option>
              {teamMembers.map(member => (
                <option key={member.id} value={member.id}>
                  {formatName(member)} {getWorkloadCount(member.id) > 0 && `(${getWorkloadCount(member.id)} audits)`}
                </option>
              ))}
            </select>
          )}
        </div>

        {currentAssignee && (
          <div className="text-xs text-gray-600 dark:text-gray-400">
            <div className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              <span>Currently assigned to {formatName(currentAssignee as any)}</span>
            </div>
          </div>
        )}

        {teamMembers.length > 0 && (
          <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-1 mb-2">
              <Users className="w-4 h-4 text-gray-500 dark:text-gray-400" />
              <span className="text-xs font-medium text-gray-700 dark:text-gray-300">Team Workload</span>
            </div>
            <div className="space-y-1">
              {teamMembers.slice(0, 5).map(member => {
                const count = getWorkloadCount(member.id)
                return (
                  <div key={member.id} className="flex items-center justify-between text-xs">
                    <span className="text-gray-600 dark:text-gray-400">{formatName(member)}</span>
                    <span className={`font-medium ${count > 10 ? 'text-orange-600 dark:text-orange-400' : 'text-gray-500 dark:text-gray-400'}`}>
                      {count} audits
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

