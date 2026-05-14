'use client'

import { useEffect } from 'react'
import { AlertCircle, RefreshCw, Home } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import * as Sentry from '@sentry/nextjs'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('Application error:', error)
    // Chunk loading failures (stale deploy) — auto-reload to get fresh
    // chunks, but only ONCE. Pre-fix the reload had no backoff: if the
    // CDN kept serving the stale chunk (cache invalidation lag, edge
    // node caching) we'd loop the user forever (audit F-209 / 2026-05-06
    // #25). sessionStorage gates retries to one; after that the user
    // sees the manual error UI and Sentry gets the event.
    const isChunkError =
      error.message?.includes('Loading chunk') ||
      error.message?.includes('Failed to fetch dynamically imported module') ||
      error.name === 'ChunkLoadError'
    if (isChunkError) {
      const RETRY_KEY = 'chunk-load-retry-count'
      const retries = Number(sessionStorage.getItem(RETRY_KEY) || '0')
      if (retries < 1) {
        sessionStorage.setItem(RETRY_KEY, String(retries + 1))
        window.location.reload()
        return
      }
      // Retry budget exhausted — fall through to Sentry + manual UI.
      Sentry.captureException(error, {
        tags: {
          route: 'app/error.tsx',
          digest: error.digest ?? 'none',
          chunk_retry_exhausted: 'true',
        },
      })
      return
    }
    // Report non-chunk errors to Sentry — pre-fix this only console.errored
    // and the production crash never surfaced (2026-05-06 audit finding #4).
    Sentry.captureException(error, {
      tags: { route: 'app/error.tsx', digest: error.digest ?? 'none' },
    })
  }, [error])

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full text-center">
        <div className="mb-8">
          <div className="inline-flex items-center justify-center w-24 h-24 bg-red-100 dark:bg-red-900/20 rounded-full mb-6">
            <AlertCircle className="w-12 h-12 text-red-600 dark:text-red-400" />
          </div>
          <h1 className="text-2xl font-semibold text-gray-800 dark:text-gray-200 mb-2">
            Something went wrong!
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mb-4">
            {error.message || 'An unexpected error occurred'}
          </p>
          {error.digest && (
            <p className="text-xs text-gray-500 dark:text-gray-500 mb-4">
              Error ID: {error.digest}
            </p>
          )}
        </div>
        
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button
            onClick={reset}
            className="flex items-center justify-center gap-2 px-6 py-3 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg transition-colors font-medium"
          >
            <RefreshCw className="w-5 h-5" />
            Try again
          </button>
          <Link
            href="/"
            className="flex items-center justify-center gap-2 px-6 py-3 bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-900 dark:text-white rounded-lg transition-colors font-medium"
          >
            <Home className="w-5 h-5" />
            Go to Home
          </Link>
        </div>
      </div>
    </div>
  )
}





