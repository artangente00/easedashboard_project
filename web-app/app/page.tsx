'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

export default function Home() {
  const router = useRouter()
  const [redirected, setRedirected] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // Set default admin user if not already set
    if (typeof window !== 'undefined' && !redirected) {
      try {
        const stored = localStorage.getItem('user')
        if (!stored) {
          const defaultUser = {
            id: '1',
            username: 'admin',
            email: 'admin@easecompliance.com',
            firstName: 'Admin',
            lastName: 'User',
            role: 'admin',
            title: 'Administrator',
            department: 'IT'
          }
          localStorage.setItem('user', JSON.stringify(defaultUser))
        }
        
        setRedirected(true)
        // Use Next.js router for navigation
        router.replace('/dashboard')
      } catch (error: any) {
        console.error('Error initializing user:', error)
        setError(error.message || 'Unknown error')
        // Still redirect even on error
        setRedirected(true)
        router.replace('/dashboard')
      }
    }
  }, [router, redirected])

  // Fallback: if redirect doesn't work after 2 seconds, force it
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (typeof window !== 'undefined' && window.location.pathname === '/') {
        window.location.href = '/dashboard'
      }
    }, 2000)
    return () => clearTimeout(timeout)
  }, [])

  // Show loading state while redirecting
  return (
    <div className="min-h-screen flex items-center justify-center bg-white dark:bg-gray-900">
      <div className="text-center">
        {error ? (
          <>
            <p className="text-red-600 dark:text-red-400 mb-4">Error: {error}</p>
            <a href="/dashboard" className="text-blue-600 hover:underline">Go to Dashboard</a>
          </>
        ) : (
          <>
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">Redirecting to dashboard...</p>
            <p className="text-sm text-gray-500 dark:text-gray-500 mt-2">
              <a href="/dashboard" className="text-blue-600 hover:underline">Click here if not redirected</a>
            </p>
          </>
        )}
      </div>
    </div>
  )
}

