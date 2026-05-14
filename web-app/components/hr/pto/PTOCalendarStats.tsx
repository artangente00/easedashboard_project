'use client'

import { useMemo } from 'react'
import type { PTORequest } from '@/lib/pto-helpers'

interface PTOCalendarStatsProps {
  requests: PTORequest[]
}

export default function PTOCalendarStats({ requests }: PTOCalendarStatsProps) {
  const stats = useMemo(() => {
    const totalRequests = requests.length
    const totalDays = requests.reduce((sum, req) => sum + req.total_days, 0)
    const avgDays = totalRequests > 0 ? totalDays / totalRequests : 0

    const byType = requests.reduce((acc, req) => {
      acc[req.request_type] = (acc[req.request_type] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    const mostRequestedType = Object.entries(byType).reduce((max, [type, count]) => {
      return count > max.count ? { type, count } : max
    }, { type: 'None', count: 0 })

    const byStatus = requests.reduce((acc, req) => {
      acc[req.status] = (acc[req.status] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    const byDepartment = requests.reduce((acc, req) => {
      const dept = req.employee.department || 'Unassigned'
      acc[dept] = (acc[dept] || 0) + 1
      return acc
    }, {} as Record<string, number>)

    return {
      totalRequests,
      totalDays,
      avgDays,
      mostRequestedType,
      byStatus,
      byDepartment,
    }
  }, [requests])

  return (
    <div style={{ background: '#FFFFFF', borderRadius: 6, boxShadow: '0 2px 4px rgba(0,0,0,0.1)', padding: 24 }}>
      <h3 style={{ fontSize: 18, fontWeight: 600, color: '#111827', marginBottom: 16 }}>Statistics</h3>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 16 }}>
          <div>
            <p style={{ fontSize: 13, color: '#4B5563' }}>Total Requests</p>
            <p style={{ fontSize: 24, fontWeight: 700, color: '#111827' }}>{stats.totalRequests}</p>
          </div>
          <div>
            <p style={{ fontSize: 13, color: '#4B5563' }}>Total Days</p>
            <p style={{ fontSize: 24, fontWeight: 700, color: '#111827' }}>{stats.totalDays.toFixed(1)}</p>
          </div>
        </div>

        <div>
          <p style={{ fontSize: 13, color: '#4B5563' }}>Average Days</p>
          <p style={{ fontSize: 20, fontWeight: 600, color: '#111827' }}>{stats.avgDays.toFixed(1)} days</p>
        </div>

        {stats.mostRequestedType.count > 0 && (
          <div>
            <p style={{ fontSize: 13, color: '#4B5563' }}>Most Requested Type</p>
            <p style={{ fontSize: 18, fontWeight: 600, color: '#111827' }}>
              {stats.mostRequestedType.type} ({stats.mostRequestedType.count})
            </p>
          </div>
        )}

        {Object.keys(stats.byDepartment).length > 0 && (
          <div>
            <p style={{ fontSize: 13, color: '#4B5563', marginBottom: 8 }}>By Department</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {Object.entries(stats.byDepartment)
                .sort(([, a], [, b]) => b - a)
                .slice(0, 5)
                .map(([dept, count]) => (
                  <div key={dept} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                    <span style={{ color: '#374151' }}>{dept}</span>
                    <span style={{ fontWeight: 500, color: '#111827' }}>{count}</span>
                  </div>
                ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
