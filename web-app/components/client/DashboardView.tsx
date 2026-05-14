'use client'

import { useState, useEffect, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import {
  TrendingUp,
  TrendingDown,
  AlertCircle,
  CheckCircle,
  Clock,
  Calendar,
  FileText,
  Users,
  Building2,
  Activity,
  ArrowRight,
  Shield,
  AlertTriangle,
  XCircle,
  Info,
  BarChart3,
  CheckSquare,
  Mail,
  FileCheck,
  GraduationCap,
  MapPin,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
} from 'lucide-react'
import { useClients } from '@/context/ClientContext'
import { getSelectedServices, allServicesList } from './servicesData'
import { calculateComplianceHealthScore, type ComplianceMetrics } from '@/lib/dashboard/compliance-score'
import { generateContextualInsights, type InsightData } from '@/lib/dashboard/contextual-insights'
import { getServiceLink, getTabLink, getMetricLink, getDeadlineLink } from '@/lib/dashboard/navigation'
import { shouldShowWidget, getServiceDataRequirements } from '@/lib/dashboard/service-integration'
import LicensingStatesMap from '@/components/map/LicensingStatesMap'
import QuickActionsPanel from './QuickActionsPanel'
import ComplianceHealthScoreModal from './ComplianceHealthScoreModal'
import HealthScoreBreakdown from './HealthScoreBreakdown'
import ClientTabHeader from './ClientTabHeader'

interface DashboardViewProps {
  clientId: string
}

// US States for licensing map
const US_STATES = [
  { code: 'AL', name: 'Alabama' },
  { code: 'AK', name: 'Alaska' },
  { code: 'AZ', name: 'Arizona' },
  { code: 'AR', name: 'Arkansas' },
  { code: 'CA', name: 'California' },
  { code: 'CO', name: 'Colorado' },
  { code: 'CT', name: 'Connecticut' },
  { code: 'DE', name: 'Delaware' },
  { code: 'DC', name: 'District of Columbia' },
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

interface DashboardMetrics {
  openTasks: number
  overdueTasks: number
  dueToday: number
  upcomingDeadlines: number
  openTickets: number
  openComplaints: number
  auditFindings: number
  highPriorityFindings: number
  expiredLicenses: number
  marketingReviewFailures: number
  trainingIncomplete: number
  sarOverdue: number
  sarFiledThisQuarter: number
  overdueStateFilings: number
}

interface Deadline {
  id: string
  type: string
  title: string
  dueDate: string
  daysRemaining: number
  status: 'normal' | 'warning' | 'critical' | 'overdue'
  serviceId?: string
}

interface ContextualInsight {
  type: 'warning' | 'info' | 'success'
  message: string
  serviceId?: string
  actionLink?: string
  actionLabel?: string
  severity?: 'high' | 'medium' | 'low'
}

export default function DashboardView({ clientId }: DashboardViewProps) {
  const router = useRouter()
  const { getClient } = useClients()
  const client = getClient(clientId)
  const [loading, setLoading] = useState(true)
  const [activeServices, setActiveServices] = useState<string[]>([])
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    openTasks: 0,
    overdueTasks: 0,
    dueToday: 0,
    upcomingDeadlines: 0,
    openTickets: 0,
    openComplaints: 0,
    auditFindings: 0,
    highPriorityFindings: 0,
    expiredLicenses: 0,
    marketingReviewFailures: 0,
    trainingIncomplete: 0,
    sarOverdue: 0,
    sarFiledThisQuarter: 0,
    overdueStateFilings: 0,
  })
  const [complianceHealth, setComplianceHealth] = useState<{
    score: number
    previousScore: number
    trend: 'up' | 'down' | 'stable'
    trendValue: number
    riskDrivers: Array<{ message: string; severity: 'high' | 'medium' | 'low'; count?: number }>
    breakdown?: Array<{
      category: string
      categoryLabel: string
      description: string
      status: 'not_applicable' | 'no_issues' | 'evaluated'
      pointsDeducted?: number
      maxDeduction?: number
      currentValue?: string | number
      requiredServices?: string[]
      isApplicable?: boolean
      regulatoryBasis?: string
    }>
    evaluatedCategories?: number
    totalApplicableCategories?: number
    methodology?: string
  }>({
    score: 0,
    previousScore: 0,
    trend: 'stable',
    trendValue: 0,
    riskDrivers: [],
  })
  const [contextualInsights, setContextualInsights] = useState<ContextualInsight[]>([])
  const [deadlines, setDeadlines] = useState<Deadline[]>([])
  const [monthChanges, setMonthChanges] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [trainingMetrics, setTrainingMetrics] = useState<any>(null)
  const [sarData, setSarData] = useState<any>(null)
  const [vendorData, setVendorData] = useState<any>(null)
  const [examinationData, setExaminationData] = useState<any>(null)
  const [licenseRenewalData, setLicenseRenewalData] = useState<any>(null)
  const [licensesData, setLicensesData] = useState<any[]>([])
  const [peopleData, setPeopleData] = useState<any[]>([])
  const [stateCompliance, setStateCompliance] = useState<Map<string, any>>(new Map())
  const [documentsData, setDocumentsData] = useState<any[]>([])
  const [licensingMapData, setLicensingMapData] = useState<Map<string, {
    stateCode: string
    stateName: string
    companyLicense: {
      isLicensed: boolean
      status: 'Active' | 'Pending' | 'Expired' | 'Inactive'
      expiresDate: string | null
      daysUntilExpiration: number | null
      renewalStatus: string | null
    }
    mloLicenses: {
      total: number
      active: number
      pending: number
      expired: number
      expiringIn30Days: number
      expiringIn60Days: number
      expiringIn90Days: number
      earliestExpirationDate: string | null
      daysUntilEarliestExpiration: number | null
    }
    complianceRisk: 'none' | 'low' | 'medium' | 'high' | 'critical'
    riskReason: string | null
    hasOngoingExamination: boolean
    examinationStatus?: string
  }>>(new Map())
  const [loadingLicensingData, setLoadingLicensingData] = useState(false)
  const [showComplianceModal, setShowComplianceModal] = useState(false)
  
  // Calendar state
  const [currentDate, setCurrentDate] = useState(new Date())
  const currentMonth = currentDate.getMonth()
  const currentYear = currentDate.getFullYear()
  
  // Calendar helper functions
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  
  const getDaysInMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
  }
  
  const getFirstDayOfMonth = (date: Date) => {
    return new Date(date.getFullYear(), date.getMonth(), 1).getDay()
  }
  
  const isSameDay = (date1: Date, date2: Date) => {
    return date1.getDate() === date2.getDate() &&
           date1.getMonth() === date2.getMonth() &&
           date1.getFullYear() === date2.getFullYear()
  }
  
  const isToday = (date: Date) => {
    const today = new Date()
    return isSameDay(date, today)
  }
  
  // Parse date string (e.g., "Dec 12") to Date object
  const parseDateString = (dateStr: string): Date | null => {
    const currentYear = new Date().getFullYear()
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    const parts = dateStr.trim().split(' ')
    if (parts.length >= 2) {
      const monthName = parts[0] ?? ''
      const day = parseInt(parts[1] ?? '')
      const monthIndex = monthNames.findIndex(m => m === monthName)
      if (monthIndex !== -1 && !isNaN(day)) {
        return new Date(currentYear, monthIndex, day)
      }
    }
    return null
  }
  
  // Get calendar events from deadlines
  const calendarEvents = useMemo(() => {
    const events: Array<{ date: Date; label: string; time?: string; type: 'date' | 'task' | 'project' }> = []
    
    // Add deadlines as calendar events
    deadlines.forEach(deadline => {
      const deadlineDate = new Date(deadline.dueDate)
      if (!isNaN(deadlineDate.getTime())) {
        events.push({ 
          date: deadlineDate, 
          label: deadline.title, 
          type: deadline.serviceId ? 'project' : 'task' 
        })
      }
    })
    
    return events
  }, [deadlines])
  
  const getEventsForDay = (day: number) => {
    const date = new Date(currentYear, currentMonth, day)
    return calendarEvents.filter(event => isSameDay(event.date, date))
  }
  
  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentDate(prev => {
      const newDate = new Date(prev)
      if (direction === 'prev') {
        newDate.setMonth(prev.getMonth() - 1)
      } else {
        newDate.setMonth(prev.getMonth() + 1)
      }
      return newDate
    })
  }

  useEffect(() => {
    fetchDashboardData()
    fetchLicensingMapData()
  }, [clientId])

  // Auto-refresh licensing map data when tab becomes visible
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden && clientId) {
        fetchLicensingMapData()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId])

  // Fetch licensing map data (company licenses, people, examinations)
  const fetchLicensingMapData = async () => {
    try {
      setLoadingLicensingData(true)
      
      // Fetch all data in parallel
      const [licensesRes, peopleRes, examinationsRes] = await Promise.all([
        fetch(`/api/clients/${clientId}/licenses`),
        fetch(`/api/clients/${clientId}/people`),
        fetch(`/api/clients/${clientId}/examinations`)
      ])

      const licenses = licensesRes.ok ? await licensesRes.json() : []
      const people = peopleRes.ok ? await peopleRes.json() : []
      const examinations = examinationsRes.ok ? await examinationsRes.json() : []

      const now = new Date()
      now.setHours(0, 0, 0, 0) // Normalize to start of day

      // Helper function to calculate days until expiration
      const daysUntilExpiration = (expiresDate: string | null): number | null => {
        if (!expiresDate) return null
        const expDate = new Date(expiresDate)
        expDate.setHours(0, 0, 0, 0)
        const diffTime = expDate.getTime() - now.getTime()
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
        return diffDays
      }

      // Process company licenses by state
      const companyLicenseByState = new Map<string, {
        isLicensed: boolean
        status: 'Active' | 'Pending' | 'Expired' | 'Inactive'
        expiresDate: string | null
        daysUntilExpiration: number | null
        renewalStatus: string | null
      }>()


      // Enhanced function to extract state code from license type name
      // Handles: "Missouri Mortgage Company License" -> "MO", "Georgia Mortgage Lender License" -> "GA"
      const extractStateFromLicenseName = (licenseNameType: string): string | null => {
        if (!licenseNameType) return null
        
        const upperName = licenseNameType.toUpperCase().trim()
        
        // Sort states by name length (longest first) to match multi-word states first
        // e.g., "District of Columbia" before "District", "New York" before "New"
        const sortedStates = [...US_STATES].sort((a, b) => {
          // Prioritize multi-word state names
          const aWords = a.name.split(' ').length
          const bWords = b.name.split(' ').length
          if (aWords !== bWords) return bWords - aWords
          return b.name.length - a.name.length
        })
        
        // Try to match state names anywhere in the license name
        for (const state of sortedStates) {
          const upperStateName = state.name.toUpperCase()
          const upperStateCode = state.code.toUpperCase()
          
          // Check if state name appears at the start (most common case)
          if (upperName.startsWith(upperStateName + ' ') || 
              upperName.startsWith(upperStateName + '-') ||
              upperName.startsWith(upperStateName + ':')) {
            return state.code
          }
          
          // Check if state code appears at the start
          if (upperName.startsWith(upperStateCode + ' ') ||
              upperName.startsWith(upperStateCode + '-') ||
              upperName.startsWith(upperStateCode + ':')) {
            return state.code
          }
          
          // Check if state name appears as a whole word anywhere (for edge cases)
          // Escape special regex characters in state name
          const escapedStateName = upperStateName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
          const stateNameRegex = new RegExp(`\\b${escapedStateName.replace(/\s+/g, '\\s+')}\\b`)
          if (stateNameRegex.test(upperName)) {
            return state.code
          }
        }
        
        return null
      }

      licenses.forEach((license: any) => {
        if (!license.licenseNameType) return
        
        // Extract state code from license type name (e.g., "Missouri Mortgage Company License" -> "MO")
        // This is the correct way since the state field in the database may be incorrect
        const stateCode = extractStateFromLicenseName(license.licenseNameType)
        if (!stateCode) {
          // Skip if we can't extract state from license name - don't use incorrect state field
          console.warn(`Could not extract state from license name: "${license.licenseNameType}"`)
          return
        }
        
        const expiresDate = license.expires && license.expires !== '-' ? license.expires : null
        const daysUntil = daysUntilExpiration(expiresDate)
        
        const status = (license.status || 'Inactive') as 'Active' | 'Pending' | 'Expired' | 'Inactive'
        
        // If there are multiple licenses for the same state, keep the one with earliest expiration
        const existing = companyLicenseByState.get(stateCode)
        if (existing && status === 'Active') {
          // Prefer active license with earlier expiration date for risk calculation
          if (existing.status === 'Active' && daysUntil !== null && existing.daysUntilExpiration !== null) {
            if (daysUntil < existing.daysUntilExpiration) {
              companyLicenseByState.set(stateCode, {
                isLicensed: true,
                status: status,
                expiresDate: expiresDate,
                daysUntilExpiration: daysUntil,
                renewalStatus: license.renewalStatus || null
              })
            }
          } else if (existing.status !== 'Active') {
            // Replace inactive with active
            companyLicenseByState.set(stateCode, {
              isLicensed: true,
              status: status,
              expiresDate: expiresDate,
              daysUntilExpiration: daysUntil,
              renewalStatus: license.renewalStatus || null
            })
          }
        } else if (!existing || status === 'Active') {
          companyLicenseByState.set(stateCode, {
            isLicensed: status === 'Active',
            status: status,
            expiresDate: expiresDate,
            daysUntilExpiration: daysUntil,
            renewalStatus: license.renewalStatus || null
          })
        }
      })

      // Process MLO licenses from mlo_state_licenses array
      const mloLicenseDataByState = new Map<string, Array<{
        status: string
        expiresOn: string | null
        daysUntilExpiration: number | null
      }>>()

      people.forEach((person: any) => {
        const isLoanOfficer = person.role === 'Loan Officer' || person.role === 'LO Assistant'
        if (!isLoanOfficer) return

        // Use mlo_state_licenses array instead of boolean flags
        if (person.licenses && Array.isArray(person.licenses)) {
          person.licenses.forEach((license: any) => {
            const stateCode = license.stateCode
            if (!stateCode) return

            if (!mloLicenseDataByState.has(stateCode)) {
              mloLicenseDataByState.set(stateCode, [])
            }

            const expiresOn = license.expiresOn || null
            const daysUntil = daysUntilExpiration(expiresOn)

            mloLicenseDataByState.get(stateCode)!.push({
              status: license.status || 'Unknown',
              expiresOn: expiresOn,
              daysUntilExpiration: daysUntil
            })
          })
        }
      })

      // Aggregate MLO license data by state
      const mloAggregatedByState = new Map<string, {
        total: number
        active: number
        pending: number
        expired: number
        expiringIn30Days: number
        expiringIn60Days: number
        expiringIn90Days: number
        earliestExpirationDate: string | null
        daysUntilEarliestExpiration: number | null
      }>()

      mloLicenseDataByState.forEach((licenses, stateCode) => {
        let active = 0
        let pending = 0
        let expired = 0
        let expiringIn30Days = 0
        let expiringIn60Days = 0
        let expiringIn90Days = 0
        let earliestExpirationDate: string | null = null
        let earliestDaysUntil: number | null = null

        licenses.forEach(license => {
          const statusLower = (license.status || '').toLowerCase()
          
          if (statusLower.includes('active') || statusLower.includes('approved')) {
            active++
          } else if (statusLower.includes('pending')) {
            pending++
          } else if (statusLower.includes('expired') || statusLower.includes('inactive')) {
            expired++
          }

          if (license.daysUntilExpiration !== null) {
            if (license.daysUntilExpiration < 0) {
              expired++
            } else if (license.daysUntilExpiration <= 30) {
              expiringIn30Days++
            } else if (license.daysUntilExpiration <= 60) {
              expiringIn60Days++
            } else if (license.daysUntilExpiration <= 90) {
              expiringIn90Days++
            }

            // Track earliest expiration
            if (license.expiresOn && (earliestDaysUntil === null || license.daysUntilExpiration < earliestDaysUntil)) {
              earliestExpirationDate = license.expiresOn
              earliestDaysUntil = license.daysUntilExpiration
            }
          }
        })

        mloAggregatedByState.set(stateCode, {
          total: licenses.length,
          active,
          pending,
          expired,
          expiringIn30Days,
          expiringIn60Days,
          expiringIn90Days,
          earliestExpirationDate,
          daysUntilEarliestExpiration: earliestDaysUntil
        })
      })

      // Get states with ongoing examinations
      const statesWithOngoingExams = new Map<string, string>()
      examinations.forEach((exam: any) => {
        if (exam.status !== 'closed' && exam.states && Array.isArray(exam.states)) {
          exam.states.forEach((state: string) => {
            statesWithOngoingExams.set(state, exam.status || 'ongoing')
          })
        }
      })

      // Calculate compliance risk for each state (company-license focused)
      const calculateComplianceRisk = (
        companyLicense: { daysUntilExpiration: number | null; status: string },
        mloLicenses: { daysUntilEarliestExpiration: number | null; expired: number; expiringIn30Days: number; total: number }
      ): { risk: 'none' | 'low' | 'medium' | 'high' | 'critical'; reason: string | null } => {
        // Primary focus: Company license status
        if (!companyLicense.status || companyLicense.status === 'Inactive') {
          return { risk: 'none', reason: null }
        }

        // Critical: Company license expired
        if (companyLicense.status === 'Expired') {
          return { risk: 'critical', reason: 'Company license expired' }
        }

        // Focus on company license expiration
        const companyDays = companyLicense.daysUntilExpiration

        // Critical: Company license expiring <30 days or already expired
        if (companyDays !== null && companyDays < 0) {
          return { risk: 'critical', reason: 'Company license expired' }
        }
        if (companyDays !== null && companyDays <= 30) {
          return { risk: 'critical', reason: `Company license expiring in ${companyDays} days` }
        }

        // High: Company license expiring 30-60 days
        if (companyDays !== null && companyDays <= 60) {
          return { risk: 'high', reason: `Company license expiring in ${companyDays} days` }
        }

        // Medium: Company license expiring 60-90 days
        if (companyDays !== null && companyDays <= 90) {
          return { risk: 'medium', reason: `Company license expiring in ${companyDays} days` }
        }

        // Low: Company license active and >90 days until expiration
        if (companyLicense.status === 'Active' && companyDays !== null && companyDays > 90) {
          return { risk: 'low', reason: null }
        }

        // Pending status
        if (companyLicense.status === 'Pending') {
          return { risk: 'low', reason: 'Company license pending' }
        }

        return { risk: 'none', reason: null }
      }

      // Build state data map
      const stateDataMap = new Map()
      
      US_STATES.forEach(state => {
        const companyLicense = companyLicenseByState.get(state.code) || {
          isLicensed: false,
          status: 'Inactive' as const,
          expiresDate: null,
          daysUntilExpiration: null,
          renewalStatus: null
        }

        const mloLicenses = mloAggregatedByState.get(state.code) || {
          total: 0,
          active: 0,
          pending: 0,
          expired: 0,
          expiringIn30Days: 0,
          expiringIn60Days: 0,
          expiringIn90Days: 0,
          earliestExpirationDate: null,
          daysUntilEarliestExpiration: null
        }

        const { risk, reason } = calculateComplianceRisk(companyLicense, mloLicenses)
        const examStatus = statesWithOngoingExams.get(state.code)

        stateDataMap.set(state.code, {
          stateCode: state.code,
          stateName: state.name,
          companyLicense,
          mloLicenses,
          complianceRisk: risk,
          riskReason: reason,
          hasOngoingExamination: !!examStatus,
          examinationStatus: examStatus
        })
      })

      setLicensingMapData(stateDataMap)
    } catch (error) {
      console.error('Error fetching licensing map data:', error)
    } finally {
      setLoadingLicensingData(false)
    }
  }

  const fetchDashboardData = async () => {
    try {
      setLoading(true)
      setError(null)

      // First, get active services
      const services = await getSelectedServices(clientId)
      setActiveServices(services)

      // Get data requirements based on active services
      const dataRequirements = getServiceDataRequirements(clientId, services)

      // Fetch all required data in parallel
      const fetchPromises = dataRequirements.map(async ({ endpoint }) => {
        try {
          const response = await fetch(endpoint)
          if (response.ok) {
            return { endpoint, data: await response.json() }
          }
          // Log error but don't break the dashboard
          const errorText = await response.text()
          console.warn(`Error fetching ${endpoint}: ${response.status} ${response.statusText}`, errorText)
          return { endpoint, data: null, error: response.statusText }
        } catch (err) {
          console.error(`Error fetching ${endpoint}:`, err)
          return { endpoint, data: null, error: (err as Error).message }
        }
      })

      // Also fetch always-required data with error handling
      const alwaysRequiredPromises = [
        fetch(`/api/tasks/stats?clientId=${clientId}&allTasks=true`)
          .then(r => r.ok ? r.json() : null)
          .catch(err => { console.error('Error fetching task stats:', err); return null; }),
        fetch(`/api/tasks?clientId=${clientId}&tab=all-open`)
          .then(r => r.ok ? r.json() : [])
          .catch(err => { console.error('Error fetching tasks:', err); return []; }),
        fetch(`/api/tickets?clientId=${clientId}&status=open,new,in_progress`)
          .then(r => r.ok ? r.json() : [])
          .catch(err => { console.error('Error fetching tickets:', err); return []; }),
        fetch(`/api/clients/${clientId}/licenses`)
          .then(r => r.ok ? r.json() : [])
          .catch(err => { console.error('Error fetching licenses:', err); return []; }),
      ]

      const [taskStats, tasks, tickets, licenses, ...serviceData] = await Promise.all([
        ...alwaysRequiredPromises,
        ...fetchPromises,
      ])

      // Store licenses for license renewal widget
      setLicensesData(licenses || [])

      // Process task stats
      const processedMetrics: DashboardMetrics = {
        openTasks: taskStats?.openTasks || 0,
        overdueTasks: taskStats?.overdue || 0,
        dueToday: taskStats?.dueToday || 0,
        upcomingDeadlines: 0, // Will calculate below
        openTickets: Array.isArray(tickets) ? tickets.length : 0,
        openComplaints: 0,
        auditFindings: 0,
        highPriorityFindings: 0,
        expiredLicenses: licenses?.filter((l: any) => l.status === 'Expired').length || 0,
        marketingReviewFailures: 0, // TODO: Add API endpoint
        trainingIncomplete: 0, // Will calculate from training data
        sarOverdue: 0,
        sarFiledThisQuarter: 0,
        overdueStateFilings: 0,
      }

      // Calculate upcoming deadlines (next 7 days)
      const now = new Date()
      const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000)
      const upcomingDeadlinesCount = tasks?.filter((task: any) => {
        if (!task.dueDate) return false
        const dueDate = new Date(task.dueDate)
        return dueDate >= now && dueDate <= sevenDaysFromNow
      }).length || 0
      processedMetrics.upcomingDeadlines = upcomingDeadlinesCount

      // Process service-specific data
      const deadlinesList: Deadline[] = []
      let complaints: any[] = []
      let auditFindings: any[] = []
      let sarReports: any[] = []
      let stateFilings: any[] = []
      let trainingMetrics: any = null
      let vendors: any[] = []

      for (const item of serviceData) {
        if (!item || !item.data) continue

        const endpoint = item.endpoint || ''

        // Consumer complaints
        if (endpoint.includes('consumer-complaints')) {
          complaints = item.data.complaints || item.data || []
          processedMetrics.openComplaints = complaints.filter((c: any) => !c.date_resolved).length
        }

        // Audit findings
        if (endpoint.includes('audit-hound/findings')) {
          auditFindings = item.data.findings || item.data || []
          processedMetrics.auditFindings = auditFindings.length
          processedMetrics.highPriorityFindings = auditFindings.filter(
            (f: any) => f.severity === 'High' || f.severity === 'Critical'
          ).length
        }

        // SAR reports
        if (endpoint.includes('suspicious-activity')) {
          sarReports = item.data.reports || item.data || []
          const now = new Date()
          const quarterStart = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1)
          processedMetrics.sarFiledThisQuarter = sarReports.filter((sar: any) => {
            if (!sar.date_sar_filed) return false
            return new Date(sar.date_sar_filed) >= quarterStart
          }).length
          processedMetrics.sarOverdue = sarReports.filter((sar: any) => {
            if (sar.sar_filed) return false
            if (!sar.sar_deadline) return false
            return new Date(sar.sar_deadline) < now
          }).length

          // Add SAR deadlines
          sarReports.forEach((sar: any) => {
            if (sar.sar_deadline && !sar.sar_filed) {
              const deadline = new Date(sar.sar_deadline)
              const daysRemaining = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
              let status: Deadline['status'] = 'normal'
              if (daysRemaining < 0) status = 'overdue'
              else if (daysRemaining <= 3) status = 'critical'
              else if (daysRemaining <= 7) status = 'warning'

              deadlinesList.push({
                id: sar.id,
                type: 'sar',
                title: `SAR Filing - ${sar.report_type || 'Suspicious Activity'}`,
                dueDate: sar.sar_deadline,
                daysRemaining,
                status,
                serviceId: 'suspicious-activity-tracker',
              })
            }
          })
        }

        // State filings
        if (endpoint.includes('state-filings')) {
          const filings = item.data.filings || []
          stateFilings = filings
          const overdueCount = filings.filter((f: any) => f.is_late).length
          processedMetrics.overdueStateFilings = overdueCount

          // Add state filing deadlines
          filings.forEach((filing: any) => {
            if (filing.due_date && filing.status !== 'COMPLETED') {
              const deadline = new Date(filing.due_date)
              const daysRemaining = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
              let status: Deadline['status'] = 'normal'
              if (daysRemaining < 0 || filing.is_late) status = 'overdue'
              else if (daysRemaining <= 3) status = 'critical'
              else if (daysRemaining <= 7) status = 'warning'

              deadlinesList.push({
                id: filing.id,
                type: 'state-filing',
                title: `State Filing - ${filing.state} ${filing.license_name || ''}`,
                dueDate: filing.due_date,
                daysRemaining,
                status,
                serviceId: 'state-filings',
              })
            }
          })
        }

        // Training metrics
        if (endpoint.includes('talentlms/metrics')) {
          trainingMetrics = item.data
          setTrainingMetrics(item.data)
          // Calculate incomplete training (simplified)
          if (trainingMetrics.overallCompletionRate < 100) {
            const total = trainingMetrics.totalProgressRecords || 0
            const completed = trainingMetrics.completedCoursesCount || 0
            processedMetrics.trainingIncomplete = Math.max(0, total - completed)
          }
        }

        // Vendors
        if (endpoint.includes('vendors')) {
          vendors = item.data.vendors || item.data || []
          setVendorData({ vendors, dashboard: item.data.dashboard })
        }

        // Examinations
        if (endpoint.includes('examinations')) {
          const exams = Array.isArray(item.data) ? item.data : []
          setExaminationData(exams)
        }

        // SAR data
        if (endpoint.includes('suspicious-activity')) {
          setSarData({ reports: sarReports })
        }

        // License renewal data
        if (endpoint.includes('company-licensing') || endpoint.includes('mlo-licensing')) {
          const licenseOrders = Array.isArray(item.data) ? item.data : item.data.orders || []
          setLicenseRenewalData((prev: any) => ({
            ...prev,
            ...(endpoint.includes('company-licensing') ? { companyOrders: licenseOrders } : {}),
            ...(endpoint.includes('mlo-licensing') ? { mloOrders: licenseOrders } : {}),
          }))
        }
      }

      // Process license renewal deadlines
      if (licenses) {
        licenses.forEach((license: any) => {
          if (license.expires && license.status === 'Active') {
            const expires = new Date(license.expires)
            const daysRemaining = Math.ceil((expires.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
            if (daysRemaining <= 90) {
              let status: Deadline['status'] = 'normal'
              if (daysRemaining < 0) status = 'overdue'
              else if (daysRemaining <= 7) status = 'critical'
              else if (daysRemaining <= 30) status = 'warning'

              deadlinesList.push({
                id: license.id,
                type: 'license',
                title: `License Renewal - ${license.state} ${license.licenseNameType || ''}`,
                dueDate: license.expires,
                daysRemaining,
                status,
              })
            }
          }
        })
      }

      // Process examination deadlines
      if (services.includes('examinations')) {
        try {
          const examsRes = await fetch(`/api/clients/${clientId}/examinations`)
          if (examsRes.ok) {
            const exams = await examsRes.json()
            setExaminationData(exams)
            exams.forEach((exam: any) => {
              if (exam.nextDeadline) {
                const deadline = new Date(exam.nextDeadline)
                const daysRemaining = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
                let status: Deadline['status'] = 'normal'
                if (daysRemaining < 0) status = 'overdue'
                else if (daysRemaining <= 3) status = 'critical'
                else if (daysRemaining <= 7) status = 'warning'

                deadlinesList.push({
                  id: exam.id,
                  type: 'examination',
                  title: `Examination - ${exam.name || exam.regulator}`,
                  dueDate: exam.nextDeadline,
                  daysRemaining,
                  status,
                  serviceId: 'examinations',
                })
              }
            })
          }
        } catch (err) {
          console.error('Error fetching examinations:', err)
        }
      }

      // Fetch people data for state compliance
      try {
        const peopleRes = await fetch(`/api/clients/${clientId}/people`)
        if (peopleRes.ok) {
          const people = await peopleRes.json()
          setPeopleData(people)
        }
      } catch (err) {
        console.error('Error fetching people:', err)
      }

      // Fetch documents for document expiration tracking
      try {
        const docsRes = await fetch(`/api/clients/${clientId}/documents`)
        if (docsRes.ok) {
          const docs = await docsRes.json()
          setDocumentsData(docs)
        }
      } catch (err) {
        console.error('Error fetching documents:', err)
      }

      // Calculate state compliance
      const stateComplianceMap = new Map<string, any>()
      const activeLicenses = licensesData.filter((l: any) => l.status === 'Active')
      const licensedStates = new Set(activeLicenses.map((l: any) => l.state))

      // Process state compliance
      licensedStates.forEach((state) => {
        const stateLicenses = activeLicenses.filter((l: any) => l.state === state)
        const stateExams = examinationData?.filter((exam: any) => exam.states?.includes(state)) || []
        const stateComplaints = complaints.filter((c: any) => c.propertyState === state) || []
        const stateFilingsForState = stateFilings.filter((f: any) => f.state === state) || []
        const overdueFilings = stateFilingsForState.filter((f: any) => f.is_late).length

        let status: 'compliant' | 'warning' | 'critical' = 'compliant'
        const riskFactors: string[] = []

        if (overdueFilings > 0) {
          status = 'critical'
          riskFactors.push(`${overdueFilings} overdue filing${overdueFilings > 1 ? 's' : ''}`)
        }

        const openExams = stateExams.filter((e: any) => e.status === 'IN_PROGRESS' || e.status === 'ACTIVE')
        if (openExams.length > 0) {
          status = status === 'compliant' ? 'warning' : 'critical'
          riskFactors.push(`${openExams.length} active examination${openExams.length > 1 ? 's' : ''}`)
        }

        const unresolvedComplaints = stateComplaints.filter((c: any) => !c.date_resolved)
        if (unresolvedComplaints.length > 2) {
          status = 'critical'
          riskFactors.push(`${unresolvedComplaints.length} open complaints`)
        } else if (unresolvedComplaints.length > 0) {
          status = status === 'compliant' ? 'warning' : status
          riskFactors.push(`${unresolvedComplaints.length} open complaint${unresolvedComplaints.length > 1 ? 's' : ''}`)
        }

        stateComplianceMap.set(state, {
          state,
          status,
          licenses: stateLicenses.length,
          activeExaminations: openExams.length,
          openComplaints: unresolvedComplaints.length,
          riskFactors,
        })
      })

      setStateCompliance(stateComplianceMap)

      // Sort deadlines by due date
      deadlinesList.sort((a, b) => {
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
      })

      setDeadlines(deadlinesList.slice(0, 10)) // Top 10 upcoming deadlines
      setMetrics(processedMetrics)

      // Calculate Compliance Health Score
      const complianceMetrics: ComplianceMetrics = {
        overdueTasks: processedMetrics.overdueTasks,
        highPriorityFindings: processedMetrics.highPriorityFindings,
        unresolvedComplaintsOver30Days: complaints.filter((c: any) => {
          if (!c.date_received || c.date_resolved) return false
          const daysOpen = Math.floor(
            (Date.now() - new Date(c.date_received).getTime()) / (1000 * 60 * 60 * 24)
          )
          return daysOpen > 30
        }).length,
        expiredLicenses: processedMetrics.expiredLicenses,
        overdueStateFilings: processedMetrics.overdueStateFilings,
        marketingReviewFailures: processedMetrics.marketingReviewFailures,
        trainingIncomplete: processedMetrics.trainingIncomplete,
        sarOverdue: processedMetrics.sarOverdue,
      }

      const healthScore = calculateComplianceHealthScore(complianceMetrics, services)
      setComplianceHealth(healthScore)

      // Generate contextual insights
      const insightData: InsightData = {
        services,
        metrics: {
          licensedStates: new Set(licenses?.filter((l: any) => l.status === 'Active').map((l: any) => l.state))
            .size,
          auditFindings: processedMetrics.auditFindings,
          openComplaints: processedMetrics.openComplaints,
          sarVolume: sarReports.length,
          sarVolumeChange: 0, // TODO: Calculate from historical data
          overdueStateFilings: processedMetrics.overdueStateFilings,
          thirdPartyVendors: vendors.length,
        },
        licenses: licenses || [],
        auditFindings,
        complaints,
        sarReports,
        stateFilings,
        vendors,
      }

      const insights = generateContextualInsights(clientId, insightData)
      setContextualInsights(insights)

      // Generate "What Changed Since Last Month" (simplified)
      const changes: string[] = []
      if (processedMetrics.overdueTasks > 0) {
        changes.push(`${processedMetrics.overdueTasks} overdue task${processedMetrics.overdueTasks > 1 ? 's' : ''} need attention`)
      }
      if (processedMetrics.highPriorityFindings > 0) {
        changes.push(
          `${processedMetrics.highPriorityFindings} high-priority audit finding${processedMetrics.highPriorityFindings > 1 ? 's' : ''} opened`
        )
      }
      if (processedMetrics.openComplaints > 0) {
        changes.push(
          `${processedMetrics.openComplaints} consumer complaint${processedMetrics.openComplaints > 1 ? 's' : ''} under review`
        )
      }
      if (processedMetrics.openTickets > 0) {
        changes.push(
          `${processedMetrics.openTickets} support ticket${processedMetrics.openTickets > 1 ? 's' : ''} in progress`
        )
      }
      if (processedMetrics.sarOverdue > 0) {
        changes.push(`${processedMetrics.sarOverdue} overdue SAR${processedMetrics.sarOverdue > 1 ? 's' : ''} require filing`)
      }
      setMonthChanges(changes.slice(0, 5))
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
      setError('Failed to load dashboard data. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const getHealthScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600 dark:text-green-400'
    if (score >= 60) return 'text-yellow-600 dark:text-yellow-400'
    return 'text-red-600 dark:text-red-400'
  }

  const getHealthScoreBgColor = (score: number) => {
    if (score >= 80) return 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
    if (score >= 60) return 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800'
    return 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
  }

  const handleMetricClick = (type: string, filter?: string) => {
    if (type === 'tasks') {
      const params: Record<string, string> = {}
      if (filter === 'overdue') params.filter = 'overdue'
      if (filter === 'due-today') params.filter = 'due-today'
      router.push(getTabLink(clientId, 'tasks', params))
    } else if (type === 'tickets') {
      router.push(getTabLink(clientId, 'tickets'))
    } else if (type === 'complaints') {
      router.push(getServiceLink(clientId, 'consumer-complaint-tracker'))
    } else if (type === 'audit-findings') {
      router.push(getServiceLink(clientId, 'audit-hound'))
    } else if (type === 'deadlines') {
      // Scroll to deadline calendar section
      const element = document.getElementById('deadline-calendar')
      element?.scrollIntoView({ behavior: 'smooth' })
    }
  }

  const handleDeadlineClick = (deadline: Deadline) => {
    router.push(getDeadlineLink(clientId, deadline.type, deadline.id, true))
  }

  const handleInsightClick = (insight: ContextualInsight) => {
    if (insight.actionLink) {
      router.push(insight.actionLink)
    } else if (insight.serviceId) {
      router.push(getServiceLink(clientId, insight.serviceId))
    }
  }

  const handleRiskDriverClick = (driver: { message: string; severity: string; count?: number }) => {
    // Parse risk driver message to determine navigation
    if (driver.message.includes('overdue task')) {
      router.push(getTabLink(clientId, 'tasks', { filter: 'overdue' }))
    } else if (driver.message.includes('audit finding')) {
      router.push(getServiceLink(clientId, 'audit-hound', { filter: 'high-priority' }))
    } else if (driver.message.includes('complaint')) {
      router.push(getServiceLink(clientId, 'consumer-complaint-tracker', { filter: 'overdue' }))
    } else if (driver.message.includes('license')) {
      router.push(getTabLink(clientId, 'licensing', { filter: 'expired' }))
    } else if (driver.message.includes('state filing')) {
      router.push(getServiceLink(clientId, 'state-filings', { filter: 'overdue' }))
    } else if (driver.message.includes('SAR')) {
      router.push(getServiceLink(clientId, 'suspicious-activity-tracker', { filter: 'overdue' }))
    }
  }

  if (loading) {
    return (
      <div className="w-full">
        <ClientTabHeader
          title="Dashboard"
          subtitle="Client-level dashboard summary"
        />
        <div style={{ padding: 24 }}>
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#035F9E] mx-auto mb-4"></div>
              <p className="text-gray-500 dark:text-gray-400">Loading compliance dashboard...</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="w-full">
        <ClientTabHeader
          title="Dashboard"
          subtitle="Client-level dashboard summary"
        />
        <div style={{ padding: 24 }}>
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
              <button
                onClick={fetchDashboardData}
                className="px-4 py-2 bg-[#035F9E] hover:bg-[#024a7a] text-white rounded-lg transition-colors"
              >
                Retry
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full">
      <ClientTabHeader
        title="Dashboard"
        subtitle="Client-level dashboard summary"
      />
      <div style={{ padding: 24 }} className="space-y-6">
      {/* Quick Actions and Compliance Health Score - Side by Side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quick Actions Panel */}
        <QuickActionsPanel 
          clientId={clientId} 
          onActionComplete={fetchDashboardData}
        />

        {/* Compliance Health Score — full breakdown with ring gauge and dimension details */}
        <HealthScoreBreakdown clientId={clientId} />
      </div>

      {/* Key Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Open Issues"
          value={metrics.openTasks + metrics.openTickets}
          icon={AlertCircle}
          color="text-blue-600 dark:text-blue-400"
          bgColor="bg-blue-50 dark:bg-blue-900/20"
          onClick={() => handleMetricClick('tasks')}
        />
        <MetricCard
          title="Overdue"
          value={metrics.overdueTasks}
          icon={XCircle}
          color="text-red-600 dark:text-red-400"
          bgColor="bg-red-50 dark:bg-red-900/20"
          onClick={() => handleMetricClick('tasks', 'overdue')}
        />
        <MetricCard
          title="Due Today"
          value={metrics.dueToday}
          icon={Clock}
          color="text-yellow-600 dark:text-yellow-400"
          bgColor="bg-yellow-50 dark:bg-yellow-900/20"
          onClick={() => handleMetricClick('tasks', 'due-today')}
        />
        <MetricCard
          title="Upcoming (7d)"
          value={metrics.upcomingDeadlines}
          icon={Calendar}
          color="text-purple-600 dark:text-purple-400"
          bgColor="bg-purple-50 dark:bg-purple-900/20"
          onClick={() => handleMetricClick('deadlines')}
        />
      </div>

      {/* Quick Wins Panel */}
      {complianceHealth.riskDrivers.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <CheckCircle className="w-5 h-5" />
            Quick Wins - Improve Your Score
          </h3>
          <div className="space-y-3">
            {complianceHealth.riskDrivers
              .filter((driver) => driver.severity === 'high' || driver.severity === 'medium')
              .slice(0, 5)
              .map((driver, idx) => {
                // Estimate score improvement
                let estimatedImprovement = 0
                let timeToComplete = '1-2 hours'
                if (driver.message.includes('overdue task')) {
                  estimatedImprovement = Math.min((driver.count || 1) * 2, 15)
                  timeToComplete = '30 min - 2 hours'
                } else if (driver.message.includes('audit finding')) {
                  estimatedImprovement = Math.min((driver.count || 1) * 5, 20)
                  timeToComplete = '2-4 hours'
                } else if (driver.message.includes('complaint')) {
                  estimatedImprovement = Math.min((driver.count || 1) * 3, 15)
                  timeToComplete = '1-3 hours'
                } else if (driver.message.includes('license')) {
                  estimatedImprovement = Math.min((driver.count || 1) * 4, 12)
                  timeToComplete = '1-2 hours'
                } else if (driver.message.includes('state filing')) {
                  estimatedImprovement = Math.min((driver.count || 1) * 3, 10)
                  timeToComplete = '1-2 hours'
                } else if (driver.message.includes('SAR')) {
                  estimatedImprovement = Math.min((driver.count || 1) * 5, 15)
                  timeToComplete = '2-3 hours'
                }

                return (
                  <div
                    key={idx}
                    className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800 cursor-pointer hover:shadow-md transition-all"
                    onClick={() => handleRiskDriverClick(driver)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        handleRiskDriverClick(driver)
                      }
                    }}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-900 dark:text-white">{driver.message}</p>
                        <div className="mt-2 flex items-center gap-4 text-xs text-gray-600 dark:text-gray-400">
                          <span className="flex items-center gap-1">
                            <TrendingUp className="w-3 h-3 text-green-600" />
                            +{estimatedImprovement} points
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {timeToComplete}
                          </span>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    </div>
                  </div>
                )
              })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* What Changed Since Last Month */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <Activity className="w-5 h-5" />
            What Changed Since Last Month
          </h3>
          {monthChanges.length > 0 ? (
            <ul className="space-y-3">
              {monthChanges.map((change, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 text-sm text-gray-600 dark:text-gray-400 cursor-pointer hover:text-gray-900 dark:hover:text-white transition-colors"
                  onClick={() => {
                    if (change.includes('task')) handleMetricClick('tasks', 'overdue')
                    else if (change.includes('finding')) handleMetricClick('audit-findings')
                    else if (change.includes('complaint')) handleMetricClick('complaints')
                    else if (change.includes('ticket')) handleMetricClick('tickets')
                    else if (change.includes('SAR')) router.push(getServiceLink(clientId, 'suspicious-activity-tracker'))
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      if (change.includes('task')) handleMetricClick('tasks', 'overdue')
                      else if (change.includes('finding')) handleMetricClick('audit-findings')
                      else if (change.includes('complaint')) handleMetricClick('complaints')
                      else if (change.includes('ticket')) handleMetricClick('tickets')
                      else if (change.includes('SAR'))
                        router.push(getServiceLink(clientId, 'suspicious-activity-tracker'))
                    }
                  }}
                >
                  <div className="mt-0.5">
                    {change.toLowerCase().includes('overdue') || change.toLowerCase().includes('finding') ? (
                      <AlertTriangle className="w-4 h-4 text-yellow-500" />
                    ) : (
                      <Info className="w-4 h-4 text-blue-500" />
                    )}
                  </div>
                  <span>{change}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-500 dark:text-gray-400">No significant changes detected.</p>
          )}
        </div>

        {/* State Licensing Map */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
              <MapPin className="w-5 h-5" />
              Regulatory Coverage Map
            </h3>
            <button
              onClick={() => fetchLicensingMapData()}
              disabled={loadingLicensingData}
              className="px-3 py-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md hover:bg-gray-50 dark:hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              title="Refresh map data"
            >
              <svg className={`w-4 h-4 ${loadingLicensingData ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Refresh
            </button>
          </div>
          {loadingLicensingData ? (
            <div className="w-full h-96 rounded-lg border border-gray-200 dark:border-gray-700 flex items-center justify-center bg-white dark:bg-gray-800">
              <div className="text-center">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mb-2"></div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Loading licensing data...</p>
              </div>
            </div>
          ) : process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN ? (
            <>
              <LicensingStatesMap
                stateData={licensingMapData}
                showLabels={true}
                mapboxAccessToken={process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN}
                onStateClick={(stateCode) => {
                  // Navigate to Licensing tab filtered by state
                  router.push(getTabLink(clientId, 'licensing', { state: stateCode }))
                }}
              />
              <div className="mt-3 space-y-2">
                <div className="flex flex-wrap items-center gap-3 text-xs text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-900 p-3 rounded shadow-sm border border-gray-200 dark:border-gray-700">
                  <div className="font-semibold text-gray-700 dark:text-gray-300 mb-1 w-full">Company License Status:</div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded bg-green-500"></div>
                    <span>Active (&gt;90 days)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded bg-yellow-500"></div>
                    <span>Expiring Soon (60-90 days)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded bg-amber-500"></div>
                    <span>Expiring (30-60 days)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded bg-orange-600"></div>
                    <span>Critical (&lt;30 days)</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded bg-red-600"></div>
                    <span>Expired</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded bg-blue-500"></div>
                    <span>Pending</span>
                  </div>
                  <div className="flex items-center gap-1.5 ml-auto">
                    <div className="w-3 h-3 rounded bg-gray-300"></div>
                    <span>Not Licensed</span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-gray-600 dark:text-gray-400">
                  <div className="flex items-center gap-1.5">
                    <div className="w-4 h-4 rounded-full bg-orange-500 border-2 border-white flex items-center justify-center">
                      <span className="text-[8px]">⚠️</span>
                    </div>
                    <span>Examination</span>
                  </div>
                  <div className="text-gray-500 dark:text-gray-500 italic">
                    Shows loan officer count per state • Click for details
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="w-full h-96 rounded-lg border border-gray-200 dark:border-gray-700 flex items-center justify-center bg-gray-50 dark:bg-gray-900">
              <div className="text-center">
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">Mapbox access token not configured</p>
                <p className="text-xs text-gray-400 dark:text-gray-500">Please set NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Contextual Intelligence and Calendar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        {/* Contextual Intelligence */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <Building2 className="w-5 h-5" />
            Contextual Intelligence
          </h3>
          {contextualInsights.length > 0 ? (
            <div className="space-y-3">
              {contextualInsights.map((insight, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-lg border cursor-pointer transition-all hover:shadow-md ${
                    insight.type === 'warning'
                      ? 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800 hover:bg-yellow-100 dark:hover:bg-yellow-900/30'
                      : insight.type === 'success'
                      ? 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 hover:bg-green-100 dark:hover:bg-green-900/30'
                      : 'bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 hover:bg-blue-100 dark:hover:bg-blue-900/30'
                  }`}
                  onClick={() => handleInsightClick(insight)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      handleInsightClick(insight)
                    }
                  }}
                >
                  <div className="flex items-start gap-2">
                    {insight.type === 'warning' ? (
                      <AlertTriangle className="w-4 h-4 text-yellow-600 dark:text-yellow-400 mt-0.5 flex-shrink-0" />
                    ) : insight.type === 'success' ? (
                      <CheckCircle className="w-4 h-4 text-green-600 dark:text-green-400 mt-0.5 flex-shrink-0" />
                    ) : (
                      <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                    )}
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">{insight.message}</p>
                      {insight.serviceId && (
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                          {allServicesList.find(s => s.id === insight.serviceId)?.name || insight.serviceId}
                        </p>
                      )}
                      {insight.actionLabel && (
                        <div className="mt-2 flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 font-medium">
                          <span>{insight.actionLabel}</span>
                          <ArrowRight className="w-3 h-3" />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500 dark:text-gray-400">No contextual insights available.</p>
          )}
        </div>

        {/* Calendar - Outlook Style */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Calendar
              </h3>
              <span className="text-sm text-gray-600 dark:text-gray-400">
                {monthNames[currentMonth]} {currentYear}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => navigateMonth('prev')}
                className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4 text-gray-600 dark:text-gray-400" />
              </button>
              <button
                onClick={() => setCurrentDate(new Date())}
                className="px-3 py-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
              >
                Today
              </button>
              <button
                onClick={() => navigateMonth('next')}
                className="p-1.5 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4 text-gray-600 dark:text-gray-400" />
              </button>
            </div>
          </div>

          {/* Calendar Grid - Outlook Style */}
          <div className="grid grid-cols-7 gap-px border border-gray-200 dark:border-gray-700 mb-3 bg-gray-200 dark:bg-gray-700">
            {/* Day headers */}
            {dayNames.map(day => (
              <div key={day} className="bg-gray-50 dark:bg-gray-800 text-center text-xs font-semibold text-gray-700 dark:text-gray-300 py-2 border-b border-gray-200 dark:border-gray-700">
                {day}
              </div>
            ))}

            {/* Empty cells for days before month starts */}
            {Array.from({ length: getFirstDayOfMonth(currentDate) }).map((_, i) => (
              <div key={`empty-${i}`} className="min-h-[80px] bg-white dark:bg-gray-800"></div>
            ))}

            {/* Calendar days */}
            {Array.from({ length: getDaysInMonth(currentDate) }).map((_, i) => {
              const day = i + 1
              const date = new Date(currentYear, currentMonth, day)
              const dayEvents = getEventsForDay(day)
              const isCurrentDay = isToday(date)
              const isWeekend = date.getDay() === 0 || date.getDay() === 6

              return (
                <div
                  key={day}
                  className={`min-h-[80px] bg-white dark:bg-gray-800 p-1.5 flex flex-col cursor-pointer transition-all hover:bg-blue-50 dark:hover:bg-blue-900/10 ${
                    isCurrentDay ? 'bg-blue-50 dark:bg-blue-900/20 border-l-2 border-l-blue-600 dark:border-l-blue-400' : ''
                  } ${isWeekend ? 'bg-gray-50 dark:bg-gray-900/50' : ''}`}
                  onClick={() => {
                    // Could open a modal or navigate to day view
                    console.log('Day clicked:', date)
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      console.log('Day clicked:', date)
                    }
                  }}
                >
                  {/* Day number */}
                  <div className={`text-sm font-medium mb-1 ${
                    isCurrentDay 
                      ? 'text-blue-600 dark:text-blue-400' 
                      : isWeekend
                      ? 'text-gray-500 dark:text-gray-400'
                      : 'text-gray-900 dark:text-white'
                  }`}>
                    {day}
                  </div>
                  
                  {/* Events */}
                  <div className="flex-1 flex flex-col gap-0.5 overflow-hidden">
                    {dayEvents.slice(0, 2).map((event, idx) => (
                      <div
                        key={idx}
                        className={`text-[10px] px-1.5 py-0.5 rounded truncate ${
                          isCurrentDay
                            ? event.type === 'date'
                              ? 'bg-blue-200 dark:bg-blue-800 text-blue-800 dark:text-blue-200'
                              : event.type === 'task'
                              ? 'bg-yellow-200 dark:bg-yellow-800 text-yellow-800 dark:text-yellow-200'
                              : 'bg-green-200 dark:bg-green-800 text-green-800 dark:text-green-200'
                            : event.type === 'date'
                            ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'
                            : event.type === 'task'
                            ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300'
                            : 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300'
                        }`}
                        title={event.label}
                      >
                        {event.label.length > 15 ? event.label.substring(0, 15) + '...' : event.label}
                      </div>
                    ))}
                    {dayEvents.length > 2 && (
                      <div className="text-[10px] text-gray-500 dark:text-gray-400 px-1.5">
                        +{dayEvents.length - 2} more
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-gray-200 dark:border-gray-700">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-blue-100 dark:bg-blue-900/30"></div>
              <span className="text-xs text-gray-600 dark:text-gray-400">Events</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-yellow-100 dark:bg-yellow-900/30"></div>
              <span className="text-xs text-gray-600 dark:text-gray-400">Tasks</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded bg-green-100 dark:bg-green-900/30"></div>
              <span className="text-xs text-gray-600 dark:text-gray-400">Projects</span>
            </div>
          </div>
        </div>
      </div>

      {/* Deadline Calendar Widget */}
      {deadlines.length > 0 && (
        <div id="deadline-calendar" className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            Upcoming Deadlines
          </h3>
          <div className="space-y-2">
            {deadlines.slice(0, 5).map((deadline) => (
              <div
                key={deadline.id}
                className={`p-3 rounded-lg border cursor-pointer transition-all hover:shadow-md ${
                  deadline.status === 'overdue'
                    ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 hover:bg-red-100 dark:hover:bg-red-900/30'
                    : deadline.status === 'critical'
                    ? 'bg-orange-50 dark:bg-orange-900/20 border-orange-200 dark:border-orange-800 hover:bg-orange-100 dark:hover:bg-orange-900/30'
                    : deadline.status === 'warning'
                    ? 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800 hover:bg-yellow-100 dark:hover:bg-yellow-900/30'
                    : 'bg-gray-50 dark:bg-gray-900/20 border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-900/30'
                }`}
                onClick={() => handleDeadlineClick(deadline)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    handleDeadlineClick(deadline)
                  }
                }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{deadline.title}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      {deadline.daysRemaining < 0
                        ? `Overdue by ${Math.abs(deadline.daysRemaining)} day${Math.abs(deadline.daysRemaining) !== 1 ? 's' : ''}`
                        : `${deadline.daysRemaining} day${deadline.daysRemaining !== 1 ? 's' : ''} remaining`}
                    </p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-gray-400" />
                </div>
              </div>
            ))}
          </div>
          {deadlines.length > 5 && (
            <button
              onClick={() => {
                // Navigate to relevant service or show all deadlines
                if (deadlines[0]?.serviceId) {
                  router.push(getServiceLink(clientId, deadlines[0].serviceId))
                }
              }}
              className="mt-4 text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium flex items-center gap-1"
            >
              View all {deadlines.length} deadlines
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Additional Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <MetricCard
          title="Open Tickets"
          value={metrics.openTickets}
          icon={Mail}
          color="text-indigo-600 dark:text-indigo-400"
          bgColor="bg-indigo-50 dark:bg-indigo-900/20"
          onClick={() => handleMetricClick('tickets')}
        />
        {shouldShowWidget('consumer-complaints', activeServices) && (
          <MetricCard
            title="Open Complaints"
            value={metrics.openComplaints}
            icon={Users}
            color="text-orange-600 dark:text-orange-400"
            bgColor="bg-orange-50 dark:bg-orange-900/20"
            onClick={() => handleMetricClick('complaints')}
          />
        )}
        {shouldShowWidget('audit-findings', activeServices) && (
          <MetricCard
            title="Audit Findings"
            value={metrics.auditFindings}
            icon={Shield}
            color="text-red-600 dark:text-red-400"
            bgColor="bg-red-50 dark:bg-red-900/20"
            onClick={() => handleMetricClick('audit-findings')}
          />
        )}
      </div>

      {/* Service-Specific Widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Training Compliance Widget */}
        {shouldShowWidget('training-compliance', activeServices) && trainingMetrics && (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                <GraduationCap className="w-5 h-5" />
                Training Compliance
              </h3>
              <button
                onClick={() => {
                  const serviceId = activeServices.includes('mlo-training')
                    ? 'mlo-training'
                    : activeServices.includes('lms-training')
                    ? 'lms-training'
                    : 'training-audit'
                  router.push(getServiceLink(clientId, serviceId))
                }}
                className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium flex items-center gap-1"
              >
                View Details
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Overall Completion Rate</span>
                  <span className="text-2xl font-bold text-gray-900 dark:text-white">
                    {Math.round(trainingMetrics.overallCompletionRate || 0)}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-green-600 h-2 rounded-full transition-all"
                    style={{ width: `${trainingMetrics.overallCompletionRate || 0}%` }}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">Completed</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-white">
                    {trainingMetrics.completedCoursesCount || 0}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">In Progress</p>
                  <p className="text-lg font-semibold text-gray-900 dark:text-white">
                    {trainingMetrics.inProgressCoursesCount || 0}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SAR Tracking Widget */}
        {shouldShowWidget('sar-tracking', activeServices) && sarData && (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                <Shield className="w-5 h-5" />
                SAR Tracking
              </h3>
              <button
                onClick={() => router.push(getServiceLink(clientId, 'suspicious-activity-tracker'))}
                className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium flex items-center gap-1"
              >
                View All
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div
                className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800 cursor-pointer hover:shadow-md transition-all"
                onClick={() =>
                  router.push(getServiceLink(clientId, 'suspicious-activity-tracker', { filter: 'overdue' }))
                }
                role="button"
                tabIndex={0}
              >
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Overdue</p>
                <p className="text-2xl font-bold text-red-600 dark:text-red-400">{metrics.sarOverdue}</p>
              </div>
              <div
                className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800 cursor-pointer hover:shadow-md transition-all"
                onClick={() => router.push(getServiceLink(clientId, 'suspicious-activity-tracker'))}
                role="button"
                tabIndex={0}
              >
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Filed This Quarter</p>
                <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                  {metrics.sarFiledThisQuarter}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Vendor Risk Widget */}
        {shouldShowWidget('vendor-risk', activeServices) && vendorData && (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                <Building2 className="w-5 h-5" />
                Vendor Risk
              </h3>
              <button
                onClick={() => router.push(getServiceLink(clientId, 'vendor-management-tool'))}
                className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium flex items-center gap-1"
              >
                View All
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            {vendorData.dashboard && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Total Vendors</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">
                    {vendorData.dashboard.totalVendors || 0}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Critical Risk</p>
                  <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                    {vendorData.dashboard.riskTierCounts?.Critical || 0}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Examination Readiness Widget */}
        {shouldShowWidget('examination-readiness', activeServices) && examinationData && (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                <FileCheck className="w-5 h-5" />
                Examination Readiness
              </h3>
              <button
                onClick={() => router.push(getServiceLink(clientId, 'examinations'))}
                className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium flex items-center gap-1"
              >
                View All
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              {examinationData
                .filter((exam: any) => exam.status === 'IN_PROGRESS' || exam.status === 'ACTIVE')
                .slice(0, 3)
                .map((exam: any) => (
                  <div
                    key={exam.id}
                    className="p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg border border-gray-200 dark:border-gray-700 cursor-pointer hover:shadow-md transition-all"
                    onClick={() => router.push(getServiceLink(clientId, 'examinations', { examId: exam.id }))}
                    role="button"
                    tabIndex={0}
                  >
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{exam.name}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      {exam.regulator} • {exam.findingsCount || 0} findings
                    </p>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>

      {/* State Compliance Map */}
      {stateCompliance.size > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
              <MapPin className="w-5 h-5" />
              State-by-State Compliance
            </h3>
            <button
              onClick={() => router.push(getTabLink(clientId, 'licensing'))}
              className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium flex items-center gap-1"
            >
              View All States
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {Array.from(stateCompliance.entries())
              .sort((a, b) => {
                const statusOrder: { [key: string]: number } = { critical: 3, warning: 2, compliant: 1 }
                return (statusOrder[b[1].status as string] || 0) - (statusOrder[a[1].status as string] || 0)
              })
              .slice(0, 12)
              .map(([state, data]) => (
                <div
                  key={state}
                  className={`p-3 rounded-lg border cursor-pointer transition-all hover:shadow-md ${
                    data.status === 'critical'
                      ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
                      : data.status === 'warning'
                      ? 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800'
                      : 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800'
                  }`}
                  onClick={() => router.push(getTabLink(clientId, 'licensing', { state }))}
                  role="button"
                  tabIndex={0}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold text-gray-900 dark:text-white">{state}</span>
                    <div
                      className={`w-3 h-3 rounded-full ${
                        data.status === 'critical'
                          ? 'bg-red-500'
                          : data.status === 'warning'
                          ? 'bg-yellow-500'
                          : 'bg-green-500'
                      }`}
                    />
                  </div>
                  <div className="space-y-1 text-xs text-gray-600 dark:text-gray-400">
                    <p>{data.licenses} license{data.licenses !== 1 ? 's' : ''}</p>
                    {data.activeExaminations > 0 && <p>{data.activeExaminations} exam{data.activeExaminations !== 1 ? 's' : ''}</p>}
                    {data.openComplaints > 0 && <p>{data.openComplaints} complaint{data.openComplaints !== 1 ? 's' : ''}</p>}
                  </div>
                </div>
              ))}
          </div>
          {stateCompliance.size > 12 && (
            <button
              onClick={() => router.push(getTabLink(clientId, 'licensing'))}
              className="mt-4 text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium flex items-center gap-1"
            >
              View all {stateCompliance.size} states
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Compliance Health Score Modal */}
      <ComplianceHealthScoreModal
        isOpen={showComplianceModal}
        onClose={() => setShowComplianceModal(false)}
        clientName={client?.name}
        complianceHealth={complianceHealth}
      />

      {/* License Renewal Calendar */}
      {shouldShowWidget('license-renewal', activeServices) && licensesData && licensesData.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
              <FileText className="w-5 h-5" />
              License Renewals
            </h3>
            <button
              onClick={() => router.push(getTabLink(clientId, 'licensing'))}
              className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium flex items-center gap-1"
            >
              View All
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-2">
            {licensesData
              .filter((license: any) => {
                if (!license.expires || license.status !== 'Active') return false
                const expires = new Date(license.expires)
                const daysUntilExpiry = Math.ceil((expires.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                return daysUntilExpiry <= 90 && daysUntilExpiry >= 0
              })
              .sort((a: any, b: any) => new Date(a.expires).getTime() - new Date(b.expires).getTime())
              .slice(0, 5)
              .map((license: any) => {
                const expires = new Date(license.expires)
                const daysUntilExpiry = Math.ceil((expires.getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                return (
                  <div
                    key={license.id}
                    className={`p-3 rounded-lg border cursor-pointer transition-all hover:shadow-md ${
                      daysUntilExpiry <= 7
                        ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'
                        : daysUntilExpiry <= 30
                        ? 'bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800'
                        : 'bg-gray-50 dark:bg-gray-900/20 border-gray-200 dark:border-gray-700'
                    }`}
                    onClick={() => router.push(getTabLink(clientId, 'licensing', { licenseId: license.id }))}
                    role="button"
                    tabIndex={0}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-gray-900 dark:text-white">
                          {license.state} - {license.licenseNameType || 'License'}
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                          {daysUntilExpiry} day{daysUntilExpiry !== 1 ? 's' : ''} until renewal
                        </p>
                      </div>
                      <ArrowRight className="w-4 h-4 text-gray-400" />
                    </div>
                  </div>
                )
              })}
          </div>
        </div>
      )}

      {/* Document Expiration Tracking */}
      {documentsData.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white flex items-center gap-2">
              <FileText className="w-5 h-5" />
              Document Review Status
            </h3>
            <button
              onClick={() => router.push(getTabLink(clientId, 'documents'))}
              className="text-sm text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium flex items-center gap-1"
            >
              View All Documents
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Total Documents</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{documentsData.length}</p>
            </div>
            <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">May Need Review</p>
              <p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
                {documentsData.filter((doc: any) => {
                  // Documents older than 1 year may need review
                  if (!doc.created_at) return false
                  const oneYearAgo = new Date()
                  oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1)
                  return new Date(doc.created_at) < oneYearAgo
                }).length}
              </p>
            </div>
            <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">Policies & Procedures</p>
              <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                {documentsData.filter((doc: any) =>
                  doc.category?.toLowerCase().includes('policy') ||
                  doc.category?.toLowerCase().includes('procedure')
                ).length}
              </p>
            </div>
          </div>
        </div>
      )}

      </div>
    </div>
  )
}

interface MetricCardProps {
  title: string
  value: number
  icon: any
  color: string
  bgColor: string
  onClick?: () => void
}

function MetricCard({ title, value, icon: Icon, color, bgColor, onClick }: MetricCardProps) {
  return (
    <div
      className={`bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 transition-all ${
        onClick ? 'cursor-pointer hover:shadow-md hover:border-blue-300 dark:hover:border-blue-600' : ''
      }`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={
        onClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onClick()
              }
            }
          : undefined
      }
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600 dark:text-gray-400">{title}</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{value}</p>
        </div>
        <div className={`p-3 rounded-lg ${bgColor}`}>
          <Icon className={`w-6 h-6 ${color}`} />
        </div>
      </div>
    </div>
  )
}




