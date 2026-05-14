'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import Logo from '@/components/Logo'

export default function EaseSignupBlockedPage() {
  const router = useRouter()
  const { user, isLoading, isAuthenticated } = useAuth()

  useEffect(() => {
    // If user is not loaded or not signed in, redirect to login
    if (!isLoading && !isAuthenticated) {
      router.push('/login')
    }
  }, [isAuthenticated, isLoading, router])

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white dark:bg-gray-900">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-900 dark:to-gray-800 px-4">
      <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8">
        <div className="flex flex-col items-center text-center space-y-6">
          {/* Logo */}
          <div className="mb-4">
            <Logo size="lg" />
          </div>

          {/* Error Icon */}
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
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>

          {/* Title */}
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
              Access Requires Invitation
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              EASE team members must be invited by an administrator
            </p>
          </div>

          {/* Message */}
          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4 w-full">
            <p className="text-sm text-yellow-800 dark:text-yellow-200">
              <strong>Your account has been created</strong>, but you need to be invited by an EASE administrator before you can access the system.
            </p>
          </div>

          {/* Instructions */}
          <div className="text-left w-full space-y-3">
            <h2 className="font-semibold text-gray-900 dark:text-white">What to do next:</h2>
            <ol className="list-decimal list-inside space-y-2 text-sm text-gray-600 dark:text-gray-400">
              <li>Contact your EASE administrator</li>
              <li>Request an invitation to be sent to your email</li>
              <li>Once invited, you'll receive an email with access instructions</li>
              <li>Sign in again after receiving the invitation</li>
            </ol>
          </div>

          {/* Contact Info */}
          <div className="w-full pt-4 border-t border-gray-200 dark:border-gray-700">
            <p className="text-xs text-gray-500 dark:text-gray-500">
              Need help? Contact your EASE administrator or support team.
            </p>
          </div>

          {/* Sign Out Button */}
          <button
            onClick={() => {
              window.location.href = '/login'
            }}
            className="w-full mt-4 px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
          >
            Return to Sign In
          </button>
        </div>
      </div>
    </div>
  )
}
