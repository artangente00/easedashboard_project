'use client'

import { useParams, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import Layout from '@/components/Layout'
import Header from '@/components/Header'
import { useClients } from '@/context/ClientContext'
import TrainingAuditWizard from '@/components/tools/TrainingAuditWizard'

export default function EditTrainingAuditPage() {
  const params = useParams()
  const router = useRouter()
  const clientId = params.id as string
  const auditId = params.auditId as string
  const { getClient } = useClients()
  const client = getClient(clientId)
  const [isLoading, setIsLoading] = useState(true)
  const [auditExists, setAuditExists] = useState(false)

  useEffect(() => {
    const checkAudit = async () => {
      try {
        const response = await fetch(`/api/training-audits/${auditId}`)
        if (response.ok) {
          setAuditExists(true)
        }
      } catch (error) {
        console.error('Error checking audit:', error)
      } finally {
        setIsLoading(false)
      }
    }
    if (auditId) {
      checkAudit()
    } else {
      setIsLoading(false)
    }
  }, [auditId])

  if (isLoading) {
    return (
      <Layout>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-gray-600 dark:text-gray-400">Loading...</p>
          </div>
        </div>
      </Layout>
    )
  }

  if (!client) {
    return (
      <Layout>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Client Not Found</h2>
            <p className="text-gray-600 dark:text-gray-400">
              The client you are looking for does not exist.
            </p>
          </div>
        </div>
      </Layout>
    )
  }

  if (!auditExists && auditId) {
    return (
      <Layout>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Training Audit Not Found</h2>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              The training audit you are looking for does not exist.
            </p>
            <button
              onClick={() => router.push(`/clients/${clientId}/training-audits`)}
              className="px-4 py-2 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg"
            >
              Back to Training Audits
            </button>
          </div>
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header
          title="Training Audit"
          subtitle={`Service for ${client.name}`}
          logo={client.logo}
          logoAlt={`${client.name} Logo`}
          clientId={clientId}
        />
        <div className="flex-1 overflow-y-auto p-8">
          <TrainingAuditWizard clientId={clientId} auditId={auditId} />
        </div>
      </div>
    </Layout>
  )
}

