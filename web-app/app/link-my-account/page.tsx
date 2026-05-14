'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

export default function LinkMyAccountPage() {
  const router = useRouter()
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading')
  const [message, setMessage] = useState('Linking your account...')
  const [userData, setUserData] = useState<any>(null)

  useEffect(() => {
    async function linkAccount() {
      try {
        // Try the simple endpoint first, fallback to regular one
        let response = await fetch('/api/users/link-me-simple', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
        })
        
        // If simple endpoint fails, try the regular one
        if (!response.ok) {
          response = await fetch('/api/users/link-me', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
          })
        }

        if (!response.ok) {
          const errorText = await response.text()
          let errorData
          try {
            errorData = JSON.parse(errorText)
          } catch {
            errorData = { error: errorText || `HTTP ${response.status}: ${response.statusText}` }
          }
          setStatus('error')
          setMessage(errorData.error || errorData.message || 'Failed to link account')
          return
        }

        const data = await response.json()

        if (data.user) {
          setStatus('success')
          setMessage('Account linked successfully!')
          setUserData(data.user)
          
          // Redirect to dashboard after 2 seconds
          setTimeout(() => {
            router.push('/dashboard')
          }, 2000)
        } else {
          setStatus('error')
          setMessage(data.error || data.message || 'Failed to link account')
        }
      } catch (error: any) {
        console.error('Error linking account:', error)
        setStatus('error')
        setMessage(error.message || 'An error occurred while linking your account')
      }
    }

    linkAccount()
  }, [router])

  return (
    <div
      className="min-h-screen flex items-center justify-center relative overflow-hidden"
      style={{ background: 'linear-gradient(135deg, #035F9E 0%, #1B3A5C 60%, #0F172A 100%)' }}
    >
      <div className="relative z-10 w-full max-w-md px-6 py-8">
        <div className="bg-white/95 dark:bg-gray-800/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-gray-200/20 dark:border-gray-700/30 p-8 relative">
          <div className="flex flex-col items-center text-center space-y-6">
            {/* Logo - Use EASE logo for link-my-account page */}
            <div className="flex flex-col items-center justify-center mb-6">
              <div className="w-64 h-auto relative flex items-center justify-center">
                <img
                  src="/ease-logo.png"
                  alt="EASE Compliance Advisors Logo"
                  className="object-contain"
                  style={{ width: 'auto', height: 'auto', maxWidth: '100%' }}
                />
              </div>
            </div>

          {/* Status Icon */}
          {status === 'loading' && (
            <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
          )}

          {status === 'success' && (
            <div className="w-16 h-16 bg-green-100 dark:bg-green-900/20 rounded-full flex items-center justify-center">
              <svg
                className="w-8 h-8 text-green-600 dark:text-green-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
          )}

          {status === 'error' && (
            <div className="w-16 h-16 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center">
              <svg
                className="w-8 h-8 text-red-600 dark:text-red-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </div>
          )}

          {/* Message */}
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
              {status === 'loading' && 'Linking Account...'}
              {status === 'success' && 'Success!'}
              {status === 'error' && 'Error'}
            </h1>
            <p className="text-gray-600 dark:text-gray-400">{message}</p>
          </div>

          {/* User Data */}
          {status === 'success' && userData && (
            <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-4 w-full text-left">
              <p className="text-sm text-green-800 dark:text-green-200 space-y-1">
                <div><strong>Email:</strong> {userData.email}</div>
                <div><strong>Role:</strong> {userData.role}</div>
                <div><strong>EASE Team:</strong> {userData.is_ease_team ? 'Yes' : 'No'}</div>
                <div><strong>Cognito sub:</strong> {userData.cognito_sub?.substring(0, 20)}...</div>
              </p>
            </div>
          )}

          {/* Redirect Message */}
          {status === 'success' && (
            <p className="text-sm text-gray-500 dark:text-gray-500">
              Redirecting to dashboard...
            </p>
          )}

          {/* Error Details */}
          {status === 'error' && (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 w-full">
              <p className="text-sm text-red-800 dark:text-red-200">
                {message}
              </p>
              <button
                onClick={() => window.location.reload()}
                className="mt-4 w-full px-4 py-2 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-lg hover:bg-red-200 dark:hover:bg-red-900/40 transition-colors"
              >
                Try Again
              </button>
            </div>
          )}
          </div>
        </div>
      </div>
    </div>
  )
}

