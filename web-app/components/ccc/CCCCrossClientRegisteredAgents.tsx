'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/api-client'
import { Spinner } from './CCCStatusBadge'

export function CrossClientRegisteredAgents() {
  const router = useRouter()
  const [agents, setAgents] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [filterClient, setFilterClient] = useState('')
  const [filterJurisdiction, setFilterJurisdiction] = useState('')
  const [filterStatus, setFilterStatus] = useState('')

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true)
      try {
        const res = await api.get<any>('/registered-agents', { per_page: '500', cross_client: 'true' })
        const items = Array.isArray(res) ? res : (res.items || [])
        setAgents(items)
      } catch {
        setAgents([])
      } finally {
        setLoading(false)
      }
    }
    fetchAll()
  }, [])

  const jurisdictions = [...new Set(agents.map(a => a.state).filter(Boolean))].sort()
  const clientNames = [...new Set(agents.map(a => a.client_name).filter(Boolean))].sort()

  const filtered = agents.filter(a => {
    if (filterClient && a.client_name !== filterClient) return false
    if (filterJurisdiction && a.state !== filterJurisdiction) return false
    if (filterStatus === 'expiring') {
      const days = a.renewal_date ? Math.ceil((new Date(a.renewal_date).getTime() - Date.now()) / 86400000) : null
      if (days === null || days < 0 || days > 60) return false
    }
    if (filterStatus === 'expired') {
      const days = a.renewal_date ? Math.ceil((new Date(a.renewal_date).getTime() - Date.now()) / 86400000) : null
      if (days === null || days >= 0) return false
    }
    return true
  })

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 48, gap: 8 }}>
      <Spinner /><span className="text-xs text-gray-500">Loading registered agents...</span>
    </div>
  )

  return (
    <div style={{ padding: 20 }}>
      <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
        <select value={filterClient} onChange={e => setFilterClient(e.target.value)} style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #DEE2E6', fontSize: 12 }}>
          <option value="">All Clients</option>
          {clientNames.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={filterJurisdiction} onChange={e => setFilterJurisdiction(e.target.value)} style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #DEE2E6', fontSize: 12 }}>
          <option value="">All Jurisdictions</option>
          {jurisdictions.map(j => <option key={j} value={j}>{j}</option>)}
        </select>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #DEE2E6', fontSize: 12 }}>
          <option value="">All Statuses</option>
          <option value="expiring">Renewing within 60 days</option>
          <option value="expired">Lapsed / Expired</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 40, color: '#6C757D', fontSize: 13 }}>No registered agents match the current filters.</div>
      ) : (
        <div style={{ border: '1px solid #DEE2E6', borderRadius: 8, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#F8F9FA', borderBottom: '1px solid #DEE2E6' }}>
                {['Client Name', 'Jurisdiction', 'RA Provider', 'Effective Date', 'Renewal Date', 'Status'].map(col => (
                  <th key={col} style={{ padding: '10px 14px', textAlign: 'left', fontWeight: 600, color: '#495057', fontSize: 12, whiteSpace: 'nowrap' }}>{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((agent: any, i: number) => {
                const renewDays = agent.renewal_date ? Math.ceil((new Date(agent.renewal_date).getTime() - Date.now()) / 86400000) : null
                const rowBg = renewDays !== null && renewDays < 0
                  ? '#FEF2F2'
                  : renewDays !== null && renewDays <= 60
                  ? '#FFFBEB'
                  : i % 2 === 0 ? '#FFF' : '#FAFAFA'
                return (
                  <tr
                    key={agent.id || i}
                    onClick={() => agent.client_id && router.push(`/clients/${agent.client_id}?tab=ccc`)}
                    style={{ borderBottom: '1px solid #F1F3F5', background: rowBg, cursor: 'pointer' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#F0F7FF' }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = rowBg }}
                  >
                    <td style={{ padding: '10px 14px', fontWeight: 500 }}>{agent.client_name || '—'}</td>
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 4, background: '#E9ECEF', fontSize: 12, fontWeight: 600, letterSpacing: '0.5px' }}>
                        {agent.state || '—'}
                      </span>
                    </td>
                    <td style={{ padding: '10px 14px', color: '#495057', fontSize: 12 }}>{agent.agent_name || agent.provider || '—'}</td>
                    <td style={{ padding: '10px 14px', color: '#6C757D', fontSize: 12 }}>{agent.effective_date ? new Date(agent.effective_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}</td>
                    <td style={{ padding: '10px 14px' }}>
                      <div style={{ fontSize: 12, color: renewDays !== null && renewDays <= 60 ? (renewDays < 0 ? '#DC3545' : '#D97706') : '#6C757D', fontWeight: renewDays !== null && renewDays <= 60 ? 600 : 400 }}>
                        {agent.renewal_date ? new Date(agent.renewal_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}
                      </div>
                      {renewDays !== null && renewDays <= 60 && renewDays >= 0 && (
                        <div style={{ fontSize: 11, color: '#D97706' }}>{renewDays}d until renewal</div>
                      )}
                      {renewDays !== null && renewDays < 0 && (
                        <div style={{ fontSize: 11, color: '#DC3545' }}>{Math.abs(renewDays)}d overdue</div>
                      )}
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      {(() => {
                        const label = renewDays === null ? 'Active' : renewDays < 0 ? 'Lapsed' : renewDays <= 60 ? 'Upcoming Renewal' : 'Active'
                        const bg = renewDays === null ? '#D4EDDA' : renewDays < 0 ? '#F8D7DA' : renewDays <= 60 ? '#FFF3CD' : '#D4EDDA'
                        const clr = renewDays === null ? '#155724' : renewDays < 0 ? '#721C24' : renewDays <= 60 ? '#856404' : '#155724'
                        return (
                          <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 12, fontSize: 11, fontWeight: 600, background: bg, color: clr }}>
                            {label}
                          </span>
                        )
                      })()}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
