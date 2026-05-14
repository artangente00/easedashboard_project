'use client'

import { useState, useEffect, useMemo } from 'react'
import { FilingType, FILING_TYPE_LABELS, DomesticOrForeign, ExpediteLevel, DeliveryMethod } from '@/lib/types/elite-registered-agent'
import { Save, Search } from 'lucide-react'

// Create services list from FilingType enum
const SERVICES = Object.values(FilingType).map(filingType => ({
  id: filingType,
  name: FILING_TYPE_LABELS[filingType],
  description: `Filing service: ${FILING_TYPE_LABELS[filingType]}`,
}))

// US States list (just codes for the new interface)
const STATES = ['AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'DC', 'FL', 'GA', 'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD', 'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ', 'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC', 'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY']

// Entity types
const ENTITY_TYPES = ['LLC', 'Corporation', 'Domestic Corporation', 'Foreign Corporation', 'LP', 'LLP', 'Nonprofit', 'Other']

// Domestic or Foreign options
const DOM_FOR = [DomesticOrForeign.DOMESTIC, DomesticOrForeign.FOREIGN]

// Expedite Level options (only Standard)
const EXPEDITE_LEVELS = [
  { value: ExpediteLevel.STANDARD, label: 'Standard' },
]

// Delivery Method options (Online and Mail only)
const DELIVERY_METHODS = [
  { value: DeliveryMethod.ONLINE, label: 'Online' },
  { value: DeliveryMethod.MAIL, label: 'Mail' },
]

const FILTER_OPTIONS = ['All Services', ...SERVICES.map(s => s.name)]

interface ServiceFee {
  serviceId: string
  stateCode: string
  entityType?: string | null
  domesticOrForeign?: string | null
  expediteLevel?: string | null
  deliveryMethod?: string | null
  fee: number | null
}

// Initialize fees structure
// Structure: { serviceId: { stateCode: { entityType: { domesticOrForeign: { expediteLevel: { deliveryMethod: fee } } } } } }
const initFees = () => {
  const fees: Record<string, Record<string, Record<string, Record<string, Record<string, Record<string, string>>>>>> = {}
  SERVICES.forEach(svc => {
    fees[svc.id] = {}
    STATES.forEach(st => {
      fees[svc.id]![st] = {}
      ENTITY_TYPES.forEach(et => {
        fees[svc.id]![st]![et] = {}
        DOM_FOR.forEach(df => {
          fees[svc.id]![st]![et]![df] = {}
          EXPEDITE_LEVELS.forEach(el => {
            fees[svc.id]![st]![et]![df]![el.value] = {}
            DELIVERY_METHODS.forEach(dm => {
              fees[svc.id]![st]![et]![df]![el.value]![dm.value] = ''
            })
          })
        })
      })
    })
  })
  return fees
}

const FeeInput = ({ value, onChange }: { value: string; onChange: (val: string) => void }) => (
  <input
    type="number"
    min="0"
    step="0.01"
    placeholder="0.00"
    value={value}
    onChange={e => onChange(e.target.value)}
    className="w-[72px] px-1.5 py-1 border border-gray-300 dark:border-gray-600 rounded-md text-xs text-right outline-none bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
  />
)

export default function ServiceManagementClient() {
  // State structure: { serviceId: { stateCode: { entityType: { domesticOrForeign: { expediteLevel: { deliveryMethod: fee } } } } } }
  const [serviceFees, setServiceFees] = useState<Record<string, Record<string, Record<string, Record<string, Record<string, Record<string, string>>>>>>>(initFees)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('All Services')
  const [expandedService, setExpandedService] = useState<string | null>(null)
  const [expandedState, setExpandedState] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<DomesticOrForeign>(DomesticOrForeign.DOMESTIC)
  const [activeExpedite, setActiveExpedite] = useState<ExpediteLevel>(ExpediteLevel.STANDARD)
  const [activeDelivery, setActiveDelivery] = useState<DeliveryMethod>(DeliveryMethod.ONLINE)
  const [savedMsg, setSavedMsg] = useState(false)

  useEffect(() => {
    loadServiceFees()
  }, [])

  const loadServiceFees = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/service-management/fees')
      if (response.ok) {
        const data = await response.json()
        const loadedFees = data.fees || {}
        
        // Transform loaded fees to our structure
        // Structure from API: { serviceId: { stateCode: { entityType: { domesticOrForeign: fee } } } }
        // Our structure: { serviceId: { stateCode: { entityType: { domesticOrForeign: { expediteLevel: { deliveryMethod: fee } } } } } }
        const newFees = initFees()
        Object.entries(loadedFees).forEach(([serviceId, stateFees]: [string, any]) => {
          Object.entries(stateFees).forEach(([stateCode, entityTypeFees]: [string, any]) => {
            Object.entries(entityTypeFees).forEach(([entityType, domesticOrForeignFees]: [string, any]) => {
              Object.entries(domesticOrForeignFees).forEach(([domesticOrForeign, expediteFees]: [string, any]) => {
                const et = entityType === 'ALL' ? 'LLC' : entityType
                const df = domesticOrForeign === 'ALL' ? DomesticOrForeign.DOMESTIC : domesticOrForeign
                // Handle both old structure (direct fee) and new structure (expedite level -> delivery method -> fee)
                if (typeof expediteFees === 'number' || typeof expediteFees === 'string') {
                  // Old structure - apply to all expedite/delivery combinations
                  EXPEDITE_LEVELS.forEach(el => {
                    DELIVERY_METHODS.forEach(dm => {
                      if (newFees[serviceId]?.[stateCode]?.[et]?.[df]?.[el.value]?.[dm.value] !== undefined) {
                        newFees[serviceId]![stateCode]![et]![df]![el.value]![dm.value] = expediteFees ? String(expediteFees) : ''
                      }
                    })
                  })
                } else if (typeof expediteFees === 'object') {
                  // New structure - nested expedite level -> delivery method
                  Object.entries(expediteFees).forEach(([expediteLevel, deliveryFees]: [string, any]) => {
                    if (typeof deliveryFees === 'object') {
                      Object.entries(deliveryFees).forEach(([deliveryMethod, fee]: [string, any]) => {
                        if (newFees[serviceId]?.[stateCode]?.[et]?.[df]?.[expediteLevel]?.[deliveryMethod] !== undefined) {
                          newFees[serviceId]![stateCode]![et]![df]![expediteLevel]![deliveryMethod] = fee ? String(fee) : ''
                        }
                      })
                    }
                  })
                }
              })
            })
          })
        })
        setServiceFees(newFees)
      }
    } catch (error) {
      console.error('Error loading service fees:', error)
    } finally {
      setLoading(false)
    }
  }

  const filteredServices = useMemo(() => SERVICES.filter(s => {
    const matchSearch = s.name.toLowerCase().includes(search.toLowerCase())
    const matchFilter = filter === 'All Services' || s.name === filter
    return matchSearch && matchFilter
  }), [search, filter])

  const setFee = (svcId: string, state: string, entity: string, domFor: DomesticOrForeign, expediteLevel: ExpediteLevel, deliveryMethod: DeliveryMethod, val: string) => {
    setServiceFees(prev => {
      const svc = prev[svcId] ?? {}
      const st = svc[state] ?? {}
      const et = st[entity] ?? {}
      const df = et[domFor] ?? {}
      const el = df[expediteLevel] ?? {}
      return {
        ...prev,
        [svcId]: {
          ...svc,
          [state]: {
            ...st,
            [entity]: {
              ...et,
              [domFor]: {
                ...df,
                [expediteLevel]: {
                  ...el,
                  [deliveryMethod]: val
                }
              }
            }
          }
        }
      }
    })
  }

  const getStateSummary = (svcId: string, state: string) => {
    let filled = 0
    const total = ENTITY_TYPES.length * DOM_FOR.length * EXPEDITE_LEVELS.length * DELIVERY_METHODS.length
    ENTITY_TYPES.forEach(et => {
      DOM_FOR.forEach(df => {
        EXPEDITE_LEVELS.forEach(el => {
          DELIVERY_METHODS.forEach(dm => {
            const feeVal = serviceFees[svcId]?.[state]?.[et]?.[df]?.[el.value]?.[dm.value]
            if (feeVal && feeVal !== '') {
              filled++
            }
          })
        })
      })
    })
    return { filled, total }
  }

  const handleSave = async () => {
    try {
      setSaving(true)
      const feesToSave: ServiceFee[] = []
      
      Object.entries(serviceFees).forEach(([serviceId, stateFees]) => {
        Object.entries(stateFees).forEach(([stateCode, entityTypeFees]) => {
          Object.entries(entityTypeFees).forEach(([entityType, domesticOrForeignFees]) => {
            Object.entries(domesticOrForeignFees).forEach(([domesticOrForeign, expediteFees]) => {
              Object.entries(expediteFees).forEach(([expediteLevel, deliveryFees]) => {
                Object.entries(deliveryFees).forEach(([deliveryMethod, fee]) => {
                  if (fee && fee !== '') {
                    const numValue = parseFloat(fee)
                    if (!isNaN(numValue) && numValue >= 0) {
                      feesToSave.push({ 
                        serviceId, 
                        stateCode, 
                        entityType: entityType || null,
                        domesticOrForeign: domesticOrForeign || null,
                        expediteLevel: expediteLevel || null,
                        deliveryMethod: deliveryMethod || null,
                        fee: numValue
                      })
                    }
                  }
                })
              })
            })
          })
        })
      })

      const response = await fetch('/api/service-management/fees', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fees: feesToSave })
      })

      if (response.ok) {
        setSavedMsg(true)
        setTimeout(() => setSavedMsg(false), 2500)
        const { toastSuccess } = await import('@/components/ui/Toast')
        toastSuccess('Service fees saved successfully')
      } else {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to save service fees')
      }
    } catch (error: any) {
      console.error('Error saving service fees:', error)
      const { toastError } = await import('@/components/ui/Toast')
      toastError(error.message || 'Failed to save service fees')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-gray-500 dark:text-gray-400">Loading service fees...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6" style={{ fontFamily: "'Inter', sans-serif" }}>
        {/* Header */}
        <div className="flex justify-between items-center mb-5">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white" style={{ fontSize: '22px', fontWeight: 700, color: '#1e3a5f', margin: 0 }}>
              Service Fee Management
            </h1>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1" style={{ fontSize: '13px', color: '#6b7280', margin: '4px 0 0' }}>
              Configure fees per service, state, entity type, and domestic/foreign status
            </p>
          </div>
          <button
            onClick={handleSave}
            disabled={saving}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-semibold text-sm cursor-pointer transition-colors ${
              savedMsg 
                ? 'bg-green-600 text-white' 
                : 'bg-[#1e3a5f] text-white hover:bg-[#1e3a5f]/90'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            <Save className="w-4 h-4" />
            {savedMsg ? '✓ Saved!' : saving ? 'Saving...' : 'Save All Changes'}
          </button>
        </div>

        {/* Search + Filter */}
        <div className="flex gap-3 mb-5">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search services..."
              className="w-full pl-10 pr-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm outline-none bg-white dark:bg-gray-700 text-gray-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <select
            value={filter}
            onChange={e => setFilter(e.target.value)}
            className="px-4 py-2.5 border border-gray-300 dark:border-gray-600 rounded-lg text-sm bg-white dark:bg-gray-700 text-gray-900 dark:text-white outline-none min-w-[200px] cursor-pointer focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            {FILTER_OPTIONS.map(o => <option key={o}>{o}</option>)}
          </select>
        </div>

        {/* Legend */}
        <div className="flex gap-4 mb-4 flex-wrap">
          {[
            ['bg-blue-100 dark:bg-blue-900/30', 'border-blue-600 dark:border-blue-400', 'Fully configured'],
            ['bg-yellow-100 dark:bg-yellow-900/30', 'border-yellow-600 dark:border-yellow-400', 'Partially configured'],
            ['bg-gray-100 dark:bg-gray-800', 'border-gray-300 dark:border-gray-600', 'Not configured']
          ].map(([bg, border, label]) => (
            <div key={label} className="flex items-center gap-1.5 text-xs text-gray-700 dark:text-gray-300">
              <div className={`w-3 h-3 rounded border ${bg} ${border}`}></div>
              {label}
            </div>
          ))}
        </div>

        {/* Services */}
        <div className="flex flex-col gap-3">
          {filteredServices.map(svc => {
            const isExpSvc = expandedService === svc.id
            // count configured states
            const configuredStates = STATES.filter(st => {
              const { filled } = getStateSummary(svc.id, st)
              return filled > 0
            }).length

            return (
              <div key={svc.id} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-hidden border border-gray-200 dark:border-gray-700">
                {/* Service Header */}
                <div
                  onClick={() => { setExpandedService(isExpSvc ? null : svc.id); setExpandedState(null) }}
                  className={`flex justify-between items-center p-4 cursor-pointer transition-colors ${
                    isExpSvc ? 'bg-blue-50 dark:bg-blue-900/20 border-b border-gray-200 dark:border-gray-700' : 'bg-white dark:bg-gray-800'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-lg transition-colors ${
                      isExpSvc ? 'bg-[#1e3a5f] text-white' : 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400'
                    }`}>
                      {isExpSvc ? '📂' : '📁'}
                    </div>
                    <div>
                      <div className="font-semibold text-sm text-gray-900 dark:text-white">{svc.name}</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">{svc.description}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="text-xs text-gray-500 dark:text-gray-400">States configured</div>
                      <div className={`text-sm font-bold ${
                        configuredStates > 0 ? 'text-[#1e3a5f] dark:text-blue-400' : 'text-gray-400 dark:text-gray-500'
                      }`}>
                        {configuredStates} / {STATES.length}
                      </div>
                    </div>
                    {/* mini progress bar */}
                    <div className="w-20 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-blue-600 dark:bg-blue-500 rounded-full transition-all"
                        style={{ width: `${(configuredStates/STATES.length)*100}%` }}
                      ></div>
                    </div>
                    <div className={`text-lg text-gray-400 dark:text-gray-500 transition-transform ${isExpSvc ? 'rotate-180' : ''}`}>
                      ▾
                    </div>
                  </div>
                </div>

                {/* States Grid */}
                {isExpSvc && (
                  <div className="p-4">
                    <div className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-3">
                      Select a state to configure fees:
                    </div>
                    <div className={`flex flex-wrap gap-2 ${expandedState ? 'mb-5' : ''}`}>
                      {STATES.map(st => {
                        const { filled, total } = getStateSummary(svc.id, st)
                        const isExpSt = expandedState === st
                        const bg = filled === 0 
                          ? 'bg-gray-100 dark:bg-gray-800' 
                          : filled === total 
                            ? 'bg-blue-100 dark:bg-blue-900/30' 
                            : 'bg-yellow-100 dark:bg-yellow-900/30'
                        const border = filled === 0 
                          ? 'border-gray-300 dark:border-gray-600' 
                          : filled === total 
                            ? 'border-blue-600 dark:border-blue-400' 
                            : 'border-yellow-600 dark:border-yellow-400'
                        const color = filled === 0 
                          ? 'text-gray-500 dark:text-gray-400' 
                          : filled === total 
                            ? 'text-blue-700 dark:text-blue-400' 
                            : 'text-yellow-700 dark:text-yellow-400'
                        return (
                          <button
                            key={st}
                            onClick={() => {
                              setExpandedState(isExpSt ? null : st)
                              // Reset to defaults when opening a new state
                              if (!isExpSt) {
                                setActiveExpedite(ExpediteLevel.STANDARD)
                                setActiveDelivery(DeliveryMethod.ONLINE)
                              }
                            }}
                            className={`${bg} ${border} ${isExpSt ? 'bg-[#1e3a5f] text-white border-[#1e3a5f]' : color} border-2 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer transition-all relative`}
                          >
                            {st}
                            {filled > 0 && !isExpSt && (
                              <span className={`absolute -top-1 -right-1 ${
                                filled === total ? 'bg-blue-600' : 'bg-yellow-600'
                              } text-white rounded-full text-[9px] px-1 font-bold`}>
                                {filled}
                              </span>
                            )}
                          </button>
                        )
                      })}
                    </div>

                    {/* State Fee Editor */}
                    {expandedState && (
                      <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg border border-gray-200 dark:border-gray-700 p-5 mt-2">
                        <div className="flex justify-between items-center mb-4 flex-wrap gap-3">
                          <div>
                            <span className="font-bold text-base text-[#1e3a5f] dark:text-blue-400">{expandedState}</span>
                            <span className="text-xs text-gray-500 dark:text-gray-400 ml-2">— {svc.name}</span>
                          </div>
                          {/* DOM/FOR Tab */}
                          <div className="flex bg-gray-200 dark:bg-gray-700 rounded-lg p-0.5">
                            {DOM_FOR.map(df => (
                              <button
                                key={df}
                                onClick={() => {
                                  setActiveTab(df)
                                  // Reset expedite and delivery to defaults when switching domestic/foreign
                                  setActiveExpedite(ExpediteLevel.STANDARD)
                                  setActiveDelivery(DeliveryMethod.ONLINE)
                                }}
                                className={`px-4 py-1.5 rounded-md text-xs font-semibold border-none cursor-pointer transition-all ${
                                  activeTab === df 
                                    ? 'bg-[#1e3a5f] text-white' 
                                    : 'bg-transparent text-gray-600 dark:text-gray-400'
                                }`}
                              >
                                {df === DomesticOrForeign.DOMESTIC ? '🏠 Domestic' : '✈️ Foreign'}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Expedite Level Tabs */}
                        {EXPEDITE_LEVELS.length > 1 && (
                          <div className="mb-3">
                            <div className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">Expedite Level:</div>
                            <div className="flex bg-gray-200 dark:bg-gray-700 rounded-lg p-0.5 gap-1">
                              {EXPEDITE_LEVELS.map(el => (
                                <button
                                  key={el.value}
                                  onClick={() => setActiveExpedite(el.value)}
                                  className={`px-4 py-1.5 rounded-md text-xs font-semibold border-none cursor-pointer transition-all ${
                                    activeExpedite === el.value 
                                      ? 'bg-blue-600 text-white' 
                                      : 'bg-transparent text-gray-600 dark:text-gray-400'
                                  }`}
                                >
                                  {el.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Delivery Method Tabs */}
                        <div className="mb-3">
                          <div className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">Delivery Method:</div>
                          <div className="flex bg-gray-200 dark:bg-gray-700 rounded-lg p-0.5 gap-1">
                            {DELIVERY_METHODS.map(dm => (
                              <button
                                key={dm.value}
                                onClick={() => setActiveDelivery(dm.value)}
                                className={`px-4 py-1.5 rounded-md text-xs font-semibold border-none cursor-pointer transition-all ${
                                  activeDelivery === dm.value 
                                    ? 'bg-blue-600 text-white' 
                                    : 'bg-transparent text-gray-600 dark:text-gray-400'
                                }`}
                              >
                                {dm.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Entity Type Fee Rows */}
                        <div className="flex flex-col gap-2.5">
                          {ENTITY_TYPES.map(et => (
                            <div 
                              key={et} 
                              className="flex items-center justify-between bg-white dark:bg-gray-800 rounded-lg p-3 border border-gray-200 dark:border-gray-700"
                            >
                              <div className="flex items-center gap-2.5">
                                <div className={`w-2 h-2 rounded-full ${
                                  (() => { const v = serviceFees[svc.id]?.[expandedState]?.[et]?.[activeTab]?.[activeExpedite]?.[activeDelivery]; return v && v !== ''; })()
                                    ? 'bg-blue-600'
                                    : 'bg-gray-300 dark:bg-gray-600'
                                }`}></div>
                                <span className="text-sm font-medium text-gray-700 dark:text-gray-300 min-w-[180px]">{et}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-xs text-gray-400 dark:text-gray-500">$</span>
                                <FeeInput
                                  value={serviceFees[svc.id]?.[expandedState]?.[et]?.[activeTab]?.[activeExpedite]?.[activeDelivery] || ''}
                                  onChange={val => setFee(svc.id, expandedState, et, activeTab, activeExpedite, activeDelivery, val)}
                                />
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Quick fill */}
                        <div className="mt-3.5 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-dashed border-blue-300 dark:border-blue-700">
                          <div className="text-xs text-blue-700 dark:text-blue-400 font-semibold mb-2">
                            ⚡ Quick Fill — Apply same fee to all entity types ({activeTab === DomesticOrForeign.DOMESTIC ? 'Domestic' : 'Foreign'}, {EXPEDITE_LEVELS.find(el => el.value === activeExpedite)?.label}, {DELIVERY_METHODS.find(dm => dm.value === activeDelivery)?.label})
                          </div>
                          <div className="flex gap-2 items-center">
                            <span className="text-xs text-gray-400 dark:text-gray-500">$</span>
                            <input
                              type="number" 
                              min="0" 
                              step="0.01" 
                              placeholder="0.00"
                              id={`quick-${svc.id}-${expandedState}-${activeTab}-${activeExpedite}-${activeDelivery}`}
                              className="w-[90px] px-2 py-1.5 border border-blue-300 dark:border-blue-700 rounded-md text-xs outline-none bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                            />
                            <button
                              onClick={() => {
                                const el = document.getElementById(`quick-${svc.id}-${expandedState}-${activeTab}-${activeExpedite}-${activeDelivery}`) as HTMLInputElement
                                const val = el?.value
                                if (val) {
                                  ENTITY_TYPES.forEach(et => setFee(svc.id, expandedState, et, activeTab, activeExpedite, activeDelivery, val))
                                }
                              }}
                              className="bg-blue-700 dark:bg-blue-600 text-white border-none rounded-md px-3.5 py-1.5 text-xs font-semibold cursor-pointer hover:bg-blue-800 dark:hover:bg-blue-700"
                            >
                              Apply to All
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>

        {filteredServices.length === 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm p-12 text-center">
            <p className="text-gray-500 dark:text-gray-400">No services found matching your search.</p>
          </div>
        )}
    </div>
  )
}
