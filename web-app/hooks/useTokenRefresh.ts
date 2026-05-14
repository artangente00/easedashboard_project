'use client'
import { useEffect, useRef } from 'react'

// Refresh 5 minutes before expiry
const REFRESH_BEFORE_EXPIRY_MS = 5 * 60 * 1000

function getTokenExpiry(): number | null {
  if (typeof document === 'undefined') return null
  const match = document.cookie.match(/cognitoTokenExpiry=(\d+)/)
  return match ? parseInt(match[1] ?? '0') : null
}

export function useTokenRefresh() {
  const timerRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    const scheduleRefresh = () => {
      const expiry = getTokenExpiry()
      if (!expiry) return

      const now = Date.now()
      const refreshAt = expiry - REFRESH_BEFORE_EXPIRY_MS
      const delay = Math.max(0, refreshAt - now)

      if (timerRef.current) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(async () => {
        try {
          const resp = await fetch('/api/auth/refresh', { method: 'POST' })
          if (resp.ok) {
            const data = await resp.json()
            const expiresIn = (data.expiresIn || 3600) * 1000
            const newExpiry = Date.now() + expiresIn
            document.cookie = `cognitoTokenExpiry=${newExpiry}; path=/; SameSite=Strict`
            scheduleRefresh()
          } else {
            window.location.href = '/login'
          }
        } catch {
          window.location.href = '/login'
        }
      }, delay)
    }

    scheduleRefresh()
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])
}
