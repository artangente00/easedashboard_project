'use client'

import { useRouter } from 'next/navigation'
import { CheckCircle, ArrowLeft } from 'lucide-react'

export default function MigrateClientsPage() {
  const router = useRouter()

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
      <div className="max-w-2xl w-full bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8">
        <div className="mb-6">
          <button
            onClick={() => router.push('/dashboard')}
            className="flex items-center gap-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </button>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Client Migration
          </h1>
        </div>

        <div className="p-4 rounded-lg bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800">
          <div className="flex items-start gap-3">
            <CheckCircle className="w-6 h-6 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-medium text-green-800 dark:text-green-400">
                Migration Complete
              </p>
              <p className="text-sm mt-1 text-green-600 dark:text-green-500">
                Client data has been migrated to the FastAPI backend. This migration page is no longer active.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6">
          <button
            onClick={() => router.push('/clients')}
            className="w-full px-6 py-3 bg-green-600 text-white rounded-lg font-medium hover:bg-green-700 transition-colors"
          >
            View Clients
          </button>
        </div>

        <div className="mt-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
          <p className="text-sm text-yellow-800 dark:text-yellow-400">
            <strong>Note:</strong> This page can be safely removed from the codebase. All client data is now managed through the FastAPI backend.
          </p>
        </div>
      </div>
    </div>
  )
}
