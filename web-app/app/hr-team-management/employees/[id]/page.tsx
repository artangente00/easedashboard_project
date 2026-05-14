'use client'

import { useState, useEffect } from 'react'
import Layout from '@/components/Layout'
import Header from '@/components/Header'
import EmployeeDetailView from '@/components/hr/EmployeeDetailView'

export default function EmployeeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const [employeeId, setEmployeeId] = useState<string>('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadParams() {
      const resolved = await params
      setEmployeeId(resolved.id)
      setLoading(false)
    }
    loadParams()
  }, [params])

  if (loading) {
    return (
      <Layout>
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header title="Employee Details" />
          <div className="flex-1 overflow-y-auto p-8">
            <div className="max-w-7xl mx-auto">Loading...</div>
          </div>
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header title="Employee Details" />
        <div className="flex-1 overflow-y-auto px-6 py-6">
            <EmployeeDetailView employeeId={employeeId} />
        </div>
      </div>
    </Layout>
  )
}

