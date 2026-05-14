'use client'

import { useRouter } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'

interface BackButtonProps {
  fallbackHref?: string
  label?: string
}

export default function BackButton({ fallbackHref = '/clients', label = 'Back' }: BackButtonProps) {
  const router = useRouter()

  const handleBack = () => {
    if (window.history.length > 1) {
      router.back()
    } else {
      router.push(fallbackHref)
    }
  }

  return (
    <button
      onClick={handleBack}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '6px 12px',
        fontSize: 13,
        fontWeight: 500,
        color: '#1B3A5C',
        background: 'white',
        border: '1px solid #e5e7eb',
        borderRadius: 6,
        cursor: 'pointer',
        fontFamily: 'Inter, sans-serif',
        margin: '12px 0 0 0',
        transition: 'background 0.15s',
      }}
      onMouseEnter={e => (e.currentTarget.style.background = '#F8FAFC')}
      onMouseLeave={e => (e.currentTarget.style.background = 'white')}
    >
      <ArrowLeft size={14} />
      {label}
    </button>
  )
}
