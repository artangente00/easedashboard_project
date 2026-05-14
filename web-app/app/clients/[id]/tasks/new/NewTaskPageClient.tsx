'use client'

import { useParams, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import AddEditTaskPage from '@/app/tasks/components/AddEditTaskPage'
import { useClients } from '@/context/ClientContext'
import { useAuth } from '@/context/AuthContext'

export default function NewTaskPageClient() {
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
        taskContext: 'client-service-order', // Set to client-service-order context
        assigneeId: user.id || '',
        assigneeName: user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : '',
      })
    }
  }, [client, clientId, user])

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <AddEditTaskPage
        initialData={initialData}
        lockClient={true}
        lockAssignee={false}
        redirectPath={`/clients/${clientId}?tab=tasks`}
      />
    </div>
  )
}
