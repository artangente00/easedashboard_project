'use client'

import { useParams, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import Layout from '@/components/Layout'
import ClientTabs from '@/components/ClientTabs'
import NewClientOnboardingWizard from '@/components/onboarding/NewClientOnboardingWizard'
import { useClients } from '@/context/ClientContext'
import { useAuth } from '@/context/AuthContext'

// UUID pattern: 8-4-4-4-12 hex chars
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default function ClientDetailPage() {
  const params = useParams()
  const router = useRouter()
  const rawId = params.id as string
  const [resolvedId, setResolvedId] = useState<string>(rawId)
  const { getClient, refreshClients } = useClients()
  const { user } = useAuth()
  // Resolve slug to UUID if needed (progressive enhancement — doesn't break UUID routing)
  useEffect(() => {
    if (!UUID_PATTERN.test(rawId)) {
      fetch(`/api/clients/by-slug/${rawId}`)
        .then(r => r.json())
        .then(data => { if (data.id) setResolvedId(data.id) })
        .catch(() => { /* keep rawId as fallback */ })
    }
  }, [rawId])
  const clientId = resolvedId
  const client = getClient(clientId)
  const [clientStatus, setClientStatus] = useState<string | null>(null)
  const [isLoadingStatus, setIsLoadingStatus] = useState(true)
  const [clientData, setClientData] = useState<any>(null)
  const [isLoadingClient, setIsLoadingClient] = useState(false)

  // Fetch client directly from API if not in context
  useEffect(() => {
    if (clientId && clientId !== 'undefined' && !client && !isLoadingClient) {
      setIsLoadingClient(true)
      setIsLoadingStatus(true)
      fetch(`/api/clients/${clientId}`)
        .then(async (res) => {
          if (res.ok) {
            return res.json()
          }
          // Try to get error message from response
          let errorMessage = 'Client not found'
          try {
            const errorData = await res.json()
            errorMessage = errorData.error || errorMessage
          } catch {
            // If response is not JSON, use status text
            errorMessage = res.statusText || errorMessage
          }
          throw new Error(errorMessage)
        })
        .then((json) => {
          if (json.client || json) {
            const clientFromApi = json.client || json
            setClientData(clientFromApi)
            setClientStatus(clientFromApi.status)
            // Refresh context to include this client
            refreshClients()
            // If client is in onboarding, redirect to onboarding page
            if (clientFromApi.status === 'Onboarding') {
              router.replace(`/clients/${clientId}/onboarding`)
              return
            }
          }
          setIsLoadingStatus(false)
          setIsLoadingClient(false)
        })
        .catch((error) => {
          console.error('Error fetching client:', error)
          setIsLoadingStatus(false)
          setIsLoadingClient(false)
        })
    } else if (clientId && clientId !== 'undefined' && client) {
      // Client exists in context, set status from client data
      const status = (client as any).status || 'Active'
      setClientStatus(status)
      setIsLoadingStatus(false)
      setIsLoadingClient(false)
      
      // Also fetch fresh status from API to ensure it's up to date
      fetch(`/api/clients/${clientId}`)
        .then((res) => res.json())
        .then((json) => {
          if (json.client) {
            const freshStatus = json.client.status
            setClientStatus(freshStatus)
            // If client is in onboarding, redirect to onboarding page
            if (freshStatus === 'Onboarding') {
              router.replace(`/clients/${clientId}/onboarding`)
              return
            }
          }
        })
        .catch((error) => {
          console.error('Error fetching client status:', error)
          // Don't fail if status fetch fails, we already have client data
        })
    }
  }, [clientId, client, isLoadingClient, refreshClients, router])

  // All authenticated users can access all clients (role restrictions removed)
  
  // Use client from context or from API fetch
  const displayClient = client || clientData
  
  if (!displayClient && !isLoadingClient && !isLoadingStatus) {
    return (
      <Layout>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Client Not Found</h2>
            <p className="text-gray-600 dark:text-gray-400">The client you're looking for doesn't exist.</p>
          </div>
        </div>
      </Layout>
    )
  }

  // Show loading while checking status or loading client
  if (isLoadingStatus || isLoadingClient) {
    return (
      <Layout>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#035F9E] mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">Loading client...</p>
          </div>
        </div>
      </Layout>
    )
  }

  // If status is still Onboarding after loading, redirect (fallback)
  if (clientStatus === 'Onboarding') {
    router.replace(`/clients/${clientId}/onboarding`)
    return (
      <Layout>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-gray-600 dark:text-gray-400">Redirecting to onboarding...</p>
          </div>
        </div>
      </Layout>
    )
  }

  // Show full client profile for Active/Inactive clients
  // Only render if we have valid client data
  if (!displayClient || !clientId) {
    return (
      <Layout>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#035F9E] mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">Loading client data...</p>
          </div>
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="flex-1 flex flex-col overflow-hidden">
        <ClientTabs clientId={clientId} client={displayClient} />
      </div>
    </Layout>
  )
}

