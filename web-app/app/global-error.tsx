'use client'

import { useEffect } from 'react'
import { AlertCircle, RefreshCw } from 'lucide-react'
import * as Sentry from '@sentry/nextjs'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('Global application error:', error)
    // Report to Sentry — global-error fires for crashes that escape the
    // root layout, the most severe failure mode. Pre-fix it only
    // console.errored (2026-05-06 audit finding #4).
    Sentry.captureException(error, {
      tags: { route: 'app/global-error.tsx', digest: error.digest ?? 'none' },
    })
  }, [error])

  return (
    <html>
      <body>
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
          <div className="max-w-md w-full text-center">
            <div className="mb-8">
              <div className="inline-flex items-center justify-center w-24 h-24 bg-red-100 dark:bg-red-900/20 rounded-full mb-6">
                <AlertCircle className="w-12 h-12 text-red-600 dark:text-red-400" />
              </div>
              <h1 className="text-2xl font-semibold text-gray-800 dark:text-gray-200 mb-2">
                Application Error
              </h1>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                A critical error occurred. Please refresh the page.
              </p>
              {error.digest && (
                <p className="text-xs text-gray-500 dark:text-gray-500 mb-4">
                  Error ID: {error.digest}
                </p>
              )}
            </div>
            
            <button
              onClick={reset}
              className="flex items-center justify-center gap-2 px-6 py-3 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg transition-colors font-medium mx-auto"
            >
              <RefreshCw className="w-5 h-5" />
              Try again
            </button>
          </div>
        </div>
      </body>
    </html>
  )
}





