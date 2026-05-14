'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import DOMPurify from 'isomorphic-dompurify'
import {
  Mail,
  CheckCircle,
  Eye,
  XCircle,
  Map,
  FileText,
  Megaphone,
  X,
  ChevronDown,
  Plus,
  Send,
  Clock,
  RefreshCw,
  Upload,
  Search,
  Calendar,
  Users,
  Bold,
  Italic,
  Underline,
  Link,
  Trash2,
  AlertTriangle,
  BarChart3,
  History,
} from 'lucide-react'
import Header from '@/components/Header'

// ── Types ───────────────────────────────────────────────────────────────────

interface Stats {
  total_alerts: number
  sent_successfully: number
  avg_open_rate: number
  failed_count: number
}

interface AlertItem {
  id: string
  alert_type: string
  subject: string
  body: string
  from_address: string
  states_filter: string[]
  license_type_filter: string | null
  audience_summary: string | null
  recipient_count: number
  status: string
  send_timing: string
  scheduled_at: string | null
  sent_at: string | null
  cc_internal: string[]
  open_count: number
  delivered_count: number
  failed_count: number
  open_rate: number
  created_at: string
  recipients?: Recipient[]
}

interface Recipient {
  id: string
  client_id: string
  email_address: string
  client_name: string
  primary_contact_name: string
  delivery_status: string
  delivered_at: string | null
  opened_at: string | null
}

interface AudienceClient {
  id: string
  company_name: string
  primary_contact_name: string
  primary_contact_email: string
  status: string
  states: string[] | null
}

interface Template {
  id: string
  name: string
  alert_type: string | null
  subject: string | null
  body: string | null
  usage_count: number
  created_at: string
}

// ── Constants ───────────────────────────────────────────────────────────────

const US_STATES = [
  'AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA',
  'HI','ID','IL','IN','IA','KS','KY','LA','ME','MD',
  'MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ',
  'NM','NY','NC','ND','OH','OK','OR','PA','RI','SC',
  'SD','TN','TX','UT','VT','VA','WA','WV','WI','WY',
  'DC','PR','GU','VI',
]

const LICENSE_TYPES = [
  'Mortgage Lender',
  'Mortgage Broker',
  'Mortgage Servicer',
  'Mortgage Loan Originator',
  'Money Transmitter',
  'Consumer Lender',
  'Debt Collector',
  'Check Casher',
  'Installment Lender',
]

const TEMPLATE_VARIABLES = [
  '{{client_name}}',
  '{{primary_contact_name}}',
  '{{state_list}}',
  '{{license_type_list}}',
  '{{today_date}}',
]

const FROM_OPTIONS = [
  'compliance@easeca.com',
  'noreply@easecompliance.ai',
]

const STATUS_COLORS: Record<string, string> = {
  sent: 'bg-green-100 text-green-800',
  scheduled: 'bg-blue-100 text-blue-800',
  sending: 'bg-yellow-100 text-yellow-800',
  failed: 'bg-red-100 text-red-800',
  draft: 'bg-gray-100 text-gray-700',
  cancelled: 'bg-gray-100 text-gray-500',
}

const TYPE_DOTS: Record<string, string> = {
  state_based: 'bg-blue-500',
  license_type_based: 'bg-orange-500',
  general: 'bg-green-500',
}

// ── Component ───────────────────────────────────────────────────────────────

export default function ComplianceAlertsView() {
  // Tab state
  const [activeTab, setActiveTab] = useState<'compose' | 'history'>('compose')

  // Stats
  const [stats, setStats] = useState<Stats>({ total_alerts: 0, sent_successfully: 0, avg_open_rate: 0, failed_count: 0 })

  // Compose state
  const [alertType, setAlertType] = useState<string>('state_based')
  const [selectedStates, setSelectedStates] = useState<string[]>([])
  const [licenseType, setLicenseType] = useState('')
  const [activeOnly, setActiveOnly] = useState(true)
  const [activeLicensesOnly, setActiveLicensesOnly] = useState(false)
  const [complianceOnly, setComplianceOnly] = useState(false)
  const [fromAddress, setFromAddress] = useState(FROM_OPTIONS[0])
  const [selectedTemplate, setSelectedTemplate] = useState('custom')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [sendTiming, setSendTiming] = useState<'now' | 'schedule'>('now')
  const [testEmail, setTestEmail] = useState('')
  const [ccEmails, setCcEmails] = useState<string[]>([])
  const [ccInput, setCcInput] = useState('')
  const [complianceConfirmed, setComplianceConfirmed] = useState(false)
  const [sending, setSending] = useState(false)

  // Audience preview
  const [audienceClients, setAudienceClients] = useState<AudienceClient[]>([])
  const [audienceTotal, setAudienceTotal] = useState(0)
  const [audienceLoading, setAudienceLoading] = useState(false)

  // Templates
  const [templates, setTemplates] = useState<Template[]>([])

  // History state
  const [historyFilter, setHistoryFilter] = useState('all')
  const [historySubTab, setHistorySubTab] = useState<'alerts' | 'analytics' | 'templates'>('alerts')
  const [historyItems, setHistoryItems] = useState<AlertItem[]>([])
  const [historyTotal, setHistoryTotal] = useState(0)
  const [historyPage, setHistoryPage] = useState(1)
  const [historySearch, setHistorySearch] = useState('')
  const [historyLoading, setHistoryLoading] = useState(false)

  // Detail panel
  const [detailAlert, setDetailAlert] = useState<AlertItem | null>(null)
  const [detailOpen, setDetailOpen] = useState(false)

  // State dropdown
  const [stateDropdownOpen, setStateDropdownOpen] = useState(false)
  const [stateSearch, setStateSearch] = useState('')
  const stateDropdownRef = useRef<HTMLDivElement>(null)

  // Body textarea ref for inserting variables
  const bodyRef = useRef<HTMLTextAreaElement>(null)

  // ── Data Fetching ───────────────────────────────────────────────────────

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch('/api/compliance-alerts/stats')
      if (res.ok) setStats(await res.json())
    } catch { /* ignore */ }
  }, [])

  const fetchTemplates = useCallback(async () => {
    try {
      const res = await fetch('/api/compliance-alerts/templates')
      if (res.ok) {
        // Backend returns a paginated_response shape `{ items, total, page, per_page }`.
        // Older code assigned the whole object as templates, which crashed
        // the entire page with "templates.map is not a function" (minified
        // as "ev.map is not a function" — the bug that took down /compliance-alerts).
        const data = await res.json()
        setTemplates(Array.isArray(data) ? data : (data?.items ?? []))
      }
    } catch { /* ignore */ }
  }, [])

  const fetchAudience = useCallback(async () => {
    setAudienceLoading(true)
    try {
      const params = new URLSearchParams()
      if (alertType) params.set('alert_type', alertType)
      if (selectedStates.length > 0) params.set('states', selectedStates.join(','))
      if (licenseType) params.set('license_type', licenseType)
      params.set('active_only', String(activeOnly))
      params.set('active_licenses_only', String(activeLicensesOnly))
      params.set('compliance_only', String(complianceOnly))
      const res = await fetch(`/api/compliance-alerts/audience-preview?${params}`)
      if (res.ok) {
        const data = await res.json()
        setAudienceClients(data.clients || [])
        setAudienceTotal(data.total || 0)
      }
    } catch { /* ignore */ }
    setAudienceLoading(false)
  }, [alertType, selectedStates, licenseType, activeOnly, activeLicensesOnly, complianceOnly])

  const fetchHistory = useCallback(async () => {
    setHistoryLoading(true)
    try {
      const params = new URLSearchParams()
      params.set('page', String(historyPage))
      params.set('per_page', '20')
      if (historyFilter !== 'all') params.set('status', historyFilter)
      if (historySearch) params.set('search', historySearch)
      const res = await fetch(`/api/compliance-alerts?${params}`)
      if (res.ok) {
        const data = await res.json()
        setHistoryItems(data.items || [])
        setHistoryTotal(data.total || 0)
      }
    } catch { /* ignore */ }
    setHistoryLoading(false)
  }, [historyPage, historyFilter, historySearch])

  // ── Effects ─────────────────────────────────────────────────────────────

  useEffect(() => {
    fetchStats()
    fetchTemplates()
  }, [fetchStats, fetchTemplates])

  // Debounced audience preview
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchAudience()
    }, 500)
    return () => clearTimeout(timer)
  }, [fetchAudience])

  // Load history on tab switch
  useEffect(() => {
    if (activeTab === 'history') fetchHistory()
  }, [activeTab, fetchHistory])

  // Close state dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (stateDropdownRef.current && !stateDropdownRef.current.contains(e.target as Node)) {
        setStateDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  // ── Handlers ────────────────────────────────────────────────────────────

  const handleStateToggle = (state: string) => {
    setSelectedStates(prev =>
      prev.includes(state) ? prev.filter(s => s !== state) : [...prev, state]
    )
  }

  const handleInsertVariable = (variable: string) => {
    if (bodyRef.current) {
      const ta = bodyRef.current
      const start = ta.selectionStart
      const end = ta.selectionEnd
      const newBody = body.substring(0, start) + variable + body.substring(end)
      setBody(newBody)
      setTimeout(() => {
        ta.focus()
        ta.selectionStart = ta.selectionEnd = start + variable.length
      }, 0)
    } else {
      setBody(prev => prev + variable)
    }
  }

  const handleAddCc = () => {
    const email = ccInput.trim()
    if (email && !ccEmails.includes(email)) {
      setCcEmails(prev => [...prev, email])
      setCcInput('')
    }
  }

  const handleTemplateSelect = (templateId: string) => {
    setSelectedTemplate(templateId)
    if (templateId !== 'custom') {
      const tmpl = templates.find(t => t.id === templateId)
      if (tmpl) {
        if (tmpl.subject) setSubject(tmpl.subject)
        if (tmpl.body) setBody(tmpl.body)
        if (tmpl.alert_type) setAlertType(tmpl.alert_type)
      }
    }
  }

  const handleSaveTemplate = async () => {
    if (!subject) return
    try {
      const res = await fetch('/api/compliance-alerts/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: subject,
          alert_type: alertType,
          subject,
          body,
        }),
      })
      if (res.ok) {
        fetchTemplates()
      }
    } catch { /* ignore */ }
  }

  const handleDeleteTemplate = async (id: string) => {
    try {
      await fetch(`/api/compliance-alerts/templates/${id}`, { method: 'DELETE' })
      fetchTemplates()
    } catch { /* ignore */ }
  }

  const handleSendAlert = async () => {
    if (!complianceConfirmed || !subject || !body) return
    setSending(true)
    try {
      const recipients = audienceClients.map(c => ({
        client_id: c.id,
        email: c.primary_contact_email,
        client_name: c.company_name,
        primary_contact_name: c.primary_contact_name,
      }))

      const res = await fetch('/api/compliance-alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          alert_type: alertType,
          subject,
          body,
          from_address: fromAddress,
          states_filter: selectedStates,
          license_type_filter: licenseType || null,
          audience_summary: `${alertType} | ${selectedStates.length} states | ${audienceTotal} recipients`,
          recipient_count: recipients.length,
          status: sendTiming === 'now' ? 'sending' : 'scheduled',
          send_timing: sendTiming,
          cc_internal: ccEmails,
          compliance_confirmed: complianceConfirmed,
          recipients,
        }),
      })
      if (res.ok) {
        // Reset form
        setSubject('')
        setBody('')
        setSelectedStates([])
        setLicenseType('')
        setCcEmails([])
        setComplianceConfirmed(false)
        setTestEmail('')
        fetchStats()
        setActiveTab('history')
      }
    } catch { /* ignore */ }
    setSending(false)
  }

  const handleTestSend = async (alertId: string, email: string) => {
    try {
      await fetch(`/api/compliance-alerts/${alertId}/test-send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to_email: email }),
      })
    } catch { /* ignore */ }
  }

  const handleRetry = async (alertId: string) => {
    try {
      await fetch(`/api/compliance-alerts/${alertId}/retry`, { method: 'POST' })
      fetchHistory()
      fetchStats()
    } catch { /* ignore */ }
  }

  const handleViewDetail = async (alertId: string) => {
    try {
      const res = await fetch(`/api/compliance-alerts/${alertId}`)
      if (res.ok) {
        setDetailAlert(await res.json())
        setDetailOpen(true)
      }
    } catch { /* ignore */ }
  }

  // ── Render Helpers ──────────────────────────────────────────────────────

  const formatDate = (d: string | null) => {
    if (!d) return '-'
    return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  }

  const formatDateTime = (d: string | null) => {
    if (!d) return '-'
    return new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })
  }

  const openRateColor = (rate: number) => {
    if (rate >= 70) return 'bg-green-500'
    if (rate >= 40) return 'bg-orange-500'
    return 'bg-red-500'
  }

  const filteredStates = US_STATES.filter(s =>
    s.toLowerCase().includes(stateSearch.toLowerCase())
  )

  const deliveryRate = stats.sent_successfully > 0
    ? Math.round(((stats.sent_successfully - stats.failed_count) / stats.sent_successfully) * 100)
    : 0

  // ── JSX ─────────────────────────────────────────────────────────────────

  const alertsTabActions = (
    <div className="flex bg-gray-100 rounded-lg p-1">
      <button
        onClick={() => setActiveTab('compose')}
        className={`px-4 py-2 text-sm font-medium rounded-md transition-colors flex items-center gap-2 ${
          activeTab === 'compose'
            ? 'bg-[#1B3A5C] text-white shadow-sm'
            : 'text-gray-600 hover:text-gray-900'
        }`}
      >
        <Send className="w-4 h-4" />
        Compose
      </button>
      <button
        onClick={() => setActiveTab('history')}
        className={`px-4 py-2 text-sm font-medium rounded-md transition-colors flex items-center gap-2 ${
          activeTab === 'history'
            ? 'bg-[#1B3A5C] text-white shadow-sm'
            : 'text-gray-600 hover:text-gray-900'
        }`}
      >
        <History className="w-4 h-4" />
        History
      </button>
    </div>
  )

  return (
    <div className="min-h-screen bg-gray-50">
      <Header title="Client Compliance Alerts" subtitle="Send targeted compliance notifications to your clients" actions={alertsTabActions} />

      <div className="px-8 py-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-lg border border-gray-200 p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                <Mail className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <div className="text-2xl font-bold text-gray-900">{stats.total_alerts}</div>
                <div className="text-xs text-gray-500">Total Alerts Sent</div>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <div className="text-2xl font-bold text-gray-900">{deliveryRate}%</div>
                <div className="text-xs text-gray-500">Delivery Rate</div>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center">
                <Eye className="w-5 h-5 text-orange-500" />
              </div>
              <div>
                <div className="text-2xl font-bold text-gray-900">{stats.avg_open_rate}%</div>
                <div className="text-xs text-gray-500">Avg Open Rate</div>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                <XCircle className="w-5 h-5 text-red-500" />
              </div>
              <div>
                <div className="text-2xl font-bold text-gray-900">{stats.failed_count}</div>
                <div className="text-xs text-gray-500">Failed / Bounced</div>
              </div>
            </div>
          </div>
        </div>

        {/* ── COMPOSE TAB ──────────────────────────────────────────────────── */}
        {activeTab === 'compose' && (
          <div className="flex gap-6">
            {/* Left Column (65%) */}
            <div className="flex-1" style={{ flexBasis: '65%' }}>
              {/* Alert Type */}
              <div className="bg-white rounded-lg border border-gray-200 p-6 mb-4">
                <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Alert Type</h3>
                <div className="grid grid-cols-3 gap-3">
                  <button
                    onClick={() => setAlertType('state_based')}
                    className={`p-4 rounded-lg border-2 text-left transition-all ${
                      alertType === 'state_based'
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-gray-200 hover:border-blue-300'
                    }`}
                  >
                    <Map className={`w-5 h-5 mb-2 ${alertType === 'state_based' ? 'text-white' : 'text-blue-600'}`} />
                    <div className={`font-medium text-sm ${alertType === 'state_based' ? 'text-white' : 'text-gray-900'}`}>State-Based</div>
                    <div className={`text-xs mt-1 ${alertType === 'state_based' ? 'text-blue-100' : 'text-gray-500'}`}>Target by state</div>
                  </button>
                  <button
                    onClick={() => setAlertType('license_type_based')}
                    className={`p-4 rounded-lg border-2 text-left transition-all ${
                      alertType === 'license_type_based'
                        ? 'border-purple-600 bg-purple-600 text-white'
                        : 'border-gray-200 hover:border-purple-300'
                    }`}
                  >
                    <FileText className={`w-5 h-5 mb-2 ${alertType === 'license_type_based' ? 'text-white' : 'text-purple-600'}`} />
                    <div className={`font-medium text-sm ${alertType === 'license_type_based' ? 'text-white' : 'text-gray-900'}`}>License-Type</div>
                    <div className={`text-xs mt-1 ${alertType === 'license_type_based' ? 'text-purple-100' : 'text-gray-500'}`}>Target by license</div>
                  </button>
                  <button
                    onClick={() => setAlertType('general')}
                    className={`p-4 rounded-lg border-2 text-left transition-all ${
                      alertType === 'general'
                        ? 'border-teal-600 bg-teal-600 text-white'
                        : 'border-gray-200 hover:border-teal-300'
                    }`}
                  >
                    <Megaphone className={`w-5 h-5 mb-2 ${alertType === 'general' ? 'text-white' : 'text-teal-600'}`} />
                    <div className={`font-medium text-sm ${alertType === 'general' ? 'text-white' : 'text-gray-900'}`}>General</div>
                    <div className={`text-xs mt-1 ${alertType === 'general' ? 'text-teal-100' : 'text-gray-500'}`}>All clients</div>
                  </button>
                </div>
              </div>

              {/* Audience */}
              <div className="bg-white rounded-lg border border-gray-200 p-6 mb-4">
                <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Audience</h3>

                {/* State selector */}
                {(alertType === 'state_based' || alertType === 'general') && (
                  <div className="mb-4">
                    <label className="block text-xs font-medium text-gray-600 mb-2 uppercase tracking-wide">Target States</label>
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {selectedStates.map(state => (
                        <span key={state} className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded-full">
                          {state}
                          <button onClick={() => handleStateToggle(state)} className="hover:text-blue-600">
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                    <div className="relative" ref={stateDropdownRef}>
                      <button
                        onClick={() => setStateDropdownOpen(!stateDropdownOpen)}
                        className="w-full flex items-center justify-between px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:border-gray-400"
                      >
                        <span>{selectedStates.length > 0 ? `${selectedStates.length} states selected` : 'Select states...'}</span>
                        <ChevronDown className="w-4 h-4 text-gray-400" />
                      </button>
                      {stateDropdownOpen && (
                        <div className="absolute z-20 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-auto">
                          <div className="p-2 border-b border-gray-100">
                            <input
                              type="text"
                              placeholder="Search states..."
                              value={stateSearch}
                              onChange={e => setStateSearch(e.target.value)}
                              className="w-full px-2 py-1 text-sm border border-gray-200 rounded"
                            />
                          </div>
                          <div className="p-1">
                            {filteredStates.map(state => (
                              <button
                                key={state}
                                onClick={() => handleStateToggle(state)}
                                className={`w-full text-left px-3 py-1.5 text-sm rounded hover:bg-gray-50 flex items-center justify-between ${
                                  selectedStates.includes(state) ? 'bg-blue-50 text-blue-700' : 'text-gray-700'
                                }`}
                              >
                                {state}
                                {selectedStates.includes(state) && <CheckCircle className="w-3.5 h-3.5 text-blue-600" />}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* License type */}
                {(alertType === 'license_type_based' || alertType === 'general') && (
                  <div className="mb-4">
                    <label className="block text-xs font-medium text-gray-600 mb-2 uppercase tracking-wide">License Type</label>
                    <select
                      value={licenseType}
                      onChange={e => setLicenseType(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                    >
                      <option value="">All license types</option>
                      {LICENSE_TYPES.map(lt => (
                        <option key={lt} value={lt}>{lt}</option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Toggles */}
                <div className="space-y-3 mb-4">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <div
                      onClick={() => setActiveOnly(!activeOnly)}
                      className={`relative w-10 h-5 rounded-full transition-colors ${activeOnly ? 'bg-blue-600' : 'bg-gray-300'}`}
                    >
                      <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${activeOnly ? 'translate-x-5' : 'translate-x-0.5'}`} />
                    </div>
                    <span className="text-sm text-gray-700">Active clients only</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <div
                      onClick={() => setActiveLicensesOnly(!activeLicensesOnly)}
                      className={`relative w-10 h-5 rounded-full transition-colors ${activeLicensesOnly ? 'bg-blue-600' : 'bg-gray-300'}`}
                    >
                      <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${activeLicensesOnly ? 'translate-x-5' : 'translate-x-0.5'}`} />
                    </div>
                    <span className="text-sm text-gray-700">Active licenses only</span>
                  </label>
                  <label className="flex items-center gap-3 cursor-pointer">
                    <div
                      onClick={() => setComplianceOnly(!complianceOnly)}
                      className={`relative w-10 h-5 rounded-full transition-colors ${complianceOnly ? 'bg-blue-600' : 'bg-gray-300'}`}
                    >
                      <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${complianceOnly ? 'translate-x-5' : 'translate-x-0.5'}`} />
                    </div>
                    <span className="text-sm text-gray-700">Compliance subscribers only</span>
                  </label>
                </div>

                {/* Matching clients indicator */}
                <div className="flex items-center gap-2 px-3 py-2 bg-green-50 border border-green-200 rounded-lg">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  <span className="text-sm text-green-800 font-medium">
                    Matching {audienceTotal} clients
                  </span>
                </div>
              </div>

              {/* Compose Email */}
              <div className="bg-white rounded-lg border border-gray-200 p-6 mb-4">
                <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Compose Email</h3>

                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1 uppercase">From</label>
                    <select
                      value={fromAddress}
                      onChange={e => setFromAddress(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                    >
                      {FROM_OPTIONS.map(addr => (
                        <option key={addr} value={addr}>{addr}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-600 mb-1 uppercase">Template</label>
                    <select
                      value={selectedTemplate}
                      onChange={e => handleTemplateSelect(e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                    >
                      <option value="custom">Custom</option>
                      {templates.map(t => (
                        <option key={t.id} value={t.id}>{t.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="mb-4">
                  <label className="block text-xs font-medium text-gray-600 mb-1 uppercase">Subject Line</label>
                  <input
                    type="text"
                    value={subject}
                    onChange={e => setSubject(e.target.value)}
                    placeholder="Enter email subject..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  />
                </div>

                <div className="mb-3">
                  <label className="block text-xs font-medium text-gray-600 mb-1 uppercase">Template Variables</label>
                  <div className="flex flex-wrap gap-1.5">
                    {TEMPLATE_VARIABLES.map(v => (
                      <button
                        key={v}
                        onClick={() => handleInsertVariable(v)}
                        className="px-2.5 py-1 text-xs font-mono bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 border border-gray-200"
                      >
                        {v}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mb-4">
                  <div className="flex items-center gap-1 mb-1 border border-gray-200 rounded-t-lg px-2 py-1.5 bg-gray-50">
                    <button className="p-1 hover:bg-gray-200 rounded"><Bold className="w-4 h-4 text-gray-600" /></button>
                    <button className="p-1 hover:bg-gray-200 rounded"><Italic className="w-4 h-4 text-gray-600" /></button>
                    <button className="p-1 hover:bg-gray-200 rounded"><Underline className="w-4 h-4 text-gray-600" /></button>
                    <button className="p-1 hover:bg-gray-200 rounded"><Link className="w-4 h-4 text-gray-600" /></button>
                  </div>
                  <textarea
                    ref={bodyRef}
                    value={body}
                    onChange={e => setBody(e.target.value)}
                    placeholder="Compose your alert message..."
                    className="w-full px-3 py-2 border border-gray-300 border-t-0 rounded-b-lg text-sm resize-y"
                    style={{ minHeight: 200 }}
                  />
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      if (body) {
                        const preview = window.open('', '_blank')
                        if (preview) {
                          preview.document.write(body)
                          preview.document.close()
                        }
                      }
                    }}
                    className="px-4 py-2 text-sm font-medium border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2"
                  >
                    <Eye className="w-4 h-4" /> Preview Email
                  </button>
                  <button
                    onClick={handleSaveTemplate}
                    className="px-4 py-2 text-sm font-medium border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" /> Save as Template
                  </button>
                </div>
              </div>

              {/* Review & Send */}
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-4">Review & Send</h3>

                {/* Summary */}
                <div className="flex flex-wrap items-center gap-2 text-xs text-gray-600 mb-4 bg-gray-50 rounded-lg px-3 py-2">
                  <span>Alert Type: <strong className="text-gray-900">{alertType.replace(/_/g, ' ')}</strong></span>
                  <span className="text-gray-300">|</span>
                  <span>States: <strong className="text-gray-900">{selectedStates.length || 'All'}</strong></span>
                  <span className="text-gray-300">|</span>
                  <span>Recipients: <strong className="text-gray-900">{audienceTotal}</strong></span>
                  <span className="text-gray-300">|</span>
                  <span>From: <strong className="text-gray-900">{fromAddress}</strong></span>
                </div>

                {/* Send Timing */}
                <div className="mb-4">
                  <label className="block text-xs font-medium text-gray-600 mb-2 uppercase">Send Timing</label>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setSendTiming('now')}
                      className={`px-4 py-2 text-sm font-medium rounded-lg flex items-center gap-2 ${
                        sendTiming === 'now' ? 'bg-[#1B3A5C] text-white' : 'border border-gray-300 text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <Send className="w-4 h-4" /> Send Now
                    </button>
                    <button
                      onClick={() => setSendTiming('schedule')}
                      className={`px-4 py-2 text-sm font-medium rounded-lg flex items-center gap-2 ${
                        sendTiming === 'schedule' ? 'bg-[#1B3A5C] text-white' : 'border border-gray-300 text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <Clock className="w-4 h-4" /> Schedule
                    </button>
                  </div>
                </div>

                {/* Test Send */}
                <div className="mb-4">
                  <label className="block text-xs font-medium text-gray-600 mb-2 uppercase">Test Send</label>
                  <div className="flex gap-2">
                    <input
                      type="email"
                      value={testEmail}
                      onChange={e => setTestEmail(e.target.value)}
                      placeholder="test@example.com"
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                    />
                    <button
                      onClick={() => {
                        if (testEmail) {
                          // For test send we need an alert ID — create a draft first if needed
                          handleSendAlert()
                        }
                      }}
                      className="px-4 py-2 text-sm font-medium bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                    >
                      Send Test
                    </button>
                  </div>
                </div>

                {/* CC Internal */}
                <div className="mb-4">
                  <label className="block text-xs font-medium text-gray-600 mb-2 uppercase">CC Internal Team</label>
                  <div className="flex gap-2 mb-2">
                    <input
                      type="email"
                      value={ccInput}
                      onChange={e => setCcInput(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && handleAddCc()}
                      placeholder="team@easeca.com"
                      className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm"
                    />
                    <button
                      onClick={handleAddCc}
                      className="px-3 py-2 text-sm font-medium bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  {ccEmails.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {ccEmails.map(email => (
                        <span key={email} className="inline-flex items-center gap-1 px-2.5 py-1 bg-gray-100 text-gray-700 text-xs rounded-full">
                          {email}
                          <button onClick={() => setCcEmails(prev => prev.filter(e => e !== email))}>
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Compliance checkbox */}
                <label className="flex items-start gap-3 mb-6 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={complianceConfirmed}
                    onChange={e => setComplianceConfirmed(e.target.checked)}
                    className="mt-0.5 w-4 h-4 text-blue-600 border-gray-300 rounded"
                  />
                  <span className="text-sm text-gray-700">
                    I confirm this alert complies with all relevant regulations and has been reviewed for accuracy.
                  </span>
                </label>

                {/* Action buttons */}
                <div className="flex gap-3">
                  <button
                    onClick={() => {
                      setSubject('')
                      setBody('')
                      setSelectedStates([])
                      setComplianceConfirmed(false)
                    }}
                    className="px-6 py-2.5 text-sm font-medium border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSendAlert}
                    disabled={!complianceConfirmed || !subject || !body || sending}
                    className={`px-6 py-2.5 text-sm font-medium rounded-lg flex items-center gap-2 ${
                      complianceConfirmed && subject && body && !sending
                        ? 'bg-[#1B3A5C] text-white hover:bg-[#15304d]'
                        : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    <Send className="w-4 h-4" />
                    {sending ? 'Sending...' : 'Send Alert'}
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column — Audience Preview (35%) */}
            <div className="sticky top-6 self-start" style={{ flexBasis: '35%' }}>
              <div className="bg-white rounded-lg border border-gray-200">
                <div className="px-4 py-3 border-b border-gray-200 flex items-center gap-2">
                  <Users className="w-4 h-4 text-gray-500" />
                  <h3 className="text-sm font-semibold text-gray-700">Audience Preview</h3>
                </div>
                <div className="max-h-[600px] overflow-auto">
                  {audienceLoading ? (
                    <div className="p-8 text-center text-sm text-gray-500">Loading...</div>
                  ) : audienceClients.length === 0 ? (
                    <div className="p-8 text-center text-sm text-gray-500">No matching clients</div>
                  ) : (
                    <div className="divide-y divide-gray-100">
                      {audienceClients.map(client => (
                        <div key={client.id} className="px-4 py-2.5 flex items-center gap-3 hover:bg-gray-50">
                          <div className="w-2 h-2 rounded-full bg-green-500 flex-shrink-0" />
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-medium text-gray-900 truncate">{client.company_name}</div>
                            <div className="text-xs text-gray-500 truncate">{client.primary_contact_email || 'No email'}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="px-4 py-2.5 border-t border-gray-200 text-xs text-gray-500">
                  Selected: {audienceTotal} of {audienceTotal} clients
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── HISTORY TAB ──────────────────────────────────────────────────── */}
        {activeTab === 'history' && (
          <div>
            {/* Quick Filters */}
            <div className="flex items-center gap-2 mb-4">
              {['all', 'sent', 'scheduled', 'sending', 'failed'].map(f => (
                <button
                  key={f}
                  onClick={() => { setHistoryFilter(f); setHistoryPage(1) }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-full transition-colors ${
                    historyFilter === f
                      ? 'bg-[#1B3A5C] text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
              ))}
            </div>

            {/* Sub-tabs */}
            <div className="flex items-center gap-4 mb-4 border-b border-gray-200">
              <button
                onClick={() => setHistorySubTab('alerts')}
                className={`pb-2 text-sm font-medium flex items-center gap-1.5 border-b-2 transition-colors ${
                  historySubTab === 'alerts' ? 'border-[#1B3A5C] text-[#1B3A5C]' : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <Mail className="w-4 h-4" /> All Alerts
              </button>
              <button
                onClick={() => setHistorySubTab('analytics')}
                className={`pb-2 text-sm font-medium flex items-center gap-1.5 border-b-2 transition-colors ${
                  historySubTab === 'analytics' ? 'border-[#1B3A5C] text-[#1B3A5C]' : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <BarChart3 className="w-4 h-4" /> Analytics
              </button>
              <button
                onClick={() => setHistorySubTab('templates')}
                className={`pb-2 text-sm font-medium flex items-center gap-1.5 border-b-2 transition-colors ${
                  historySubTab === 'templates' ? 'border-[#1B3A5C] text-[#1B3A5C]' : 'border-transparent text-gray-500 hover:text-gray-700'
                }`}
              >
                <FileText className="w-4 h-4" /> Templates
              </button>
            </div>

            {/* Search & toolbar */}
            {historySubTab === 'alerts' && (
              <>
                <div className="flex items-center gap-3 mb-4">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input
                      type="text"
                      value={historySearch}
                      onChange={e => { setHistorySearch(e.target.value); setHistoryPage(1) }}
                      placeholder="Search alerts..."
                      className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm"
                    />
                  </div>
                  <button className="px-3 py-2 border border-gray-300 rounded-lg hover:bg-gray-50">
                    <Upload className="w-4 h-4 text-gray-500" />
                  </button>
                </div>

                {/* History Table */}
                <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="text-left px-4 py-3 font-medium text-gray-600 text-xs uppercase">Date</th>
                        <th className="text-left px-4 py-3 font-medium text-gray-600 text-xs uppercase">Subject</th>
                        <th className="text-left px-4 py-3 font-medium text-gray-600 text-xs uppercase">Type</th>
                        <th className="text-left px-4 py-3 font-medium text-gray-600 text-xs uppercase">Recipients</th>
                        <th className="text-left px-4 py-3 font-medium text-gray-600 text-xs uppercase">Status</th>
                        <th className="text-left px-4 py-3 font-medium text-gray-600 text-xs uppercase">Open Rate</th>
                        <th className="text-left px-4 py-3 font-medium text-gray-600 text-xs uppercase">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {historyLoading ? (
                        <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-500">Loading...</td></tr>
                      ) : historyItems.length === 0 ? (
                        <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-500">No alerts found</td></tr>
                      ) : historyItems.map(item => (
                        <tr key={item.id} className="hover:bg-gray-50">
                          <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{formatDate(item.created_at)}</td>
                          <td className="px-4 py-3 text-gray-900 font-medium max-w-[200px] truncate">{item.subject}</td>
                          <td className="px-4 py-3">
                            <span className="flex items-center gap-1.5">
                              <span className={`w-2 h-2 rounded-full ${TYPE_DOTS[item.alert_type] || 'bg-gray-400'}`} />
                              <span className="text-gray-600 text-xs">{item.alert_type.replace(/_/g, ' ')}</span>
                            </span>
                          </td>
                          <td className="px-4 py-3 text-gray-600">{item.recipient_count}</td>
                          <td className="px-4 py-3">
                            <span className={`inline-flex px-2 py-0.5 text-xs font-medium rounded-full uppercase ${STATUS_COLORS[item.status] || 'bg-gray-100 text-gray-600'}`}>
                              {item.status}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="w-16 h-2 bg-gray-200 rounded-full overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${openRateColor(item.open_rate)}`}
                                  style={{ width: `${Math.min(item.open_rate, 100)}%` }}
                                />
                              </div>
                              <span className="text-xs text-gray-600">{item.open_rate}%</span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => handleViewDetail(item.id)}
                                className="p-1 hover:bg-gray-100 rounded"
                                title="View details"
                              >
                                <Eye className="w-4 h-4 text-gray-500" />
                              </button>
                              {item.status === 'failed' && (
                                <button
                                  onClick={() => handleRetry(item.id)}
                                  className="p-1 hover:bg-gray-100 rounded"
                                  title="Retry"
                                >
                                  <RefreshCw className="w-4 h-4 text-gray-500" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {historyTotal > 20 && (
                    <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between">
                      <span className="text-xs text-gray-500">
                        Page {historyPage} of {Math.ceil(historyTotal / 20)}
                      </span>
                      <div className="flex gap-2">
                        <button
                          disabled={historyPage <= 1}
                          onClick={() => setHistoryPage(p => p - 1)}
                          className="px-3 py-1 text-xs border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50"
                        >
                          Previous
                        </button>
                        <button
                          disabled={historyPage >= Math.ceil(historyTotal / 20)}
                          onClick={() => setHistoryPage(p => p + 1)}
                          className="px-3 py-1 text-xs border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50"
                        >
                          Next
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* Analytics sub-tab */}
            {historySubTab === 'analytics' && (
              <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
                <BarChart3 className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                <h3 className="text-lg font-medium text-gray-700 mb-1">Analytics Dashboard</h3>
                <p className="text-sm text-gray-500">Analytics dashboard coming soon</p>
              </div>
            )}

            {/* Templates sub-tab */}
            {historySubTab === 'templates' && (
              <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="text-left px-4 py-3 font-medium text-gray-600 text-xs uppercase">Name</th>
                      <th className="text-left px-4 py-3 font-medium text-gray-600 text-xs uppercase">Type</th>
                      <th className="text-left px-4 py-3 font-medium text-gray-600 text-xs uppercase">Subject</th>
                      <th className="text-left px-4 py-3 font-medium text-gray-600 text-xs uppercase">Used</th>
                      <th className="text-left px-4 py-3 font-medium text-gray-600 text-xs uppercase">Created</th>
                      <th className="text-left px-4 py-3 font-medium text-gray-600 text-xs uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {templates.length === 0 ? (
                      <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-500">No templates</td></tr>
                    ) : templates.map(t => (
                      <tr key={t.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 font-medium text-gray-900">{t.name}</td>
                        <td className="px-4 py-3 text-gray-600 text-xs">{(t.alert_type || '-').replace(/_/g, ' ')}</td>
                        <td className="px-4 py-3 text-gray-600 max-w-[200px] truncate">{t.subject || '-'}</td>
                        <td className="px-4 py-3 text-gray-600">{t.usage_count}</td>
                        <td className="px-4 py-3 text-gray-600">{formatDate(t.created_at)}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => {
                                handleTemplateSelect(t.id)
                                setActiveTab('compose')
                              }}
                              className="px-2 py-1 text-xs bg-blue-50 text-blue-700 rounded hover:bg-blue-100"
                            >
                              Load
                            </button>
                            <button
                              onClick={() => handleDeleteTemplate(t.id)}
                              className="p-1 hover:bg-red-50 rounded"
                            >
                              <Trash2 className="w-3.5 h-3.5 text-red-500" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Detail Slide-Out Panel ──────────────────────────────────────────── */}
      {detailOpen && detailAlert && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/30" onClick={() => setDetailOpen(false)} />
          <div className="relative w-full max-w-lg bg-white shadow-xl overflow-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between z-10">
              <h2 className="text-lg font-semibold text-gray-900">Alert Details</h2>
              <button onClick={() => setDetailOpen(false)} className="p-1 hover:bg-gray-100 rounded">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <div className="px-6 py-4 space-y-4">
              <div>
                <div className="text-xs text-gray-500 uppercase mb-1">Subject</div>
                <div className="text-sm font-medium text-gray-900">{detailAlert.subject}</div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-xs text-gray-500 uppercase mb-1">Status</div>
                  <span className={`inline-flex px-2 py-0.5 text-xs font-medium rounded-full uppercase ${STATUS_COLORS[detailAlert.status]}`}>
                    {detailAlert.status}
                  </span>
                </div>
                <div>
                  <div className="text-xs text-gray-500 uppercase mb-1">Type</div>
                  <div className="text-sm text-gray-700">{detailAlert.alert_type.replace(/_/g, ' ')}</div>
                </div>
                <div>
                  <div className="text-xs text-gray-500 uppercase mb-1">Sent</div>
                  <div className="text-sm text-gray-700">{formatDateTime(detailAlert.sent_at)}</div>
                </div>
                <div>
                  <div className="text-xs text-gray-500 uppercase mb-1">Open Rate</div>
                  <div className="text-sm text-gray-700">{detailAlert.open_rate}%</div>
                </div>
                <div>
                  <div className="text-xs text-gray-500 uppercase mb-1">Recipients</div>
                  <div className="text-sm text-gray-700">{detailAlert.recipient_count}</div>
                </div>
                <div>
                  <div className="text-xs text-gray-500 uppercase mb-1">From</div>
                  <div className="text-sm text-gray-700">{detailAlert.from_address}</div>
                </div>
              </div>
              <div>
                <div className="text-xs text-gray-500 uppercase mb-1">Body</div>
                <div className="text-sm text-gray-700 bg-gray-50 rounded p-3 max-h-40 overflow-auto" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(detailAlert.body || '') }} />
              </div>

              {/* Recipients list */}
              {detailAlert.recipients && detailAlert.recipients.length > 0 && (
                <div>
                  <div className="text-xs text-gray-500 uppercase mb-2">Recipients ({detailAlert.recipients.length})</div>
                  <div className="border border-gray-200 rounded-lg overflow-hidden">
                    <table className="w-full text-xs">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="text-left px-3 py-2 font-medium text-gray-600">Client</th>
                          <th className="text-left px-3 py-2 font-medium text-gray-600">Email</th>
                          <th className="text-left px-3 py-2 font-medium text-gray-600">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {detailAlert.recipients.map(r => (
                          <tr key={r.id}>
                            <td className="px-3 py-2 text-gray-900">{r.client_name || '-'}</td>
                            <td className="px-3 py-2 text-gray-600">{r.email_address || '-'}</td>
                            <td className="px-3 py-2">
                              <span className={`inline-flex px-1.5 py-0.5 text-[10px] font-medium rounded-full uppercase ${
                                r.delivery_status === 'delivered' ? 'bg-green-100 text-green-700' :
                                r.delivery_status === 'opened' ? 'bg-blue-100 text-blue-700' :
                                r.delivery_status === 'failed' || r.delivery_status === 'bounced' ? 'bg-red-100 text-red-700' :
                                'bg-gray-100 text-gray-600'
                              }`}>
                                {r.delivery_status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
