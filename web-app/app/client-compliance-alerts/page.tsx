'use client'

import { useState } from 'react'
import Layout from '@/components/Layout'
import Header from '@/components/Header'
import ComposeAlertTab from './components/ComposeAlertTab'
import AlertHistoryTab from './components/AlertHistoryTab'
import { Plus } from 'lucide-react'

export default function ClientComplianceAlertsPage() {
  const [activeTab, setActiveTab] = useState<'compose' | 'history'>('compose')
  const [resetForm, setResetForm] = useState(0)

  const handleResetForm = () => {
    // Reset form by changing the key, which forces React to remount the component
    setActiveTab('compose')
    setResetForm(prev => prev + 1)
  }

  return (
    <Layout>
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header 
          title="Client Compliance Alerts"
          subtitle="Send targeted regulatory and compliance updates to clients based on their licenses and states."
          logo={undefined}
        />
        <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-8 py-4 flex items-center justify-between">
          <div className="flex gap-1 border-b border-gray-200 dark:border-gray-700">
            <button
              onClick={() => setActiveTab('compose')}
              className={`px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === 'compose'
                  ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              Compose Alert
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === 'history'
                  ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-600 dark:border-blue-400'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
              }`}
            >
              Alert History
            </button>
          </div>
          {activeTab === 'compose' && (
            <button
              onClick={handleResetForm}
              className="flex items-center gap-2 px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition-colors text-sm font-medium"
              title="Reset form to start a new alert"
            >
              <Plus className="w-4 h-4" />
              Reset Form
            </button>
          )}
        </div>
        <div className="flex-1 overflow-y-auto p-8">
          {activeTab === 'compose' ? (
            <ComposeAlertTab key={resetForm} onAlertSent={() => {
              setActiveTab('history')
              // Trigger refresh of history tab
              setResetForm(prev => prev + 1)
            }} />
          ) : (
            <AlertHistoryTab refreshTrigger={resetForm} />
          )}
        </div>
      </div>
    </Layout>
  )
}





