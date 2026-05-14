'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import dynamic from 'next/dynamic'
import { Plus, Search, Filter, MoreVertical, FileText, Calendar, User, AlertCircle, CheckCircle, Clock, X, Edit, Upload, Download, Eye, MapPin, ChevronRight, ChevronDown } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
// USStatesMap pulls react-simple-maps + d3-geo (~150KB gzipped). Lazy-load.
const USStatesMap = dynamic(() => import('@/components/map/USStatesMap'), { ssr: false })
import ClientTabHeader, { clientPrimaryButtonStyle } from '@/components/client/ClientTabHeader'

// Type definitions
export type ExamStatus = 'response_due' | 'fieldwork' | 'upcoming' | 'closed' | 'scheduled'
export type ExamType = 'full_scope' | 'targeted' | 'desk_review' | 'other'
export type RiskLevel = 'high' | 'medium' | 'low'

export interface Exam {
  id: string
  clientId: string
  name: string
  states: string[] // State abbreviations like ['MI', 'TX']
  regulator: string
  examType: ExamType
  status: ExamStatus
  risk: RiskLevel
  startDate: string | null // ISO date
  targetEndDate: string | null // ISO date
  nextDeadline: string | null // ISO date
  nextDeadlineDescription: string | null
  easeOwnerId: string | null
  easeOwnerName: string | null
  clientContactName: string | null
  clientContactEmail: string | null
  clientContactPhone: string | null
  notes: string | null
  findingsCount: number
  documentRequestsCount: number
  documentUploadsCount: number
  milestones: ExamMilestone[]
  findings: ExamFinding[]
  remediations: ExamRemediation[]
  attachments: ExamAttachment[]
  createdAt: string
  updatedAt: string
}

export interface ExamAttachment {
  id: string
  examId: string
  name: string
  url: string
  uploadedAt: string // ISO date
  uploadedBy: string | null
  size?: number // in bytes
  category?: string // e.g., 'document', 'evidence', 'correspondence'
}

export interface ExamMilestone {
  id: string
  examId: string
  name: string
  dueDate: string // ISO date
  completed: boolean
  completedDate: string | null // ISO date
  description: string | null
}

export interface ExamFinding {
  id: string
  examId: string
  title: string
  description: string
  severity: 'critical' | 'high' | 'medium' | 'low'
  status: 'open' | 'in_remediation' | 'remediated' | 'closed'
  identifiedDate: string // ISO date
  dueDate: string | null // ISO date
  remediationNotes: string | null
}

export interface ExamRemediation {
  id: string
  examId: string
  findingId: string | null // Links to a finding if applicable
  title: string
  description: string
  status: 'pending' | 'in_progress' | 'completed' | 'verified'
  dueDate: string | null // ISO date
  completedDate: string | null // ISO date
  assignedTo: string | null
  notes: string | null
  documents: RemediationDocument[]
}

export interface RemediationDocument {
  id: string
  name: string
  url: string
  uploadedAt: string // ISO date
  uploadedBy: string | null
  size?: number // in bytes
}

interface ExaminationsViewProps {
  clientId: string
}

// US States data for map
const US_STATES = [
  { code: 'AL', name: 'Alabama' },
  { code: 'AK', name: 'Alaska' },
  { code: 'AZ', name: 'Arizona' },
  { code: 'AR', name: 'Arkansas' },
  { code: 'CA', name: 'California' },
  { code: 'CO', name: 'Colorado' },
  { code: 'CT', name: 'Connecticut' },
  { code: 'DE', name: 'Delaware' },
  { code: 'FL', name: 'Florida' },
  { code: 'GA', name: 'Georgia' },
  { code: 'HI', name: 'Hawaii' },
  { code: 'ID', name: 'Idaho' },
  { code: 'IL', name: 'Illinois' },
  { code: 'IN', name: 'Indiana' },
  { code: 'IA', name: 'Iowa' },
  { code: 'KS', name: 'Kansas' },
  { code: 'KY', name: 'Kentucky' },
  { code: 'LA', name: 'Louisiana' },
  { code: 'ME', name: 'Maine' },
  { code: 'MD', name: 'Maryland' },
  { code: 'MA', name: 'Massachusetts' },
  { code: 'MI', name: 'Michigan' },
  { code: 'MN', name: 'Minnesota' },
  { code: 'MS', name: 'Mississippi' },
  { code: 'MO', name: 'Missouri' },
  { code: 'MT', name: 'Montana' },
  { code: 'NE', name: 'Nebraska' },
  { code: 'NV', name: 'Nevada' },
  { code: 'NH', name: 'New Hampshire' },
  { code: 'NJ', name: 'New Jersey' },
  { code: 'NM', name: 'New Mexico' },
  { code: 'NY', name: 'New York' },
  { code: 'NC', name: 'North Carolina' },
  { code: 'ND', name: 'North Dakota' },
  { code: 'OH', name: 'Ohio' },
  { code: 'OK', name: 'Oklahoma' },
  { code: 'OR', name: 'Oregon' },
  { code: 'PA', name: 'Pennsylvania' },
  { code: 'RI', name: 'Rhode Island' },
  { code: 'SC', name: 'South Carolina' },
  { code: 'SD', name: 'South Dakota' },
  { code: 'TN', name: 'Tennessee' },
  { code: 'TX', name: 'Texas' },
  { code: 'UT', name: 'Utah' },
  { code: 'VT', name: 'Vermont' },
  { code: 'VA', name: 'Virginia' },
  { code: 'WA', name: 'Washington' },
  { code: 'WV', name: 'West Virginia' },
  { code: 'WI', name: 'Wisconsin' },
  { code: 'WY', name: 'Wyoming' },
]

// Regulator options
const REGULATORS = [
  'Alabama State Banking Department',
  'Alaska Division of Banking & Securities',
  'Arizona Department of Insurance and Financial Institutions (DIFI)',
  'Arkansas Securities Department',
  'California Department of Financial Protection and Innovation (DFPI)',
  'California Department of Real Estate (DRE)',
  'Colorado Division of Banking',
  'Colorado Division of Financial Services',
  'Colorado Division of Real Estate - Mortgage Division',
  'Connecticut Department of Banking',
  'Delaware Office of the State Bank Commissioner',
  'DC Department of Insurance, Securities and Banking (DISB)',
  'Florida Office of Financial Regulation (OFR)',
  'Georgia Department of Banking and Finance',
  'Hawaii Division of Financial Institutions',
  'Idaho Department of Finance',
  'Illinois Department of Financial and Professional Regulation (IDFPR)',
  'Indiana Department of Financial Institutions',
  'Iowa Division of Banking',
  'Kansas Office of the State Bank Commissioner (OSBC)',
  'Kentucky Department of Financial Institutions (DFI)',
  'Louisiana Office of Financial Institutions (OFI)',
  'Maine Bureau of Consumer Credit Protection',
  'Maryland Office of the Commissioner of Financial Regulation',
  'Massachusetts Division of Banks (DOB)',
  'Michigan Department of Insurance and Financial Services (DIFS)',
  'Minnesota Department of Commerce',
  'Mississippi Department of Banking and Consumer Finance',
  'Missouri Division of Finance',
  'Montana Division of Banking & Financial Institutions',
  'Nebraska Department of Banking and Finance',
  'Nevada Division of Mortgage Lending',
  'Nevada Financial Institutions Division (FID)',
  'New Hampshire Banking Department',
  'New Jersey Department of Banking and Insurance (DOBI)',
  'New Mexico Financial Institutions Division',
  'New York Department of Financial Services (NYDFS)',
  'North Carolina Office of the Commissioner of Banks (NCCOB)',
  'North Dakota Department of Financial Institutions',
  'Ohio Division of Financial Institutions',
  'Ohio Department of Commerce',
  'Oklahoma Department of Consumer Credit',
  'Oregon Division of Financial Regulation (DFR)',
  'Pennsylvania Department of Banking and Securities',
  'Rhode Island Department of Business Regulation (DBR), Banking Division',
  'South Carolina Board of Financial Institutions',
  'South Carolina Department of Consumer Affairs (for certain licenses)',
  'South Dakota Division of Banking',
  'Tennessee Department of Financial Institutions',
  'Texas Department of Savings and Mortgage Lending (SML)',
  'Texas Office of Consumer Credit Commissioner (OCCC)',
  'Utah Division of Real Estate (for mortgage entities)',
  'Vermont Department of Financial Regulation (DFR)',
  'Virginia State Corporation Commission (SCC), Bureau of Financial Institutions',
  'Washington State Department of Financial Institutions (DFI)',
  'West Virginia Division of Financial Institutions',
  'Wisconsin Department of Financial Institutions',
  'Wyoming Division of Banking',
  'Consumer Financial Protection Bureau (CFPB)',
  'U.S. Department of Housing and Urban Development (HUD)',
  'Federal Housing Administration (FHA)',
  'Ginnie Mae',
  'Veterans Affairs (VA) Loan Program',
  'Fannie Mae',
  'Freddie Mac',
  'Federal Deposit Insurance Corporation (FDIC)',
  'Office of the Comptroller of the Currency (OCC)',
  'Federal Reserve Board (FRB)',
]

// Exam Name options
const EXAM_NAMES = [
  'Alabama Examination',
  'Alaska Examination',
  'Arizona Examination',
  'Arkansas Examination',
  'California Examination',
  'Colorado Examination',
  'Connecticut Examination',
  'Delaware Examination',
  'District of Columbia Examination',
  'Florida Examination',
  'Georgia Examination',
  'Hawaii Examination',
  'Idaho Examination',
  'Illinois Examination',
  'Indiana Examination',
  'Iowa Examination',
  'Kansas Examination',
  'Kentucky Examination',
  'Louisiana Examination',
  'Maine Examination',
  'Maryland Examination',
  'Massachusetts Examination',
  'Michigan Examination',
  'Minnesota Examination',
  'Mississippi Examination',
  'Missouri Examination',
  'Montana Examination',
  'Nebraska Examination',
  'Nevada Examination',
  'New Hampshire Examination',
  'New Jersey Examination',
  'New Mexico Examination',
  'New York Examination',
  'North Carolina Examination',
  'North Dakota Examination',
  'Ohio Examination',
  'Oklahoma Examination',
  'Oregon Examination',
  'Pennsylvania Examination',
  'Rhode Island Examination',
  'South Carolina Examination',
  'South Dakota Examination',
  'Tennessee Examination',
  'Texas Examination',
  'Utah Examination',
  'Vermont Examination',
  'Virginia Examination',
  'Washington Examination',
  'West Virginia Examination',
  'Wisconsin Examination',
  'Wyoming Examination',
  'Multi-State Examination',
  'Joint State Examination',
  'CSBS Multi-State Examination',
  'CFPB Full-Scope Examination',
  'CFPB Targeted Examination',
  'CFPB Risk-Based Examination',
  'CFPB Follow-Up Examination',
  'CFPB Supervisory Monitoring Review',
  'HUD/FHA Compliance Review (Lender Monitoring Review)',
  'HUD/FHA Quality Control Review',
  'HUD Annual Recertification Review',
  'Ginnie Mae Issuer Operational Review',
  'Ginnie Mae MBS Compliance Review',
  'VA Lender Compliance Review',
  'Fannie Mae Lender Review',
  'Fannie Mae MORA Audit',
  'Freddie Mac Seller/Servicer Review',
  'Freddie Mac Operational Assessment',
  'FDIC Safety and Soundness Examination',
  'FDIC Compliance Examination',
  'FDIC Consumer Compliance Review',
  'OCC Safety and Soundness Examination',
  'OCC Compliance Examination',
  'OCC Supervisory Review',
  'Federal Reserve Board Safety and Soundness Examination',
  'Federal Reserve Board Consumer Compliance Examination',
  'Federal Reserve Board Supervisory Review',
]

export default function ExaminationsView({ clientId }: ExaminationsViewProps) {
  const { user } = useAuth()
  const [exams, setExams] = useState<Exam[]>([])
  const [selectedExam, setSelectedExam] = useState<Exam | null>(null)
  const [showAddModal, setShowAddModal] = useState(false)
  const [showDetailDrawer, setShowDetailDrawer] = useState(false)
  const [selectedState, setSelectedState] = useState<string | null>(null)
  const [showStateSidebar, setShowStateSidebar] = useState(false)
  const [showLabels, setShowLabels] = useState(true)
  
  // Check if user is client_viewer (read-only)
  const isClientViewer = user?.role === 'client_viewer'
  
  // Filters
  const [stateFilter, setStateFilter] = useState<string>('all')
  const [regulatorFilter, setRegulatorFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [examTypeFilter, setExamTypeFilter] = useState<string>('all')
  const [riskFilter, setRiskFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')

  const [loading, setLoading] = useState(true)

  // Load exams from API
  useEffect(() => {
    const loadExams = async () => {
      try {
        setLoading(true)
        const response = await fetch(`/api/clients/${clientId}/examinations`)
        if (!response.ok) {
          throw new Error('Failed to load examinations')
        }
        const data = await response.json()
        // Backend returns a PaginatedResponse envelope ({items, total, page, ...}).
        // Accept both shapes defensively.
        const list: Exam[] = Array.isArray(data) ? data : (data?.items ?? [])
        const normalizedExams = list.map((exam: Exam) => ({
          ...exam,
          findings: exam.findings || [],
          remediations: exam.remediations || [],
          milestones: exam.milestones || [],
          attachments: exam.attachments || []
        }))
        setExams(normalizedExams)
      } catch (e) {
        console.error('Error loading exams:', e)
      } finally {
        setLoading(false)
      }
    }
    
    loadExams()
  }, [clientId])

  // Refresh exams from API
  const refreshExams = async () => {
    try {
      const response = await fetch(`/api/clients/${clientId}/examinations`)
      if (!response.ok) {
        throw new Error('Failed to load examinations')
      }
      const data = await response.json()
      const list: Exam[] = Array.isArray(data) ? data : (data?.items ?? [])
      const normalizedExams = list.map((exam: Exam) => ({
        ...exam,
        findings: exam.findings || [],
        remediations: exam.remediations || [],
        milestones: exam.milestones || [],
        attachments: exam.attachments || []
      }))
      setExams(normalizedExams)
    } catch (e) {
      console.error('Error refreshing exams:', e)
    }
  }

  // Get unique values for filters
  const regulators = Array.from(new Set(exams.map(e => e.regulator).filter(Boolean)))
  const states = Array.from(new Set(exams.flatMap(e => e.states)))

  // Filter exams
  let filteredExams = exams.filter(exam => {
    if (stateFilter !== 'all' && !exam.states.includes(stateFilter)) return false
    if (regulatorFilter !== 'all' && exam.regulator !== regulatorFilter) return false
    if (statusFilter !== 'all' && exam.status !== statusFilter) return false
    if (examTypeFilter !== 'all' && exam.examType !== examTypeFilter) return false
    if (riskFilter !== 'all' && exam.risk !== riskFilter) return false
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      const matchesName = exam.name.toLowerCase().includes(query)
      const matchesStates = exam.states.some(s => s.toLowerCase().includes(query))
      const matchesRegulator = exam.regulator.toLowerCase().includes(query)
      if (!matchesName && !matchesStates && !matchesRegulator) return false
    }
    return true
  })

  // Calculate statistics
  const stats = {
    activeExams: exams.filter(e => e.status === 'response_due' || e.status === 'fieldwork' || e.status === 'upcoming').length,
    statesInvolved: states.length,
    deadlines14Days: exams.filter(e => {
      if (!e.nextDeadline) return false
      const deadline = new Date(e.nextDeadline)
      const now = new Date()
      const daysUntil = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
      return daysUntil <= 14 && daysUntil >= 0
    }).length,
    openFindings: exams.reduce((sum, e) => sum + e.findingsCount, 0)
  }

  // Create map of state codes to their most severe status
  const stateStatuses = useMemo(() => {
    const statusMap = new Map<string, ExamStatus | null>()
    
    // Helper function to get most severe status for a state
    const getStateStatus = (stateCode: string): ExamStatus | null => {
      const stateExams = exams.filter(e => e.states.includes(stateCode))
      if (stateExams.length === 0) return null
      
      // Priority: response_due > fieldwork > upcoming > scheduled > closed
      if (stateExams.some(e => e.status === 'response_due')) return 'response_due'
      if (stateExams.some(e => e.status === 'fieldwork')) return 'fieldwork'
      if (stateExams.some(e => e.status === 'upcoming')) return 'upcoming'
      if (stateExams.some(e => e.status === 'scheduled')) return 'scheduled'
      if (stateExams.some(e => e.status === 'closed')) return 'closed'
      return null
    }
    
    US_STATES.forEach(state => {
      statusMap.set(state.code, getStateStatus(state.code))
    })
    
    console.log('📊 State statuses updated:', {
      totalStates: statusMap.size,
      statesWithExams: Array.from(statusMap.values()).filter(s => s !== null).length,
      sampleStatuses: Array.from(statusMap.entries()).filter(([_, s]) => s !== null).slice(0, 5),
      examCount: exams.length,
      allExams: exams.map(e => ({ name: e.name, states: e.states, status: e.status }))
    })
    return statusMap
  }, [exams])

  // Create detailed exam data for map tooltips
  const stateExamData = useMemo(() => {
    const dataMap = new Map<string, { 
      status: ExamStatus | null
      examCount: number
      stateCode: string
      stateName: string
      examName?: string
      nextDeadline?: string | null
      examId?: string
      examType?: string
      risk?: string
    }>()
    
    // Helper function to get most severe exam for a state
    const getMostSevereExam = (stateCode: string): Exam | null => {
      const stateExams = exams.filter(e => e.states.includes(stateCode))
      if (stateExams.length === 0) return null
      
      // Priority: response_due > fieldwork > upcoming > scheduled > closed
      const priorityOrder: ExamStatus[] = ['response_due', 'fieldwork', 'upcoming', 'scheduled', 'closed']
      
      for (const status of priorityOrder) {
        const exam = stateExams.find(e => e.status === status)
        if (exam) return exam
      }
      
      return stateExams[0] ?? null // Fallback to first exam
    }
    
    US_STATES.forEach(state => {
      const stateExams = exams.filter(e => e.states.includes(state.code))
      const mostSevereExam = getMostSevereExam(state.code)
      
      dataMap.set(state.code, {
        status: mostSevereExam?.status || null,
        examCount: stateExams.length,
        stateCode: state.code,
        stateName: state.name,
        examName: mostSevereExam?.name,
        nextDeadline: mostSevereExam?.nextDeadline || null,
        examId: mostSevereExam?.id,
        examType: mostSevereExam?.examType,
        risk: mostSevereExam?.risk
      })
    })
    return dataMap
  }, [exams])

  // Get state color based on status
  const getStateColor = (status: ExamStatus | null) => {
    switch (status) {
      case 'response_due': return 'fill-red-500'
      case 'fieldwork': return 'fill-orange-500'
      case 'upcoming': case 'scheduled': return 'fill-yellow-500'
      case 'closed': return 'fill-green-500'
      default: return 'fill-gray-300'
    }
  }

  // Handle state click - open exam detail drawer for most severe exam
  const handleStateClick = (stateCode: string, examId?: string) => {
    // If examId is provided, use it to find and open the exam
    if (examId) {
      const exam = exams.find(e => e.id === examId)
      if (exam) {
        setSelectedExam(exam)
        setShowDetailDrawer(true)
        return
      }
    }
    
    // Fallback to finding most severe exam
    const stateExams = exams.filter(e => e.states.includes(stateCode))
    if (stateExams.length === 0) {
      // No exams, just filter
      setSelectedState(stateCode)
      setStateFilter(stateCode)
      setShowStateSidebar(true)
      return
    }
    
    // Find most severe exam (same priority as getStateStatus)
    const priorityOrder: ExamStatus[] = ['response_due', 'fieldwork', 'upcoming', 'scheduled', 'closed']
    let mostSevereExam: Exam | null = null
    
    for (const status of priorityOrder) {
      const exam = stateExams.find(e => e.status === status)
      if (exam) {
        mostSevereExam = exam
        break
      }
    }
    
    // If no exam found with priority status, use first exam
    if (!mostSevereExam && stateExams.length > 0) {
      mostSevereExam = stateExams[0] ?? null
    }
    
    if (mostSevereExam) {
      setSelectedExam(mostSevereExam)
      setShowDetailDrawer(true)
    } else {
      // Fallback to sidebar
      setSelectedState(stateCode)
      setStateFilter(stateCode)
      setShowStateSidebar(true)
    }
  }

  // Get status display
  const getStatusDisplay = (status: ExamStatus) => {
    switch (status) {
      case 'response_due': return 'Response Due'
      case 'fieldwork': return 'Fieldwork'
      case 'upcoming': return 'Upcoming'
      case 'scheduled': return 'Scheduled'
      case 'closed': return 'Closed'
      default: return status
    }
  }

  // Get status color
  const getStatusColor = (status: ExamStatus) => {
    switch (status) {
      case 'response_due': return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
      case 'fieldwork': return 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400'
      case 'upcoming': case 'scheduled': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400'
      case 'closed': return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-400'
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
    }
  }

  // Get risk color
  const getRiskColor = (risk: RiskLevel) => {
    switch (risk) {
      case 'high': return 'text-red-600 dark:text-red-400'
      case 'medium': return 'text-yellow-600 dark:text-yellow-400'
      case 'low': return 'text-green-600 dark:text-green-400'
    }
  }

  // Handle exam click
  const handleExamClick = (exam: Exam) => {
    setSelectedExam(exam)
    setShowDetailDrawer(true)
  }

  return (
    <div className="w-full">
      <ClientTabHeader
        title="Exams & Investigations"
        subtitle="Regulatory exams, MRAs, and investigations"
        actions={
          !isClientViewer ? (
            <button onClick={() => setShowAddModal(true)} style={clientPrimaryButtonStyle}>
              <Plus size={15} />
              Add Exam
            </button>
          ) : undefined
        }
      />
      <div style={{ padding: 24 }} className="space-y-6">
      {/* Action Bar */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="pl-10 pr-8 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
            >
              <option value="all">State [All]</option>
              {states.map(state => (
                <option key={state} value={state}>{state}</option>
              ))}
            </select>
          </div>
          
          <select
            value={regulatorFilter}
            onChange={(e) => setRegulatorFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
          >
            <option value="all">Regulator [All]</option>
            {regulators.map(reg => (
              <option key={reg} value={reg}>{reg}</option>
            ))}
          </select>
          
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
          >
            <option value="all">Status [All]</option>
            <option value="response_due">Response Due</option>
            <option value="fieldwork">Fieldwork</option>
            <option value="upcoming">Upcoming</option>
            <option value="scheduled">Scheduled</option>
            <option value="closed">Closed</option>
          </select>
          
          <select
            value={examTypeFilter}
            onChange={(e) => setExamTypeFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
          >
            <option value="all">Exam Type [All]</option>
            <option value="full_scope">Full-Scope</option>
            <option value="targeted">Targeted</option>
            <option value="desk_review">Desk Review</option>
            <option value="other">Other</option>
          </select>
          
          <select
            value={riskFilter}
            onChange={(e) => setRiskFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
          >
            <option value="all">Risk [All]</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by exam name, state, regulator..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
            />
          </div>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-4 gap-3">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-3 text-center">
          <div className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">Active Exams</div>
          <div className="text-xl font-bold text-gray-900 dark:text-white">{stats.activeExams}</div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-3 text-center">
          <div className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">States Involved</div>
          <div className="text-xl font-bold text-gray-900 dark:text-white">{stats.statesInvolved}</div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-3 text-center">
          <div className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">Deadlines ≤14 Days</div>
          <div className="text-xl font-bold text-gray-900 dark:text-white">{stats.deadlines14Days}</div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-3 text-center">
          <div className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1">Open Findings</div>
          <div className="text-xl font-bold text-gray-900 dark:text-white">{stats.openFindings}</div>
        </div>
      </div>

      {/* Interactive Map */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-gray-800 dark:to-gray-900 px-6 py-4 border-b border-gray-200 dark:border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                <MapPin className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                INTERACTIVE MAP (U.S. STATES)
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                Hover over states to see exam details • Click to filter
              </p>
            </div>
            <div className="flex items-center gap-3">
              <select className="px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white shadow-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all">
                <option>Color by: Most Severe Status</option>
              </select>
              <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 cursor-pointer hover:text-gray-900 dark:hover:text-gray-200 transition-colors">
                <input 
                  type="checkbox" 
                  checked={showLabels}
                  onChange={(e) => setShowLabels(e.target.checked)}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500" 
                />
                <span>Show Labels</span>
              </label>
            </div>
          </div>
        </div>
        <div className="p-6">
          <div className="relative">
            {process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN ? (
              <USStatesMap
                stateStatuses={stateStatuses}
                stateExamData={stateExamData}
                onStateClick={handleStateClick}
                showLabels={showLabels}
                mapboxAccessToken={process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN}
              />
            ) : (
              <div className="w-full h-96 bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 rounded-lg flex items-center justify-center border-2 border-dashed border-gray-300 dark:border-gray-700">
                <div className="text-center text-gray-500 dark:text-gray-400">
                  <MapPin className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                  <p className="text-sm font-medium">Mapbox Access Token Required</p>
                  <p className="text-xs mt-1">Please set NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN in your .env.local file</p>
                  <p className="text-xs mt-2 text-gray-400">Get your token at: <a href="https://account.mapbox.com/" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">account.mapbox.com</a></p>
                </div>
              </div>
            )}
          </div>
          {/* Enhanced Map Legend */}
          <div className="mt-6 pt-4 border-t border-gray-200 dark:border-gray-700">
            <div className="flex flex-wrap items-center justify-center gap-6 text-xs">
              <div className="flex items-center gap-2 group">
                <div className="w-4 h-4 rounded shadow-sm group-hover:scale-110 transition-transform" style={{ backgroundColor: '#dc2626' }}></div>
                <span className="font-medium text-gray-700 dark:text-gray-300">Response Due / Critical</span>
              </div>
              <div className="flex items-center gap-2 group">
                <div className="w-4 h-4 rounded shadow-sm group-hover:scale-110 transition-transform" style={{ backgroundColor: '#ea580c' }}></div>
                <span className="font-medium text-gray-700 dark:text-gray-300">Fieldwork / Ongoing</span>
              </div>
              <div className="flex items-center gap-2 group">
                <div className="w-4 h-4 rounded shadow-sm group-hover:scale-110 transition-transform" style={{ backgroundColor: '#3b82f6' }}></div>
                <span className="font-medium text-gray-700 dark:text-gray-300">Upcoming / Scheduled</span>
              </div>
              <div className="flex items-center gap-2 group">
                <div className="w-4 h-4 rounded shadow-sm group-hover:scale-110 transition-transform" style={{ backgroundColor: '#059669' }}></div>
                <span className="font-medium text-gray-700 dark:text-gray-300">Closed</span>
              </div>
              <div className="flex items-center gap-2 group">
                <div className="w-4 h-4 rounded shadow-sm group-hover:scale-110 transition-transform bg-gray-300 dark:bg-gray-500"></div>
                <span className="font-medium text-gray-700 dark:text-gray-300">No Exams</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Exams Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700/50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Exam Name</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">States</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Regulator</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Type</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Status</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Next Deadline</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Owner</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Client Contact</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Risk</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Findings</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {filteredExams.length === 0 ? (
                <tr>
                  <td colSpan={11} className="px-4 py-8 text-center text-gray-500 dark:text-gray-400">
                    No exams found. Click "Add Exam" to create your first exam.
                  </td>
                </tr>
              ) : (
                filteredExams.map((exam) => (
                  <tr
                    key={exam.id}
                    onClick={() => handleExamClick(exam)}
                    className="hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-white">
                      {exam.name}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {exam.states.join(', ')}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {exam.regulator}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {exam.examType === 'full_scope' ? 'Full-Scope' : exam.examType === 'targeted' ? 'Targeted' : exam.examType === 'desk_review' ? 'Desk Review' : 'Other'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(exam.status)}`}>
                        {getStatusDisplay(exam.status)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {exam.nextDeadline ? (
                        <div>
                          <div>Next: {new Date(exam.nextDeadline).toLocaleDateString()}</div>
                          {exam.nextDeadlineDescription && (
                            <div className="text-xs text-gray-500">{exam.nextDeadlineDescription}</div>
                          )}
                        </div>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {exam.easeOwnerName || '—'}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {exam.clientContactName || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-sm font-medium ${getRiskColor(exam.risk)}`}>
                        {exam.risk.charAt(0).toUpperCase() + exam.risk.slice(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {exam.findingsCount > 0 ? (
                        <span className="flex items-center gap-1">
                          <AlertCircle className="w-4 h-4 text-red-500" />
                          {exam.findingsCount} Finding{exam.findingsCount !== 1 ? 's' : ''}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          // Menu actions can be added here
                        }}
                        className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                      >
                        <MoreVertical className="w-4 h-4 text-gray-400" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* State Sidebar */}
      {showStateSidebar && selectedState && (
        <div className="fixed right-0 top-0 h-full w-80 bg-white dark:bg-gray-800 shadow-xl z-50 border-l border-gray-200 dark:border-gray-700">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Exams in {selectedState} ({exams.filter(e => e.states.includes(selectedState)).length})
            </h3>
            <button
              onClick={() => {
                setShowStateSidebar(false)
                setSelectedState(null)
                setStateFilter('all')
              }}
              className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="p-6 overflow-y-auto">
            {exams.filter(e => e.states.includes(selectedState)).map(exam => (
              <div
                key={exam.id}
                onClick={() => {
                  handleExamClick(exam)
                  setShowStateSidebar(false)
                }}
                className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg mb-3 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50"
              >
                <div className="font-medium text-gray-900 dark:text-white">{exam.name}</div>
                <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">{exam.regulator}</div>
                <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                  {getStatusDisplay(exam.status)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Exam Modal */}
      {showAddModal && (
        <AddExamModal
          clientId={clientId}
          onClose={() => setShowAddModal(false)}
          onSave={async (newExam) => {
            try {
              const response = await fetch(`/api/clients/${clientId}/examinations`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newExam)
              })
              if (!response.ok) {
                throw new Error('Failed to create examination')
              }
              await refreshExams()
              setShowAddModal(false)
            } catch (error) {
              console.error('Error creating examination:', error)
              alert('Failed to create examination. Please try again.')
            }
          }}
        />
      )}

      {/* Exam Detail Drawer */}
      {showDetailDrawer && selectedExam && (
        <ExamDetailDrawer
          exam={selectedExam}
          onClose={() => {
            setShowDetailDrawer(false)
            setSelectedExam(null)
          }}
          onUpdate={async (updatedExam) => {
            try {
              const response = await fetch(`/api/clients/${clientId}/examinations/${updatedExam.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updatedExam)
              })
              if (!response.ok) {
                throw new Error('Failed to update examination')
              }
              const updated = await response.json()
              await refreshExams()
              setSelectedExam(updated)
            } catch (error) {
              console.error('Error updating examination:', error)
              alert('Failed to update examination. Please try again.')
            }
          }}
        />
      )}
      </div>
    </div>
  )
}

// Add Exam Modal Component
function AddExamModal({
  clientId,
  onClose,
  onSave
}: {
  clientId: string
  onClose: () => void
  onSave: (exam: Exam) => void
}) {
  const [formData, setFormData] = useState({
    name: '',
    states: [] as string[],
    regulator: '',
    examType: 'full_scope' as ExamType,
    status: 'scheduled' as ExamStatus,
    risk: 'medium' as RiskLevel,
    startDate: '',
    targetEndDate: '',
    nextDeadline: '',
    nextDeadlineDescription: '',
    easeOwnerName: '',
    clientContactName: '',
    clientContactEmail: '',
    clientContactPhone: '',
    notes: ''
  })
  
  // Regulator dropdown state
  const [isRegulatorDropdownOpen, setIsRegulatorDropdownOpen] = useState(false)
  const [regulatorSearchQuery, setRegulatorSearchQuery] = useState('')
  const regulatorDropdownRef = useRef<HTMLDivElement>(null)
  
  // Exam Name dropdown state
  const [isExamNameDropdownOpen, setIsExamNameDropdownOpen] = useState(false)
  const [examNameSearchQuery, setExamNameSearchQuery] = useState('')
  const examNameDropdownRef = useRef<HTMLDivElement>(null)
  
  // People dropdown state
  const [people, setPeople] = useState<Array<{ id: string; fullName: string; email: string; phoneNumber: string }>>([])
  const [isPeopleDropdownOpen, setIsPeopleDropdownOpen] = useState(false)
  const [peopleSearchQuery, setPeopleSearchQuery] = useState('')
  const peopleDropdownRef = useRef<HTMLDivElement>(null)
  
  // Fetch people from API
  useEffect(() => {
    const fetchPeople = async () => {
      try {
        const response = await fetch(`/api/clients/${clientId}/people`)
        if (response.ok) {
          const data = await response.json()
          setPeople(data || [])
        }
      } catch (error) {
        console.error('Error fetching people:', error)
        setPeople([])
      }
    }
    fetchPeople()
  }, [clientId])
  
  // Filter regulators based on search query
  const filteredRegulators = useMemo(() => {
    if (!regulatorSearchQuery) return REGULATORS
    const query = regulatorSearchQuery.toLowerCase()
    return REGULATORS.filter(reg => reg.toLowerCase().includes(query))
  }, [regulatorSearchQuery])
  
  // Filter exam names based on search query
  const filteredExamNames = useMemo(() => {
    if (!examNameSearchQuery) return EXAM_NAMES
    const query = examNameSearchQuery.toLowerCase()
    return EXAM_NAMES.filter(name => name.toLowerCase().includes(query))
  }, [examNameSearchQuery])
  
  // Filter people based on search query
  const filteredPeople = useMemo(() => {
    if (!peopleSearchQuery) return people
    const query = peopleSearchQuery.toLowerCase()
    return people.filter(person => 
      person.fullName?.toLowerCase().includes(query)
    )
  }, [peopleSearchQuery, people])
  
  // Get selected regulator label
  const selectedRegulatorLabel = formData.regulator || 'Select a regulator...'
  
  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (regulatorDropdownRef.current && !regulatorDropdownRef.current.contains(event.target as Node)) {
        setIsRegulatorDropdownOpen(false)
      }
      if (examNameDropdownRef.current && !examNameDropdownRef.current.contains(event.target as Node)) {
        setIsExamNameDropdownOpen(false)
      }
      if (peopleDropdownRef.current && !peopleDropdownRef.current.contains(event.target as Node)) {
        setIsPeopleDropdownOpen(false)
      }
    }
    
    if (isRegulatorDropdownOpen || isExamNameDropdownOpen || isPeopleDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isRegulatorDropdownOpen, isExamNameDropdownOpen, isPeopleDropdownOpen])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    // Validate exam name is selected
    if (!formData.name) {
      alert('Please select an exam name')
      return
    }
    
    // Validate regulator is selected
    if (!formData.regulator || formData.regulator === 'Select a regulator...') {
      alert('Please select a regulator')
      return
    }
    
    const now = new Date().toISOString()
    const newExam: Exam = {
      id: `exam-${Date.now()}`,
      clientId: clientId,
      name: formData.name,
      states: formData.states,
      regulator: formData.regulator,
      examType: formData.examType,
      status: formData.status,
      risk: formData.risk,
      startDate: formData.startDate || null,
      targetEndDate: formData.targetEndDate || null,
      nextDeadline: formData.nextDeadline || null,
      nextDeadlineDescription: formData.nextDeadlineDescription || null,
      easeOwnerId: formData.easeOwnerName || null,
      easeOwnerName: formData.easeOwnerName || null,
      clientContactName: formData.clientContactName || null,
      clientContactEmail: formData.clientContactEmail || null,
      clientContactPhone: formData.clientContactPhone || null,
      notes: formData.notes || null,
      findingsCount: 0,
      documentRequestsCount: 0,
      documentUploadsCount: 0,
      milestones: [],
      findings: [],
      remediations: [],
      attachments: [],
      createdAt: now,
      updatedAt: now
    }

    onSave(newExam)
  }

  const toggleState = (stateCode: string) => {
    setFormData(prev => ({
      ...prev,
      states: prev.states.includes(stateCode)
        ? prev.states.filter(s => s !== stateCode)
        : [...prev.states, stateCode]
    }))
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">ADD EXAM</h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="relative" ref={examNameDropdownRef}>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Exam Name *
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={isExamNameDropdownOpen ? examNameSearchQuery : (formData.name || '')}
                onChange={(e) => {
                  setExamNameSearchQuery(e.target.value)
                  setIsExamNameDropdownOpen(true)
                }}
                onFocus={() => {
                  setIsExamNameDropdownOpen(true)
                  setExamNameSearchQuery(formData.name || '')
                }}
                className="w-full px-4 py-2 pr-10 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                placeholder={formData.name ? formData.name : "Search or select exam name..."}
                readOnly={!isExamNameDropdownOpen}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setIsExamNameDropdownOpen(false)
                    setExamNameSearchQuery('')
                  }
                }}
              />
              <button
                type="button"
                onClick={() => {
                  setIsExamNameDropdownOpen(!isExamNameDropdownOpen)
                  if (!isExamNameDropdownOpen) {
                    setExamNameSearchQuery(formData.name || '')
                  }
                }}
                className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <ChevronDown className={`w-5 h-5 transition-transform ${isExamNameDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
            </div>
            {isExamNameDropdownOpen && (
              <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-xl max-h-60 overflow-y-auto overscroll-contain" style={{ top: '100%' }}>
                {filteredExamNames.length === 0 ? (
                  <div className="px-4 py-2 text-sm text-gray-500 dark:text-gray-400">No exam names found</div>
                ) : (
                  filteredExamNames.map(examName => (
                    <button
                      key={examName}
                      type="button"
                      onClick={() => {
                        setFormData({ ...formData, name: examName })
                        setExamNameSearchQuery('')
                        setIsExamNameDropdownOpen(false)
                      }}
                      className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${
                        formData.name === examName
                          ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
                          : 'text-gray-900 dark:text-white'
                      }`}
                    >
                      {examName}
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              States (multi-select) *
            </label>
            <div className="border border-gray-300 dark:border-gray-600 rounded-lg p-4">
              <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 gap-2">
                {US_STATES.map(state => (
                  <label key={state.code} className="flex items-center gap-1.5 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 rounded px-1 py-0.5 transition-colors">
                    <input
                      type="checkbox"
                      checked={formData.states.includes(state.code)}
                      onChange={() => toggleState(state.code)}
                      className="rounded"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">{state.code}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="relative" ref={regulatorDropdownRef}>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Regulator *
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={isRegulatorDropdownOpen ? regulatorSearchQuery : (formData.regulator || '')}
                onChange={(e) => {
                  setRegulatorSearchQuery(e.target.value)
                  setIsRegulatorDropdownOpen(true)
                }}
                onFocus={() => {
                  setIsRegulatorDropdownOpen(true)
                  setRegulatorSearchQuery(formData.regulator || '')
                }}
                className="w-full px-4 py-2 pr-10 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                placeholder={formData.regulator ? formData.regulator : "Search or select regulator..."}
                readOnly={!isRegulatorDropdownOpen}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setIsRegulatorDropdownOpen(false)
                    setRegulatorSearchQuery('')
                  }
                }}
              />
              <button
                type="button"
                onClick={() => {
                  setIsRegulatorDropdownOpen(!isRegulatorDropdownOpen)
                  if (!isRegulatorDropdownOpen) {
                    setRegulatorSearchQuery(formData.regulator || '')
                  }
                }}
                className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <ChevronDown className={`w-5 h-5 transition-transform ${isRegulatorDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
            </div>
            {isRegulatorDropdownOpen && (
              <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-xl max-h-60 overflow-y-auto overscroll-contain" style={{ top: '100%' }}>
                {filteredRegulators.length === 0 ? (
                  <div className="px-4 py-2 text-sm text-gray-500 dark:text-gray-400">No regulators found</div>
                ) : (
                  filteredRegulators.map(regulator => (
                    <button
                      key={regulator}
                      type="button"
                      onClick={() => {
                        setFormData({ ...formData, regulator })
                        setRegulatorSearchQuery('')
                        setIsRegulatorDropdownOpen(false)
                      }}
                      className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${
                        formData.regulator === regulator
                          ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
                          : 'text-gray-900 dark:text-white'
                      }`}
                    >
                      {regulator}
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Exam Type *
              </label>
              <select
                required
                value={formData.examType}
                onChange={(e) => setFormData({ ...formData, examType: e.target.value as ExamType })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
              >
                <option value="full_scope">Full-Scope</option>
                <option value="targeted">Targeted</option>
                <option value="desk_review">Desk Review</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Status *
              </label>
              <select
                required
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as ExamStatus })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
              >
                <option value="scheduled">Scheduled</option>
                <option value="upcoming">Upcoming</option>
                <option value="response_due">Response Due</option>
                <option value="fieldwork">Fieldwork</option>
                <option value="closed">Closed</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Risk Level *
            </label>
            <div className="flex gap-4">
              {(['high', 'medium', 'low'] as RiskLevel[]).map(risk => (
                <label key={risk} className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="risk"
                    value={risk}
                    checked={formData.risk === risk}
                    onChange={(e) => setFormData({ ...formData, risk: e.target.value as RiskLevel })}
                    className="text-[#3b82f6] focus:ring-[#3b82f6]"
                  />
                  <span className="text-sm text-gray-700 dark:text-gray-300 capitalize">{risk}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Start Date
              </label>
              <input
                type="date"
                value={formData.startDate}
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Target End Date
              </label>
              <input
                type="date"
                value={formData.targetEndDate}
                onChange={(e) => setFormData({ ...formData, targetEndDate: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Next Deadline
            </label>
            <input
              type="date"
              value={formData.nextDeadline}
              onChange={(e) => setFormData({ ...formData, nextDeadline: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white mb-2"
            />
            <input
              type="text"
              placeholder="Deadline description (e.g., 'Response Due')"
              value={formData.nextDeadlineDescription}
              onChange={(e) => setFormData({ ...formData, nextDeadlineDescription: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              EASE Owner
            </label>
            <input
              type="text"
              value={formData.easeOwnerName}
              onChange={(e) => setFormData({ ...formData, easeOwnerName: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
            />
          </div>

          <div className="relative" ref={peopleDropdownRef}>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Client Contact Name
            </label>
            <div className="relative">
              <input
                type="text"
                value={isPeopleDropdownOpen ? peopleSearchQuery : (formData.clientContactName || '')}
                onChange={(e) => {
                  setPeopleSearchQuery(e.target.value)
                  setIsPeopleDropdownOpen(true)
                }}
                onFocus={() => {
                  setIsPeopleDropdownOpen(true)
                  setPeopleSearchQuery(formData.clientContactName || '')
                }}
                className="w-full px-4 py-2 pr-10 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                placeholder={formData.clientContactName ? formData.clientContactName : "Search or select contact..."}
                readOnly={!isPeopleDropdownOpen}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setIsPeopleDropdownOpen(false)
                    setPeopleSearchQuery('')
                  }
                }}
              />
              <button
                type="button"
                onClick={() => {
                  setIsPeopleDropdownOpen(!isPeopleDropdownOpen)
                  if (!isPeopleDropdownOpen) {
                    setPeopleSearchQuery(formData.clientContactName || '')
                  }
                }}
                className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <ChevronDown className={`w-5 h-5 transition-transform ${isPeopleDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
            </div>
            {isPeopleDropdownOpen && (
              <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-xl max-h-60 overflow-y-auto overscroll-contain" style={{ top: '100%' }}>
                {filteredPeople.length === 0 ? (
                  <div className="px-4 py-2 text-sm text-gray-500 dark:text-gray-400">No people found</div>
                ) : (
                  filteredPeople.map(person => (
                    <button
                      key={person.id}
                      type="button"
                      onClick={() => {
                        setFormData({ 
                          ...formData, 
                          clientContactName: person.fullName || '',
                          clientContactEmail: person.email || '',
                          clientContactPhone: person.phoneNumber || ''
                        })
                        setPeopleSearchQuery('')
                        setIsPeopleDropdownOpen(false)
                      }}
                      className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${
                        formData.clientContactName === person.fullName
                          ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
                          : 'text-gray-900 dark:text-white'
                      }`}
                    >
                      {person.fullName}
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Client Contact Email
              </label>
              <input
                type="email"
                value={formData.clientContactEmail}
                onChange={(e) => setFormData({ ...formData, clientContactEmail: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Client Contact Phone
              </label>
              <input
                type="tel"
                value={formData.clientContactPhone}
                onChange={(e) => setFormData({ ...formData, clientContactPhone: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>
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
              Create Exam
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// Edit Exam Modal Component
function EditExamModal({
  exam,
  onClose,
  onSave
}: {
  exam: Exam
  onClose: () => void
  onSave: (exam: Exam) => void
}) {
  const [formData, setFormData] = useState({
    name: exam.name,
    states: exam.states,
    regulator: exam.regulator,
    examType: exam.examType,
    status: exam.status,
    risk: exam.risk,
    startDate: exam.startDate || '',
    targetEndDate: exam.targetEndDate || '',
    nextDeadline: exam.nextDeadline || '',
    nextDeadlineDescription: exam.nextDeadlineDescription || '',
    easeOwnerName: exam.easeOwnerName || '',
    clientContactName: exam.clientContactName || '',
    clientContactEmail: exam.clientContactEmail || '',
    clientContactPhone: exam.clientContactPhone || '',
    notes: exam.notes || ''
  })
  
  // Regulator dropdown state
  const [isRegulatorDropdownOpen, setIsRegulatorDropdownOpen] = useState(false)
  const [regulatorSearchQuery, setRegulatorSearchQuery] = useState('')
  const regulatorDropdownRef = useRef<HTMLDivElement>(null)
  
  // Exam Name dropdown state
  const [isExamNameDropdownOpen, setIsExamNameDropdownOpen] = useState(false)
  const [examNameSearchQuery, setExamNameSearchQuery] = useState('')
  const examNameDropdownRef = useRef<HTMLDivElement>(null)
  
  // People dropdown state
  const [people, setPeople] = useState<Array<{ id: string; fullName: string; email: string; phoneNumber: string }>>([])
  const [isPeopleDropdownOpen, setIsPeopleDropdownOpen] = useState(false)
  const [peopleSearchQuery, setPeopleSearchQuery] = useState('')
  const peopleDropdownRef = useRef<HTMLDivElement>(null)
  
  // Fetch people from API
  useEffect(() => {
    const fetchPeople = async () => {
      try {
        const response = await fetch(`/api/clients/${exam.clientId}/people`)
        if (response.ok) {
          const data = await response.json()
          setPeople(data || [])
        }
      } catch (error) {
        console.error('Error fetching people:', error)
        setPeople([])
      }
    }
    fetchPeople()
  }, [exam.clientId])
  
  // Filter regulators based on search query
  const filteredRegulators = useMemo(() => {
    if (!regulatorSearchQuery) return REGULATORS
    const query = regulatorSearchQuery.toLowerCase()
    return REGULATORS.filter(reg => reg.toLowerCase().includes(query))
  }, [regulatorSearchQuery])
  
  // Filter exam names based on search query
  const filteredExamNames = useMemo(() => {
    if (!examNameSearchQuery) return EXAM_NAMES
    const query = examNameSearchQuery.toLowerCase()
    return EXAM_NAMES.filter(name => name.toLowerCase().includes(query))
  }, [examNameSearchQuery])
  
  // Filter people based on search query
  const filteredPeople = useMemo(() => {
    if (!peopleSearchQuery) return people
    const query = peopleSearchQuery.toLowerCase()
    return people.filter(person => 
      person.fullName?.toLowerCase().includes(query)
    )
  }, [peopleSearchQuery, people])
  
  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (regulatorDropdownRef.current && !regulatorDropdownRef.current.contains(event.target as Node)) {
        setIsRegulatorDropdownOpen(false)
      }
      if (examNameDropdownRef.current && !examNameDropdownRef.current.contains(event.target as Node)) {
        setIsExamNameDropdownOpen(false)
      }
      if (peopleDropdownRef.current && !peopleDropdownRef.current.contains(event.target as Node)) {
        setIsPeopleDropdownOpen(false)
      }
    }
    
    if (isRegulatorDropdownOpen || isExamNameDropdownOpen || isPeopleDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [isRegulatorDropdownOpen, isExamNameDropdownOpen, isPeopleDropdownOpen])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.name) {
      alert('Please select an exam name')
      return
    }
    
    if (!formData.regulator || formData.regulator === 'Select a regulator...') {
      alert('Please select a regulator')
      return
    }
    
    const now = new Date().toISOString()
    const updatedExam: Exam = {
      ...exam,
      name: formData.name,
      states: formData.states,
      regulator: formData.regulator,
      examType: formData.examType,
      status: formData.status,
      risk: formData.risk,
      startDate: formData.startDate || null,
      targetEndDate: formData.targetEndDate || null,
      nextDeadline: formData.nextDeadline || null,
      nextDeadlineDescription: formData.nextDeadlineDescription || null,
      easeOwnerId: formData.easeOwnerName || null,
      easeOwnerName: formData.easeOwnerName || null,
      clientContactName: formData.clientContactName || null,
      clientContactEmail: formData.clientContactEmail || null,
      clientContactPhone: formData.clientContactPhone || null,
      notes: formData.notes || null,
      updatedAt: now
    }

    onSave(updatedExam)
  }

  const toggleState = (stateCode: string) => {
    setFormData(prev => ({
      ...prev,
      states: prev.states.includes(stateCode)
        ? prev.states.filter(s => s !== stateCode)
        : [...prev.states, stateCode]
    }))
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-[60] flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">EDIT EXAM</h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Copy all form fields from AddExamModal - using the same structure */}
          <div className="relative" ref={examNameDropdownRef}>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Exam Name *
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={isExamNameDropdownOpen ? examNameSearchQuery : (formData.name || '')}
                onChange={(e) => {
                  setExamNameSearchQuery(e.target.value)
                  setIsExamNameDropdownOpen(true)
                }}
                onFocus={() => {
                  setIsExamNameDropdownOpen(true)
                  setExamNameSearchQuery(formData.name || '')
                }}
                className="w-full px-4 py-2 pr-10 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                placeholder={formData.name ? formData.name : "Search or select exam name..."}
                readOnly={!isExamNameDropdownOpen}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setIsExamNameDropdownOpen(false)
                    setExamNameSearchQuery('')
                  }
                }}
              />
              <button
                type="button"
                onClick={() => {
                  setIsExamNameDropdownOpen(!isExamNameDropdownOpen)
                  if (!isExamNameDropdownOpen) {
                    setExamNameSearchQuery(formData.name || '')
                  }
                }}
                className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <ChevronDown className={`w-5 h-5 transition-transform ${isExamNameDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
            </div>
            {isExamNameDropdownOpen && (
              <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-xl max-h-60 overflow-y-auto overscroll-contain" style={{ top: '100%' }}>
                {filteredExamNames.length === 0 ? (
                  <div className="px-4 py-2 text-sm text-gray-500 dark:text-gray-400">No exam names found</div>
                ) : (
                  filteredExamNames.map(examName => (
                    <button
                      key={examName}
                      type="button"
                      onClick={() => {
                        setFormData({ ...formData, name: examName })
                        setExamNameSearchQuery('')
                        setIsExamNameDropdownOpen(false)
                      }}
                      className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${
                        formData.name === examName
                          ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
                          : 'text-gray-900 dark:text-white'
                      }`}
                    >
                      {examName}
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              States (multi-select) *
            </label>
            <div className="border border-gray-300 dark:border-gray-600 rounded-lg p-4">
              <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 gap-2">
                {US_STATES.map(state => (
                  <label key={state.code} className="flex items-center gap-1.5 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50 rounded px-1 py-0.5 transition-colors">
                    <input
                      type="checkbox"
                      checked={formData.states.includes(state.code)}
                      onChange={() => toggleState(state.code)}
                      className="rounded"
                    />
                    <span className="text-sm text-gray-700 dark:text-gray-300">{state.code}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="relative" ref={regulatorDropdownRef}>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Regulator *
            </label>
            <div className="relative">
              <input
                type="text"
                required
                value={isRegulatorDropdownOpen ? regulatorSearchQuery : (formData.regulator || '')}
                onChange={(e) => {
                  setRegulatorSearchQuery(e.target.value)
                  setIsRegulatorDropdownOpen(true)
                }}
                onFocus={() => {
                  setIsRegulatorDropdownOpen(true)
                  setRegulatorSearchQuery(formData.regulator || '')
                }}
                className="w-full px-4 py-2 pr-10 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                placeholder={formData.regulator ? formData.regulator : "Search or select regulator..."}
                readOnly={!isRegulatorDropdownOpen}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setIsRegulatorDropdownOpen(false)
                    setRegulatorSearchQuery('')
                  }
                }}
              />
              <button
                type="button"
                onClick={() => {
                  setIsRegulatorDropdownOpen(!isRegulatorDropdownOpen)
                  if (!isRegulatorDropdownOpen) {
                    setRegulatorSearchQuery(formData.regulator || '')
                  }
                }}
                className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <ChevronDown className={`w-5 h-5 transition-transform ${isRegulatorDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
            </div>
            {isRegulatorDropdownOpen && (
              <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-xl max-h-60 overflow-y-auto overscroll-contain" style={{ top: '100%' }}>
                {filteredRegulators.length === 0 ? (
                  <div className="px-4 py-2 text-sm text-gray-500 dark:text-gray-400">No regulators found</div>
                ) : (
                  filteredRegulators.map(regulator => (
                    <button
                      key={regulator}
                      type="button"
                      onClick={() => {
                        setFormData({ ...formData, regulator })
                        setRegulatorSearchQuery('')
                        setIsRegulatorDropdownOpen(false)
                      }}
                      className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${
                        formData.regulator === regulator
                          ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
                          : 'text-gray-900 dark:text-white'
                      }`}
                    >
                      {regulator}
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Exam Type *
              </label>
              <select
                required
                value={formData.examType}
                onChange={(e) => setFormData({ ...formData, examType: e.target.value as ExamType })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
              >
                <option value="full_scope">Full-Scope Compliance</option>
                <option value="targeted">Targeted</option>
                <option value="desk_review">Desk Review</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Status *
              </label>
              <select
                required
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as ExamStatus })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
              >
                <option value="scheduled">Scheduled</option>
                <option value="upcoming">Upcoming</option>
                <option value="response_due">Response Due</option>
                <option value="fieldwork">Fieldwork</option>
                <option value="closed">Closed</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Risk Level *
            </label>
            <select
              required
              value={formData.risk}
              onChange={(e) => setFormData({ ...formData, risk: e.target.value as RiskLevel })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Start Date
              </label>
              <input
                type="date"
                value={formData.startDate}
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Target End Date
              </label>
              <input
                type="date"
                value={formData.targetEndDate}
                onChange={(e) => setFormData({ ...formData, targetEndDate: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Next Deadline
              </label>
              <input
                type="date"
                value={formData.nextDeadline}
                onChange={(e) => setFormData({ ...formData, nextDeadline: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Deadline Description
              </label>
              <input
                type="text"
                placeholder="Deadline description (e.g., 'Response Due')"
                value={formData.nextDeadlineDescription}
                onChange={(e) => setFormData({ ...formData, nextDeadlineDescription: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              EASE Owner
            </label>
            <input
              type="text"
              value={formData.easeOwnerName}
              onChange={(e) => setFormData({ ...formData, easeOwnerName: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
            />
          </div>

          <div className="relative" ref={peopleDropdownRef}>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Client Contact Name
            </label>
            <div className="relative">
              <input
                type="text"
                value={isPeopleDropdownOpen ? peopleSearchQuery : (formData.clientContactName || '')}
                onChange={(e) => {
                  setPeopleSearchQuery(e.target.value)
                  setIsPeopleDropdownOpen(true)
                }}
                onFocus={() => {
                  setIsPeopleDropdownOpen(true)
                  setPeopleSearchQuery(formData.clientContactName || '')
                }}
                className="w-full px-4 py-2 pr-10 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
                placeholder={formData.clientContactName ? formData.clientContactName : "Search or select contact..."}
                readOnly={!isPeopleDropdownOpen}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setIsPeopleDropdownOpen(false)
                    setPeopleSearchQuery('')
                  }
                }}
              />
              <button
                type="button"
                onClick={() => {
                  setIsPeopleDropdownOpen(!isPeopleDropdownOpen)
                  if (!isPeopleDropdownOpen) {
                    setPeopleSearchQuery(formData.clientContactName || '')
                  }
                }}
                className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <ChevronDown className={`w-5 h-5 transition-transform ${isPeopleDropdownOpen ? 'rotate-180' : ''}`} />
              </button>
            </div>
            {isPeopleDropdownOpen && (
              <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-xl max-h-60 overflow-y-auto overscroll-contain" style={{ top: '100%' }}>
                {filteredPeople.length === 0 ? (
                  <div className="px-4 py-2 text-sm text-gray-500 dark:text-gray-400">No people found</div>
                ) : (
                  filteredPeople.map(person => (
                    <button
                      key={person.id}
                      type="button"
                      onClick={() => {
                        setFormData({ 
                          ...formData, 
                          clientContactName: person.fullName || '',
                          clientContactEmail: person.email || '',
                          clientContactPhone: person.phoneNumber || ''
                        })
                        setPeopleSearchQuery('')
                        setIsPeopleDropdownOpen(false)
                      }}
                      className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${
                        formData.clientContactName === person.fullName
                          ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400'
                          : 'text-gray-900 dark:text-white'
                      }`}
                    >
                      {person.fullName}
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Client Contact Email
              </label>
              <input
                type="email"
                value={formData.clientContactEmail}
                onChange={(e) => setFormData({ ...formData, clientContactEmail: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Client Contact Phone
              </label>
              <input
                type="tel"
                value={formData.clientContactPhone}
                onChange={(e) => setFormData({ ...formData, clientContactPhone: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>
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
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// Exam Detail Drawer Component
function ExamDetailDrawer({
  exam,
  onClose,
  onUpdate
}: {
  exam: Exam
  onClose: () => void
  onUpdate: (exam: Exam) => void
}) {
  const [notes, setNotes] = useState(exam.notes || '')
  const [attachments, setAttachments] = useState<ExamAttachment[]>(exam.attachments || [])
  const [uploadingAttachment, setUploadingAttachment] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showMilestoneModal, setShowMilestoneModal] = useState(false)
  const [showFindingModal, setShowFindingModal] = useState(false)
  const [showRemediationModal, setShowRemediationModal] = useState(false)
  const [editingMilestone, setEditingMilestone] = useState<ExamMilestone | null>(null)
  const [editingFinding, setEditingFinding] = useState<ExamFinding | null>(null)
  const [editingRemediation, setEditingRemediation] = useState<ExamRemediation | null>(null)
  const [preSelectedFindingId, setPreSelectedFindingId] = useState<string | null>(null)

  // Update attachments when exam changes
  useEffect(() => {
    setAttachments(exam.attachments || [])
  }, [exam])

  const handleNotesSave = () => {
    onUpdate({ ...exam, notes: notes || null, updatedAt: new Date().toISOString() })
  }

  const handleAttachmentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    setUploadingAttachment(true)
    
    try {
      // Upload files to server
      const uploadPromises = Array.from(files).map(async (file) => {
        const formData = new FormData()
        formData.append('file', file)
        
        const response = await fetch(`/api/clients/${exam.clientId}/examinations/${exam.id}/attachments`, {
          method: 'POST',
          body: formData
        })
        
        if (!response.ok) {
          const error = await response.json()
          throw new Error(error.error || 'Failed to upload file')
        }
        
        return response.json()
      })

      const newAttachments: ExamAttachment[] = await Promise.all(uploadPromises)

      const updatedAttachments = [...attachments, ...newAttachments]
      setAttachments(updatedAttachments)
      
      // Update exam with new attachments
      onUpdate({ 
        ...exam, 
        attachments: updatedAttachments,
        documentUploadsCount: updatedAttachments.length,
        updatedAt: new Date().toISOString() 
      })
    } catch (error: any) {
      console.error('Error uploading files:', error)
      alert(`Error uploading files: ${error.message || 'Please try again.'}`)
    } finally {
      setUploadingAttachment(false)
      // Reset file input
      e.target.value = ''
    }
  }

  const handleDeleteAttachment = async (attachment: ExamAttachment) => {
    try {
      // Extract file path from URL if it's a storage URL
      // The URL format is: ${API_BASE}/storage/${bucket}/${path}
      let filePath: string | null = null

      if (attachment.url.includes('/storage/client-documents/')) {
        // Extract path from FastAPI storage URL
        const urlParts = attachment.url.split('/storage/')
        if (urlParts.length > 1) {
          // Remove query parameters
          filePath = (urlParts[1] ?? '').split('?')[0] ?? null
        }
      } else if (attachment.url.startsWith('blob:')) {
        // For blob URLs (temporary), just remove from local state
        filePath = null
      }
      
      // Delete from server if it's a stored file
      if (filePath) {
        const response = await fetch(
          `/api/clients/${exam.clientId}/examinations/${exam.id}/attachments?filePath=${encodeURIComponent(filePath)}`,
          { method: 'DELETE' }
        )
        
        if (!response.ok) {
          const error = await response.json()
          throw new Error(error.error || 'Failed to delete file from server')
        }
      }
      
      // Remove from local state
      const updatedAttachments = attachments.filter(a => a.id !== attachment.id)
      setAttachments(updatedAttachments)
      
      // Update exam
      onUpdate({ 
        ...exam, 
        attachments: updatedAttachments,
        documentUploadsCount: updatedAttachments.length,
        updatedAt: new Date().toISOString() 
      })
    } catch (error: any) {
      console.error('Error deleting attachment:', error)
      alert(`Error deleting attachment: ${error.message || 'Please try again.'}`)
    }
  }
  
  const handleEditSave = (updatedExam: Exam) => {
    onUpdate(updatedExam)
    setShowEditModal(false)
  }

  const handleAddMilestone = async (milestone: ExamMilestone) => {
    try {
      const response = await fetch(`/api/clients/${exam.clientId}/examinations/${exam.id}/milestones`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(milestone)
      })
      if (!response.ok) throw new Error('Failed to create milestone')
      const created = await response.json()
      const updated = {
        ...exam,
        milestones: [...(exam.milestones || []), created],
        updatedAt: new Date().toISOString()
      }
      onUpdate(updated)
      setShowMilestoneModal(false)
    } catch (error) {
      console.error('Error creating milestone:', error)
      alert('Failed to create milestone. Please try again.')
    }
  }

  const handleUpdateMilestone = async (updatedMilestone: ExamMilestone) => {
    try {
      const response = await fetch(`/api/clients/${exam.clientId}/examinations/${exam.id}/milestones/${updatedMilestone.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedMilestone)
      })
      if (!response.ok) throw new Error('Failed to update milestone')
      const updated = await response.json()
      const examUpdated = {
        ...exam,
        milestones: (exam.milestones || []).map(m => m.id === updated.id ? updated : m),
        updatedAt: new Date().toISOString()
      }
      onUpdate(examUpdated)
      setEditingMilestone(null)
    } catch (error) {
      console.error('Error updating milestone:', error)
      alert('Failed to update milestone. Please try again.')
    }
  }

  const handleDeleteMilestone = async (milestoneId: string) => {
    try {
      const response = await fetch(`/api/clients/${exam.clientId}/examinations/${exam.id}/milestones/${milestoneId}`, {
        method: 'DELETE'
      })
      if (!response.ok) throw new Error('Failed to delete milestone')
      const updated = {
        ...exam,
        milestones: (exam.milestones || []).filter(m => m.id !== milestoneId),
        updatedAt: new Date().toISOString()
      }
      onUpdate(updated)
    } catch (error) {
      console.error('Error deleting milestone:', error)
      alert('Failed to delete milestone. Please try again.')
    }
  }

  const handleAddFinding = async (finding: ExamFinding) => {
    try {
      const response = await fetch(`/api/clients/${exam.clientId}/examinations/${exam.id}/findings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(finding)
      })
      if (!response.ok) throw new Error('Failed to create finding')
      const created = await response.json()
      const updated = {
        ...exam,
        findings: [...(exam.findings || []), created],
        findingsCount: (exam.findingsCount || 0) + 1,
        updatedAt: new Date().toISOString()
      }
      onUpdate(updated)
      setShowFindingModal(false)
    } catch (error) {
      console.error('Error creating finding:', error)
      alert('Failed to create finding. Please try again.')
    }
  }

  const handleUpdateFinding = async (updatedFinding: ExamFinding) => {
    try {
      const response = await fetch(`/api/clients/${exam.clientId}/examinations/${exam.id}/findings/${updatedFinding.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedFinding)
      })
      if (!response.ok) throw new Error('Failed to update finding')
      const updated = await response.json()
      const examUpdated = {
        ...exam,
        findings: (exam.findings || []).map(f => f.id === updated.id ? updated : f),
        updatedAt: new Date().toISOString()
      }
      onUpdate(examUpdated)
      setEditingFinding(null)
    } catch (error) {
      console.error('Error updating finding:', error)
      alert('Failed to update finding. Please try again.')
    }
  }

  const handleDeleteFinding = async (findingId: string) => {
    try {
      const response = await fetch(`/api/clients/${exam.clientId}/examinations/${exam.id}/findings/${findingId}`, {
        method: 'DELETE'
      })
      if (!response.ok) throw new Error('Failed to delete finding')
      const updated = {
        ...exam,
        findings: (exam.findings || []).filter(f => f.id !== findingId),
        findingsCount: Math.max(0, (exam.findingsCount || 0) - 1),
        updatedAt: new Date().toISOString()
      }
      onUpdate(updated)
    } catch (error) {
      console.error('Error deleting finding:', error)
      alert('Failed to delete finding. Please try again.')
    }
  }

  const handleAddRemediation = async (remediation: ExamRemediation) => {
    try {
      const response = await fetch(`/api/clients/${exam.clientId}/examinations/${exam.id}/remediations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(remediation)
      })
      if (!response.ok) throw new Error('Failed to create remediation')
      const created = await response.json()
      const updated = {
        ...exam,
        remediations: [...(exam.remediations || []), created],
        updatedAt: new Date().toISOString()
      }
      onUpdate(updated)
      setShowRemediationModal(false)
    } catch (error) {
      console.error('Error creating remediation:', error)
      alert('Failed to create remediation. Please try again.')
    }
  }

  const handleUpdateRemediation = async (updatedRemediation: ExamRemediation) => {
    try {
      const response = await fetch(`/api/clients/${exam.clientId}/examinations/${exam.id}/remediations/${updatedRemediation.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedRemediation)
      })
      if (!response.ok) throw new Error('Failed to update remediation')
      const updated = await response.json()
      const examUpdated = {
        ...exam,
        remediations: (exam.remediations || []).map(r => r.id === updated.id ? updated : r),
        updatedAt: new Date().toISOString()
      }
      onUpdate(examUpdated)
      setEditingRemediation(null)
    } catch (error) {
      console.error('Error updating remediation:', error)
      alert('Failed to update remediation. Please try again.')
    }
  }

  const handleDeleteRemediation = async (remediationId: string) => {
    try {
      const response = await fetch(`/api/clients/${exam.clientId}/examinations/${exam.id}/remediations/${remediationId}`, {
        method: 'DELETE'
      })
      if (!response.ok) throw new Error('Failed to delete remediation')
      const updated = {
        ...exam,
        remediations: (exam.remediations || []).filter(r => r.id !== remediationId),
        updatedAt: new Date().toISOString()
      }
      onUpdate(updated)
    } catch (error) {
      console.error('Error deleting remediation:', error)
      alert('Failed to delete remediation. Please try again.')
    }
  }

  const getStatusColor = (status: ExamStatus) => {
    switch (status) {
      case 'response_due': return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
      case 'fieldwork': return 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400'
      case 'upcoming': case 'scheduled': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400'
      case 'closed': return 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-400'
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300'
    }
  }

  const getRiskColor = (risk: RiskLevel) => {
    switch (risk) {
      case 'high': return 'text-red-600 dark:text-red-400'
      case 'medium': return 'text-yellow-600 dark:text-yellow-400'
      case 'low': return 'text-green-600 dark:text-green-400'
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex">
      <div className="ml-auto w-full max-w-2xl bg-white dark:bg-gray-800 h-full overflow-y-auto shadow-xl">
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6 flex items-center justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              {exam.states.map(state => (
                <span key={state} className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400 rounded">
                  {state}
                </span>
              ))}
              <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(exam.status)}`}>
                Status: {exam.status === 'response_due' ? 'Response Due' : exam.status === 'fieldwork' ? 'Fieldwork' : exam.status === 'upcoming' ? 'Upcoming' : exam.status === 'scheduled' ? 'Scheduled' : 'Closed'}
              </span>
              <span className={`px-2 py-1 text-xs font-medium ${getRiskColor(exam.risk)}`}>
                Risk: {exam.risk.charAt(0).toUpperCase() + exam.risk.slice(1)}
              </span>
            </div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">{exam.name}</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowEditModal(true)}
              className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
            >
              <Edit className="w-4 h-4" />
              Edit Exam
            </button>
            <button
              className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              onClick={onClose}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Snapshot Section */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">SNAPSHOT</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-400">States:</span>
                <span className="ml-2 text-sm font-medium text-gray-900 dark:text-white">{exam.states.join(', ')}</span>
              </div>
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-400">Regulator:</span>
                <span className="ml-2 text-sm font-medium text-gray-900 dark:text-white">{exam.regulator}</span>
              </div>
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-400">Exam Type:</span>
                <span className="ml-2 text-sm font-medium text-gray-900 dark:text-white">
                  {exam.examType === 'full_scope' ? 'Full-Scope Compliance' : exam.examType === 'targeted' ? 'Targeted' : exam.examType === 'desk_review' ? 'Desk Review' : 'Other'}
                </span>
              </div>
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-400">Status:</span>
                <span className="ml-2 text-sm font-medium text-gray-900 dark:text-white">
                  {exam.status === 'response_due' ? 'Response Due' : exam.status === 'fieldwork' ? 'Fieldwork' : exam.status === 'upcoming' ? 'Upcoming' : exam.status === 'scheduled' ? 'Scheduled' : 'Closed'}
                </span>
              </div>
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-400">Start Date:</span>
                <span className="ml-2 text-sm font-medium text-gray-900 dark:text-white">
                  {exam.startDate ? new Date(exam.startDate).toLocaleDateString() : 'N/A'}
                </span>
              </div>
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-400">Target End Date:</span>
                <span className="ml-2 text-sm font-medium text-gray-900 dark:text-white">
                  {exam.targetEndDate ? new Date(exam.targetEndDate).toLocaleDateString() : 'N/A'}
                </span>
              </div>
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-400">Next Deadline:</span>
                <span className="ml-2 text-sm font-medium text-gray-900 dark:text-white">
                  {exam.nextDeadline ? new Date(exam.nextDeadline).toLocaleDateString() : 'N/A'}
                </span>
                {exam.nextDeadlineDescription && (
                  <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">{exam.nextDeadlineDescription}</div>
                )}
              </div>
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-400">EASE Owner:</span>
                <span className="ml-2 text-sm font-medium text-gray-900 dark:text-white">
                  {exam.easeOwnerName || 'N/A'}
                </span>
              </div>
              <div>
                <span className="text-sm text-gray-600 dark:text-gray-400">Client Contact:</span>
                <span className="ml-2 text-sm font-medium text-gray-900 dark:text-white">
                  {exam.clientContactName || 'N/A'}
                </span>
              </div>
            </div>
          </div>

          {/* Milestones Section */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">MILESTONES</h3>
              <button 
                onClick={() => {
                  setEditingMilestone(null)
                  setShowMilestoneModal(true)
                }}
                className="flex items-center gap-2 px-3 py-1.5 text-sm text-[#3b82f6] hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add Milestone
              </button>
            </div>
            {(!exam.milestones || exam.milestones.length === 0) ? (
              <p className="text-sm text-gray-500 dark:text-gray-400 italic">No milestones added yet</p>
            ) : (
              <div className="space-y-3">
                {(exam.milestones || []).map(milestone => (
                  <div key={milestone.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3">
                        {milestone.completed ? (
                          <CheckCircle className="w-5 h-5 text-green-500 mt-0.5" />
                        ) : (
                          <Clock className="w-5 h-5 text-gray-400 mt-0.5" />
                        )}
                        <div>
                          <div className="font-medium text-gray-900 dark:text-white">{milestone.name}</div>
                          <div className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                            Due: {new Date(milestone.dueDate).toLocaleDateString()}
                          </div>
                          {milestone.description && (
                            <div className="text-sm text-gray-500 dark:text-gray-400 mt-1">{milestone.description}</div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Document Requests Section */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">DOCUMENT REQUESTS</h3>
            <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600 dark:text-gray-400">Requested:</span>
                <span className="text-lg font-bold text-gray-900 dark:text-white">{exam.documentRequestsCount}</span>
              </div>
              <div className="flex items-center justify-between mt-2">
                <span className="text-sm text-gray-600 dark:text-gray-400">Uploaded:</span>
                <span className="text-lg font-bold text-gray-900 dark:text-white">
                  {exam.documentUploadsCount} ({exam.documentRequestsCount > 0 ? Math.round((exam.documentUploadsCount / exam.documentRequestsCount) * 100) : 0}%)
                </span>
              </div>
            </div>
          </div>

          {/* Findings Section */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">FINDINGS</h3>
              <button 
                onClick={() => {
                  setEditingFinding(null)
                  setShowFindingModal(true)
                }}
                className="flex items-center gap-2 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add Finding
              </button>
            </div>
            {(!exam.findings || exam.findings.length === 0) ? (
              <p className="text-sm text-gray-500 dark:text-gray-400 italic">No findings recorded</p>
            ) : (
              <div className="space-y-3">
                {(exam.findings || []).map(finding => {
                  const severityColors = {
                    critical: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400',
                    high: 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400',
                    medium: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
                    low: 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400'
                  }
                  const statusColors = {
                    open: 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300',
                    in_remediation: 'bg-orange-50 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300',
                    remediated: 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300',
                    closed: 'bg-gray-50 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                  }
                  return (
                    <div key={finding.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <AlertCircle className="w-5 h-5 text-red-500" />
                            <div className="font-medium text-gray-900 dark:text-white">{finding.title}</div>
                            <span className={`px-2 py-0.5 text-xs font-medium rounded ${severityColors[finding.severity]}`}>
                              {finding.severity.toUpperCase()}
                            </span>
                            <span className={`px-2 py-0.5 text-xs font-medium rounded ${statusColors[finding.status]}`}>
                              {finding.status.replace('_', ' ').toUpperCase()}
                            </span>
                          </div>
                          <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">{finding.description}</div>
                          <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                            <span>Identified: {new Date(finding.identifiedDate).toLocaleDateString()}</span>
                            {finding.dueDate && (
                              <span>Due: {new Date(finding.dueDate).toLocaleDateString()}</span>
                            )}
                          </div>
                          {finding.remediationNotes && (
                            <div className="mt-2 text-sm text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-800 rounded p-2">
                              <strong>Remediation Notes:</strong> {finding.remediationNotes}
                            </div>
                          )}
                          {/* Show linked remediations */}
                          {exam.remediations && exam.remediations.filter(r => r.findingId === finding.id).length > 0 && (
                            <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                              <div className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">Linked Remediations:</div>
                              <div className="space-y-2">
                                {exam.remediations.filter(r => r.findingId === finding.id).map(remediation => {
                                  const statusColors = {
                                    pending: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
                                    in_progress: 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400',
                                    completed: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
                                    verified: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-400'
                                  }
                                  return (
                                    <div key={remediation.id} className="bg-green-50 dark:bg-green-900/10 border border-green-200 dark:border-green-800 rounded p-2 flex items-start justify-between">
                                      <div className="flex-1">
                                        <div className="flex items-center gap-2">
                                          <CheckCircle className="w-4 h-4 text-green-500" />
                                          <span className="text-sm font-medium text-gray-900 dark:text-white">{remediation.title}</span>
                                          <span className={`px-2 py-0.5 text-xs font-medium rounded ${statusColors[remediation.status]}`}>
                                            {remediation.status.replace('_', ' ').toUpperCase()}
                                          </span>
                                        </div>
                                        {remediation.description && (
                                          <div className="text-xs text-gray-600 dark:text-gray-400 mt-1">{remediation.description}</div>
                                        )}
                                        {remediation.documents && remediation.documents.length > 0 && (
                                          <div className="mt-2 flex flex-wrap gap-1">
                                            {remediation.documents.map(doc => (
                                              <a
                                                key={doc.id}
                                                href={doc.url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="flex items-center gap-1 px-1.5 py-0.5 text-xs bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 rounded border border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/30"
                                              >
                                                <FileText className="w-3 h-3" />
                                                <span className="truncate max-w-[100px]">{doc.name}</span>
                                              </a>
                                            ))}
                                          </div>
                                        )}
                                      </div>
                                      <div className="flex items-center gap-1">
                                        <button
                                          onClick={() => {
                                            setEditingRemediation(remediation)
                                            setShowRemediationModal(true)
                                          }}
                                          className="p-1 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400"
                                        >
                                          <Edit className="w-3 h-3" />
                                        </button>
                                        <button
                                          onClick={() => handleDeleteRemediation(remediation.id)}
                                          className="p-1 text-gray-400 hover:text-red-600 dark:hover:text-red-400"
                                        >
                                          <X className="w-3 h-3" />
                                        </button>
                                      </div>
                                    </div>
                                  )
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              setPreSelectedFindingId(finding.id)
                              setEditingRemediation(null)
                              setShowRemediationModal(true)
                            }}
                            className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-green-600 hover:text-green-700 dark:hover:text-green-500 hover:bg-green-50 dark:hover:bg-green-900/20 rounded transition-colors border border-green-200 dark:border-green-800"
                            title="Click to add a remediation for this finding. You can add multiple remediations."
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add Remediation</span>
                          </button>
                          <button
                            onClick={() => {
                              setEditingFinding(finding)
                              setShowFindingModal(true)
                            }}
                            className="p-1 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteFinding(finding.id)}
                            className="p-1 text-gray-400 hover:text-red-600 dark:hover:text-red-400"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Remediations Section - Show only unlinked remediations */}
          {exam.remediations && exam.remediations.filter(r => !r.findingId).length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">STANDALONE REMEDIATIONS</h3>
                <button 
                  onClick={() => {
                    setEditingRemediation(null)
                    setShowRemediationModal(true)
                  }}
                  className="flex items-center gap-2 px-3 py-1.5 text-sm text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded-lg transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Add Remediation
                </button>
              </div>
              <div className="space-y-3">
                {exam.remediations.filter(r => !r.findingId).map(remediation => {
                  const statusColors = {
                    pending: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
                    in_progress: 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400',
                    completed: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
                    verified: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/20 dark:text-emerald-400'
                  }
                  return (
                    <div key={remediation.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <CheckCircle className="w-5 h-5 text-green-500" />
                            <div className="font-medium text-gray-900 dark:text-white">{remediation.title}</div>
                            <span className={`px-2 py-0.5 text-xs font-medium rounded ${statusColors[remediation.status]}`}>
                              {remediation.status.replace('_', ' ').toUpperCase()}
                            </span>
                          </div>
                          <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">{remediation.description}</div>
                          <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
                            {remediation.dueDate && (
                              <span>Due: {new Date(remediation.dueDate).toLocaleDateString()}</span>
                            )}
                            {remediation.completedDate && (
                              <span>Completed: {new Date(remediation.completedDate).toLocaleDateString()}</span>
                            )}
                            {remediation.assignedTo && (
                              <span>Assigned to: {remediation.assignedTo}</span>
                            )}
                          </div>
                          {remediation.notes && (
                            <div className="mt-2 text-sm text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-800 rounded p-2">
                              <strong>Notes:</strong> {remediation.notes}
                            </div>
                          )}
                          {remediation.documents && remediation.documents.length > 0 && (
                            <div className="mt-2">
                              <div className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">Documents:</div>
                              <div className="flex flex-wrap gap-2">
                                {remediation.documents.map(doc => (
                                  <a
                                    key={doc.id}
                                    href={doc.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center gap-1.5 px-2 py-1 text-xs bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 rounded border border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/30 transition-colors"
                                  >
                                    <FileText className="w-3.5 h-3.5" />
                                    <span className="truncate max-w-[150px]">{doc.name}</span>
                                    {doc.size && (
                                      <span className="text-xs text-blue-600 dark:text-blue-500">
                                        ({(doc.size / 1024).toFixed(1)} KB)
                                      </span>
                                    )}
                                  </a>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              setEditingRemediation(remediation)
                              setShowRemediationModal(true)
                            }}
                            className="p-1 text-gray-400 hover:text-blue-600 dark:hover:text-blue-400"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => handleDeleteRemediation(remediation.id)}
                            className="p-1 text-gray-400 hover:text-red-600 dark:hover:text-red-400"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Attachments Section */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">ATTACHMENTS</h3>
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 px-4 py-2 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/30 cursor-pointer transition-colors border border-blue-200 dark:border-blue-800">
                  <Upload className="w-4 h-4" />
                  <span className="text-sm font-medium">Upload Document</span>
                  <input
                    type="file"
                    multiple
                    onChange={handleAttachmentUpload}
                    disabled={uploadingAttachment}
                    className="hidden"
                  />
                </label>
                {uploadingAttachment && (
                  <span className="text-sm text-gray-500 dark:text-gray-400">Uploading...</span>
                )}
              </div>
              
              {attachments.length > 0 && (
                <div className="space-y-2">
                  {attachments.map(attachment => (
                    <div key={attachment.id} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-700/50 transition-colors">
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <FileText className="w-5 h-5 text-gray-400 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-gray-900 dark:text-white truncate">{attachment.name}</div>
                          <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400 mt-1">
                            {attachment.size && (
                              <span>{(attachment.size / 1024).toFixed(2)} KB</span>
                            )}
                            <span>Uploaded: {new Date(attachment.uploadedAt).toLocaleDateString()}</span>
                            {attachment.uploadedBy && (
                              <span>By: {attachment.uploadedBy}</span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <a
                          href={attachment.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 text-blue-600 hover:text-blue-700 dark:hover:text-blue-500"
                          title="View document"
                        >
                          <Eye className="w-4 h-4" />
                        </a>
                        <a
                          href={attachment.url}
                          download={attachment.name}
                          className="p-1.5 text-green-600 hover:text-green-700 dark:hover:text-green-500"
                          title="Download document"
                        >
                          <Download className="w-4 h-4" />
                        </a>
                        <button
                          onClick={() => handleDeleteAttachment(attachment)}
                          className="p-1.5 text-red-600 hover:text-red-700 dark:hover:text-red-500"
                          title="Delete document"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {attachments.length === 0 && (
                <p className="text-sm text-gray-500 dark:text-gray-400 italic">No documents uploaded yet</p>
              )}
            </div>
          </div>

          {/* Internal Notes Section */}
          <div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">INTERNAL NOTES</h3>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              onBlur={handleNotesSave}
              rows={4}
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white resize-none"
              placeholder="Internal notes for this exam..."
            />
          </div>
        </div>
      </div>
      
      {/* Edit Exam Modal */}
      {showEditModal && (
        <EditExamModal
          exam={exam}
          onClose={() => setShowEditModal(false)}
          onSave={handleEditSave}
        />
      )}
      
      {/* Milestone Modal */}
      {showMilestoneModal && (
        <MilestoneModal
          examId={exam.id}
          milestone={editingMilestone}
          onClose={() => {
            setShowMilestoneModal(false)
            setEditingMilestone(null)
          }}
          onSave={(milestone) => {
            if (editingMilestone) {
              handleUpdateMilestone(milestone)
            } else {
              handleAddMilestone(milestone)
            }
          }}
        />
      )}
      
      {/* Finding Modal */}
      {showFindingModal && (
        <FindingModal
          examId={exam.id}
          finding={editingFinding}
          onClose={() => {
            setShowFindingModal(false)
            setEditingFinding(null)
          }}
          onSave={(finding) => {
            if (editingFinding) {
              handleUpdateFinding(finding)
            } else {
              handleAddFinding(finding)
            }
          }}
        />
      )}
      
      {/* Remediation Modal */}
      {showRemediationModal && (
        <RemediationModal
          examId={exam.id}
          findings={exam.findings || []}
          remediation={editingRemediation}
          preSelectedFindingId={preSelectedFindingId}
          onClose={() => {
            setShowRemediationModal(false)
            setEditingRemediation(null)
            setPreSelectedFindingId(null)
          }}
          onSave={(remediation) => {
            if (editingRemediation) {
              handleUpdateRemediation(remediation)
            } else {
              handleAddRemediation(remediation)
            }
            setPreSelectedFindingId(null)
          }}
        />
      )}
    </div>
  )
}

// Milestone Modal Component
function MilestoneModal({
  examId,
  milestone,
  onClose,
  onSave
}: {
  examId: string
  milestone: ExamMilestone | null
  onClose: () => void
  onSave: (milestone: ExamMilestone) => void
}) {
  const [formData, setFormData] = useState({
    name: milestone?.name || '',
    dueDate: milestone?.dueDate ? milestone.dueDate.split('T')[0] : '',
    description: milestone?.description || '',
    completed: milestone?.completed || false
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.name || !formData.dueDate) {
      alert('Please fill in all required fields')
      return
    }

    const milestoneData: ExamMilestone = {
      id: milestone?.id || `milestone-${Date.now()}`,
      examId,
      name: formData.name,
      dueDate: new Date(formData.dueDate).toISOString(),
      completed: formData.completed,
      completedDate: formData.completed ? (milestone?.completedDate || new Date().toISOString()) : null,
      description: formData.description || null
    }

    onSave(milestoneData)
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-[70] flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-lg w-full">
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            {milestone ? 'Edit Milestone' : 'Add Milestone'}
          </h2>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Milestone Name *
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Due Date *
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
              Description
            </label>
            <textarea
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white resize-none"
            />
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={formData.completed}
              onChange={(e) => setFormData({ ...formData, completed: e.target.checked })}
              className="rounded"
            />
            <label className="text-sm text-gray-700 dark:text-gray-300">Mark as completed</label>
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
              {milestone ? 'Save Changes' : 'Add Milestone'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// Finding Modal Component
function FindingModal({
  examId,
  finding,
  onClose,
  onSave
}: {
  examId: string
  finding: ExamFinding | null
  onClose: () => void
  onSave: (finding: ExamFinding) => void
}) {
  const [formData, setFormData] = useState({
    title: finding?.title || '',
    description: finding?.description || '',
    severity: finding?.severity || 'medium' as 'critical' | 'high' | 'medium' | 'low',
    status: finding?.status || 'open' as 'open' | 'in_remediation' | 'remediated' | 'closed',
    identifiedDate: finding?.identifiedDate ? (finding.identifiedDate.split('T')[0] ?? '') : (new Date().toISOString().split('T')[0] ?? ''),
    dueDate: finding?.dueDate ? (finding.dueDate.split('T')[0] ?? '') : '',
    remediationNotes: finding?.remediationNotes || ''
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.title || !formData.description) {
      alert('Please fill in all required fields')
      return
    }

    const findingData: ExamFinding = {
      id: finding?.id || `finding-${Date.now()}`,
      examId,
      title: formData.title,
      description: formData.description,
      severity: formData.severity,
      status: formData.status,
      identifiedDate: new Date(formData.identifiedDate).toISOString(),
      dueDate: formData.dueDate ? new Date(formData.dueDate).toISOString() : null,
      remediationNotes: formData.remediationNotes || null
    }

    onSave(findingData)
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-[70] flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            {finding ? 'Edit Finding' : 'Add Finding'}
          </h2>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Title *
            </label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Description *
            </label>
            <textarea
              rows={4}
              required
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white resize-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Severity *
              </label>
              <select
                required
                value={formData.severity}
                onChange={(e) => setFormData({ ...formData, severity: e.target.value as any })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="critical">Critical</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Status *
              </label>
              <select
                required
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
              >
                <option value="open">Open</option>
                <option value="in_remediation">In Remediation</option>
                <option value="remediated">Remediated</option>
                <option value="closed">Closed</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Identified Date *
              </label>
              <input
                type="date"
                required
                value={formData.identifiedDate}
                onChange={(e) => setFormData({ ...formData, identifiedDate: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Due Date
              </label>
              <input
                type="date"
                value={formData.dueDate}
                onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Remediation Notes
            </label>
            <textarea
              rows={3}
              value={formData.remediationNotes}
              onChange={(e) => setFormData({ ...formData, remediationNotes: e.target.value })}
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
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
            >
              {finding ? 'Save Changes' : 'Add Finding'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// Remediation Modal Component
function RemediationModal({
  examId,
  findings,
  remediation,
  preSelectedFindingId,
  onClose,
  onSave
}: {
  examId: string
  findings: ExamFinding[]
  remediation: ExamRemediation | null
  preSelectedFindingId?: string | null
  onClose: () => void
  onSave: (remediation: ExamRemediation) => void
}) {
  const [formData, setFormData] = useState({
    title: remediation?.title || '',
    description: remediation?.description || '',
    status: remediation?.status || 'pending' as 'pending' | 'in_progress' | 'completed' | 'verified',
    dueDate: remediation?.dueDate ? remediation.dueDate.split('T')[0] : '',
    completedDate: remediation?.completedDate ? remediation.completedDate.split('T')[0] : '',
    assignedTo: remediation?.assignedTo || '',
    findingId: remediation?.findingId || preSelectedFindingId || '',
    notes: remediation?.notes || ''
  })
  const [documents, setDocuments] = useState<RemediationDocument[]>(remediation?.documents || [])
  const [uploading, setUploading] = useState(false)

  // Update findingId when preSelectedFindingId changes
  useEffect(() => {
    if (preSelectedFindingId && !remediation) {
      setFormData(prev => ({ ...prev, findingId: preSelectedFindingId }))
    }
  }, [preSelectedFindingId, remediation])

  // Reset documents when remediation changes
  useEffect(() => {
    if (remediation) {
      setDocuments(remediation.documents || [])
    } else {
      setDocuments([])
    }
  }, [remediation])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.title || !formData.description) {
      alert('Please fill in all required fields')
      return
    }

    if (!formData.findingId) {
      alert('Please select a finding to link this remediation to')
      return
    }

    const remediationData: ExamRemediation = {
      id: remediation?.id || `remediation-${Date.now()}`,
      examId,
      findingId: formData.findingId,
      title: formData.title,
      description: formData.description,
      status: formData.status,
      dueDate: formData.dueDate ? new Date(formData.dueDate).toISOString() : null,
      completedDate: formData.completedDate ? new Date(formData.completedDate).toISOString() : null,
      assignedTo: formData.assignedTo || null,
      notes: formData.notes || null,
      documents: documents
    }

    onSave(remediationData)
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    setUploading(true)
    
    try {
      // Get examId and remediationId from context
      // Note: For new remediations, we'll need to upload after creation
      // For now, we'll store files temporarily and upload when remediation is saved
      const newDocuments: RemediationDocument[] = Array.from(files).map(file => ({
        id: `doc-${Date.now()}-${Math.random()}`,
        name: file.name,
        url: URL.createObjectURL(file), // Temporary blob URL - will be replaced on save
        uploadedAt: new Date().toISOString(),
        uploadedBy: null,
        size: file.size,
        file: file // Store file object for later upload
      } as RemediationDocument & { file?: File }))

      setDocuments(prev => [...prev, ...newDocuments])
    } catch (error) {
      console.error('Error preparing files:', error)
      alert('Error preparing files. Please try again.')
    } finally {
      setUploading(false)
      // Reset file input
      e.target.value = ''
    }
  }

  const handleDeleteDocument = (docId: string) => {
    setDocuments(prev => prev.filter(doc => doc.id !== docId))
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-[70] flex items-center justify-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-6 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            {remediation ? 'Edit Remediation' : 'Add Remediation'}
          </h2>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Title *
            </label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Description *
            </label>
            <textarea
              rows={4}
              required
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Link to Finding *
            </label>
            <select
              required
              value={formData.findingId}
              onChange={(e) => setFormData({ ...formData, findingId: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
            >
              <option value="">Select a finding...</option>
              {findings.map(finding => (
                <option key={finding.id} value={finding.id}>
                  {finding.title} ({finding.severity.toUpperCase()})
                </option>
              ))}
            </select>
            {findings.length === 0 && (
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                No findings available. Please add a finding first.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Status *
              </label>
              <select
                required
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
              >
                <option value="pending">Pending</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
                <option value="verified">Verified</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Assigned To
              </label>
              <input
                type="text"
                value={formData.assignedTo}
                onChange={(e) => setFormData({ ...formData, assignedTo: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Due Date
              </label>
              <input
                type="date"
                value={formData.dueDate}
                onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Completed Date
              </label>
              <input
                type="date"
                value={formData.completedDate}
                onChange={(e) => setFormData({ ...formData, completedDate: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Notes
            </label>
            <textarea
              rows={3}
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#3b82f6] focus:border-transparent dark:bg-gray-700 dark:text-white resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Documents
            </label>
            <div className="border border-gray-300 dark:border-gray-600 rounded-lg p-4">
              <div className="flex items-center gap-4 mb-4">
                <label className="flex items-center gap-2 px-4 py-2 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 rounded-lg hover:bg-green-100 dark:hover:bg-green-900/30 cursor-pointer transition-colors border border-green-200 dark:border-green-800">
                  <Upload className="w-4 h-4" />
                  <span className="text-sm font-medium">Upload Documents</span>
                  <input
                    type="file"
                    multiple
                    onChange={handleFileUpload}
                    disabled={uploading}
                    className="hidden"
                  />
                </label>
                {uploading && (
                  <span className="text-sm text-gray-500 dark:text-gray-400">Uploading...</span>
                )}
              </div>
              
              {documents.length > 0 && (
                <div className="space-y-2">
                  {documents.map(doc => (
                    <div key={doc.id} className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <FileText className="w-4 h-4 text-gray-400 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-gray-900 dark:text-white truncate">{doc.name}</div>
                          {doc.size && (
                            <div className="text-xs text-gray-500 dark:text-gray-400">
                              {(doc.size / 1024).toFixed(2)} KB
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <a
                          href={doc.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1 text-blue-600 hover:text-blue-700 dark:hover:text-blue-500"
                          title="View document"
                        >
                          <Eye className="w-4 h-4" />
                        </a>
                        <button
                          type="button"
                          onClick={() => handleDeleteDocument(doc.id)}
                          className="p-1 text-red-600 hover:text-red-700 dark:hover:text-red-500"
                          title="Delete document"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {documents.length === 0 && (
                <p className="text-sm text-gray-500 dark:text-gray-400 italic">No documents uploaded</p>
              )}
            </div>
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
              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors"
            >
              {remediation ? 'Save Changes' : 'Add Remediation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

