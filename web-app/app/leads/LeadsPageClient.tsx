'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Layout from '@/components/Layout'
import Header from '@/components/Header'
import { Plus, Upload } from 'lucide-react'
import LeadsDashboard from './components/LeadsDashboard'
import LeadsList from './components/LeadsList'
import LeadsKanban from './components/LeadsKanban'

interface DashboardData {
  totalLeads: number
  activeLeads: number
  convertedLeads: number
  convertedLeadsData?: Array<{ id: string; converted_at: string | null }>
  followUpsDueToday: number
  proposalsInPlay: number
  avgLeadAgeDays: number
  countsByStatus: Record<string, number>
  countsByOwner: Array<{ name: string; count: number }>
  countsBySource: Array<{ name: string; count: number }>
  followUpBuckets: {
    dueToday: number
    overdue: number
    noNextFollowUp: number
    stale30Plus: number
  }
  hotLeads: Array<{ id: string; name: string; company: string; status: string; priority: string }>
  recentActivities: Array<{
    id: string
    timestamp: string
    type: string
    summary: string
    actorName: string | null
    leadName: string
    companyName: string
  }>
  pipelineMrr: number
  conversionFunnel: Array<{ stage: string; count: number; cumulative: number; rate: number }>
  agingByStage: Array<{ stage: string; count: number; avgDays: number }>
}

interface LeadsPageClientProps {
  dashboardData: DashboardData
}

type ActiveTab = 'dashboard' | 'list' | 'pipeline'

export default function LeadsPageClient({ dashboardData }: LeadsPageClientProps) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard')
  const [listFilters, setListFilters] = useState<{ status?: string; dateRange?: string; followUpDueToday?: boolean } | null>(null)

  const handleNavigateToLeads = (filters: { status?: string; dateRange?: string; followUpDueToday?: boolean }) => {
    setListFilters(filters)
    setActiveTab('list')
  }

  const tabs: { key: ActiveTab; label: string }[] = [
    { key: 'dashboard', label: 'Dashboard' },
    { key: 'list',      label: 'Leads List' },
    { key: 'pipeline',  label: 'Pipeline' },
  ]

  return (
    <Layout>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <Header
          title="Leads"
          subtitle="Manage and track potential clients"
        />
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
            {/* Tabs row */}
            <div style={{ marginBottom: 24, position: 'relative', zIndex: 10 }}>
              <div style={{ borderBottom: '1px solid #E5E7EB', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <nav style={{ display: 'flex', gap: 32 }}>
                  {tabs.map(tab => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => {
                        setActiveTab(tab.key)
                        if (tab.key !== 'list') setListFilters(null)
                      }}
                      style={{
                        padding: '12px 16px',
                        color: activeTab === tab.key ? '#035F9E' : '#6B7280',
                        fontWeight: activeTab === tab.key ? 600 : 400, fontSize: 14,
                        background: 'none', border: 'none',
                        borderBottom: activeTab === tab.key ? '2px solid #035F9E' : '2px solid transparent',
                        cursor: 'pointer', transition: 'color 0.15s',
                      }}
                    >
                      {tab.label}
                    </button>
                  ))}
                </nav>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <button
                    onClick={() => router.push('/leads/import')}
                    style={{
                      padding: '8px 14px', border: '1px solid #D1D5DB', color: '#374151',
                      borderRadius: 6, background: '#fff', cursor: 'pointer',
                      display: 'flex', alignItems: 'center', gap: 6,
                      fontSize: 13, fontWeight: 500,
                    }}
                    onMouseEnter={e => (e.currentTarget.style.background = '#F9FAFB')}
                    onMouseLeave={e => (e.currentTarget.style.background = '#fff')}
                  >
                    <Upload style={{ width: 14, height: 14 }} />
                    Import CSV
                  </button>
                  <button
                    onClick={() => router.push('/leads/new')}
                    style={{
                      padding: '8px 16px', background: '#1B3A5C', color: '#fff',
                      borderRadius: 6, border: 'none', cursor: 'pointer',
                      display: 'flex', alignItems: 'center', gap: 8,
                      fontSize: 13, fontWeight: 500,
                    }}
                    onMouseEnter={e => (e.currentTarget.style.background = '#0F2640')}
                    onMouseLeave={e => (e.currentTarget.style.background = '#1B3A5C')}
                  >
                    <Plus style={{ width: 16, height: 16 }} />
                    Add Lead
                  </button>
                </div>
              </div>
            </div>

            {/* Tab Content */}
            {activeTab === 'dashboard' && (
              <LeadsDashboard data={dashboardData} onNavigateToLeads={handleNavigateToLeads} />
            )}
            {activeTab === 'list' && (
              <LeadsList initialFilters={listFilters} />
            )}
            {activeTab === 'pipeline' && (
              <LeadsKanban />
            )}
        </div>
      </div>
    </Layout>
  )
}
