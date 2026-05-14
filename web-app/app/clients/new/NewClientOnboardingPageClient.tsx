'use client'

import { useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import NewClientOnboardingWizard from '@/components/onboarding/NewClientOnboardingWizard'
import { useClients } from '@/context/ClientContext'

export default function NewClientOnboardingPageClient() {
  const router = useRouter()
  const { refreshClients } = useClients()

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <div className="flex-1 overflow-y-auto">
        <div className="w-full px-6 py-6">
          {/* Back Button */}
          <button
            onClick={() => router.push('/clients')}
            className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Clients</span>
          </button>

          {/* Wizard Content */}
          <NewClientOnboardingWizard
            asPage={true}
            onComplete={async (clientId) => {
              await refreshClients()
              router.push(`/clients/${clientId}`)
            }}
            onCancel={() => {
              router.push('/clients')
            }}
          />
        </div>
      </div>
    </div>
  )
}
