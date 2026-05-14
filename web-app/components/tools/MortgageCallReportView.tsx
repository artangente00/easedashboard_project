'use client'

import { useState, useEffect } from 'react'
import { Plus, Search, Filter, Calendar, X, FileText, Download, Upload, Eye, Trash2, Mail, MoreVertical, CheckCircle, Clock, AlertCircle } from 'lucide-react'
import MCRPeriodDocumentsSection from './MCRPeriodDocumentsSection'
import MCRHistoryTimeline from './MCRHistoryTimeline'
import MCREmailPreviewModal from './MCREmailPreviewModal'
import { useAuth } from '@/context/AuthContext'

// Type definitions
export type MCRFilingStatus = 
  | 'not_required'
  | 'not_started'
  | 'in_progress_data'
  | 'internal_sanity_check'
  | 'awaiting_client_confirmation'
  | 'ready_to_file'
  | 'filed_pending_acceptance'
  | 'accepted'
  | 'rejected_needs_correction'
  | 'late'

export type FilingType = 'standard_mcr' | 'amended_mcr' | 'other'
export type LicenseType = 'company_license' | 'mortgage_broker' | 'mortgage_company' | 'other'

export interface MCRFilingStatusDefinition {
  key: MCRFilingStatus
  label: string
  description: string
  selectable: boolean
}

export const MCR_FILING_STATUSES: MCRFilingStatusDefinition[] = [
  {
    key: 'not_required',
    label: 'Not Required',
    description: 'State/filing not required for this period.',
    selectable: true
  },
  {
    key: 'not_started',
    label: 'Not Started',
    description: 'Nothing has been done yet.',
    selectable: true
  },
  {
    key: 'in_progress_data',
    label: 'In Progress – Data Collection',
    description: 'Pulling pipeline/servicing data, reconciling numbers.',
    selectable: true
  },
  {
    key: 'internal_sanity_check',
    label: 'Sanity Check / Internal Review',
    description: 'EASE is validating numbers, reconciling to reports, and performing QA.',
    selectable: true
  },
  {
    key: 'awaiting_client_confirmation',
    label: 'Awaiting Client Confirmation',
    description: 'Draft complete; waiting on client sign-off to submit.',
    selectable: true
  },
  {
    key: 'ready_to_file',
    label: 'Ready to File',
    description: 'Internally and client-approved; queued for submission.',
    selectable: true
  },
  {
    key: 'filed_pending_acceptance',
    label: 'Filed – Pending Acceptance',
    description: 'Submitted in NMLS/state system; awaiting regulator acceptance.',
    selectable: true
  },
  {
    key: 'accepted',
    label: 'Accepted',
    description: 'Filing accepted/posted with confirmation.',
    selectable: true
  },
  {
    key: 'rejected_needs_correction',
    label: 'Rejected / Needs Correction',
    description: 'Filing rejected or requires amendments.',
    selectable: true
  },
  {
    key: 'late',
    label: 'Late',
    description: 'Due date has passed and filing is not yet accepted. This is a computed flag.',
    selectable: false
  }
]

export interface MCRPeriodDocument {
  id: string
  fileName: string
  filePath: string
  fileSize: number | null
  fileType: string | null
  documentType: 'loan_data' | 'balance_sheet' | 'profit_loss'
  uploadedAt: string
  uploadedBy: string | null
  signedUrl?: string
}

export interface MCRFiling {
  id: string
  periodId?: string
  clientId: string
  year: number
  quarter: string // Q1, Q2, Q3, Q4
  state: string // State code or "NMLS"
  stateCode?: string // API may use this
  licenseId?: string | null
  licenseType: LicenseType
  filingType: FilingType
  status: MCRFilingStatus
  dueDate: string // ISO date
  filedDate: string | null // ISO date
  isLate: boolean
  owner?: string | null
  ownerUserId?: string | null
  ownerName?: string | null
  confirmationNumber: string | null
  clientEmailSent?: boolean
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
  type: 'mcr_pdf' | 'nmls_screenshot' | 'other'
  fileName: string
  fileUrl: string
  uploadedAt: string
}

export interface ActivityLogEntry {
  id: string
  filingId: string
  date?: string // ISO date (legacy)
  timestamp?: string // ISO timestamp (new)
  action: string
  details?: string
  userId: string | null
  userName: string | null
}

interface MortgageCallReportViewProps {
  clientId: string
}

// US States for dropdown
const US_STATES = [
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA',
  'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
  'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
  'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC',
  'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY'
]

// Helper functions - shared between components
const getStatusColor = (status: MCRFilingStatus) => {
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

const getStatusDisplay = (status: MCRFilingStatus) => {
  const statusDef = MCR_FILING_STATUSES.find(s => s.key === status)
  return statusDef?.label || status
}

export default function MortgageCallReportView({ clientId }: MortgageCallReportViewProps) {
  const { user } = useAuth()
  const isClientViewer = user?.role === 'client_viewer'
  
  const [filings, setFilings] = useState<MCRFiling[]>([])
  const [selectedFiling, setSelectedFiling] = useState<MCRFiling | null>(null)
  const [showDetailDrawer, setShowDetailDrawer] = useState(false)
  const [showAddModal, setShowAddModal] = useState(false)
  
  // View mode: 'current' or 'history'
  const [viewMode, setViewMode] = useState<'current' | 'history'>('current')
  
  // Get current quarter helper
  const getCurrentQuarterValue = (): string => {
    const now = new Date()
    const month = now.getMonth() // 0-11 (Jan = 0, Dec = 11)
    
    if (month < 3) return 'Q1' // Jan-Mar
    if (month < 6) return 'Q2' // Apr-Jun
    if (month < 9) return 'Q3' // Jul-Sep
    return 'Q4' // Oct-Dec
  }
  
  // Filters - default to current year and current quarter
  const [yearFilter, setYearFilter] = useState<number>(new Date().getFullYear())
  const [quarterFilter, setQuarterFilter] = useState<string>(getCurrentQuarterValue())
  
  // MCR Period Documents state
  const [currentPeriodId, setCurrentPeriodId] = useState<string | null>(null)
  const [periodDocuments, setPeriodDocuments] = useState<MCRPeriodDocument[]>([])
  const [uploadingDocumentType, setUploadingDocumentType] = useState<string | null>(null)
  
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
  }, [clientId, yearFilter, quarterFilter])

  // Load client data for email preview
  useEffect(() => {
    const loadClientData = async () => {
      try {
        // Fetch client data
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
            // API returns array directly, or wrapped in contacts property
            const contacts = Array.isArray(contactsData) ? contactsData : (contactsData.contacts || [])
            // Filter for Primary Compliance Contact role
            primaryContacts = contacts
              .filter((c: any) => 
                c.roles && Array.isArray(c.roles) && c.roles.includes('Primary Compliance Contact')
              )
              .map((c: any) => ({
                name: c.name || 'Contact',
                email: c.email || ''
              }))
              .filter((c: any) => c.email) // Only include contacts with email
          }
        } catch (error) {
          console.warn('Could not fetch primary compliance contacts:', error)
        }

        // If no primary compliance contacts found, fall back to client's primary_contact_email or email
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
      const response = await fetch(`/api/mcr/${clientId}/${yearFilter}/${quarterFilter}`)
      if (response.ok) {
        const data = await response.json()
        // Map API response to component format
        const mappedFilings = (data.filings || []).map((f: any) => {
          const state = f.stateCode || f.state || null
          // Log if state is missing for debugging
          if (!state) {
            console.warn('Filing missing state:', { filingId: f.id, stateCode: f.stateCode, state: f.state })
          }
          return {
            ...f,
            state,
            year: data.period?.year || yearFilter,
            quarter: data.period?.quarter || quarterFilter
          }
        })
        setFilings(mappedFilings)
        
        // Set period email sent date
        if (data.period?.clientEmailSentAt) {
          setPeriodEmailSentAt(data.period.clientEmailSentAt)
        } else {
          // Fallback to first filing's email sent date
          const firstFilingWithEmail = mappedFilings.find((f: any) => f.clientEmailSentAt)
          setPeriodEmailSentAt(firstFilingWithEmail?.clientEmailSentAt || null)
        }
        
        // Set current period ID and load documents
        if (data.period?.id) {
          setCurrentPeriodId(data.period.id)
          // Load documents from API response
          if (data.documents) {
            setPeriodDocuments(data.documents || [])
          } else {
            // Fallback: load documents separately if not in response
            loadPeriodDocuments(data.period.id)
          }
        }
      } else {
        console.error('Error loading filings:', await response.text())
      }
    } catch (error) {
      console.error('Error loading filings:', error)
    }
  }
  
  const loadPeriodDocuments = async (periodId: string) => {
    try {
      const response = await fetch(`/api/clients/${clientId}/documents?category=MCR_FINANCIAL&mcrPeriodId=${periodId}`)
      if (response.ok) {
        const documents = await response.json()
        setPeriodDocuments(documents || [])
      }
    } catch (error) {
      console.error('Error loading period documents:', error)
    }
  }
  
  const handleDocumentUpload = async (type: string, file: File) => {
    if (!currentPeriodId) {
      alert('Period not available. Please wait for the period to load.')
      return
    }
    
    setUploadingDocumentType(type)
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('category', 'MCR_FINANCIAL')
      formData.append('mcrPeriodId', currentPeriodId)
      formData.append('mcrYear', yearFilter.toString())
      formData.append('mcrQuarter', quarterFilter)
      formData.append('documentType', type)
      
      const userId = localStorage.getItem('userId') || null
      if (userId) {
        formData.append('uploadedById', userId)
      }
      
      const response = await fetch(`/api/clients/${clientId}/documents`, {
        method: 'POST',
        body: formData,
      })
      
      if (response.ok) {
        const newDocument = await response.json()
        // Reload documents to get updated list
        await loadPeriodDocuments(currentPeriodId)
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to upload document')
      }
    } catch (error: any) {
      console.error('Error uploading document:', error)
      alert(`Failed to upload document: ${error.message || 'Unknown error'}`)
    } finally {
      setUploadingDocumentType(null)
    }
  }
  
  const handleDocumentDelete = async (documentId: string) => {
    if (!confirm('Are you sure you want to delete this document?')) return
    
    try {
      const response = await fetch(`/api/clients/${clientId}/documents/${documentId}`, {
        method: 'DELETE',
      })
      
      if (response.ok) {
        // Remove from local state
        setPeriodDocuments(prev => prev.filter(doc => doc.id !== documentId))
      } else {
        alert('Failed to delete document')
      }
    } catch (error) {
      console.error('Error deleting document:', error)
      alert('Failed to delete document')
    }
  }

  // Save filings - updates via API
  const saveFilings = async (updatedFiling: MCRFiling) => {
    try {
      const response = await fetch(`/api/mcr/filing/${updatedFiling.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: updatedFiling.status,
          filedDate: updatedFiling.filedDate,
          confirmationNumber: updatedFiling.confirmationNumber,
          notes: updatedFiling.notes,
          ownerUserId: updatedFiling.owner,
          dueDate: updatedFiling.dueDate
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

  // Filings are already filtered by API call, but we can use them directly
  const filteredFilings = filings

  // Calculate MCR due date (typically 45 days after quarter end)
  const getMCRDueDate = (year: number, quarter: string): Date => {
    let month = 0
    let day = 31
    
    switch (quarter) {
      case 'Q1':
        month = 2 // March
        day = 31
        break
      case 'Q2':
        month = 5 // June
        day = 30
        break
      case 'Q3':
        month = 8 // September
        day = 30
        break
      case 'Q4':
        month = 11 // December
        day = 31
        break
    }
    
    const quarterEnd = new Date(year, month, day)
    const dueDate = new Date(quarterEnd)
    dueDate.setDate(dueDate.getDate() + 45) // 45 days after quarter end
    return dueDate
  }

  // Get quarter start date
  const getQuarterStartDate = (year: number, quarter: string): Date => {
    let month = 0
    let day = 1
    
    switch (quarter) {
      case 'Q1':
        month = 0 // January
        day = 1
        break
      case 'Q2':
        month = 3 // April
        day = 1
        break
      case 'Q3':
        month = 6 // July
        day = 1
        break
      case 'Q4':
        month = 9 // October
        day = 1
        break
    }
    
    return new Date(year, month, day)
  }

  // Get quarter end date
  const getQuarterEndDate = (year: number, quarter: string): Date => {
    let month = 0
    let day = 31
    
    switch (quarter) {
      case 'Q1':
        month = 2
        day = 31
        break
      case 'Q2':
        month = 5
        day = 30
        break
      case 'Q3':
        month = 8
        day = 30
        break
      case 'Q4':
        month = 11
        day = 31
        break
    }
    
    return new Date(year, month, day)
  }

  // isLate is now computed by backend, but we can still check for display
  const isLate = (filing: MCRFiling): boolean => {
    return filing.isLate || false
  }

  // Handle filing click
  const handleFilingClick = (filing: MCRFiling) => {
    setSelectedFiling(filing)
    setShowDetailDrawer(true)
  }

  // Handle period selection from history view
  const handlePeriodSelect = (year: number, quarter: string) => {
    setYearFilter(year)
    setQuarterFilter(quarter)
    setViewMode('current')
    // loadFilings() will be triggered by useEffect when yearFilter/quarterFilter change
  }

  // Handle sending period email
  const handleSendPeriodEmail = async () => {
    if (sendingEmail || !complianceConfirmed) return
    
    const allAccepted = filteredFilings.length > 0 && filteredFilings.every(f => f.status === 'accepted')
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
      const response = await fetch(`/api/mcr/${clientId}/${yearFilter}/${quarterFilter}/sendClientEmail`, {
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
        alert('MCR Filing Confirmation email sent successfully!')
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

  // Calculate summary statistics (used in current view)
  const summary = {
    statesRequiringFiling: new Set(filteredFilings.map(f => f.state)).size,
    accepted: filteredFilings.filter(f => f.status === 'accepted').length,
    filedPendingAcceptance: filteredFilings.filter(f => f.status === 'filed_pending_acceptance').length,
    awaitingClientConfirmation: filteredFilings.filter(f => f.status === 'awaiting_client_confirmation').length,
    inProgress: filteredFilings.filter(f => 
      f.status === 'in_progress_data' || f.status === 'internal_sanity_check'
    ).length,
    overdue: filteredFilings.filter(f => f.isLate).length
  }

  const quarterEnd = getQuarterEndDate(yearFilter, quarterFilter)
  const mcrDueDate = getMCRDueDate(yearFilter, quarterFilter)

  return (
    <div className="space-y-6">
      {/* Tab Navigation */}
      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="flex space-x-8">
          <button
            onClick={() => setViewMode('current')}
            className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              viewMode === 'current'
                ? 'border-[#3b82f6] text-[#3b82f6] dark:text-blue-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            Current Quarter
          </button>
          <button
            onClick={() => setViewMode('history')}
            className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
              viewMode === 'history'
                ? 'border-[#3b82f6] text-[#3b82f6] dark:text-blue-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            History
          </button>
        </nav>
      </div>

      {/* History View */}
      {viewMode === 'history' && (
        <MCRHistoryTimeline
          clientId={clientId}
          onPeriodSelect={handlePeriodSelect}
        />
      )}

      {/* Current Quarter View */}
      {viewMode === 'current' && (
        <>
          {/* Filters */}
          <div className="flex flex-wrap items-center gap-4 border-b border-gray-200 dark:border-gray-700 pb-4">
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Year:</label>
          <select
            value={yearFilter}
            onChange={(e) => setYearFilter(parseInt(e.target.value))}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
          >
            {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i).map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
        </div>
        
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Quarter:</label>
          <select
            value={quarterFilter}
            onChange={(e) => setQuarterFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
          >
            <option value="Q1">Q1</option>
            <option value="Q2">Q2</option>
            <option value="Q3">Q3</option>
            <option value="Q4">Q4</option>
          </select>
        </div>
        
        {!isClientViewer && (
          <>
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 bg-[#3b82f6] hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors text-sm"
            >
              <Plus className="w-4 h-4" />
              Add Manual Filing
            </button>
            <span className="text-xs text-gray-500 dark:text-gray-400">(for rare non-standard cases)</span>
          </>
        )}
      </div>

      {/* MCR Summary */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-4">
          MCR Summary - {yearFilter} {quarterFilter}
        </h2>
        <div className="grid grid-cols-6 gap-4 mb-4">
          <div className="flex flex-col">
            <div className="text-sm text-gray-600 dark:text-gray-400 mb-2 min-h-[2.5rem] text-center">States Requiring Filing</div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white text-center">{summary.statesRequiringFiling}</div>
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
        <div className="flex gap-6 text-sm text-gray-600 dark:text-gray-400">
          <div>Quarter End: {quarterEnd.toLocaleDateString()}</div>
          <div>MCR Due Date: {mcrDueDate.toLocaleDateString()}</div>
        </div>
      </div>

      {/* MCR Period Documents Section */}
      <MCRPeriodDocumentsSection
        periodId={currentPeriodId}
        periodDocuments={periodDocuments}
        year={yearFilter}
        quarter={quarterFilter}
        onUpload={handleDocumentUpload}
        onDelete={handleDocumentDelete}
        uploadingDocumentType={uploadingDocumentType}
        isClientViewer={isClientViewer}
      />

      {/* MCR Filing Grid */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
          <div className="p-4 border-b border-gray-200 dark:border-gray-700">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">
              MCR Filing Grid - {yearFilter} {quarterFilter}
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
              (Each row = one filing per state/license)
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-700/50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">State</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Due Date</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Filed Date</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Client Email Sent</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Late?</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {filteredFilings.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                      No filings found for {yearFilter} {quarterFilter}. Click "Add Manual Filing" to create a filing.
                    </td>
                  </tr>
                ) : (
                  filteredFilings.map((filing) => {
                    return (
                      <tr
                        key={filing.id}
                        onClick={() => handleFilingClick(filing)}
                        className="hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer transition-colors"
                      >
                        <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-white">
                          {filing.state || filing.stateCode || '—'}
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
                          {new Date(filing.dueDate).toLocaleDateString()}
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
                                  filedDate: dateValue ? new Date(dateValue + 'T00:00:00').toISOString() : null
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
                          {filing.clientEmailSentAt ? 'Yes' : 'No'}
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
        const allAccepted = filteredFilings.length > 0 && filteredFilings.every(f => f.status === 'accepted')
        const hasFilings = filteredFilings.length > 0
        const canSend = allAccepted && complianceConfirmed && !sendingEmail && clientData && clientData.primaryContacts.length > 0
        
        return (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                Client Notification
              </h2>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Send MCR Filing Confirmation email to the client when all filings are accepted.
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
                      <span className="text-gray-900 dark:text-white font-medium">"MCR Filing Confirmation"</span>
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
                      Current status: {summary.accepted} of {filteredFilings.length} filings accepted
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
                      <span className="text-gray-900 dark:text-white font-medium">{yearFilter} {quarterFilter}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-400">Total Filings:</span>
                      <span className="text-gray-900 dark:text-white font-medium">{filteredFilings.length}</span>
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

            {/* Send MCR Filing Confirmation Email Section */}
            <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
              <div className="mb-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
                  Send MCR Filing Confirmation Email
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
                  {sendingEmail ? 'Sending...' : 'Send MCR Filing Confirmation Email'}
                </button>
              </div>
            </div>

            {/* Email History - Moved below Send button */}
            {(() => {
              // Collect all email-related activities from all filings in this period
              const emailActivities = filteredFilings
                .flatMap(f => f.activityLog || [])
                .filter(activity => 
                  activity.action?.toLowerCase().includes('email') || 
                  activity.action?.toLowerCase().includes('confirmation')
                )
                .sort((a, b) => {
                  const dateA = a.timestamp ? new Date(a.timestamp).getTime() : (a.date ? new Date(a.date).getTime() : 0)
                  const dateB = b.timestamp ? new Date(b.timestamp).getTime() : (b.date ? new Date(b.date).getTime() : 0)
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
                        const timestamp = activity.timestamp ? new Date(activity.timestamp) : (activity.date ? new Date(activity.date) : null)
                        const details = activity.details || ''
                        
                        // Extract recipient emails from details if available
                        const recipientMatch = details.match(/sent to (\d+) recipient\(s\) \(([^)]+)\)/)
                        const recipients = recipientMatch ? (recipientMatch[2] ?? '').split(', ') : []
                        
                        // Extract CC emails if mentioned in details
                        const ccMatch = details.match(/CC:?\s*([^,]+(?:,\s*[^,]+)*)/i)
                        const ccEmails = ccMatch ? (ccMatch[1] ?? '').split(',').map(e => e.trim()) : []
                        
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
                            {ccEmails.length > 0 && (
                              <div className="mt-2 pt-2 border-t border-gray-200 dark:border-gray-700">
                                <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">CC:</div>
                                <div className="flex flex-wrap gap-2">
                                  {ccEmails.map((email, emailIdx) => (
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
                            MCR Filing Confirmation email was sent for {yearFilter} {quarterFilter}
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
        const allAccepted = filteredFilings.length > 0 && filteredFilings.every(f => f.status === 'accepted')
        const acceptedStates = allAccepted 
          ? filteredFilings.map(f => f.state).filter((state, index, self) => self.indexOf(state) === index).sort()
          : []
        
        // Calculate period dates
        const periodStart = getQuarterStartDate(yearFilter, quarterFilter)
        const periodEnd = getQuarterEndDate(yearFilter, quarterFilter)
        const dueDate = getMCRDueDate(yearFilter, quarterFilter)

        // Parse CC emails for preview
        const ccEmailList = ccEmails
          .split(',')
          .map(email => email.trim())
          .filter(email => email.length > 0 && email.includes('@'))

        return (
          <MCREmailPreviewModal
            clientName={clientData.name}
            primaryContacts={clientData.primaryContacts}
            ccEmails={ccEmailList}
            year={yearFilter}
            quarter={quarterFilter}
            periodStart={periodStart}
            periodEnd={periodEnd}
            dueDate={dueDate}
            acceptedStates={acceptedStates}
            onClose={() => setShowEmailPreview(false)}
          />
        )
      })()}

      {/* Filing Detail Drawer - Available in both views */}
      {showDetailDrawer && selectedFiling && (
        <FilingDetailDrawer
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
            } catch (error) {
              console.error('Error updating filing:', error)
            }
          }}
        />
      )}

      {/* Add Manual Filing Modal - Available in both views */}
      {showAddModal && (
        <AddManualFilingModal
          clientId={clientId}
          year={yearFilter}
          quarter={quarterFilter}
          onClose={() => setShowAddModal(false)}
          onSave={async (newFiling) => {
            try {
              const response = await fetch('/api/mcr/filing', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  periodId: newFiling.periodId || `period-${yearFilter}-${quarterFilter}`,
                  clientId: clientId,
                  stateCode: newFiling.state,
                  licenseId: newFiling.licenseId || null,
                  licenseType: newFiling.licenseType,
                  filingType: newFiling.filingType,
                  status: newFiling.status,
                  dueDate: newFiling.dueDate,
                  ownerUserId: newFiling.owner || null,
                  notes: newFiling.notes || null
                })
              })
              
              if (response.ok) {
                await loadFilings()
                setShowAddModal(false)
              } else {
                throw new Error('Failed to create filing')
              }
            } catch (error) {
              console.error('Error creating filing:', error)
            }
          }}
        />
      )}
    </div>
  )
}

// Filing Detail Drawer Component
function FilingDetailDrawer({
  filing,
  isClientViewer = false,
  onClose,
  onUpdate
}: {
  filing: MCRFiling
  isClientViewer?: boolean
  onClose: () => void
  onUpdate: (filing: MCRFiling) => void
}) {
  const [notes, setNotes] = useState(filing.notes || '')
  const [status, setStatus] = useState(filing.status)

  const handleStatusChange = async (newStatus: MCRFilingStatus) => {
    try {
      const response = await fetch(`/api/mcr/filing/${filing.id}`, {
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
        onUpdate(data.filing)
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
      const response = await fetch(`/api/mcr/filing/${filing.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notes: notes || null })
      })
      
      if (response.ok) {
        const data = await response.json()
        onUpdate(data.filing)
      }
    } catch (error) {
      console.error('Error saving notes:', error)
    }
  }

  const handleFileUpload = (type: 'mcr_pdf' | 'nmls_screenshot', file: File) => {
    const now = new Date().toISOString()
    const newAttachment: FilingAttachment = {
      id: `attachment-${Date.now()}`,
      filingId: filing.id,
      type: type,
      fileName: file.name,
      fileUrl: URL.createObjectURL(file),
      uploadedAt: now
    }
    onUpdate({
      ...filing,
      attachments: [...filing.attachments, newAttachment],
      updatedAt: now
    })
  }

  const handleDeleteAttachment = (attachmentId: string) => {
    onUpdate({
      ...filing,
      attachments: filing.attachments.filter(a => a.id !== attachmentId),
      updatedAt: new Date().toISOString()
    })
  }



  const isLate = () => {
    return filing.isLate || false
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex">
      <div className="ml-auto w-full max-w-2xl bg-white dark:bg-gray-800 h-full overflow-y-auto shadow-xl">
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            {filing.state} - {filing.year} {filing.quarter} MCR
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
                <span className="text-sm text-gray-600 dark:text-gray-400">State:</span>
                <span className="ml-2 text-sm font-medium text-gray-900 dark:text-white">
                  {filing.state === 'NMLS' ? 'NMLS' : `${filing.state}`}
                </span>
              </div>
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-400">License Type:</span>
                <span className="ml-2 text-sm font-medium text-gray-900 dark:text-white">
                  {filing.licenseType === 'company_license' ? 'Company License' : 
                   filing.licenseType === 'mortgage_broker' ? 'Mortgage Broker License' :
                   filing.licenseType === 'mortgage_company' ? 'Mortgage Company License' : 'Other'}
                </span>
              </div>
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-400">Filing Type:</span>
                <span className="ml-2 text-sm font-medium text-gray-900 dark:text-white">
                  {filing.filingType === 'standard_mcr' ? 'Standard MCR' : 
                   filing.filingType === 'amended_mcr' ? 'Amended MCR' : 'Other'}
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
                    onChange={(e) => handleStatusChange(e.target.value as MCRFilingStatus)}
                    className="ml-2 px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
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
                  {new Date(filing.dueDate).toLocaleDateString()}
                </span>
              </div>
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-400">Filed Date:</span>
                <span className="ml-2 text-sm font-medium text-gray-900 dark:text-white">
                  {filing.filedDate ? new Date(filing.filedDate).toLocaleDateString() : '—'}
                </span>
              </div>
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-400">Late?:</span>
                <span className="ml-2 text-sm font-medium text-gray-900 dark:text-white">
                  {isLate() ? 'Yes' : 'No'} (display only)
                </span>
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
                        const response = await fetch(`/api/mcr/filing/${filing.id}`, {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ ownerUserId: e.target.value || null })
                        })
                        
                        if (response.ok) {
                          const data = await response.json()
                          onUpdate(data.filing)
                        }
                      } catch (error) {
                        console.error('Error updating owner:', error)
                      }
                    }}
                    className="ml-2 px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                    placeholder="Select user"
                  />
                )}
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
                    onChange={async (e) => {
                      try {
                        const response = await fetch(`/api/mcr/filing/${filing.id}`, {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ confirmationNumber: e.target.value || null })
                        })
                        
                        if (response.ok) {
                          const data = await response.json()
                          onUpdate(data.filing)
                        }
                      } catch (error) {
                        console.error('Error updating confirmation number:', error)
                      }
                    }}
                    className="ml-2 px-3 py-1.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                    placeholder="Enter confirmation number"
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
                    className="mt-2 w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white resize-none"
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
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Upload exported MCR PDF
                    </label>
                    <input
                      type="file"
                      accept=".pdf"
                      onChange={(e) => {
                        if (e.target.files?.[0]) {
                          handleFileUpload('mcr_pdf', e.target.files[0])
                        }
                      }}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Upload screenshot / proof from NMLS
                    </label>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      onChange={(e) => {
                        if (e.target.files?.[0]) {
                          handleFileUpload('nmls_screenshot', e.target.files[0])
                        }
                      }}
                      className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                    />
                  </div>
                </>
              )}
              {filing.attachments.length > 0 && (
                <div className="space-y-2">
                  {filing.attachments.map(attachment => (
                    <div key={attachment.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
                      <span className="text-sm text-gray-700 dark:text-gray-300">{attachment.fileName}</span>
                      <div className="flex items-center gap-2">
                        <a href={attachment.fileUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-[#3b82f6] hover:text-blue-700">
                          View
                        </a>
                        <a href={attachment.fileUrl} download className="text-xs text-[#3b82f6] hover:text-blue-700">
                          Download
                        </a>
                        {!isClientViewer && (
                          <button
                            onClick={() => handleDeleteAttachment(attachment.id)}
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
              {filing.activityLog
                .sort((a, b) => (b.date ? new Date(b.date).getTime() : 0) - (a.date ? new Date(a.date).getTime() : 0))
                .map(entry => (
                  <div key={entry.id} className="text-sm text-gray-700 dark:text-gray-300">
                    {entry.date ? new Date(entry.date).toLocaleDateString() : 'No date'} - {entry.action} ({entry.userName || 'System'})
                  </div>
                ))}
              {filing.activityLog.length === 0 && (
                <p className="text-sm text-gray-500 dark:text-gray-400 italic">No activity logged yet</p>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  )
}

// Add Manual Filing Modal Component
function AddManualFilingModal({
  clientId,
  year,
  quarter,
  onClose,
  onSave
}: {
  clientId: string
  year: number
  quarter: string
  onClose: () => void
  onSave: (filing: MCRFiling) => void
}) {
  const [formData, setFormData] = useState({
    year: year,
    quarter: quarter,
    state: 'NMLS',
    licenseType: 'company_license' as LicenseType,
    filingType: 'standard_mcr' as FilingType,
    status: 'not_started' as MCRFilingStatus,
    dueDate: '',
    owner: '',
    ownerName: '',
    notes: ''
  })

  // Calculate default due date
  useEffect(() => {
    const getMCRDueDate = (year: number, quarter: string): Date => {
      let month = 0
      let day = 31
      
      switch (quarter) {
        case 'Q1':
          month = 2
          day = 31
          break
        case 'Q2':
          month = 5
          day = 30
          break
        case 'Q3':
          month = 8
          day = 30
          break
        case 'Q4':
          month = 11
          day = 31
          break
      }
      
      const quarterEnd = new Date(year, month, day)
      const dueDate = new Date(quarterEnd)
      dueDate.setDate(dueDate.getDate() + 45)
      return dueDate
    }

    const dueDate = getMCRDueDate(formData.year, formData.quarter)
    setFormData(prev => ({
      ...prev,
      dueDate: dueDate.toISOString().split('T')[0] ?? ''
    }))
  }, [formData.year, formData.quarter])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    try {
      // Get or create period (GET endpoint auto-creates if missing)
      const periodResponse = await fetch(`/api/mcr/${clientId}/${formData.year}/${formData.quarter}`)
      
      if (!periodResponse.ok) {
        const errorData = await periodResponse.json().catch(() => ({ error: 'Failed to fetch period' }))
        throw new Error(errorData.error || `Failed to get or create period: ${periodResponse.status}`)
      }

      const periodData = await periodResponse.json()

      if (!periodData?.period) {
        throw new Error('Period data not returned from API')
      }

      // Create filing
      const filingResponse = await fetch('/api/mcr/filing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
          periodId: periodData.period.id,
          clientId: clientId,
          stateCode: formData.state,
          licenseId: null, // Manual filing may not have license
          licenseType: formData.licenseType === 'company_license' ? 'Company License' : 
                       formData.licenseType === 'mortgage_broker' ? 'Mortgage Broker License' :
                       formData.licenseType === 'mortgage_company' ? 'Mortgage Company License' : 'Other',
          filingType: formData.filingType === 'standard_mcr' ? 'Standard MCR' : 
                      formData.filingType === 'amended_mcr' ? 'Amended MCR' : 'Other',
          status: 'not_started', // Always default to 'not_started' for new filings
          dueDate: formData.dueDate,
          ownerUserId: formData.owner || null,
          notes: formData.notes || null
        })
      })

      if (!filingResponse.ok) {
        const errorData = await filingResponse.json().catch(() => ({ error: 'Failed to create filing' }))
        throw new Error(errorData.error || `Failed to create filing: ${filingResponse.status}`)
      }

      const data = await filingResponse.json()
      onSave(data.filing)
    } catch (error: any) {
      console.error('Error creating filing:', error)
      alert(error.message || 'Failed to create filing. Please check the console for details.')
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
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Year *
              </label>
              <input
                type="number"
                required
                value={formData.year}
                onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value) })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Quarter *
              </label>
              <select
                required
                value={formData.quarter}
                onChange={(e) => setFormData({ ...formData, quarter: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
              >
                <option value="Q1">Q1</option>
                <option value="Q2">Q2</option>
                <option value="Q3">Q3</option>
                <option value="Q4">Q4</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              State *
            </label>
            <select
              required
              value={formData.state}
              onChange={(e) => setFormData({ ...formData, state: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
            >
              <option value="NMLS">NMLS Company</option>
              {US_STATES.map(state => (
                <option key={state} value={state}>{state}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              License Type *
            </label>
            <select
              required
              value={formData.licenseType}
              onChange={(e) => setFormData({ ...formData, licenseType: e.target.value as LicenseType })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
            >
              <option value="company_license">Company License</option>
              <option value="mortgage_broker">Mortgage Broker License</option>
              <option value="mortgage_company">Mortgage Company License</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Filing Type *
            </label>
            <input
              type="text"
              value={formData.filingType === 'standard_mcr' ? 'Standard MCR' : formData.filingType === 'amended_mcr' ? 'Amended MCR' : 'Other'}
              onChange={(e) => {
                const value = e.target.value.toLowerCase()
                if (value.includes('standard')) {
                  setFormData({ ...formData, filingType: 'standard_mcr' })
                } else if (value.includes('amended')) {
                  setFormData({ ...formData, filingType: 'amended_mcr' })
                } else {
                  setFormData({ ...formData, filingType: 'other' })
                }
              }}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
              placeholder="e.g., Standard MCR"
            />
          </div>

          {/* Status is always 'not_started' for new filings - not shown in form */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Due Date * (auto-fill from quarter; editable if needed)
            </label>
            <input
              type="date"
              required
              value={formData.dueDate}
              onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Owner (select user)
            </label>
            <input
              type="text"
              value={formData.ownerName}
              onChange={(e) => setFormData({ ...formData, ownerName: e.target.value, owner: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
              placeholder="Enter owner name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Notes
            </label>
            <textarea
              rows={4}
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white resize-none"
            />
          </div>

          <div className="flex justify-end gap-4 pt-4 border-t border-gray-200 dark:border-gray-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors text-gray-700 dark:text-gray-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-[#3b82f6] hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              Create Filing
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

