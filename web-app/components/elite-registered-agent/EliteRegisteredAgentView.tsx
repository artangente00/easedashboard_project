'use client'

import React, { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { FileText, Shield, ListTodo, PlusCircle, ClipboardCheck, DollarSign } from 'lucide-react'
import FilingServicesTab from './FilingServicesTab'
import RAAnnualServiceTab from './RAAnnualServiceTab'
import FilingQueueTab from './FilingQueueTab'
import NewServiceOrderWizard from '../elite-ra/NewServiceOrderWizard'
import NoChargeApprovalQueue from '../elite-ra/NoChargeApprovalQueue'
import EliteRABillingTab from '../elite-ra/EliteRABillingTab'

type TabType = 'filing-services' | 'ra-annual-service' | 'filing-queue' | 'approval-queue' | 'billing'

export default function EliteRegisteredAgentView() {
  const searchParams = useSearchParams()
  const tabParam = searchParams.get('tab') as TabType | null
  const [activeTab, setActiveTab] = useState<TabType>(tabParam || 'filing-services')
  const [serviceOrderOpen, setServiceOrderOpen] = useState(false)

  useEffect(() => {
    if (tabParam && ['filing-services', 'ra-annual-service', 'filing-queue', 'approval-queue', 'billing'].includes(tabParam)) {
      setActiveTab(tabParam)
    }
  }, [tabParam])

  const tabs = [
    {
      id: 'filing-services' as TabType,
      label: 'Filing Services Queue',
      icon: FileText,
    },
    {
      id: 'ra-annual-service' as TabType,
      label: 'RA Annual Service',
      icon: Shield,
    },
    {
      id: 'filing-queue' as TabType,
      label: 'Filing Queue',
      icon: ListTodo,
    },
    {
      id: 'approval-queue' as TabType,
      label: 'Approval Queue',
      icon: ClipboardCheck,
    },
    {
      id: 'billing' as TabType,
      label: 'Billing',
      icon: DollarSign,
    },
  ]

  // Placeholder client ID — in production this would come from the selected client context
  const activeClientId = searchParams.get('client_id') || ''

  return (
    <div>
      {/* Action Bar */}
      <div className="flex items-center justify-end mb-4">
        <button
          onClick={() => setServiceOrderOpen(true)}
          className="flex items-center gap-2 px-4 text-white rounded-md transition-colors hover:opacity-90"
          style={{
            height: 36,
            backgroundColor: '#035F9E',
            border: 'none',
            borderRadius: 6,
            cursor: 'pointer',
            fontSize: 13,
            fontWeight: 500,
          }}
        >
          <PlusCircle className="w-4 h-4" />
          New Service Order
        </button>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-700 mb-6">
        <nav className="flex space-x-8" aria-label="Tabs">
          {tabs.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  padding: '12px 16px',
                  borderBottom: isActive ? '2px solid #035F9E' : '2px solid transparent',
                  color: isActive ? '#035F9E' : '#6B7280',
                  fontWeight: isActive ? 600 : 400,
                  fontSize: 14,
                  background: 'none', border: 'none', borderBottomStyle: 'solid',
                  cursor: 'pointer', transition: 'color 0.15s, border-color 0.15s',
                }}
                onMouseEnter={e => {
                  if (!isActive) {
                    e.currentTarget.style.color = '#374151'
                    e.currentTarget.style.borderBottomColor = '#E5E7EB'
                  }
                }}
                onMouseLeave={e => {
                  if (!isActive) {
                    e.currentTarget.style.color = '#6B7280'
                    e.currentTarget.style.borderBottomColor = 'transparent'
                  }
                }}
              >
                <Icon className="w-5 h-5" />
                {tab.label}
              </button>
            )
          })}
        </nav>
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === 'filing-services' && <FilingServicesTab />}
        {activeTab === 'ra-annual-service' && <RAAnnualServiceTab />}
        {activeTab === 'filing-queue' && <FilingQueueTab />}
        {activeTab === 'approval-queue' && <NoChargeApprovalQueue />}
        {activeTab === 'billing' && <EliteRABillingTab />}
      </div>

      {/* Service Order Wizard */}
      <NewServiceOrderWizard
        open={serviceOrderOpen}
        onClose={() => setServiceOrderOpen(false)}
        onCreated={() => {
          setServiceOrderOpen(false)
        }}
        initialClientId={activeClientId || undefined}
      />
    </div>
  )
}
