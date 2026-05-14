'use client'

import { useParams } from 'next/navigation'
import Layout from '@/components/Layout'
import Header from '@/components/Header'
import { useClients } from '@/context/ClientContext'
import I9IssueDetailView from '@/components/tools/I9IssueDetailView'

export default function I9IssueDetailPageRoute() {
  const params = useParams()
  const clientId = params.id as string
  const auditId = params.auditId as string
  const issueId = params.issueId as string
  const { getClient } = useClients()
  const client = getClient(clientId)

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

  return (
    <Layout>
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header
          title="I-9 Issue Detail"
          subtitle={`Service for ${client.name}`}
          logo={client.logo}
          logoAlt={`${client.name} Logo`}
          clientId={clientId}
        />
        <div className="flex-1 overflow-y-auto p-8">
          <I9IssueDetailView auditId={auditId} issueId={issueId} clientId={clientId} />
        </div>
      </div>
    </Layout>
  )
}



