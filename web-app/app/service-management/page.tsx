'use client'

import { Suspense } from 'react'
import Layout from '@/components/Layout'
import Header from '@/components/Header'
import ServiceManagementClient from './ServiceManagementClient'

export default function ServiceManagementPage() {
  return (
    <Layout>
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header 
          title="Service Management" 
          subtitle="Manage service fees by state for each service"
        />
        <div className="flex-1 overflow-y-auto p-8">
          <Suspense fallback={<div className="flex items-center justify-center py-12"><div className="text-gray-500">Loading...</div></div>}>
            <ServiceManagementClient />
          </Suspense>
        </div>
      </div>
    </Layout>
  )
}
