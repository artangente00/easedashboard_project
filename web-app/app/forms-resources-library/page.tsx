'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Layout from '@/components/Layout'
import { useAuth } from '@/context/AuthContext'
import FormsResourcesLibraryView from '@/components/tools/FormsResourcesLibraryView'

export default function FormsResourcesLibraryPage() {
  const { user } = useAuth()
  const router = useRouter()

  // If user is a client user, redirect to their client's forms resources tab
  useEffect(() => {
    if (user && user.clientId && !user.isEaseTeam) {
      router.push(`/clients/${user.clientId}?tab=forms-resources`)
    }
  }, [user, router])

  // If client user, show loading (will redirect)
  if (user && user.clientId && !user.isEaseTeam) {
    return (
      <Layout>
        <div className="flex-1 overflow-y-auto">
          <div className="px-6 py-6">
            <div className="text-center text-gray-600 dark:text-gray-400">
              Redirecting...
            </div>
          </div>
        </div>
      </Layout>
    )
  }

  // EASE team sees company-wide library
  return (
    <Layout>
      <div className="flex-1 overflow-y-auto">
        <FormsResourcesLibraryView />
      </div>
    </Layout>
  )
}
