'use client'

import { useState } from 'react'
import Layout from '@/components/Layout'
import Header from '@/components/Header'
import InvoicesDueTab from './components/InvoicesDueTab'
import InvoiceHistoryTab from './components/InvoiceHistoryTab'
import SubscriptionsTab from './components/SubscriptionsTab'
import AnnualBillingSummaryTab from './components/AnnualBillingSummaryTab'
import PaymentOptionsTab from './components/PaymentOptionsTab'
import RevenueDashboardTab from './components/RevenueDashboardTab'

type BillingTab = 'invoices-due' | 'invoice-history' | 'subscriptions' | 'annual-summary' | 'payment-options' | 'revenue-overview'

export default function BillingPage() {
  const [activeTab, setActiveTab] = useState<BillingTab>('invoices-due')

  const tabs = [
    { id: 'invoices-due' as BillingTab, label: 'Invoices Due' },
    { id: 'invoice-history' as BillingTab, label: 'Invoice History' },
    { id: 'subscriptions' as BillingTab, label: 'Subscriptions' },
    { id: 'annual-summary' as BillingTab, label: 'Annual Billing Summary' },
    { id: 'payment-options' as BillingTab, label: 'Payment Options' },
    { id: 'revenue-overview' as BillingTab, label: 'Revenue Overview' },
  ]

  const renderTabContent = () => {
    switch (activeTab) {
      case 'invoices-due':
        return <InvoicesDueTab />
      case 'invoice-history':
        return <InvoiceHistoryTab />
      case 'subscriptions':
        return <SubscriptionsTab />
      case 'annual-summary':
        return <AnnualBillingSummaryTab />
      case 'payment-options':
        return <PaymentOptionsTab />
      case 'revenue-overview':
        return <RevenueDashboardTab />
      default:
        return <InvoicesDueTab />
    }
  }

  return (
    <Layout>
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header title="Billing" />
        <div className="flex-1 overflow-y-auto">
          <div className="px-6 pt-6 pb-8">
            {/* Tabs */}
            <div className="border-b border-gray-200 mb-6">
              <nav className="flex gap-0" aria-label="Tabs">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    style={{
                      padding: '12px 0',
                      marginRight: 32,
                      borderTop: 'none', borderLeft: 'none', borderRight: 'none',
                      borderBottom: activeTab === tab.id ? '2px solid #035F9E' : '2px solid transparent',
                      color: activeTab === tab.id ? '#035F9E' : '#6B7280',
                      fontWeight: activeTab === tab.id ? 600 : 400,
                      background: 'none', cursor: 'pointer', fontSize: 14,
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </nav>
            </div>

            {/* Tab Content */}
            {renderTabContent()}
          </div>
        </div>
      </div>
    </Layout>
  )
}
