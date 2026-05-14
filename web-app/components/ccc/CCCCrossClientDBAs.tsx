'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/api-client'
import { Spinner } from './CCCStatusBadge'

export function CrossClientDBAs() {
  const router = useRouter()
  const [dbas, setDbas] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [filterClient, setFilterClient] = useState('')
  const [filterJurisdiction, setFilterJurisdiction] = useState('')
  const [filterStatus, setFilterStatus] = useState('')

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true)
      try {
        const res = await api.get<any>('/dbas', { per_page: '500', cross_client: 'true' })
        const items = Array.isArray(res) ? res : (res.items || [])
        setDbas(items)
      } catch {
        setDbas([])
      } finally {
        setLoading(false)
      }
    }
    fetchAll()
  }, [])

  const jurisdictions = [...new Set(dbas.map(d => d.state).filter(Boolean))].sort()
  const clientNames = [...new Set(dbas.map(d => d.client_name).filter(Boolean))].sort()

  const filtered = dbas.filter(d => {
    if (filterClient && d.client_name !== filterClient) return false
    if (filterJurisdiction && d.state !== filterJurisdiction) return false
    if (filterStatus === 'expiring') {
      const days = d.expiration_date ? Math.ceil((new Date(d.expiration_date).getTime() - Date.now()) / 86400000) : null
      if (days === null || days < 0 || days > 90) return false
    }
    if (filterStatus === 'expired') {
      const days = d.expiration_date ? Math.ceil((new Date(d.expiration_date).getTime() - Date.now()) / 86400000) : null
      if (days === null || days >= 0) return false
    }
    return true
  })

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 48, gap: 8 }}>
      <Spinner /><span className="text-xs text-gray-500">Loading DBA registrations...</span>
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
          <option value="expiring">Expiring within 90 days</option>
          <option value="expired">Expired</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 40, color: '#6C757D', fontSize: 13 }}>No DBA registrations match the current filters.</div>
      ) : (
        <div style={{ border: '1px solid #DEE2E6', borderRadius: 8, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#F8F9FA', borderBottom: '1px solid #DEE2E6' }}>
                {['Client Name', 'DBA Name', 'Jurisdiction', 'County', 'Filing Date', 'Expiration Date', 'Status'].map(col => (
                  <th key={col} style={{ padding: '10px 14px', textAlign: 'left', fontWeight: 600, color: '#495057', fontSize: 12, whiteSpace: 'nowrap' }}>{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((dba: any, i: number) => {
                const expDays = dba.expiration_date ? Math.ceil((new Date(dba.expiration_date).getTime() - Date.now()) / 86400000) : null
                const rowBg = expDays !== null && expDays < 0 ? '#FEF2F2' : expDays !== null && expDays <= 90 ? '#FFFBEB' : i % 2 === 0 ? '#FFF' : '#FAFAFA'
                const status = dba.registration_status || (dba.is_active === true ? 'active' : dba.is_active === false ? 'inactive' : 'pending')
                const statusLabel = expDays !== null && expDays < 0 ? 'Expired' : expDays !== null && expDays <= 90 ? 'Renewal Due' : status.charAt(0).toUpperCase() + status.slice(1)
                const statusBg = expDays !== null && expDays < 0 ? '#F8D7DA' : expDays !== null && expDays <= 90 ? '#FFF3CD' : status === 'active' ? '#D4EDDA' : '#F8F9FA'
                const statusClr = expDays !== null && expDays < 0 ? '#721C24' : expDays !== null && expDays <= 90 ? '#856404' : status === 'active' ? '#155724' : '#6C757D'
                return (
                  <tr
                    key={dba.id || i}
                    onClick={() => dba.client_id && router.push(`/clients/${dba.client_id}?tab=ccc`)}
                    style={{ borderBottom: '1px solid #F1F3F5', background: rowBg, cursor: 'pointer' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#F0F7FF' }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = rowBg }}
                  >
                    <td style={{ padding: '10px 14px', fontWeight: 500 }}>{dba.client_name || '—'}</td>
                    <td style={{ padding: '10px 14px', color: '#374151' }}>{dba.dba_name || dba.name || '—'}</td>
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 4, background: '#E9ECEF', fontSize: 12, fontWeight: 600, letterSpacing: '0.5px' }}>
                        {dba.state || '—'}
                      </span>
                    </td>
                    <td style={{ padding: '10px 14px', color: '#6C757D', fontSize: 12 }}>{dba.county_or_locality || '—'}</td>
                    <td style={{ padding: '10px 14px', color: '#6C757D', fontSize: 12 }}>
                      {dba.registration_date || dba.effective_date ? new Date(dba.registration_date || dba.effective_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <div style={{ fontSize: 12, color: expDays !== null && expDays <= 90 ? (expDays < 0 ? '#DC3545' : '#D97706') : '#6C757D', fontWeight: expDays !== null && expDays <= 90 ? 600 : 400 }}>
                        {dba.expiration_date ? new Date(dba.expiration_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}
                      </div>
                      {expDays !== null && expDays <= 90 && expDays >= 0 && <div style={{ fontSize: 11, color: '#D97706' }}>{expDays}d remaining</div>}
                      {expDays !== null && expDays < 0 && <div style={{ fontSize: 11, color: '#DC3545' }}>{Math.abs(expDays)}d overdue</div>}
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 12, fontSize: 11, fontWeight: 600, background: statusBg, color: statusClr }}>
                        {statusLabel}
                      </span>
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
