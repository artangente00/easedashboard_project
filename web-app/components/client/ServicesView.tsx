'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { 
  Settings, 
  ArrowRight, 
  Shield, 
  FileCheck, 
  Network, 
  Lock, 
  Users, 
  FileText, 
  Building2, 
  GraduationCap, 
  FileBarChart, 
  FileSearch, 
  ClipboardCheck, 
  Search, 
  BarChart3, 
  ShieldCheck, 
  Cpu, 
  FileSpreadsheet, 
  UserCheck,
  Package,
  AlertCircle,
  RotateCcw
} from 'lucide-react'
import { allServicesList, getSelectedServices, type Service } from './servicesData'
import { apiClient } from '@/lib/api-client'
import { useAuth } from '@/context/AuthContext'

interface ServicesViewProps {
  clientId: string
}

// Service category configuration
interface ServiceCategory {
  id: string
  title: string
  subtitle: string
  serviceIds: string[]
}

const SERVICE_CATEGORIES: ServiceCategory[] = [
  {
    id: 'services',
    title: 'Services',
    subtitle: 'Core compliance and regulatory services.',
    serviceIds: [
      'audit-hound',
      'compliance-huddle',
      'compliance-committee',
      'policies-procedures',
      'examinations',
      'company-licensing',
      'mlo-licensing',
      'mlo-training',
      'lms-training',
      'mortgage-call-report',
      'state-filings',
      'registered-agent',
      'marketing-reviews',
      'additional-services',
      'loan-audits',
      'pipeline-management',
    ],
  },
  {
    id: 'trackers',
    title: 'Trackers',
    subtitle: 'Tracking and monitoring tools.',
    serviceIds: [
      'suspicious-activity-tracker',
      'consumer-complaint-tracker',
      'vendor-management-tool',
    ],
  },
  {
    id: 'modules',
    title: 'Modules & Assessments',
    subtitle: 'Audits, assessments, and operational modules.',
    serviceIds: [
      'bsa-risk',
      'bond-audit',
      'it-security-risk',
      'glba-it-security',
      'bsa-aml-ofac-audit',
      'training-audit',
      'mlo-compensation-audit',
      'i9-audit',
      'compliance-blueprint',
      'branch-team-mapping',
      'consumer-complaint-program-review',
    ],
  },
]

// Icon mapping for services
const getServiceIcon = (serviceId: string) => {
  const iconMap: Record<string, typeof Shield> = {
    'audit-hound': ShieldCheck,
    'bsa-risk': Shield,
    'bond-audit': FileCheck,
    'branch-team-mapping': Network,
    'it-security-risk': Lock,
    'compliance-huddle': Users,
    'policies-procedures': FileText,
    'company-licensing': Building2,
    'mlo-licensing': UserCheck,
    'mlo-training': GraduationCap,
    'mortgage-call-report': FileBarChart,
    'state-filings': FileSearch,
    'loan-audits': ClipboardCheck,
    'examinations': Search,
    'compliance-committee': Users,
    'i9-audit': FileCheck,
    'marketing-reviews': FileText,
    'pipeline-management': BarChart3,
    'bsa-aml-ofac-audit': ShieldCheck,
    'glba-it-security': Cpu,
    'compliance-blueprint': FileSpreadsheet,
    'registered-agent': Building2,
    'additional-services': Package,
    'suspicious-activity-tracker': ShieldCheck,
    'consumer-complaint-tracker': FileText,
    'consumer-complaint-program-review': FileText,
    'vendor-management-tool': Package,
    'training-audit': GraduationCap,
    'mlo-compensation-audit': UserCheck,
    'lms-training': GraduationCap,
  }
  return iconMap[serviceId] || Package
}

export default function ServicesView({ clientId }: ServicesViewProps) {
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [lastUpdateTime, setLastUpdateTime] = useState<number>(Date.now())
  // Company config state
  const [clientTier, setClientTier] = useState<string>('')
  const [clientNotes, setClientNotes] = useState<string>('')
  const [configSaving, setConfigSaving] = useState(false)
  const [configMsg, setConfigMsg] = useState<string | null>(null)
  const [configOpen, setConfigOpen] = useState(false)
  const [togglingId, setTogglingId] = useState<string | null>(null)
  const router = useRouter()
  const { user } = useAuth()

  // Hide specific modules for client users only (EASE/internal can still see them)
  // Use the same logic as Layout.tsx: treat any non-EASE user with a clientId as a client user
  const hiddenForClientServiceIds = useMemo(() => {
    const isClientLinkedUser = Boolean(user?.clientId && user?.isEaseTeam !== true)
    const isClientUser = isClientLinkedUser || user?.role === 'client_admin' || user?.role === 'client_viewer'
    if (!isClientUser) return new Set<string>()
    return new Set<string>([
      'glba-it-security',
      'bsa-aml-ofac-audit',
      'compliance-blueprint',
      'branch-team-mapping',
    ])
  }, [user?.role, user?.clientId, user?.isEaseTeam])

  // Load selected services from API
  const loadServices = useCallback(async () => {
    try {
      setIsLoading(true)
      setLoadError(null)
      const services = await getSelectedServices(clientId)
      console.log('[ServicesView] Loaded services:', services)
      setSelectedServiceIds(services)
      setLastUpdateTime(Date.now())
    } catch (error) {
      console.error('[ServicesView] Error loading services:', error)
      setLoadError('Unable to load services')
    } finally {
      setIsLoading(false)
    }
  }, [clientId])

  // Fetch client tier/notes for config panel
  useEffect(() => {
    apiClient(`/clients/${clientId}`).then((c: any) => {
      setClientTier(c?.compliance_tier || c?.tier || '')
      setClientNotes(c?.compliance_notes || c?.notes || '')
    }).catch(() => {})
  }, [clientId])

  // Toggle a compliance module on/off
  const handleToggle = async (serviceId: string, currentlyActive: boolean) => {
    setTogglingId(serviceId)
    const newIds = currentlyActive
      ? selectedServiceIds.filter(id => id !== serviceId)
      : [...selectedServiceIds, serviceId]
    setSelectedServiceIds(newIds) // optimistic
    try {
      await fetch(`/api/clients/${clientId}/services`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ serviceIds: newIds }),
      })
    } catch {
      setSelectedServiceIds(selectedServiceIds) // revert
    } finally {
      setTogglingId(null)
    }
  }

  // Save client config
  const saveConfig = async () => {
    setConfigSaving(true)
    setConfigMsg(null)
    try {
      await fetch(`/api/clients/${clientId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ compliance_tier: clientTier, compliance_notes: clientNotes }),
      })
      setConfigMsg('Saved')
      setTimeout(() => setConfigMsg(null), 2000)
    } catch {
      setConfigMsg('Error saving')
    } finally {
      setConfigSaving(false)
    }
  }

  useEffect(() => {
    loadServices()
    
    let debounceTimer: NodeJS.Timeout | null = null
    let fallbackPollTimer: NodeJS.Timeout | null = null
    
    // Listen for custom event from Overview tab
    const handleServicesUpdate = (event: Event) => {
      const customEvent = event as CustomEvent
      
      // Validate event
      if (!customEvent.detail || customEvent.detail?.clientId !== clientId) {
        return
      }
      
      console.log('[ServicesView] Services updated via event:', customEvent.detail.serviceIds)
      
      // Update immediately
      setSelectedServiceIds(customEvent.detail.serviceIds)
      setLastUpdateTime(customEvent.detail.timestamp || Date.now())
      
      // Debounce API reload to prevent multiple rapid calls
      if (debounceTimer) {
        clearTimeout(debounceTimer)
      }
      debounceTimer = setTimeout(() => {
        loadServices()
      }, 300)
      
      // Cancel fallback polling since we got the event
      if (fallbackPollTimer) {
        clearTimeout(fallbackPollTimer)
        fallbackPollTimer = null
      }
      
      // Set up fallback poll in case event was missed (2 seconds)
      fallbackPollTimer = setTimeout(() => {
        console.log('[ServicesView] Fallback polling - verifying services after event')
        loadServices()
      }, 2000)
    }
    
    window.addEventListener('servicesUpdated', handleServicesUpdate)
    
    return () => {
      window.removeEventListener('servicesUpdated', handleServicesUpdate)
      if (debounceTimer) clearTimeout(debounceTimer)
      if (fallbackPollTimer) clearTimeout(fallbackPollTimer)
    }
  }, [clientId, loadServices])
  
  // Tab visibility listener - refresh when tab becomes visible
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        // Only refresh if last update was more than 10 seconds ago
        const timeSinceLastUpdate = Date.now() - lastUpdateTime
        if (timeSinceLastUpdate > 10000) {
          console.log('[ServicesView] Tab became visible, refreshing services')
          loadServices()
        }
      }
    }
    
    document.addEventListener('visibilitychange', handleVisibilityChange)
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [clientId, loadServices, lastUpdateTime])
  
  // Periodic sync safety net - poll every 30 seconds if stale
  useEffect(() => {
    const intervalId = setInterval(() => {
      // Only poll if tab is visible and last update was > 10 seconds ago
      if (document.visibilityState === 'visible') {
        const timeSinceLastUpdate = Date.now() - lastUpdateTime
        if (timeSinceLastUpdate > 10000) {
          console.log('[ServicesView] Periodic sync - refreshing stale services')
          loadServices()
        }
      }
    }, 30000) // Every 30 seconds
    
    return () => {
      clearInterval(intervalId)
    }
  }, [clientId, loadServices, lastUpdateTime])

  const handleServiceClick = (serviceId: string) => {
    // All services are now clickable and navigate to their detail page
    router.push(`/clients/${clientId}/services/${serviceId}`)
  }

  const selectedServices = allServicesList.filter(service =>
    selectedServiceIds.includes(service.id) && !hiddenForClientServiceIds.has(service.id)
  )

  // Group services by category and filter to only show categories with active services
  const activeCategories = useMemo(() => {
    return SERVICE_CATEGORIES.map(category => {
      const categoryServices = selectedServices.filter(service =>
        category.serviceIds.includes(service.id)
      )
      // Sort services to maintain order defined in category.serviceIds, with audit-hound always first in Services
      const sortedServices = categoryServices.sort((a, b) => {
        const indexA = category.serviceIds.indexOf(a.id)
        const indexB = category.serviceIds.indexOf(b.id)
        // If either service is not in the list, put it at the end
        if (indexA === -1) return 1
        if (indexB === -1) return -1
        return indexA - indexB
      })
      return {
        ...category,
        services: sortedServices,
      }
    }).filter(category => category.services.length > 0)
  }, [selectedServices])

  // Debug logging
  useEffect(() => {
    console.log('[ServicesView] Selected service IDs:', selectedServiceIds)
    console.log('[ServicesView] Filtered services:', selectedServices.map(s => s.name))
    console.log('[ServicesView] Active categories:', activeCategories.map(c => ({ 
      title: c.title, 
      count: c.services.length,
      services: c.services.map(s => s.name)
    })))
    
    // Check for uncategorized services
    const categorizedServiceIds = new Set(
      activeCategories.flatMap(c => c.services.map(s => s.id))
    )
    const uncategorizedServices = selectedServices.filter(s => !categorizedServiceIds.has(s.id))
    if (uncategorizedServices.length > 0) {
      console.warn('[ServicesView] Uncategorized services found:', uncategorizedServices.map(s => ({ id: s.id, name: s.name })))
    }
  }, [selectedServiceIds, selectedServices, activeCategories])

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* ── Company Config Panel ── */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
        <button
          onClick={() => setConfigOpen(o => !o)}
          className="w-full flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition-colors"
        >
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full" style={{backgroundColor:'#1B3A5C'}} />
            <span className="font-semibold text-[#1B3A5C]">Client Configuration</span>
            {clientTier && (
              <span className="ml-2 px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                {clientTier}
              </span>
            )}
          </div>
          <span className="text-gray-400 text-sm">{configOpen ? '▲' : '▼'}</span>
        </button>
        {configOpen && (
          <div className="px-6 pb-6 pt-2 border-t border-gray-100 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                Compliance Partnership Tier
              </label>
              <select
                value={clientTier}
                onChange={e => setClientTier(e.target.value)}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#2E75B6]"
              >
                <option value="">— Select tier —</option>
              <option value="Launch">Launch</option>
              <option value="Grow">Grow</option>
              <option value="Scale">Scale</option>
              <option value="Thrive">Thrive</option>
              <option value="Enterprise">Enterprise</option>
              <option value="Enterprise Plus">Enterprise Plus</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                Compliance Notes
              </label>
              <textarea
                value={clientNotes}
                onChange={e => setClientNotes(e.target.value)}
                rows={2}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#2E75B6] resize-none"
                placeholder="Internal notes about this client's compliance program..."
              />
            </div>
            <div className="md:col-span-2 flex items-center gap-3">
              <button
                onClick={saveConfig}
                disabled={configSaving}
                className="px-4 py-2 bg-[#1B3A5C] text-white text-sm font-medium rounded-lg hover:bg-[#2E75B6] disabled:opacity-50 transition-colors"
              >
                {configSaving ? 'Saving…' : 'Save Configuration'}
              </button>
              {configMsg && (
                <span className={`text-sm font-medium ${configMsg === 'Saved' ? 'text-green-600' : 'text-red-500'}`}>
                  {configMsg}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── Active module summary ── */}
      {!isLoading && !loadError && (
        <div className="flex items-center gap-4 text-sm">
          <span className="font-semibold text-[#1B3A5C]">Compliance Program</span>
          <span className="px-2.5 py-1 rounded-full bg-green-100 text-green-800 font-medium text-xs">
            {selectedServiceIds.length} Active Module{selectedServiceIds.length !== 1 ? 's' : ''}
          </span>
          <span className="px-2.5 py-1 rounded-full bg-gray-100 text-gray-600 font-medium text-xs">
            {allServicesList.length - selectedServiceIds.length} Available
          </span>
        </div>
      )}

      {/* ── Original content ── */}
      {isLoading ? (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-12 text-center">
          <Settings className="w-16 h-16 text-gray-400 mx-auto mb-4 animate-pulse" />
          <p className="text-gray-600 dark:text-gray-400">Loading services...</p>
        </div>
      ) : loadError ? (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-12 text-center">
          <AlertCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <p className="text-gray-900 dark:text-white font-medium mb-2">{loadError}</p>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Please try again or contact support if the problem persists.</p>
          <button
            onClick={loadServices}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#035F9E] text-white rounded-lg hover:bg-[#024a7a] transition-colors text-sm font-medium"
          >
            <RotateCcw className="w-4 h-4" />
            Retry
          </button>
        </div>
      ) : selectedServices.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-12 text-center">
          <Settings className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600 dark:text-gray-400 mb-2">
            No services selected yet.
          </p>
          <p className="text-sm text-gray-500 dark:text-gray-500">
            Go to the Overview tab to select services.
          </p>
        </div>
      ) : (
        <div>
          <div className="space-y-10">
            {activeCategories.map((category) => (
              <div key={category.id} className="space-y-5">
                {/* Section Header */}
                <div className="space-y-3 pb-4 border-b border-gray-200/60 dark:border-gray-700/60">
                  <div>
                    <h3 className="text-2xl font-bold text-gray-900 dark:text-white tracking-tight">
                      {category.title}
                    </h3>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed max-w-3xl">
                    {category.subtitle}
                  </p>
                </div>
                
                {/* Service Tiles Grid */}
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                  {category.services.map((service) => {
                    const Icon = getServiceIcon(service.id)
                    const isAuditHound = service.id === 'audit-hound'
                    // Local logo file for Audit Hound
                    const auditHoundLogoUrl = '/audit-hound-logo.png'
                    
                    return (
                      <div
                        key={service.id}
                        className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200/80 dark:border-gray-700/80 hover:border-[#A3CF58] dark:hover:border-[#A3CF58] hover:shadow-lg hover:shadow-[#A3CF58]/10 dark:hover:shadow-[#A3CF58]/20 transition-all duration-300 cursor-pointer group flex flex-col h-full hover:-translate-y-0.5"
                        onClick={() => handleServiceClick(service.id)}
                      >
                        <div className="p-3.5 flex flex-col h-full items-center justify-between">
                          <div className="flex flex-col items-center text-center gap-2 flex-1 justify-center w-full">
                            {isAuditHound ? (
                              <div className="flex-shrink-0 w-full min-h-[48px] flex items-center justify-center relative py-1.5">
                                <img 
                                  src={auditHoundLogoUrl} 
                                  alt={service.name}
                                  className="max-w-full max-h-[48px] w-auto h-auto object-contain"
                                  onError={(e) => {
                                    // Fallback to icon if image fails to load
                                    const target = e.target as HTMLImageElement
                                    target.style.display = 'none'
                                    const container = target.parentElement
                                    if (container) {
                                      const fallback = container.querySelector('.audit-hound-fallback') as HTMLElement
                                      if (fallback) fallback.style.display = 'flex'
                                    }
                                  }}
                                />
                                <div className="audit-hound-fallback hidden w-10 h-10 rounded-lg bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-900/30 items-center justify-center group-hover:from-blue-100 group-hover:to-blue-200 dark:group-hover:from-blue-900/30 dark:group-hover:to-blue-900/40 transition-all shadow-sm">
                                  <Icon className="w-5 h-5 text-[#3b82f6] dark:text-blue-400" />
                                </div>
                              </div>
                            ) : (
                              <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-900/30 flex items-center justify-center group-hover:from-blue-100 group-hover:to-blue-200 dark:group-hover:from-blue-900/30 dark:group-hover:to-blue-900/40 transition-all shadow-sm group-hover:scale-105">
                                <Icon className="w-5 h-5 text-[#3b82f6] dark:text-blue-400" />
                              </div>
                            )}
                            {!isAuditHound && (
                              <h4 className="text-xs font-semibold text-gray-900 dark:text-white group-hover:text-[#3b82f6] dark:group-hover:text-blue-400 transition-colors line-clamp-2 leading-snug px-1">
                                {service.name}
                              </h4>
                            )}
                          </div>
                          <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-100 dark:border-gray-700/50 w-full">
                            <button
                              onClick={(e) => { e.stopPropagation(); handleToggle(service.id, selectedServiceIds.includes(service.id)); }}
                              disabled={togglingId === service.id}
                              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none ${
                                selectedServiceIds.includes(service.id) ? 'bg-[#28A745]' : 'bg-gray-300'
                              } ${togglingId === service.id ? 'opacity-50' : ''}`}
                              title={selectedServiceIds.includes(service.id) ? 'Deactivate' : 'Activate'}
                            >
                              <span className={`inline-block h-3 w-3 transform rounded-full bg-white shadow transition-transform ${
                                selectedServiceIds.includes(service.id) ? 'translate-x-5' : 'translate-x-1'
                              }`} />
                            </button>
                            <button
                              onClick={() => handleServiceClick(service.id)}
                              className="flex items-center text-[#2E75B6] text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              Open <ArrowRight className="w-3 h-3 ml-1 group-hover:translate-x-0.5 transition-transform" />
                            </button>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
