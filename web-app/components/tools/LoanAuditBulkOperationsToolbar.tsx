'use client'

import React, { useState, useEffect } from 'react'
import { Users, Clock, CheckCircle, X } from 'lucide-react'

interface LoanAuditBulkOperationsToolbarProps {
  selectedAuditIds: string[]
  clientId?: string // Optional - if not provided, operations will need client grouping
  onOperationComplete?: () => void
  onClearSelection?: () => void
}

interface TeamMember {
  id: string
  first_name: string | null
  last_name: string | null
  email: string
}

export default function LoanAuditBulkOperationsToolbar({
  selectedAuditIds,
  clientId,
  onOperationComplete,
  onClearSelection,
}: LoanAuditBulkOperationsToolbarProps) {
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])
  const [operation, setOperation] = useState<'assign' | 'status' | 'dueDate' | 'approve' | null>(null)
  const [selectedAssignee, setSelectedAssignee] = useState<string>('')
  const [selectedStatus, setSelectedStatus] = useState<string>('')
  const [dueDate, setDueDate] = useState<string>('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if ((operation === 'assign' || operation === 'approve') && clientId) {
      loadTeamMembers()
    }
  }, [operation, clientId])

  const loadTeamMembers = async () => {
    if (!clientId) return
    try {
      const response = await fetch(`/api/clients/${clientId}/loan-audits/team-members`)
      if (response.ok) {
        const data = await response.json()
        setTeamMembers(data.teamMembers || [])
      }
    } catch (error) {
      console.error('Error loading team members:', error)
    }
  }

  const handleSubmit = async () => {
    if (!operation) return

    if (!clientId) {
      alert('Please select a client filter to perform bulk operations. Bulk operations currently work within a single client.')
      return
    }

    setIsSubmitting(true)
    try {
      let body: any = {
        auditIds: selectedAuditIds,
        operation,
      }

      switch (operation) {
        case 'assign':
          if (!selectedAssignee) {
            alert('Please select an assignee')
            setIsSubmitting(false)
            return
          }
          body.assignedUserId = selectedAssignee
          break
        case 'status':
          if (!selectedStatus) {
            alert('Please select a status')
            setIsSubmitting(false)
            return
          }
          body.status = selectedStatus
          break
        case 'dueDate':
          if (!dueDate) {
            alert('Please select a due date')
            setIsSubmitting(false)
            return
          }
          body.dueDate = dueDate
          break
        case 'approve':
          // No additional fields needed
          break
      }

      const response = await fetch(`/api/clients/${clientId}/loan-audits/bulk-operations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (response.ok) {
        const data = await response.json()
        alert(`Successfully ${operation === 'assign' ? 'assigned' : operation === 'status' ? 'updated status' : operation === 'dueDate' ? 'updated due date' : 'approved'} ${data.count} audit(s)`)
        setOperation(null)
        setSelectedAssignee('')
        setSelectedStatus('')
        setDueDate('')
        onOperationComplete?.()
        onClearSelection?.()
      } else {
        const error = await response.json()
        alert(`Failed to perform operation: ${error.error || 'Unknown error'}`)
      }
    } catch (error) {
      console.error('Error performing bulk operation:', error)
      alert('Failed to perform operation')
    } finally {
      setIsSubmitting(false)
    }
  }

  const formatName = (member: TeamMember) => {
    if (member.first_name || member.last_name) {
      return `${member.first_name || ''} ${member.last_name || ''}`.trim()
    }
    return member.email
  }

  if (selectedAuditIds.length === 0) return null

  return (
    <div className="bg-[#035F9E] text-white rounded-lg shadow-md p-4 mb-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="font-medium">
            {selectedAuditIds.length} audit{selectedAuditIds.length !== 1 ? 's' : ''} selected
          </span>
          <button
            onClick={onClearSelection}
            className="text-white/80 hover:text-white text-sm underline"
          >
            Clear selection
          </button>
        </div>

        <div className="flex items-center gap-3">
          {!operation ? (
            <>
              <button
                onClick={() => setOperation('assign')}
                className="flex items-center gap-2 px-3 py-1.5 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-medium transition-colors"
              >
                <Users className="w-4 h-4" />
                Assign
              </button>
              <button
                onClick={() => setOperation('status')}
                className="flex items-center gap-2 px-3 py-1.5 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-medium transition-colors"
              >
                Change Status
              </button>
              <button
                onClick={() => setOperation('dueDate')}
                className="flex items-center gap-2 px-3 py-1.5 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-medium transition-colors"
              >
                <Clock className="w-4 h-4" />
                Set Due Date
              </button>
              <button
                onClick={() => setOperation('approve')}
                className="flex items-center gap-2 px-3 py-1.5 bg-white/20 hover:bg-white/30 rounded-lg text-sm font-medium transition-colors"
              >
                <CheckCircle className="w-4 h-4" />
                Bulk Approve
              </button>
            </>
          ) : (
            <div className="flex items-center gap-3 bg-white/10 rounded-lg p-2">
              {operation === 'assign' && (
                <select
                  value={selectedAssignee}
                  onChange={(e) => setSelectedAssignee(e.target.value)}
                  className="px-3 py-1.5 text-sm border border-white/30 rounded-lg bg-white/10 text-white"
                >
                  <option value="">Select assignee</option>
                  {teamMembers.map(member => (
                    <option key={member.id} value={member.id}>
                      {formatName(member)}
                    </option>
                  ))}
                </select>
              )}

              {operation === 'status' && (
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="px-3 py-1.5 text-sm border border-white/30 rounded-lg bg-white/10 text-white"
                >
                  <option value="">Select status</option>
                  <option value="DRAFT">Draft</option>
                  <option value="IN_PROGRESS">In Progress</option>
                  <option value="READY_FOR_REVIEW">Ready for Review</option>
                  <option value="UNDER_REVIEW">Under Review</option>
                  <option value="APPROVED">Approved</option>
                  <option value="NEEDS_REVISION">Needs Revision</option>
                  <option value="ON_HOLD">On Hold</option>
                </select>
              )}

              {operation === 'dueDate' && (
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="px-3 py-1.5 text-sm border border-white/30 rounded-lg bg-white/10 text-white"
                />
              )}

              <button
                onClick={handleSubmit}
                disabled={isSubmitting || (operation === 'assign' && !selectedAssignee) || (operation === 'status' && !selectedStatus) || (operation === 'dueDate' && !dueDate)}
                className="px-4 py-1.5 bg-white text-[#035F9E] rounded-lg text-sm font-medium hover:bg-white/90 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? 'Processing...' : 'Apply'}
              </button>
              <button
                onClick={() => {
                  setOperation(null)
                  setSelectedAssignee('')
                  setSelectedStatus('')
                  setDueDate('')
                }}
                className="p-1.5 hover:bg-white/20 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

