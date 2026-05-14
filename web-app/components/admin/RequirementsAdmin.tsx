'use client'

import { useState } from 'react'
import ConfigTableEditor from './ConfigTableEditor'
import SosFilingsTab from './SosFilingsTab'
import { Shield, FileText, FileCheck, Building2, ClipboardList, Landmark } from 'lucide-react'

interface TabConfig {
  id: string
  label: string
  icon: any
  endpoint: string
  defaultParams?: Record<string, string>
  custom?: boolean
}

const TABS: TabConfig[] = [
  { id: 'bond-config', label: 'Bond Requirements', icon: Shield, endpoint: '/requirements/bond-config' },
  { id: 'mcr-config', label: 'MCR', icon: FileText, endpoint: '/requirements/filing-config', defaultParams: { filing_type: 'MCR' } },
  { id: 'state-specific-config', label: 'State Specific', icon: FileCheck, endpoint: '/requirements/filing-config', defaultParams: { filing_type: 'State_Specific' } },
  { id: 'sos-filings', label: 'SoS Filings', icon: Landmark, endpoint: '/sos-filings', custom: true },
  { id: 'agency-directory', label: 'Agency Directory', icon: Building2, endpoint: '/requirements/agency-directory' },
  { id: 'obligation-templates', label: 'Obligation Templates', icon: ClipboardList, endpoint: '/requirements/obligation-templates' },
]

const COLUMN_CONFIGS: Record<string, { key: string; label: string; width?: string }[]> = {
  'bond-config': [
    { key: 'state_name', label: 'State', width: '120px' },
    { key: 'license_name', label: 'License Name', width: '200px' },
    { key: 'required_bond_amount', label: 'Required Amount', width: '130px' },
    { key: 'requirement_type', label: 'Type', width: '100px' },
    { key: 'renewal_cycle', label: 'Renewal', width: '100px' },
    { key: 'filing_method', label: 'Filing Method', width: '120px' },
  ],
  'mcr-config': [
    { key: 'state_code', label: 'State', width: '70px' },
    { key: 'filing_name', label: 'Filing Name', width: '200px' },
    { key: 'license_name', label: 'License', width: '180px' },
    { key: 'frequency', label: 'Frequency', width: '100px' },
    { key: 'due_dates', label: 'Due Dates', width: '140px' },
    { key: 'filing_method', label: 'Method', width: '100px' },
  ],
  'state-specific-config': [
    { key: 'state_code', label: 'State', width: '70px' },
    { key: 'filing_name', label: 'Filing Name', width: '200px' },
    { key: 'license_name', label: 'License', width: '180px' },
    { key: 'frequency', label: 'Frequency', width: '100px' },
    { key: 'due_dates', label: 'Due Dates', width: '140px' },
    { key: 'filing_method', label: 'Method', width: '100px' },
  ],
  'agency-directory': [
    { key: 'state_code', label: 'State', width: '70px' },
    { key: 'primary_regulatory_agency', label: 'Agency', width: '200px' },
    { key: 'agency_phone', label: 'Phone', width: '130px' },
    { key: 'agency_email', label: 'Email', width: '180px' },
    { key: 'agency_website', label: 'Website', width: '200px' },
  ],
  'obligation-templates': [
    { key: 'state', label: 'State', width: '70px' },
    { key: 'license_type', label: 'License Type', width: '180px' },
    { key: 'workflow', label: 'Workflow', width: '140px' },
    { key: 'obligation_name', label: 'Obligation', width: '200px' },
    { key: 'obligation_type', label: 'Type', width: '120px' },
    { key: 'frequency', label: 'Frequency', width: '100px' },
  ],
}

export default function RequirementsAdmin() {
  const defaultTab = TABS[0] as TabConfig
  const [activeTab, setActiveTab] = useState(defaultTab.id)
  const currentTab = TABS.find(t => t.id === activeTab) ?? defaultTab

  return (
    <div style={{ padding: '24px' }}>
      {/* Tab bar */}
      <div style={{ display: 'flex', gap: '4px', borderBottom: '2px solid #E5E7EB', marginBottom: '24px', overflowX: 'auto' }}>
        {TABS.map(tab => {
          const Icon = tab.icon
          const isActive = tab.id === activeTab
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 16px',
                border: 'none',
                borderBottom: isActive ? '2px solid #035F9E' : '2px solid transparent',
                background: isActive ? '#EBF5FF' : 'transparent',
                color: isActive ? '#035F9E' : '#6C757D',
                fontWeight: isActive ? 600 : 400,
                fontSize: '14px',
                cursor: 'pointer',
                borderRadius: '6px 6px 0 0',
                marginBottom: '-2px',
                transition: 'all 0.15s',
                whiteSpace: 'nowrap',
              }}
            >
              <Icon size={16} />
              {tab.label}
            </button>
          )
        })}
      </div>

      {/* Tab content */}
      {currentTab.custom && currentTab.id === 'sos-filings' ? (
        <SosFilingsTab key={activeTab} />
      ) : (
        <ConfigTableEditor
          key={activeTab}
          tabId={activeTab}
          endpoint={currentTab.endpoint}
          columns={COLUMN_CONFIGS[activeTab] || []}
          defaultParams={currentTab.defaultParams}
        />
      )}
    </div>
  )
}
