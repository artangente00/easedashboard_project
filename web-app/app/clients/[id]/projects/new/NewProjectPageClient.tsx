'use client'

import { useParams, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import AddProjectPage from '@/app/projects/components/AddProjectPage'
import { useClients } from '@/context/ClientContext'
import { useAuth } from '@/context/AuthContext'

export default function NewProjectPageClient() {
  const params = useParams()
  const router = useRouter()
  const clientId = params.id as string
  const { getClient } = useClients()
  const { user } = useAuth()
  const client = getClient(clientId)
  const [initialData, setInitialData] = useState<any>(null)

  useEffect(() => {
    if (client && clientId && user) {
      setInitialData({
        clientId: clientId,
        clientName: client.name || '',
        projectOwnerId: user.id || '',
        projectOwnerName: user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : '',
      })
    }
  }, [client, clientId, user])

  const handleSuccess = () => {
    // Navigate back to the client's projects tab
    router.push(`/clients/${clientId}?tab=projects`)
    router.refresh()
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <AddProjectPage 
        initialData={initialData}
        canEdit={true}
        onSuccess={handleSuccess}
        redirectPath={`/clients/${clientId}?tab=projects`}
        lockClient={true}
      />
    </div>
  )
}
