'use client'

import { CheckCircle2, Clock, X, Calendar } from 'lucide-react'
import { getRequestTypeColor } from '@/lib/pto-helpers'

export default function PTOCalendarLegend() {
  return (
    <div style={{ background: '#FFFFFF', borderRadius: 6, boxShadow: '0 2px 4px rgba(0,0,0,0.1)', padding: 24 }}>
      <h3 style={{ fontSize: 18, fontWeight: 600, color: '#111827', marginBottom: 16 }}>Legend</h3>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Request Types */}
        <div>
          <h4 style={{ fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 8 }}>Request Types</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div
                style={{ width: 16, height: 16, borderRadius: 4, backgroundColor: getRequestTypeColor('PTO') }}
              />
              <span style={{ fontSize: 13, color: '#4B5563' }}>PTO</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div
                style={{ width: 16, height: 16, borderRadius: 4, backgroundColor: getRequestTypeColor('SICK') }}
              />
              <span style={{ fontSize: 13, color: '#4B5563' }}>Sick Leave</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div
                style={{ width: 16, height: 16, borderRadius: 4, backgroundColor: getRequestTypeColor('UNPAID') }}
              />
              <span style={{ fontSize: 13, color: '#4B5563' }}>Unpaid Leave</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div
                style={{ width: 16, height: 16, borderRadius: 4, backgroundColor: getRequestTypeColor('HOLIDAY') }}
              />
              <span style={{ fontSize: 13, color: '#4B5563' }}>Holiday</span>
            </div>
          </div>
        </div>

        {/* Status Indicators */}
        <div>
          <h4 style={{ fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 8 }}>Status</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 16, height: 16, borderRadius: 4, border: '2px solid #035F9E', background: '#035F9E' }} />
              <CheckCircle2 style={{ width: 12, height: 12, color: '#28A745' }} />
              <span style={{ fontSize: 13, color: '#4B5563' }}>Approved</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 16, height: 16, borderRadius: 4, border: '2px dashed #035F9E', background: '#DBEAFE' }} />
              <Clock style={{ width: 12, height: 12, color: '#F5A623' }} />
              <span style={{ fontSize: 13, color: '#4B5563' }}>Pending/Submitted</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 16, height: 16, borderRadius: 4, border: '2px solid #DC3545', background: '#FEE2E2', opacity: 0.5 }} />
              <X style={{ width: 12, height: 12, color: '#DC3545' }} />
              <span style={{ fontSize: 13, color: '#4B5563' }}>Denied</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 16, height: 16, borderRadius: 4, border: '2px solid #9CA3AF', background: '#F3F4F6', opacity: 0.3 }} />
              <X style={{ width: 12, height: 12, color: '#9CA3AF' }} />
              <span style={{ fontSize: 13, color: '#4B5563' }}>Cancelled</span>
            </div>
          </div>
        </div>

        {/* Conflict Indicator */}
        <div>
          <h4 style={{ fontSize: 13, fontWeight: 500, color: '#374151', marginBottom: 8 }}>Conflicts</h4>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ width: 16, height: 16, borderRadius: 4, border: '2px solid #DC3545' }} />
            <span style={{ fontSize: 13, color: '#4B5563' }}>Overlapping requests</span>
          </div>
        </div>
      </div>
    </div>
  )
}
