'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Spinner } from './CCCStatusBadge'
import { FILING_LABELS, FILING_STATUS_BADGES } from './helpers'

export function CrossClientFilings() {
  const router = useRouter()
  const [orders, setOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [filterStatus, setFilterStatus] = useState('')
  const [filterType, setFilterType] = useState('')
  const [filterJurisdiction, setFilterJurisdiction] = useState('')

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true)
      try {
        const res = await fetch('/api/service-orders?per_page=200')
        if (res.ok) {
          const data = await res.json()
          const items = Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : []
          setOrders(items)
        }
      } catch {
        setOrders([])
      } finally {
        setLoading(false)
      }
    }
    fetchAll()
  }, [])

  const filingTypes = [...new Set(orders.map(o => o.filing_type).filter(Boolean))].sort()
  const jurisdictions = [...new Set(orders.map(o => o.jurisdiction_code).filter(Boolean))].sort()
  const statuses = [...new Set(orders.map(o => o.status).filter(Boolean))].sort()

  const filtered = orders.filter(o => {
    if (filterStatus && o.status !== filterStatus) return false
    if (filterType && o.filing_type !== filterType) return false
    if (filterJurisdiction && o.jurisdiction_code !== filterJurisdiction) return false
    return true
  })

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 48, gap: 8 }}>
      <Spinner /><span className="text-xs text-gray-500">Loading filing orders...</span>
    </div>
  )

  return (
    <div style={{ padding: 20 }}>
      <div style={{ display: 'flex', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #DEE2E6', fontSize: 12 }}>
          <option value="">All Statuses</option>
          {statuses.map(s => <option key={s} value={s}>{FILING_STATUS_BADGES[s]?.label || s}</option>)}
        </select>
        <select value={filterType} onChange={e => setFilterType(e.target.value)} style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #DEE2E6', fontSize: 12 }}>
          <option value="">All Filing Types</option>
          {filingTypes.map(t => <option key={t} value={t}>{FILING_LABELS[t] || t}</option>)}
        </select>
        <select value={filterJurisdiction} onChange={e => setFilterJurisdiction(e.target.value)} style={{ padding: '6px 10px', borderRadius: 6, border: '1px solid #DEE2E6', fontSize: 12 }}>
          <option value="">All Jurisdictions</option>
          {jurisdictions.map(j => <option key={j} value={j}>{j}</option>)}
        </select>
      </div>

      {filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 40, color: '#6C757D', fontSize: 13 }}>No filing orders match the current filters.</div>
      ) : (
        <div style={{ border: '1px solid #DEE2E6', borderRadius: 8, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#F8F9FA', borderBottom: '1px solid #DEE2E6' }}>
                {['Client', 'Filing Type', 'Jurisdiction', 'Status', 'Due Date', 'Assigned To', 'Priority'].map(col => (
                  <th key={col} style={{ padding: '10px 14px', textAlign: 'left', fontWeight: 600, color: '#495057', fontSize: 12, whiteSpace: 'nowrap' }}>{col}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((order: any, i: number) => {
                const badge = FILING_STATUS_BADGES[order.status] || { label: order.status, bg: '#F8F9FA', color: '#6C757D' }
                const dueDays = order.due_date ? Math.ceil((new Date(order.due_date).getTime() - Date.now()) / 86400000) : null
                return (
                  <tr
                    key={order.id || i}
                    onClick={() => router.push(`/elite-registered-agent?tab=queue&order=${order.id}`)}
                    style={{ borderBottom: '1px solid #F1F3F5', background: i % 2 === 0 ? '#FFF' : '#FAFAFA', cursor: 'pointer' }}
                    onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#F0F7FF' }}
                    onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = i % 2 === 0 ? '#FFF' : '#FAFAFA' }}
                  >
                    <td style={{ padding: '10px 14px', fontWeight: 500 }}>{order.client_name || order.entity_name || '—'}</td>
                    <td style={{ padding: '10px 14px' }}>{FILING_LABELS[order.filing_type] || order.filing_type}</td>
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 4, background: '#E9ECEF', fontSize: 12, fontWeight: 600, letterSpacing: '0.5px' }}>
                        {order.jurisdiction_code || '—'}
                      </span>
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 12, fontSize: 11, fontWeight: 600, background: badge.bg, color: badge.color }}>
                        {badge.label}
                      </span>
                    </td>
                    <td style={{ padding: '10px 14px' }}>
                      <div style={{ fontSize: 12, color: dueDays !== null && dueDays < 0 ? '#DC3545' : dueDays !== null && dueDays <= 7 ? '#D97706' : '#6C757D', fontWeight: dueDays !== null && dueDays <= 7 ? 600 : 400 }}>
                        {order.due_date ? new Date(order.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—'}
                      </div>
                      {dueDays !== null && dueDays < 0 && <div style={{ fontSize: 11, color: '#DC3545' }}>{Math.abs(dueDays)}d overdue</div>}
                    </td>
                    <td style={{ padding: '10px 14px', color: '#495057', fontSize: 12 }}>{order.assigned_to_name || 'Unassigned'}</td>
                    <td style={{ padding: '10px 14px' }}>
                      {order.priority && order.priority !== 'normal' && (
                        <span style={{
                          display: 'inline-block', padding: '2px 8px', borderRadius: 4, fontSize: 11, fontWeight: 600,
                          background: order.priority === 'urgent' ? '#F8D7DA' : '#FFF3CD',
                          color: order.priority === 'urgent' ? '#721C24' : '#856404',
                        }}>
                          {order.priority.charAt(0).toUpperCase() + order.priority.slice(1)}
                        </span>
                      )}
                      {(!order.priority || order.priority === 'normal') && <span style={{ color: '#6C757D', fontSize: 12 }}>Normal</span>}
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
