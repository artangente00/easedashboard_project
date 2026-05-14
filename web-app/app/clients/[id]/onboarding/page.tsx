'use client'

import { useParams, useRouter } from 'next/navigation'
import Layout from '@/components/Layout'
import NewClientOnboardingWizard from '@/components/onboarding/NewClientOnboardingWizard'
import { useClients } from '@/context/ClientContext'

export default function ClientOnboardingPage() {
  const params = useParams()
  const router = useRouter()
  const clientId = params.id as string
  const { refreshClients } = useClients()

  // Show the wizard immediately - it will handle:
  // 1. Loading existing onboarding data
  // 2. Resuming from the last incomplete step
  // 3. Pre-populating all previously entered data
  return (
    <Layout>
      <NewClientOnboardingWizard
        clientId={clientId}
        onComplete={async (id) => {
          // Refresh clients to get updated status
          await refreshClients()
          // Redirect to full client profile
          router.push(`/clients/${id}`)
        }}
        onCancel={() => {
          router.push('/clients')
        }}
      />
    </Layout>
  )
}

