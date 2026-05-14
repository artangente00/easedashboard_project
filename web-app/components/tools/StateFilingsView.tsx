'use client'

import { useState, useEffect } from 'react'
import { Plus, X, MoreVertical, CheckCircle, Clock, AlertCircle, Mail } from 'lucide-react'
import { MCR_FILING_STATUSES, type MCRFilingStatus } from './MortgageCallReportView'
import StateFilingDetailDrawer from './StateFilingDetailDrawer'
import StateFilingHistoryTimeline from './StateFilingHistoryTimeline'
import StateFilingEmailPreviewModal from './StateFilingEmailPreviewModal'
import { useAuth } from '@/context/AuthContext'

// Type definitions
export type StateFilingStatus = MCRFilingStatus

export interface StateFiling {
  id: string
  periodId?: string
  clientId: string
  year: number
  licenseName: string
  licenseOrderId?: string | null
  reportName: string
  reportDueDate: string // ISO date
  status: StateFilingStatus
  filedDate: string | null // ISO date
  isLate: boolean
  ownerUserId?: string | null
  ownerName?: string | null
  confirmationNumber: string | null
  clientEmailSentAt?: string | null // ISO date
  notes: string | null
  attachments: FilingAttachment[]
  activityLog: ActivityLogEntry[]
  createdAt: string
  updatedAt: string
}

export interface FilingAttachment {
  id: string
  filingId: string
  type: string
  fileName: string
  filePath: string
  fileSize: number | null
  fileType: string | null
  uploadedAt: string | null
}

export interface ActivityLogEntry {
  id: string
  filingId: string
  timestamp?: string | null
  action: string
  details?: string | null
  userId: string | null
  userName: string | null
}

interface StateFilingsViewProps {
  clientId: string
}

// Helper functions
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

export default function StateFilingsView({ clientId }: StateFilingsViewProps) {
  const { user } = useAuth()
  const isClientViewer = user?.role === 'client_viewer'
  
  const [filings, setFilings] = useState<StateFiling[]>([])
  const [selectedFiling, setSelectedFiling] = useState<StateFiling | null>(null)
  const [showDetailDrawer, setShowDetailDrawer] = useState(false)
  const [showAddModal, setShowAddModal] = useState(false)
  
  // View mode: 'current' or 'history'
  const [viewMode, setViewMode] = useState<'current' | 'history'>('current')
  
  // Filters - default to current year
  const [yearFilter, setYearFilter] = useState<number>(new Date().getFullYear())
  
  // Client Notification state
  const [periodEmailSentAt, setPeriodEmailSentAt] = useState<string | null>(null)
  const [sendingEmail, setSendingEmail] = useState(false)
  const [complianceConfirmed, setComplianceConfirmed] = useState(false)
  const [testEmailInput, setTestEmailInput] = useState('')
  const [sendingTest, setSendingTest] = useState(false)
  const [showEmailPreview, setShowEmailPreview] = useState(false)
  const [ccEmails, setCcEmails] = useState('')
  const [emailHistoryExpanded, setEmailHistoryExpanded] = useState(false)
  const [clientData, setClientData] = useState<{
    name: string
    primaryContacts: Array<{ name: string; email: string }>
  } | null>(null)

  // Load filings from API
  useEffect(() => {
    loadFilings()
  }, [clientId, yearFilter])

  // Load client data for email preview
  useEffect(() => {
    const loadClientData = async () => {
      try {
        const clientResponse = await fetch(`/api/clients/${clientId}`)
        if (!clientResponse.ok) {
          console.error('Error loading client data')
          return
        }
        const clientData = await clientResponse.json()
        const client = clientData.client || clientData

        // Fetch primary compliance contacts
        let primaryContacts: Array<{ name: string; email: string }> = []
        try {
          const contactsResponse = await fetch(`/api/clients/${clientId}/contacts`)
          if (contactsResponse.ok) {
            const contactsData = await contactsResponse.json()
            const contacts = Array.isArray(contactsData) ? contactsData : (contactsData.contacts || [])
            primaryContacts = contacts
              .filter((c: any) => 
                c.roles && Array.isArray(c.roles) && c.roles.includes('Primary Compliance Contact')
              )
              .map((c: any) => ({
                name: c.name || 'Contact',
                email: c.email || ''
              }))
              .filter((c: any) => c.email)
          }
        } catch (error) {
          console.warn('Could not fetch primary compliance contacts:', error)
        }

        if (primaryContacts.length === 0) {
          const fallbackEmail = client.primary_contact_email || client.primaryContactEmail || client.email
          if (fallbackEmail) {
            primaryContacts = [{
              name: client.primary_contact || client.primaryContact || fallbackEmail.split('@')[0] || 'Valued Client',
              email: fallbackEmail
            }]
          }
        }

        setClientData({
          name: client.name || 'Client',
          primaryContacts: primaryContacts
        })
      } catch (error) {
        console.error('Error loading client data:', error)
      }
    }
    if (clientId) {
      loadClientData()
    }
  }, [clientId])

  const loadFilings = async () => {
    try {
      const response = await fetch(`/api/state-filings/${clientId}/${yearFilter}`)
      if (response.ok) {
        const data = await response.json()
        // Map API response to component format
        const mappedFilings = (data.filings || []).map((f: any) => ({
          ...f,
          year: data.period?.year || yearFilter
        }))
        setFilings(mappedFilings)
        
        // Set period email sent date (from first filing that has email sent date)
        const firstFilingWithEmail = mappedFilings.find((f: any) => f.clientEmailSentAt)
        setPeriodEmailSentAt(firstFilingWithEmail?.clientEmailSentAt || null)
      } else {
        console.error('Error loading filings:', await response.text())
      }
    } catch (error) {
      console.error('Error loading filings:', error)
    }
  }

  // Save filings - updates via API
  const saveFilings = async (updatedFiling: StateFiling) => {
    try {
      const response = await fetch(`/api/state-filings/filing/${updatedFiling.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: updatedFiling.status,
          filedDate: updatedFiling.filedDate,
          confirmationNumber: updatedFiling.confirmationNumber,
          notes: updatedFiling.notes,
          ownerUserId: updatedFiling.ownerUserId,
          reportDueDate: updatedFiling.reportDueDate
        })
      })
      
      if (response.ok) {
        const data = await response.json()
        // Update local state
        setFilings(prev => prev.map(f => f.id === updatedFiling.id ? data.filing : f))
        return data.filing
      } else {
        throw new Error('Failed to update filing')
      }
    } catch (error) {
      console.error('Error saving filing:', error)
      throw error
    }
  }

  // Calculate summary statistics
  const summary = {
    totalFilings: filings.length,
    accepted: filings.filter(f => f.status === 'accepted').length,
    filedPendingAcceptance: filings.filter(f => f.status === 'filed_pending_acceptance').length,
    awaitingClientConfirmation: filings.filter(f => f.status === 'awaiting_client_confirmation').length,
    inProgress: filings.filter(f => 
      f.status === 'in_progress_data' || f.status === 'internal_sanity_check'
    ).length,
    overdue: filings.filter(f => f.isLate).length
  }

  // Handle filing click
  const handleFilingClick = (filing: StateFiling) => {
    setSelectedFiling(filing)
    setShowDetailDrawer(true)
  }

  // Handle period selection from history view
  const handlePeriodSelect = (year: number) => {
    setYearFilter(year)
    setViewMode('current')
  }

  // Handle sending period email
  const handleSendPeriodEmail = async () => {
    if (sendingEmail || !complianceConfirmed) return
    
    const allAccepted = filings.length > 0 && filings.every(f => f.status === 'accepted')
    if (!allAccepted) {
      alert('All filings must have "Accepted" status before sending confirmation email.')
      return
    }
    
    // Parse CC emails (split by comma and trim)
    const ccEmailList = ccEmails
      .split(',')
      .map(email => email.trim())
      .filter(email => email.length > 0 && email.includes('@'))
    
    setSendingEmail(true)
    try {
      const response = await fetch(`/api/state-filings/${clientId}/${yearFilter}/sendClientEmail`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cc: ccEmailList.length > 0 ? ccEmailList : undefined
        })
      })
      
      if (response.ok) {
        const data = await response.json()
        setPeriodEmailSentAt(data.emailSentAt || new Date().toISOString())
        setComplianceConfirmed(false) // Reset checkbox
        // Reload filings to get updated email sent dates
        await loadFilings()
        alert('State Filing Confirmation email sent successfully!')
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to send email. Please try again.')
      }
    } catch (error) {
      console.error('Error sending email:', error)
      alert('Failed to send email. Please try again.')
    } finally {
      setSendingEmail(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Tab Navigation */}
      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="flex space-x-8">
          <button
            onClick={() => setViewMode('current')}
            className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              viewMode === 'current'
                ? 'border-[#035F9E] text-[#035F9E] dark:text-blue-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Current Year
          </button>
          <button
            onClick={() => setViewMode('history')}
            className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              viewMode === 'history'
                ? 'border-[#035F9E] text-[#035F9E] dark:text-blue-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            History
          </button>
        </nav>
      </div>

      {/* History View */}
      {viewMode === 'history' && (
        <StateFilingHistoryTimeline
          clientId={clientId}
          onPeriodSelect={handlePeriodSelect}
        />
      )}

      {/* Current Year View */}
      {viewMode === 'current' && (
        <>
          {/* Filters */}
          <div className="flex flex-wrap items-center gap-4 border-b border-gray-200 dark:border-gray-700 pb-4">
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Year:</label>
              <select
                value={yearFilter}
                onChange={(e) => setYearFilter(parseInt(e.target.value))}
                disabled={isClientViewer}
                className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - 2 + i).map(year => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </div>
            
            {!isClientViewer && (
              <>
                <button
                  onClick={() => setShowAddModal(true)}
                  className="flex items-center gap-2 bg-[#035F9E] hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors text-sm"
                >
                  <Plus className="w-4 h-4" />
                  Add Manual Filing
                </button>
                <span className="text-xs text-gray-500 dark:text-gray-400">(for rare non-standard cases)</span>
              </>
            )}
          </div>

          {/* Summary */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
              State Filings Summary - {yearFilter}
            </h2>
            <div className="grid grid-cols-6 gap-4 mb-4">
              <div className="flex flex-col">
                <div className="text-sm text-gray-600 dark:text-gray-400 mb-2 min-h-[2.5rem] text-center">Total Filings</div>
                <div className="text-2xl font-bold text-gray-900 dark:text-white text-center">{summary.totalFilings}</div>
              </div>
              <div className="flex flex-col">
                <div className="text-sm text-gray-600 dark:text-gray-400 mb-2 min-h-[2.5rem] text-center">Accepted</div>
                <div className="text-2xl font-bold text-green-600 dark:text-green-400 text-center">{summary.accepted}</div>
              </div>
              <div className="flex flex-col">
                <div className="text-sm text-gray-600 dark:text-gray-400 mb-2 min-h-[2.5rem] text-center">Filed - Pending Acceptance</div>
                <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 text-center">{summary.filedPendingAcceptance}</div>
              </div>
              <div className="flex flex-col">
                <div className="text-sm text-gray-600 dark:text-gray-400 mb-2 min-h-[2.5rem] text-center">Awaiting Client Confirmation</div>
                <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400 text-center">{summary.awaitingClientConfirmation}</div>
              </div>
              <div className="flex flex-col">
                <div className="text-sm text-gray-600 dark:text-gray-400 mb-2 min-h-[2.5rem] text-center">In Progress / Sanity Check</div>
                <div className="text-2xl font-bold text-purple-600 dark:text-purple-400 text-center">{summary.inProgress}</div>
              </div>
              <div className="flex flex-col">
                <div className="text-sm text-gray-600 dark:text-gray-400 mb-2 min-h-[2.5rem] text-center">Overdue Filings</div>
                <div className="text-2xl font-bold text-red-600 dark:text-red-400 text-center">{summary.overdue}</div>
              </div>
            </div>
          </div>

          {/* Filing Grid */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
            <div className="p-4 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                State Filing Grid - {yearFilter}
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                (Each row = one filing per license/report)
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 dark:bg-gray-700/50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">License Name</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Report Name</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Due Date</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Filed Date</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Late?</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                  {filings.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                        No filings found for {yearFilter}. Filings will be auto-generated when you have matching licenses.
                      </td>
                    </tr>
                  ) : (
                    filings.map((filing) => {
                      return (
                        <tr
                          key={filing.id}
                          onClick={() => handleFilingClick(filing)}
                          className="hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer transition-colors"
                        >
                          <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-white">
                            {filing.licenseName}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                            {filing.reportName}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className={`w-2 h-2 rounded-full ${
                                filing.status === 'accepted' ? 'bg-green-500' :
                                filing.status === 'awaiting_client_confirmation' ? 'bg-yellow-500' :
                                filing.status === 'internal_sanity_check' ? 'bg-purple-500' :
                                filing.status === 'filed_pending_acceptance' ? 'bg-blue-500' :
                                filing.status === 'rejected_needs_correction' || filing.status === 'late' ? 'bg-red-500' :
                                'bg-gray-400'
                              }`}></div>
                              <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(filing.status)}`}>
                                {getStatusDisplay(filing.status)}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                            {new Date(filing.reportDueDate).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                            {isClientViewer ? (
                              <span className="text-sm text-gray-600 dark:text-gray-400">
                                {filing.filedDate ? new Date(filing.filedDate).toLocaleDateString() : '—'}
                              </span>
                            ) : (
                              <input
                                type="date"
                                value={filing.filedDate ? new Date(filing.filedDate).toISOString().split('T')[0] : ''}
                                onChange={async (e) => {
                                  const dateValue = e.target.value || null
                                  const updatedFiling = {
                                    ...filing,
                                    filedDate: dateValue ? (new Date(dateValue + 'T00:00:00').toISOString().split('T')[0] ?? null) : null
                                  }
                                  
                                  // Optimistically update UI
                                  setFilings(prev => prev.map(f => f.id === filing.id ? updatedFiling : f))
                                  
                                  // Save to API
                                  try {
                                    await saveFilings(updatedFiling)
                                  } catch (error) {
                                    console.error('Error updating filed date:', error)
                                    // Revert on error
                                    setFilings(prev => prev.map(f => f.id === filing.id ? filing : f))
                                  }
                                }}
                                className="px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                                placeholder="Select date"
                              />
                            )}
                          </td>
                          <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                            {filing.isLate ? 'Yes' : 'No'}
                          </td>
                          <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                            {!isClientViewer && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleFilingClick(filing)
                                }}
                                className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                              >
                                <MoreVertical className="w-4 h-4 text-gray-400" />
                              </button>
                            )}
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Client Notification Section */}
          {(() => {
            const allAccepted = filings.length > 0 && filings.every(f => f.status === 'accepted')
            const hasFilings = filings.length > 0
            const canSend = allAccepted && complianceConfirmed && !sendingEmail && clientData && clientData.primaryContacts.length > 0
            
            return (
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
                <div className="mb-6">
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                    Client Notification
                  </h2>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Send State Filing Confirmation email to the client when all filings are accepted.
                  </p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2 space-y-6">
                    {/* Email Status */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                        Email Status
                      </label>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-gray-600 dark:text-gray-400">Last Client Email Sent:</span>
                          <span className="text-gray-900 dark:text-white font-medium">
                            {periodEmailSentAt ? new Date(periodEmailSentAt).toLocaleDateString() : 'Never'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-gray-600 dark:text-gray-400">Email Template:</span>
                          <span className="text-gray-900 dark:text-white font-medium">"State Filing Confirmation"</span>
                        </div>
                      </div>
                    </div>

                    {/* Validation Status */}
                    {!hasFilings ? (
                      <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
                        <p className="text-sm text-amber-800 dark:text-amber-200">
                          No filings found for this period. Add filings before sending confirmation email.
                        </p>
                      </div>
                    ) : !allAccepted ? (
                      <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-4">
                        <p className="text-sm font-medium text-amber-800 dark:text-amber-200 mb-1">
                          All filings must have "Accepted" status before sending confirmation email.
                        </p>
                        <p className="text-xs text-amber-700 dark:text-amber-300">
                          Current status: {summary.accepted} of {filings.length} filings accepted
                        </p>
                      </div>
                    ) : (
                      <>
                        {/* Internal Notification */}
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                            Internal Notification
                          </label>
                          <div className="flex gap-2">
                            <input
                              type="email"
                              value={testEmailInput}
                              onChange={(e) => setTestEmailInput(e.target.value)}
                              placeholder="Send test email to (optional)"
                              className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                            />
                            <button
                              onClick={() => {
                                if (testEmailInput) {
                                  // TODO: Implement test email sending
                                  alert('Test email functionality coming soon')
                                }
                              }}
                              disabled={!testEmailInput || sendingTest}
                              className="px-4 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              Send Test
                            </button>
                          </div>
                        </div>

                        {/* CC Field */}
                        <div>
                          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                            CC (Carbon Copy)
                          </label>
                          <input
                            type="text"
                            value={ccEmails}
                            onChange={(e) => setCcEmails(e.target.value)}
                            placeholder="Enter email addresses separated by commas (optional)"
                            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                          />
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                            Additional recipients who will receive a copy of this email
                          </p>
                        </div>

                        {/* Preview Email Button */}
                        <div>
                          <button
                            onClick={() => setShowEmailPreview(true)}
                            disabled={!allAccepted || !clientData || !clientData.primaryContacts.length}
                            className="px-4 py-2 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-md text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Preview Email
                          </button>
                          {!clientData && (
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                              Loading client data...
                            </p>
                          )}
                          {clientData && clientData.primaryContacts.length === 0 && (
                            <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                              No primary compliance contacts found. Please add at least one Primary Compliance Contact to the client profile.
                            </p>
                          )}
                        </div>

                        {/* Confirmation Checkbox */}
                        <div>
                          <label className="flex items-start gap-3 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={complianceConfirmed}
                              onChange={(e) => setComplianceConfirmed(e.target.checked)}
                              className="mt-1 w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                            />
                            <span className="text-sm text-gray-700 dark:text-gray-300">
                              I confirm this communication has been reviewed for compliance and accuracy.
                            </span>
                          </label>
                        </div>
                      </>
                    )}
                  </div>

                  {/* Summary Panel */}
                  <div className="lg:col-span-1">
                    <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 space-y-3">
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Summary</h3>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-600 dark:text-gray-400">Period:</span>
                          <span className="text-gray-900 dark:text-white font-medium">{yearFilter}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600 dark:text-gray-400">Total Filings:</span>
                          <span className="text-gray-900 dark:text-white font-medium">{filings.length}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600 dark:text-gray-400">Accepted:</span>
                          <span className="text-gray-900 dark:text-white font-medium">{summary.accepted}</span>
                        </div>
                        {clientData && clientData.primaryContacts.length > 0 && (
                          <div>
                            <div className="text-gray-600 dark:text-gray-400 text-sm mb-2">To:</div>
                            <div className="space-y-1">
                              {clientData.primaryContacts.map((contact, idx) => (
                                <div key={idx} className="text-gray-900 dark:text-white text-xs break-all">
                                  <span className="font-medium">{contact.name}</span>
                                  <span className="text-gray-500 dark:text-gray-400"> &lt;{contact.email}&gt;</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        <div className="flex justify-between">
                          <span className="text-gray-600 dark:text-gray-400">From:</span>
                          <span className="text-gray-900 dark:text-white font-medium">
                            {process.env.NEXT_PUBLIC_RESEND_FROM_EMAIL || 'compliance@easeca.com'}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600 dark:text-gray-400">Send Time:</span>
                          <span className="text-gray-900 dark:text-white font-medium">Now</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Send State Filing Confirmation Email Section */}
                <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                  <div className="mb-4">
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                      Send State Filing Confirmation Email
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Send the confirmation email to the client when all filings are accepted.
                    </p>
                  </div>
                  <div className="flex justify-end">
                    <button
                      onClick={handleSendPeriodEmail}
                      disabled={!canSend}
                      className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-blue-600"
                    >
                      {sendingEmail ? 'Sending...' : 'Send State Filing Confirmation Email'}
                    </button>
                  </div>
                </div>

                {/* Email History */}
                {(() => {
                  // Collect all email-related activities from all filings in this period
                  const emailActivities = filings
                    .flatMap(f => f.activityLog || [])
                    .filter(activity => 
                      activity.action?.toLowerCase().includes('email') || 
                      activity.action?.toLowerCase().includes('confirmation')
                    )
                    .sort((a, b) => {
                      const dateA = a.timestamp ? new Date(a.timestamp).getTime() : 0
                      const dateB = b.timestamp ? new Date(b.timestamp).getTime() : 0
                      return dateB - dateA // Most recent first
                    })

                  if (emailActivities.length === 0 && !periodEmailSentAt) {
                    return null
                  }

                  return (
                    <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                      <button
                        onClick={() => setEmailHistoryExpanded(!emailHistoryExpanded)}
                        className="flex items-center justify-between w-full text-left mb-4"
                      >
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                          Email History
                        </h3>
                        <svg
                          className={`w-5 h-5 text-gray-500 dark:text-gray-400 transition-transform ${emailHistoryExpanded ? 'transform rotate-180' : ''}`}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                      
                      {emailHistoryExpanded && (
                        <div className="space-y-3">
                          {emailActivities.map((activity, idx) => {
                            const timestamp = activity.timestamp ? new Date(activity.timestamp) : null
                            const details = activity.details || ''
                            
                            // Extract recipient emails from details if available
                            const recipientMatch = details.match(/sent to (\d+) recipient\(s\) \(([^)]+)\)/)
                            const recipients = recipientMatch ? (recipientMatch[2] ?? '').split(', ') : []

                            // Extract CC emails if mentioned in details
                            const ccMatch = details.match(/CC:?\s*([^,]+(?:,\s*[^,]+)*)/i)
                            const ccEmailList = ccMatch ? (ccMatch[1] ?? '').split(',').map(e => e.trim()) : []
                            
                            return (
                              <div
                                key={activity.id || idx}
                                className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 border border-gray-200 dark:border-gray-700"
                              >
                                <div className="flex items-start justify-between mb-2">
                                  <div className="flex items-center gap-2">
                                    <div className="w-2 h-2 rounded-full bg-green-500"></div>
                                    <span className="text-sm font-medium text-gray-900 dark:text-white">
                                      {activity.action || 'Email Sent'}
                                    </span>
                                  </div>
                                  {timestamp && (
                                    <span className="text-xs text-gray-500 dark:text-gray-400">
                                      {timestamp.toLocaleDateString()} {timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                  )}
                                </div>
                                {details && (
                                  <div className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                                    {details}
                                  </div>
                                )}
                                {recipients.length > 0 && (
                                  <div className="mt-2 pt-2 border-t border-gray-200 dark:border-gray-700">
                                    <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">To:</div>
                                    <div className="flex flex-wrap gap-2">
                                      {recipients.map((email, emailIdx) => (
                                        <span
                                          key={emailIdx}
                                          className="text-xs bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 px-2 py-1 rounded"
                                        >
                                          {email.trim()}
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                )}
                                {ccEmailList.length > 0 && (
                                  <div className="mt-2 pt-2 border-t border-gray-200 dark:border-gray-700">
                                    <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">CC:</div>
                                    <div className="flex flex-wrap gap-2">
                                      {ccEmailList.map((email, emailIdx) => (
                                        <span
                                          key={emailIdx}
                                          className="text-xs bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-300 px-2 py-1 rounded"
                                        >
                                          {email.trim()}
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                )}
                                {activity.userName && (
                                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                                    Sent by: {activity.userName}
                                  </div>
                                )}
                              </div>
                            )
                          })}
                          
                          {/* Fallback: Show period email sent date if no activities found but email was sent */}
                          {emailActivities.length === 0 && periodEmailSentAt && (
                            <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                              <div className="flex items-start justify-between mb-2">
                                <div className="flex items-center gap-2">
                                  <div className="w-2 h-2 rounded-full bg-green-500"></div>
                                  <span className="text-sm font-medium text-gray-900 dark:text-white">
                                    Client confirmation email sent for period
                                  </span>
                                </div>
                                <span className="text-xs text-gray-500 dark:text-gray-400">
                                  {new Date(periodEmailSentAt).toLocaleDateString()} {new Date(periodEmailSentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>
                              <div className="text-sm text-gray-600 dark:text-gray-400 mt-2">
                                State Filing Confirmation email was sent for {yearFilter}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })()}
              </div>
            )
          })()}
        </>
      )}

      {/* Email Preview Modal */}
      {showEmailPreview && clientData && (() => {
        const allAccepted = filings.length > 0 && filings.every(f => f.status === 'accepted')
        const acceptedReports = allAccepted 
          ? filings.map(f => ({ licenseName: f.licenseName, reportName: f.reportName }))
          : []
        
        // Calculate period dates
        const periodStart = new Date(yearFilter, 0, 1) // January 1
        const periodEnd = new Date(yearFilter, 11, 31) // December 31

        // Parse CC emails for preview
        const ccEmailList = ccEmails
          .split(',')
          .map(email => email.trim())
          .filter(email => email.length > 0 && email.includes('@'))

        return (
          <StateFilingEmailPreviewModal
            clientName={clientData.name}
            primaryContacts={clientData.primaryContacts}
            ccEmails={ccEmailList}
            year={yearFilter}
            periodStart={periodStart}
            periodEnd={periodEnd}
            acceptedReports={acceptedReports}
            onClose={() => setShowEmailPreview(false)}
          />
        )
      })()}

      {/* Filing Detail Drawer */}
      {showDetailDrawer && selectedFiling && (
        <StateFilingDetailDrawer
          filing={selectedFiling}
          isClientViewer={isClientViewer}
          onClose={() => {
            setShowDetailDrawer(false)
            setSelectedFiling(null)
          }}
          onUpdate={async (updatedFiling) => {
            try {
              const saved = await saveFilings(updatedFiling)
              setSelectedFiling(saved)
              // Reload filings to get updated data
              await loadFilings()
            } catch (error) {
              console.error('Error updating filing:', error)
            }
          }}
        />
      )}

      {/* Add Manual Filing Modal */}
      {showAddModal && (
        <AddManualStateFilingModal
          clientId={clientId}
          year={yearFilter}
          onClose={() => setShowAddModal(false)}
          onSave={async (newFiling, setLoading) => {
            try {
              setLoading(true)
              // Get or create period first
              const periodResponse = await fetch(`/api/state-filings/${clientId}/${yearFilter}`)
              if (!periodResponse.ok) {
                throw new Error('Failed to get or create period')
              }
              const periodData = await periodResponse.json()
              
              // Create filing
              const response = await fetch('/api/state-filings/filing', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  periodId: periodData.period.id,
                  clientId: clientId,
                  licenseName: newFiling.licenseName,
                  licenseOrderId: newFiling.licenseOrderId || null,
                  reportName: newFiling.reportName,
                  reportDueDate: newFiling.reportDueDate,
                  ownerUserId: newFiling.ownerUserId || null,
                  notes: newFiling.notes || null
                })
              })
              
              if (response.ok) {
                await loadFilings()
                setShowAddModal(false)
              } else {
                const error = await response.json()
                throw new Error(error.error || 'Failed to create filing')
              }
            } catch (error: any) {
              console.error('Error creating filing:', error)
              alert(error.message || 'Failed to create filing. Please try again.')
              setLoading(false)
            }
          }}
        />
      )}
    </div>
  )
}

// Add Manual State Filing Modal Component
function AddManualStateFilingModal({
  clientId,
  year,
  onClose,
  onSave
}: {
  clientId: string
  year: number
  onClose: () => void
  onSave: (filing: { licenseName: string; reportName: string; reportDueDate: string; licenseOrderId?: string; ownerUserId?: string; notes?: string }, setLoading: (loading: boolean) => void) => Promise<void>
}) {
  const [formData, setFormData] = useState({
    licenseName: '',
    reportName: '',
    reportDueDate: '',
    licenseOrderId: '',
    ownerUserId: '',
    ownerName: '',
    notes: ''
  })
  const [availableLicenses, setAvailableLicenses] = useState<Array<{ id: string; license_name: string; state: string }>>([])
  const [loading, setLoading] = useState(false)

  // Fetch available licenses for the client
  useEffect(() => {
    const fetchLicenses = async () => {
      try {
        const response = await fetch(`/api/company-licensing/${clientId}`)
        if (response.ok) {
          const data = await response.json()
          setAvailableLicenses(data.orders || [])
        }
      } catch (error) {
        console.error('Error fetching licenses:', error)
      }
    }
    fetchLicenses()
  }, [clientId])

  // Set default due date to end of year
  useEffect(() => {
    if (!formData.reportDueDate) {
      const defaultDueDate = new Date(year, 11, 31) // December 31
      setFormData(prev => ({
        ...prev,
        reportDueDate: defaultDueDate.toISOString().split('T')[0] ?? ''
      }))
    }
  }, [year])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.licenseName || !formData.reportName || !formData.reportDueDate) {
      alert('Please fill in all required fields: License Name, Report Name, and Report Due Date')
      return
    }

    try {
      await onSave({
        licenseName: formData.licenseName,
        reportName: formData.reportName,
        reportDueDate: formData.reportDueDate,
        licenseOrderId: formData.licenseOrderId || undefined,
        ownerUserId: formData.ownerUserId || undefined,
        notes: formData.notes || undefined
      }, setLoading)
    } catch (error: any) {
      console.error('Error creating filing:', error)
      alert(error.message || 'Failed to create filing. Please check the console for details.')
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Add Manual Filing</h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Year
            </label>
            <input
              type="number"
              value={year}
              disabled
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-400 cursor-not-allowed"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              License Name *
            </label>
            <input
              type="text"
              required
              value={formData.licenseName}
              onChange={(e) => setFormData({ ...formData, licenseName: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
              placeholder="e.g., Washington Consumer Loan Company License"
              list="license-suggestions"
            />
            <datalist id="license-suggestions">
              {availableLicenses.map(license => (
                <option key={license.id} value={license.license_name} />
              ))}
            </datalist>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Enter the exact license name as it appears in the client's license profile
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Report Name *
            </label>
            <input
              type="text"
              required
              value={formData.reportName}
              onChange={(e) => setFormData({ ...formData, reportName: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
              placeholder="e.g., AAR & CAR Report"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Report Due Date *
            </label>
            <input
              type="date"
              required
              value={formData.reportDueDate}
              onChange={(e) => setFormData({ ...formData, reportDueDate: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Link to License Order (Optional)
            </label>
            <select
              value={formData.licenseOrderId}
              onChange={(e) => setFormData({ ...formData, licenseOrderId: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            >
              <option value="">None</option>
              {availableLicenses.map(license => (
                <option key={license.id} value={license.id}>
                  {license.state} - {license.license_name}
                </option>
              ))}
            </select>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Optionally link this filing to an existing license order
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Owner (Optional)
            </label>
            <input
              type="text"
              value={formData.ownerName}
              onChange={(e) => setFormData({ ...formData, ownerName: e.target.value, ownerUserId: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
              placeholder="Enter owner user ID or name"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Note: This should be a user ID. Full user selection coming soon.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Notes (Optional)
            </label>
            <textarea
              rows={4}
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white resize-none"
              placeholder="Add any additional notes about this filing"
            />
          </div>

          <div className="flex justify-end gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-300 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Creating...' : 'Create Filing'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}



