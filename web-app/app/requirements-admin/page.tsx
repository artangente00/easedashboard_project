'use client'

import Layout from '@/components/Layout'
import Header from '@/components/Header'
import RequirementsAdmin from '@/components/admin/RequirementsAdmin'
import { useAuth } from '@/context/AuthContext'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

export default function RequirementsAdminPage() {
  const { user, isLoading } = useAuth()
  const router = useRouter()
  const userRole = user?.role
  const isAdmin = userRole === 'super_admin' || userRole === 'admin' || user?.isEaseTeam

  useEffect(() => {
    if (isLoading) return
    if (user && !isAdmin) {
      router.push('/dashboard')
    }
  }, [isLoading, user, isAdmin, router])

  if (isLoading || !isAdmin) {
    return null
  }

  return (
    <Layout>
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header title="Requirements Admin" subtitle="Manage licensing config tables" />
        <div className="flex-1 overflow-y-auto">
          <RequirementsAdmin />
        </div>
      </div>
    </Layout>
  )
}
