'use client'

import { useState } from 'react'
import { X, Upload, Trash2 } from 'lucide-react'
import { StateFiling, FilingAttachment, ActivityLogEntry, StateFilingStatus } from './StateFilingsView'
import { MCR_FILING_STATUSES } from './MortgageCallReportView'

interface StateFilingDetailDrawerProps {
  filing: StateFiling
  isClientViewer?: boolean
  onClose: () => void
  onUpdate: (filing: StateFiling) => Promise<void>
}

const getStatusColor = (status: StateFilingStatus) => {
  switch (status) {
    case 'accepted':
      return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
    case 'filed_pending_acceptance':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400'
    case 'awaiting_client_confirmation':
      return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
    case 'internal_sanity_check':
      return 'bg-purple-100 text-purple-800 dark:bg-purple-900/20 dark:text-purple-400'
    case 'in_progress_data':
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400'
    case 'ready_to_file':
      return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
    case 'rejected_needs_correction':
      return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
    case 'late':
      return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
    case 'not_started':
      return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
    case 'not_required':
      return 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400'
    default:
      return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
  }
}

const getStatusDisplay = (status: StateFilingStatus) => {
  const statusDef = MCR_FILING_STATUSES.find(s => s.key === status)
  return statusDef?.label || status
}

export default function StateFilingDetailDrawer({
  filing,
  isClientViewer = false,
  onClose,
  onUpdate
}: StateFilingDetailDrawerProps) {
  const [notes, setNotes] = useState(filing.notes || '')
  const [status, setStatus] = useState(filing.status)

  const handleStatusChange = async (newStatus: StateFilingStatus) => {
    try {
      const response = await fetch(`/api/state-filings/filing/${filing.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: newStatus,
          statusChangeDetails: `Status changed from ${getStatusDisplay(filing.status)} to ${getStatusDisplay(newStatus)}`
        })
      })
      
      if (response.ok) {
        const data = await response.json()
        setStatus(newStatus)
        await onUpdate(data.filing)
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to update status')
      }
    } catch (error) {
      console.error('Error updating status:', error)
      alert('Failed to update status')
    }
  }

  const handleNotesSave = async () => {
    try {
      const response = await fetch(`/api/state-filings/filing/${filing.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: notes || null })
      })
      
      if (response.ok) {
        const data = await response.json()
        await onUpdate(data.filing)
      }
    } catch (error) {
      console.error('Error saving notes:', error)
    }
  }

  const handleConfirmationNumberChange = async (value: string) => {
    try {
      const response = await fetch(`/api/state-filings/filing/${filing.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmationNumber: value || null })
      })
      
      if (response.ok) {
        const data = await response.json()
        await onUpdate(data.filing)
      }
    } catch (error) {
      console.error('Error updating confirmation number:', error)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex">
      <div className="ml-auto w-full max-w-2xl bg-white dark:bg-gray-800 h-full overflow-y-auto shadow-xl">
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            {filing.licenseName} - {filing.year}
          </h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Filing Snapshot */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">FILING SNAPSHOT</h3>
            <div className="space-y-3">
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-400">License Name:</span>
                <span className="ml-2 text-sm font-medium text-gray-900 dark:text-white">
                  {filing.licenseName}
                </span>
              </div>
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-400">Report Name:</span>
                <span className="ml-2 text-sm font-medium text-gray-900 dark:text-white">
                  {filing.reportName}
                </span>
              </div>
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-400">Status:</span>
                {isClientViewer ? (
                  <span className="ml-2 text-sm font-medium text-gray-900 dark:text-white">
                    {getStatusDisplay(status)}
                  </span>
                ) : (
                  <select
                    value={status}
                    onChange={(e) => handleStatusChange(e.target.value as StateFilingStatus)}
                    className="ml-2 px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
                  >
                    {MCR_FILING_STATUSES.filter(s => s.selectable).map(statusDef => (
                      <option key={statusDef.key} value={statusDef.key}>
                        {statusDef.label}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-400">Due Date:</span>
                <span className="ml-2 text-sm font-medium text-gray-900 dark:text-white">
                  {new Date(filing.reportDueDate).toLocaleDateString()}
                </span>
              </div>
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-400">Filed Date:</span>
                {isClientViewer ? (
                  <span className="ml-2 text-sm font-medium text-gray-900 dark:text-white">
                    {filing.filedDate ? new Date(filing.filedDate).toLocaleDateString() : '—'}
                  </span>
                ) : (
                  <input
                    type="date"
                    value={filing.filedDate ? new Date(filing.filedDate).toISOString().split('T')[0] : ''}
                    onChange={async (e) => {
                      const dateValue = e.target.value || null
                      try {
                        const response = await fetch(`/api/state-filings/filing/${filing.id}`, {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({
                            filedDate: dateValue ? new Date(dateValue + 'T00:00:00').toISOString().split('T')[0] : null
                          })
                        })
                        
                        if (response.ok) {
                          const data = await response.json()
                          await onUpdate(data.filing)
                        }
                      } catch (error) {
                        console.error('Error updating filed date:', error)
                      }
                    }}
                    className="ml-2 px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                )}
              </div>
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-400">Late?:</span>
                <span className="ml-2 text-sm font-medium text-gray-900 dark:text-white">
                  {filing.isLate ? 'Yes' : 'No'} (computed)
                </span>
              </div>
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-400">Confirmation #:</span>
                {isClientViewer ? (
                  <span className="ml-2 text-sm font-medium text-gray-900 dark:text-white">
                    {filing.confirmationNumber || '—'}
                  </span>
                ) : (
                  <input
                    type="text"
                    value={filing.confirmationNumber || ''}
                    onChange={(e) => {
                      // Optimistically update
                      const updatedFiling = { ...filing, confirmationNumber: e.target.value || null }
                      onUpdate(updatedFiling as StateFiling)
                    }}
                    onBlur={(e) => handleConfirmationNumberChange(e.target.value)}
                    className="ml-2 px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
                    placeholder="Enter confirmation number"
                  />
                )}
              </div>
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-400">Owner:</span>
                {isClientViewer ? (
                  <span className="ml-2 text-sm font-medium text-gray-900 dark:text-white">
                    {filing.ownerName || '—'}
                  </span>
                ) : (
                  <input
                    type="text"
                    value={filing.ownerName || ''}
                    onChange={async (e) => {
                      try {
                        const response = await fetch(`/api/state-filings/filing/${filing.id}`, {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ ownerUserId: e.target.value || null })
                        })
                        
                        if (response.ok) {
                          const data = await response.json()
                          await onUpdate(data.filing)
                        }
                      } catch (error) {
                        console.error('Error updating owner:', error)
                      }
                    }}
                    className="ml-2 px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
                    placeholder="Select user"
                  />
                )}
              </div>
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-400">Notes:</span>
                {isClientViewer ? (
                  <div className="mt-2 w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-900/50 text-sm text-gray-900 dark:text-white">
                    {notes || '—'}
                  </div>
                ) : (
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    onBlur={handleNotesSave}
                    rows={4}
                    className="mt-2 w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white resize-none"
                    placeholder="Enter notes..."
                  />
                )}
              </div>
            </div>
          </div>

          {/* Attachments */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">ATTACHMENTS</h3>
            <div className="space-y-3">
              {!isClientViewer && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Upload filing document
                  </label>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,image/*"
                    onChange={(e) => {
                      if (e.target.files?.[0]) {
                        // TODO: Implement file upload
                        alert('File upload functionality coming soon')
                      }
                    }}
                    className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
                  />
                </div>
              )}
              {filing.attachments && filing.attachments.length > 0 && (
                <div className="space-y-2">
                  {filing.attachments.map(attachment => (
                    <div key={attachment.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
                      <span className="text-sm text-gray-700 dark:text-gray-300">{attachment.fileName}</span>
                      <div className="flex items-center gap-2">
                        <a 
                          href={attachment.filePath} 
                          target="_blank" 
                          rel="noopener noreferrer" 
                          className="text-xs text-[#035F9E] hover:text-blue-700"
                        >
                          View
                        </a>
                        <a 
                          href={attachment.filePath} 
                          download 
                          className="text-xs text-[#035F9E] hover:text-blue-700"
                        >
                          Download
                        </a>
                        {!isClientViewer && (
                          <button
                            onClick={() => {
                              // TODO: Implement delete
                              alert('Delete functionality coming soon')
                            }}
                            className="text-xs text-red-600 hover:text-red-700"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Activity Log */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">ACTIVITY LOG</h3>
            <div className="space-y-2">
              {filing.activityLog && filing.activityLog.length > 0 ? (
                filing.activityLog
                  .sort((a, b) => {
                    const dateA = a.timestamp ? new Date(a.timestamp).getTime() : 0
                    const dateB = b.timestamp ? new Date(b.timestamp).getTime() : 0
                    return dateB - dateA
                  })
                  .map(entry => (
                    <div key={entry.id} className="text-sm text-gray-700 dark:text-gray-300 p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="font-medium">{entry.action}</div>
                          {entry.details && (
                            <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">{entry.details}</div>
                          )}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                          {entry.timestamp ? new Date(entry.timestamp).toLocaleDateString() : '—'}
                        </div>
                      </div>
                      {entry.userName && (
                        <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                          by {entry.userName}
                        </div>
                      )}
                    </div>
                  ))
              ) : (
                <p className="text-sm text-gray-500 dark:text-gray-400 italic">No activity logged yet</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}



