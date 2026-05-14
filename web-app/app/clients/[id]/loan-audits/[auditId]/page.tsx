'use client'

import { useParams, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import Layout from '@/components/Layout'
import Header from '@/components/Header'
import { useClients } from '@/context/ClientContext'
import LoanAuditDetailView from '@/components/tools/LoanAuditDetailView'

export default function LoanAuditDetailPage() {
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
        const response = await fetch(`/api/clients/${clientId}/loan-audits/${auditId}`)
        if (response.ok) {
          setAuditExists(true)
        }
      } catch (error) {
        console.error('Error checking audit:', error)
      } finally {
        setIsLoading(false)
      }
    }
    if (auditId && clientId) {
      checkAudit()
    } else {
      setIsLoading(false)
    }
  }, [auditId, clientId])

  if (isLoading) {
    return (
      <Layout>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#035F9E] mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">Loading audit...</p>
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
        <div className="flex-1 overflow-y-auto p-8">
          <div className="flex items-center gap-4 mb-6">
            <button
              onClick={() => router.push(`/clients/${clientId}?tab=loan-audits`)}
              className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
            >
              <span>←</span>
              <span>Back to Loan Audits</span>
            </button>
          </div>
          <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Loan Audit Not Found</h2>
            <p className="text-gray-600 dark:text-gray-400 mb-4">
              The loan audit you are looking for does not exist.
            </p>
            <button
              onClick={() => router.push(`/clients/${clientId}/services/loan-audits`)}
              className="px-4 py-2 bg-[#035F9E] text-white rounded-lg hover:bg-blue-700"
            >
              Back to Loan Audits
            </button>
          </div>
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="flex-1 overflow-y-auto p-8">
        <div className="flex items-center gap-4 mb-6">
          <button
            onClick={() => router.push(`/clients/${clientId}/services/loan-audits`)}
            className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
          >
            <span>←</span>
            <span>Back to Services & Audit Tools</span>
          </button>
        </div>
        <LoanAuditDetailView clientId={clientId} auditId={auditId} />
      </div>
    </Layout>
  )
}



