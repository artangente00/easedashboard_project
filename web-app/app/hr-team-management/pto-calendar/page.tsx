'use client'

import Layout from '@/components/Layout'
import Header from '@/components/Header'
import PTOCalendarView from '@/components/hr/pto/PTOCalendarView'

export default function PTOCalendarPage() {
  return (
    <Layout>
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header
          title="PTO Calendar"
          subtitle="View and manage all employee time off requests"
        />
        <div className="flex-1 overflow-y-auto px-6 py-6">
            <PTOCalendarView />
        </div>
      </div>
    </Layout>
  )
}


