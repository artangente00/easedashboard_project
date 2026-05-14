'use client'

import { useState, useEffect } from 'react'
import dynamic from 'next/dynamic'
import Layout from '@/components/Layout'
import Header from '@/components/Header'
import EmployeeListView from '@/components/hr/EmployeeListView'
import HRDashboard from '@/components/hr/dashboard/HRDashboard'
import TimeApprovalsView from '@/components/hr/TimeApprovalsView'
import PTOApprovalsView from '@/components/hr/PTOApprovalsView'
import { Users, Calendar, Network, CheckSquare, CalendarCheck } from 'lucide-react'

const colors = {
  navy: '#1B3A5C',
  blue: '#035F9E',
  gray200: '#E5E7EB',
  gray300: '#D1D5DB',
  gray400: '#9CA3AF',
  gray500: '#6B7280',
  white: '#fff',
}

const PTOCalendarView = dynamic(() => import('@/components/hr/pto/PTOCalendarView'), { ssr: false })
const OrgChartView = dynamic(() => import('@/components/hr/org-chart/OrgChartView'), { ssr: false })

type TabId = 'dashboard' | 'employees' | 'pto-calendar' | 'org-chart' | 'time-approvals' | 'pto-requests'

export default function HRTeamManagementPage() {
  const [activeTab, setActiveTab] = useState<TabId>('dashboard')
  const [timeApprovalCount, setTimeApprovalCount] = useState(0)
  const [ptoApprovalCount, setPtoApprovalCount] = useState(0)

  // Fetch badge counts
  useEffect(() => {
    const fetchCounts = async () => {
      try {
        const [timeRes, ptoRes] = await Promise.all([
          fetch('/api/hr/time-entries?status=SUBMITTED'),
          fetch('/api/hr/pto-requests?status=PENDING'),
        ])
        if (timeRes.ok) {
          const data = await timeRes.json()
          const list = Array.isArray(data) ? data : (data.entries || data.timeEntries || [])
          setTimeApprovalCount(list.length)
        }
        if (ptoRes.ok) {
          const data = await ptoRes.json()
          const list = Array.isArray(data) ? data : (data.requests || data.ptoRequests || [])
          setPtoApprovalCount(list.length)
        }
      } catch {}
    }
    fetchCounts()
  }, [])

  const tabs: { id: TabId; label: string; icon: React.ComponentType<any>; badge?: number }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: Users },
    { id: 'employees', label: 'Employees', icon: Users },
    { id: 'pto-calendar', label: 'PTO Calendar', icon: Calendar },
    { id: 'org-chart', label: 'Org Chart', icon: Network },
    { id: 'time-approvals', label: 'Time Approvals', icon: CheckSquare, badge: timeApprovalCount },
    { id: 'pto-requests', label: 'PTO Requests', icon: CalendarCheck, badge: ptoApprovalCount },
  ]

  return (
    <Layout>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <Header title="EASE Team Management" subtitle="Manage your team and operations" />
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
            {/* Tab Nav */}
            <div style={{ marginBottom: 24, borderBottom: `1px solid ${colors.gray200}` }}>
              <nav style={{ display: 'flex', gap: 0, overflowX: 'auto' }}>
                {tabs.map(({ id, label, icon: Icon, badge }) => (
                  <button
                    key={id}
                    onClick={() => setActiveTab(id)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 6,
                      padding: '16px 4px', marginRight: 28,
                      borderTop: 'none', borderLeft: 'none', borderRight: 'none',
                      borderBottom: activeTab === id ? `2px solid ${colors.blue}` : '2px solid transparent',
                      color: activeTab === id ? colors.blue : colors.gray500,
                      fontWeight: 500, fontSize: 14,
                      background: 'none',
                      cursor: 'pointer', whiteSpace: 'nowrap', position: 'relative',
                    }}
                  >
                    <Icon style={{ width: 16, height: 16 }} />
                    {label}
                    {badge != null && badge > 0 && (
                      <span style={{
                        marginLeft: 4, padding: '1px 7px', borderRadius: 12,
                        background: colors.blue, color: colors.white,
                        fontSize: 11, fontWeight: 700, lineHeight: 1.4,
                      }}>
                        {badge}
                      </span>
                    )}
                  </button>
                ))}
              </nav>
            </div>

            {/* Content */}
            {activeTab === 'dashboard' && <HRDashboard />}
            {activeTab === 'employees' && <EmployeeListView />}
            {activeTab === 'pto-calendar' && <PTOCalendarView />}
            {activeTab === 'org-chart' && <OrgChartView />}
            {activeTab === 'time-approvals' && <TimeApprovalsView />}
            {activeTab === 'pto-requests' && <PTOApprovalsView />}
        </div>
      </div>
    </Layout>
  )
}
