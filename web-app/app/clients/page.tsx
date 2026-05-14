'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Layout from '@/components/Layout'
import Header from '@/components/Header'
import MetricsPanel from '@/components/MetricsPanel'
import ClientsList from '@/components/ClientsList'
import { useClients } from '@/context/ClientContext'
import { useAuth } from '@/context/AuthContext'

export default function ClientsPage() {
  const router = useRouter()
  const { refreshClients } = useClients()
  const { user, isAuthenticated } = useAuth()

  // No authentication check - everyone can access
  useEffect(() => {
    // Ensure user is set up - if not, set default user
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('user')
      if (!stored) {
        const defaultUser = {
          id: '1',
          username: 'admin',
          email: 'admin@easecompliance.com',
          firstName: 'Admin',
          lastName: 'User',
          role: 'admin',
          title: 'Administrator',
          department: 'IT'
        }
        localStorage.setItem('user', JSON.stringify(defaultUser))
      }
    }
    
    // Note: ClientContext already loads clients on mount, so we don't need to refresh here
    // Only refresh if we specifically need to catch updates (e.g., after navigation)
    // refreshClients()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <Layout>
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header 
          title="Clients" 
          subtitle="Manage and review all client risk assessments and audits."
        />
        <div className="flex-1 overflow-y-auto p-8">
          <ClientsList />
        </div>
      </div>
    </Layout>
  )
}

