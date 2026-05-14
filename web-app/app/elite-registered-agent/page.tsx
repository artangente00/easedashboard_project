'use client'

import { Suspense } from 'react'
import Layout from '@/components/Layout'
import Header from '@/components/Header'
import EliteRegisteredAgentView from '@/components/elite-registered-agent/EliteRegisteredAgentView'

export default function EliteRegisteredAgentPage() {
  return (
    <Layout>
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header 
          title="Elite Registered Agent" 
          subtitle="Manage registered agent services for all clients"
        />
        <div className="flex-1 overflow-y-auto px-6 py-6">
          <Suspense fallback={<div className="flex items-center justify-center py-12"><div className="text-gray-500">Loading...</div></div>}>
            <EliteRegisteredAgentView />
          </Suspense>
        </div>
      </div>
    </Layout>
  )
}
