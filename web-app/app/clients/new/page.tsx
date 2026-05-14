import { Suspense } from 'react'
import Layout from '@/components/Layout'
import NewClientOnboardingPageClient from './NewClientOnboardingPageClient'

export default function NewClientOnboardingPage() {
  return (
    <Layout>
      <Suspense fallback={
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto px-8 py-6">
            <div className="flex items-center justify-center py-16">
              <div className="text-center">
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-500 mx-auto mb-3" />
                <p className="text-gray-600 dark:text-gray-400">Loading...</p>
              </div>
            </div>
          </div>
        </div>
      }>
        <NewClientOnboardingPageClient />
      </Suspense>
    </Layout>
  )
}
