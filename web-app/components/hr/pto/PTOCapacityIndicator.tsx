'use client'

import { useMemo } from 'react'
import { Users, AlertTriangle } from 'lucide-react'
import type { CoverageData } from '@/lib/pto-helpers'

interface PTOCapacityIndicatorProps {
  coverage: CoverageData
  currentDate: Date
}

export default function PTOCapacityIndicator({ coverage, currentDate }: PTOCapacityIndicatorProps) {
  const todayStr = currentDate.toISOString().split('T')[0] ?? ''
  const todayCoverage = coverage.by_date[todayStr]

  const departmentStats = useMemo(() => {
    if (!todayCoverage) return []

    return Object.entries(todayCoverage.by_department)
      .map(([dept, out]) => ({
        department: dept,
        out: out as number,
      }))
      .sort((a, b) => b.out - a.out)
      .slice(0, 5)
  }, [todayCoverage])

  if (!todayCoverage) {
    return (
      <div style={{ background: '#FFFFFF', borderRadius: 6, boxShadow: '0 2px 4px rgba(0,0,0,0.1)', padding: 24 }}>
        <h3 style={{ fontSize: 18, fontWeight: 600, color: '#111827', marginBottom: 16 }}>Capacity</h3>
        <p style={{ fontSize: 13, color: '#6B7280' }}>No data for selected date</p>
      </div>
    )
  }

  const isHighCoverage = todayCoverage.total_out > 5
  const isCriticalCoverage = todayCoverage.total_out > 10

  return (
    <div style={{ background: '#FFFFFF', borderRadius: 6, boxShadow: '0 2px 4px rgba(0,0,0,0.1)', padding: 24 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <h3 style={{ fontSize: 18, fontWeight: 600, color: '#111827' }}>Capacity</h3>
        {(isHighCoverage || isCriticalCoverage) && (
          <AlertTriangle
            style={{
              width: 20,
              height: 20,
              color: isCriticalCoverage ? '#DC3545' : '#F5A623',
            }}
          />
        )}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <p style={{ fontSize: 13, color: '#4B5563' }}>Out Today</p>
            <p style={{
              fontSize: 24,
              fontWeight: 700,
              color: isCriticalCoverage ? '#DC3545' : isHighCoverage ? '#F5A623' : '#111827',
            }}>
              {todayCoverage.total_out}
            </p>
          </div>
          {isHighCoverage && (
            <p style={{ fontSize: 11, color: isCriticalCoverage ? '#DC3545' : '#F5A623' }}>
              {isCriticalCoverage ? 'Critical coverage day' : 'High coverage day'}
            </p>
          )}
        </div>

        {departmentStats.length > 0 && (
          <div>
            <p style={{ fontSize: 13, color: '#4B5563', marginBottom: 8 }}>By Department</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {departmentStats.map(({ department, out }) => (
                <div key={department}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
                    <span style={{ color: '#374151' }}>{department}</span>
                    <span style={{ fontWeight: 500, color: '#111827' }}>{out} out</span>
                  </div>
                  <div style={{ width: '100%', background: '#E5E7EB', borderRadius: 9999, height: 8 }}>
                    <div
                      style={{
                        background: '#035F9E',
                        height: 8,
                        borderRadius: 9999,
                        width: `${Math.min((out / 10) * 100, 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
