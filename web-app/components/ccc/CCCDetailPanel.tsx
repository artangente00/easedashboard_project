'use client'

import { useState, useEffect } from 'react'
import {
  XCircle, MapPin, Phone, Mail, Shield,
  ChevronUp, ChevronDown, CheckCircle, AlertTriangle,
} from 'lucide-react'
import { api } from '@/lib/api-client'
import ObligationDetailDrawer from '@/components/obligations/ObligationDetailDrawer'
import { License, LicenseItem, Obligation, RequirementsSummary } from './types'
import { fmt, PRIORITY_COLORS, PRIORITY_FALLBACK, STATUS_COLORS, STATUS_FALLBACK } from './helpers'
import { StatusBadge, DateCell, Spinner } from './CCCStatusBadge'

export function DetailPanel({ lic, onClose, clientMode }: { lic: License; onClose: () => void; clientMode: boolean }) {
  const [companyItems, setCompanyItems] = useState<LicenseItem[]>([])
  const [individualItems, setIndividualItems] = useState<LicenseItem[]>([])
  const [itemsLoading, setItemsLoading] = useState(false)
  const [itemsExpanded, setItemsExpanded] = useState(true)
  const [obligations, setObligations] = useState<Obligation[]>([])
  const [reqSummary, setReqSummary] = useState<RequirementsSummary | null>(null)
  const [reqLoading, setReqLoading] = useState(false)
  const [reqExpanded, setReqExpanded] = useState(true)
  const [reqUpdatingId, setReqUpdatingId] = useState<string | null>(null)
  const [selectedObligation, setSelectedObligation] = useState<Obligation | null>(null)

  const handleReqStatusChange = async (obligationId: string, newStatus: string) => {
    setReqUpdatingId(obligationId)
    try {
      const r = await fetch(`/api/obligations/${obligationId}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      })
      if (r.ok) {
        const data = await api.get<any>(`/clients/${lic.client_id}/licenses/${lic.id}/requirements`)
        setObligations(data.obligations || [])
        setReqSummary(data.summary || null)
      }
    } catch {
      // silent
    } finally {
      setReqUpdatingId(null)
    }
  }

  const handleQuickComplete = async (obligationId: string) => {
    setReqUpdatingId(obligationId)
    try {
      const r = await fetch(`/api/obligations/${obligationId}/complete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      })
      if (r.ok) {
        const data = await api.get<any>(`/clients/${lic.client_id}/licenses/${lic.id}/requirements`)
        setObligations(data.obligations || [])
        setReqSummary(data.summary || null)
      }
    } catch {
      // silent
    } finally {
      setReqUpdatingId(null)
    }
  }

  const refreshRequirements = async () => {
    try {
      const data = await api.get<any>(`/clients/${lic.client_id}/licenses/${lic.id}/requirements`)
      setObligations(data.obligations || [])
      setReqSummary(data.summary || null)
    } catch {
      // silent
    }
  }

  useEffect(() => {
    if (!lic.id || !lic.client_id) return
    setItemsLoading(true)
    const itemParams: Record<string, string> = { license_id: lic.id, limit: '100' }
    Promise.all([
      api.get<any>(`/nmls/company-license-items/${lic.client_id}`, itemParams).catch(() => ({ items: [] })),
      api.get<any>(`/nmls/individual-license-items/${lic.client_id}`, itemParams).catch(() => ({ items: [] })),
    ]).then(([co, ind]) => {
      setCompanyItems(co.items || [])
      setIndividualItems(ind.items || [])
    }).finally(() => setItemsLoading(false))
  }, [lic.id, lic.client_id])

  // Fetch requirements (obligations + items merged)
  useEffect(() => {
    if (!lic.id || !lic.client_id) return
    setReqLoading(true)
    api.get<any>(`/clients/${lic.client_id}/licenses/${lic.id}/requirements`)
      .then(data => {
        setObligations(data.obligations || [])
        setReqSummary(data.summary || null)
      })
      .catch(() => {
        setObligations([])
        setReqSummary(null)
      })
      .finally(() => setReqLoading(false))
  }, [lic.id, lic.client_id])

  const totalItems = companyItems.length + individualItems.length

  const expiry = lic.expires_date || lic.expiry_date || lic.renewal_date
  const rows: [string, React.ReactNode][] = [
    ['Status', <StatusBadge key="s" status={lic.status} />],
    ['License Type', <span key="lt" className="text-xs text-gray-700">{lic.license_name_type || '—'}</span>],
    ['License #', <span key="ln" className="font-mono text-xs text-gray-700">{lic.license_number || '—'}</span>],
    ['NMLS Company ID', <span key="nm" className="font-mono text-xs text-gray-700">{lic.nmls_company_id || lic.nmls_number || '—'}</span>],
    ['Branch NMLS ID', <span key="bn" className="font-mono text-xs text-gray-700">{lic.branch_id_nmls || '—'}</span>],
    ['Industry', <span key="ind" className="text-xs text-gray-700">{lic.industry_type || '—'}</span>],
    ['Status Date', <DateCell key="sd" date={lic.license_status_date} />],
    ['Original License', <DateCell key="ol" date={lic.original_license_date} />],
    ['Renewed Through', <span key="ry" className="text-xs text-gray-700">{lic.renewed_through_year || '—'}</span>],
    ['Effective', <DateCell key="eff" date={lic.effective_date} />],
    ['Expires', <DateCell key="exp" date={expiry} warn={true} />],
    ['Last Imported', <DateCell key="imp" date={lic.last_import_at} />],
  ]
  return (
    <div className="fixed inset-y-0 right-0 w-[480px] bg-white shadow-2xl border-l border-gray-200 z-50 flex flex-col">
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
        <div>
          <h3 className="font-semibold text-gray-900 text-sm">{lic.license_name_type || 'License'}</h3>
          <p className="text-xs text-gray-400 mt-0.5">
            {clientMode ? lic.state : `${lic.client_name} · ${lic.state}`}
            {lic.company_name && <span className="ml-1 text-gray-300">· {lic.company_name}</span>}
          </p>
        </div>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><XCircle size={16} /></button>
      </div>
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
        {/* Core fields */}
        <table className="w-full text-sm">
          <tbody className="divide-y divide-gray-100">
            {rows.map(([label, val]) => (
              <tr key={String(label)}>
                <td className="py-2 pr-4 text-xs text-gray-400 w-36 align-top">{label}</td>
                <td className="py-2">{val}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {/* Address */}
        {(lic.street || lic.city) && (
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-1.5"><MapPin size={10} />Address</p>
            <p className="text-xs text-gray-600">{[lic.street, lic.city, lic.address_state, lic.postal_code].filter(Boolean).join(', ')}</p>
          </div>
        )}
        {/* Company contact */}
        {lic.company_contact_name && (
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Company Contact</p>
            <p className="text-xs text-gray-700 font-medium">{lic.company_contact_name}</p>
            {lic.company_contact_phone && <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5"><Phone size={9} />{lic.company_contact_phone}</p>}
            {lic.company_contact_email && <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5"><Mail size={9} />{lic.company_contact_email}</p>}
          </div>
        )}
        {/* Complaint contact */}
        {lic.complaint_contact_name && (
          <div>
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Complaint Contact</p>
            <p className="text-xs text-gray-700 font-medium">{lic.complaint_contact_name}</p>
            {lic.complaint_contact_phone && <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5"><Phone size={9} />{lic.complaint_contact_phone}</p>}
            {lic.complaint_contact_email && <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5"><Mail size={9} />{lic.complaint_contact_email}</p>}
          </div>
        )}
        {/* Registered agent */}
        <div>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Registered Agent</p>
          {lic.registered_agent_name ? (
            <div className="flex items-center gap-2 text-sm text-gray-700">
              <CheckCircle size={13} className="text-green-500 flex-shrink-0" />
              {lic.registered_agent_name}
              {lic.ra_owner && <span className="text-xs text-gray-400">({lic.ra_owner})</span>}
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-xs text-amber-600">
              <AlertTriangle size={12} />Not assigned
            </div>
          )}
        </div>

        {/* License Items */}
        {lic.license_number && (
          <div>
            <button
              onClick={() => setItemsExpanded(!itemsExpanded)}
              className="flex items-center gap-2 w-full text-left"
            >
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
                <Shield size={10} />License Items
              </p>
              {!itemsLoading && totalItems > 0 && (
                <span className="text-xs font-semibold px-1.5 py-0.5 rounded-full bg-[#035F9E] text-white">{totalItems}</span>
              )}
              {itemsExpanded ? <ChevronUp size={12} className="text-gray-400 ml-auto" /> : <ChevronDown size={12} className="text-gray-400 ml-auto" />}
            </button>
            {itemsExpanded && (
              <div className="mt-2 space-y-1.5">
                {itemsLoading ? (
                  <div className="flex justify-center py-3"><Spinner /></div>
                ) : totalItems === 0 ? (
                  <p className="text-xs text-gray-400 py-2">No license items found</p>
                ) : (
                  <>
                    {companyItems.length > 0 && (
                      <div>
                        <p className="text-xs text-gray-400 font-medium mb-1">Company / Branch Items ({companyItems.length})</p>
                        {companyItems.map(item => {
                          const pc = PRIORITY_COLORS[item.ease_priority || ''] ?? PRIORITY_FALLBACK
                          return (
                            <div key={item.id} className={`${pc.bg} rounded-md px-3 py-2 mb-1.5 border border-gray-100`}>
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${pc.dot}`} />
                                    <span className={`text-xs font-medium ${pc.text}`}>{item.ease_priority || 'P3'}</span>
                                    <span className="text-xs text-gray-500">{item.license_item_category || ''}</span>
                                  </div>
                                  <p className="text-xs text-gray-800 mt-0.5 font-medium">{item.license_item_title || item.license_item_type || 'Item'}</p>
                                  <p className="text-xs text-gray-400 mt-0.5">{item.license_item_type}{item.first_seen_in_report_at ? ` · First seen ${fmt(item.first_seen_in_report_at)}` : ''}</p>
                                </div>
                                {item.resolved_at ? (
                                  <CheckCircle size={12} className="text-green-500 flex-shrink-0 mt-1" />
                                ) : (
                                  <AlertTriangle size={12} className={`${pc.text} flex-shrink-0 mt-1`} />
                                )}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                    {individualItems.length > 0 && (
                      <div>
                        <p className="text-xs text-gray-400 font-medium mb-1 mt-2">Individual / MLO Items ({individualItems.length})</p>
                        {individualItems.map(item => {
                          const pc = PRIORITY_COLORS[item.ease_priority || ''] ?? PRIORITY_FALLBACK
                          return (
                            <div key={item.id} className={`${pc.bg} rounded-md px-3 py-2 mb-1.5 border border-gray-100`}>
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${pc.dot}`} />
                                    <span className={`text-xs font-medium ${pc.text}`}>{item.ease_priority || 'P3'}</span>
                                    <span className="text-xs text-gray-500">{item.license_item_category || ''}</span>
                                  </div>
                                  <p className="text-xs text-gray-800 mt-0.5 font-medium">{item.license_item_title || item.license_item_type || 'Item'}</p>
                                  <p className="text-xs text-gray-400 mt-0.5">
                                    {item.first_name && item.last_name ? `${item.first_name} ${item.last_name}` : item.individual_nmls_id || ''}
                                    {item.first_seen_in_report_at ? ` · First seen ${fmt(item.first_seen_in_report_at)}` : ''}
                                  </p>
                                </div>
                                {item.resolved_at ? (
                                  <CheckCircle size={12} className="text-green-500 flex-shrink-0 mt-1" />
                                ) : (
                                  <AlertTriangle size={12} className={`${pc.text} flex-shrink-0 mt-1`} />
                                )}
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </div>
        )}
        {/* Obligation Checklists — grouped by obligation_type */}
        <div>
          <button
            onClick={() => setReqExpanded(!reqExpanded)}
            className="flex items-center gap-2 w-full text-left"
          >
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
              <CheckCircle size={10} />Obligation Checklists
            </p>
            {!reqLoading && reqSummary && reqSummary.total_obligations > 0 && (
              <span className="text-xs font-semibold px-1.5 py-0.5 rounded-full bg-[#035F9E] text-white">{reqSummary.total_obligations}</span>
            )}
            {reqExpanded ? <ChevronUp size={12} className="text-gray-400 ml-auto" /> : <ChevronDown size={12} className="text-gray-400 ml-auto" />}
          </button>
          {reqExpanded && (
            <div className="mt-2">
              {reqLoading ? (
                <div className="flex justify-center py-3"><Spinner /></div>
              ) : !reqSummary || reqSummary.total_obligations === 0 ? (
                <p className="text-xs text-gray-400 py-2">No obligations generated yet</p>
              ) : (
                <>
                  {/* Progress bar */}
                  <div className="mb-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-gray-500">
                        {reqSummary.completed} of {reqSummary.total_obligations} complete ({reqSummary.completion_pct}%)
                      </span>
                      {reqSummary.overdue > 0 && (
                        <span className="text-xs text-red-600 font-medium">{reqSummary.overdue} overdue</span>
                      )}
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-green-500 h-2 rounded-full transition-all"
                        style={{ width: `${reqSummary.completion_pct}%` }}
                      />
                    </div>
                    {reqSummary.open_deficiencies > 0 && (
                      <p className="text-xs text-orange-600 mt-1 flex items-center gap-1">
                        <AlertTriangle size={10} />{reqSummary.open_deficiencies} open deficienc{reqSummary.open_deficiencies === 1 ? 'y' : 'ies'}
                      </p>
                    )}
                  </div>

                  {/* Obligations grouped by type */}
                  {(() => {
                    const groups: Record<string, Obligation[]> = {}
                    for (const ob of obligations) {
                      const key = ob.obligation_type || 'Other'
                      if (!groups[key]) groups[key] = []
                      groups[key].push(ob)
                    }
                    return Object.entries(groups).map(([type, items]) => {
                      const done = items.filter(o => ['Compliant','Completed','Accepted','Filed','Submitted'].includes(o.compliance_status)).length
                      return (
                        <div key={type} className="mb-3">
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-xs font-semibold text-gray-600">{type}</span>
                            <span className="text-xs text-gray-400">{done}/{items.length}</span>
                          </div>
                          <div className="space-y-1.5">
                            {items.map(ob => {
                              const sc = STATUS_COLORS[ob.compliance_status] ?? STATUS_FALLBACK
                              const isOverdue = ob.due_date && !['Compliant','Completed','Accepted','Submitted','Filed','Waived'].includes(ob.compliance_status) && new Date(ob.due_date) < new Date()
                              const isDone = ['Compliant','Completed','Accepted','Submitted','Filed'].includes(ob.compliance_status)
                              return (
                                <div
                                  key={ob.id}
                                  className={`${isOverdue ? 'bg-red-50 border-red-200' : sc.bg} rounded-md px-3 py-2 border border-gray-100 cursor-pointer hover:shadow-sm transition-shadow`}
                                  onClick={() => setSelectedObligation(ob)}
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${isOverdue ? 'bg-red-500' : sc.dot}`} />
                                        <span className={`text-xs font-medium ${isOverdue ? 'text-red-700' : sc.text}`}>
                                          {ob.compliance_status}
                                        </span>
                                      </div>
                                      <p className="text-xs text-gray-800 mt-0.5 font-medium leading-snug">{ob.obligation_name}</p>
                                      <div className="flex items-center gap-3 mt-0.5">
                                        {ob.due_date && (
                                          <span className={`text-xs ${isOverdue ? 'text-red-600 font-medium' : 'text-gray-400'}`}>
                                            Due {fmt(ob.due_date)}
                                            {isOverdue && ` (${Math.abs(Math.ceil((new Date(ob.due_date).getTime() - Date.now()) / 86400000))}d overdue)`}
                                          </span>
                                        )}
                                        {ob.frequency && ob.frequency !== 'OneTime' && ob.frequency !== 'One-Time' && (
                                          <span className="text-xs text-gray-400">{ob.frequency}</span>
                                        )}
                                        {ob.cost != null && ob.cost > 0 && (
                                          <span className="text-xs text-gray-400">${ob.cost.toLocaleString()}</span>
                                        )}
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-1 flex-shrink-0">
                                      {!isDone && (
                                        <button
                                          onClick={e => { e.stopPropagation(); handleQuickComplete(ob.id) }}
                                          disabled={reqUpdatingId === ob.id}
                                          className="p-1 rounded hover:bg-green-100 text-gray-400 hover:text-green-600 transition-colors"
                                          title="Mark complete"
                                        >
                                          <CheckCircle size={14} />
                                        </button>
                                      )}
                                      <select
                                        value={ob.compliance_status || 'Not Started'}
                                        onChange={e => { e.stopPropagation(); handleReqStatusChange(ob.id, e.target.value) }}
                                        onClick={e => e.stopPropagation()}
                                        disabled={reqUpdatingId === ob.id}
                                        className="text-xs border border-gray-200 rounded px-1 py-0.5 bg-white text-gray-600 cursor-pointer outline-none"
                                        style={{ fontSize: 10, opacity: reqUpdatingId === ob.id ? 0.5 : 1 }}
                                      >
                                        <option value="Not Started">Not Started</option>
                                        <option value="In Progress">In Progress</option>
                                        <option value="Under Review">Under Review</option>
                                        <option value="Compliant">Compliant</option>
                                        <option value="Non-Compliant">Non-Compliant</option>
                                        <option value="Waived">Waived</option>
                                        <option value="Deferred">Deferred</option>
                                      </select>
                                    </div>
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      )
                    })
                  })()}
                </>
              )}
            </div>
          )}
        </div>
      </div>
      <div className="px-5 py-3 border-t border-gray-100 flex items-center justify-between">
        {!clientMode && <a href={`/clients/${lic.client_id}?tab=ccc`} className="text-xs text-[#035F9E] hover:underline">Open client profile →</a>}
        <button className="px-3 py-1.5 text-xs bg-[#1B3A5C] text-white rounded-md hover:bg-[#2E75B6]">Edit License</button>
      </div>
      {selectedObligation && (
        <ObligationDetailDrawer
          obligation={selectedObligation}
          onClose={() => setSelectedObligation(null)}
          onUpdate={() => { refreshRequirements(); setSelectedObligation(null) }}
        />
      )}
    </div>
  )
}
