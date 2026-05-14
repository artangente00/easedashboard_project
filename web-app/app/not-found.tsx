'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Home, ArrowLeft, Search } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import Layout from '@/components/Layout'

export default function NotFound() {
  const router = useRouter()
  const { isAuthenticated } = useAuth()
  const [countdown, setCountdown] = useState(5)

  // Auto-redirect to dashboard after 5 seconds
  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => {
        setCountdown(countdown - 1)
      }, 1000)
      return () => clearTimeout(timer)
    } else {
      if (isAuthenticated) {
        router.replace('/dashboard')
      } else {
        router.replace('/')
      }
    }
  }, [countdown, router, isAuthenticated])

  const content = (
    <div className="max-w-md w-full text-center">
      <div className="mb-8">
        <Search style={{ width: 48, height: 48, color: '#9CA3AF', margin: '0 auto 24px' }} />
        <h1 style={{ fontSize: 24, fontWeight: 700, color: '#111827', marginBottom: 8 }}>404</h1>
        <h2 style={{ fontSize: 18, fontWeight: 600, color: '#374151', marginBottom: 8 }}>
          Page Not Found
        </h2>
        <p style={{ fontSize: 14, color: '#6B7280', marginBottom: 8 }}>
          The page you're looking for doesn't exist or has been moved.
        </p>
        <p style={{ fontSize: 13, color: '#9CA3AF', marginBottom: 32 }}>
          Redirecting to {isAuthenticated ? 'dashboard' : 'home'} in {countdown} second{countdown !== 1 ? 's' : ''}...
        </p>
      </div>

      <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
        <button
          onClick={() => router.back()}
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            padding: '0 16px', height: 36, fontSize: 13, fontWeight: 500,
            background: 'white', color: '#374151',
            border: '1px solid #D1D5DB', borderRadius: 6,
            cursor: 'pointer',
          }}
        >
          <ArrowLeft style={{ width: 16, height: 16 }} />
          Go Back
        </button>
        <Link
          href={isAuthenticated ? '/dashboard' : '/'}
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            padding: '0 16px', height: 36, fontSize: 13, fontWeight: 500,
            background: '#035F9E', color: 'white',
            border: 'none', borderRadius: 6,
            textDecoration: 'none',
          }}
        >
          <Home style={{ width: 16, height: 16 }} />
          Go to {isAuthenticated ? 'Dashboard' : 'Home'}
        </Link>
      </div>
    </div>
  )

  return (
    <div style={{ minHeight: '100vh', background: '#F9FAFB', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      {isAuthenticated ? (
        <Layout>
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 32 }}>
            {content}
          </div>
        </Layout>
      ) : (
        content
      )}
    </div>
  )
}
