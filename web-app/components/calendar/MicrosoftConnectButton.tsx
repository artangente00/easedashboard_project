'use client'

import { useState, useEffect } from 'react'
import { Link2, Link2Off, Loader2 } from 'lucide-react'

interface MicrosoftConnectButtonProps {
  onStatusChange?: (connected: boolean) => void
}

export default function MicrosoftConnectButton({ onStatusChange }: MicrosoftConnectButtonProps) {
  const [connected, setConnected] = useState(false)
  const [loading, setLoading] = useState(true)
  const [connecting, setConnecting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    checkStatus()
  }, [])

  async function checkStatus() {
    try {
      const res = await fetch('/api/microsoft/status')
      if (!res.ok) {
        setConnected(false)
        onStatusChange?.(false)
        return
      }
      const data = await res.json()
      setConnected(data.connected || false)
      onStatusChange?.(data.connected || false)
    } catch {
      setConnected(false)
      onStatusChange?.(false)
    } finally {
      setLoading(false)
    }
  }

  async function handleConnect() {
    setConnecting(true)
    setError('')
    try {
      const res = await fetch('/api/microsoft/auth-url')
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}))
        throw new Error(errData.error || `Server error (${res.status})`)
      }
      const data = await res.json()
      if (!data.url) {
        throw new Error('No OAuth URL returned from server')
      }

      // Open OAuth popup
      const width = 600
      const height = 700
      const left = window.screenX + (window.outerWidth - width) / 2
      const top = window.screenY + (window.outerHeight - height) / 2
      const popup = window.open(
        data.url,
        'microsoft-oauth',
        `width=${width},height=${height},left=${left},top=${top},toolbar=no,menubar=no`
      )

      if (!popup) {
        throw new Error('Popup was blocked. Please allow popups for this site and try again.')
      }

      // Poll for popup close (OAuth redirect will close it)
      const interval = setInterval(() => {
        if (popup?.closed) {
          clearInterval(interval)
          setConnecting(false)
          checkStatus()
        }
      }, 1000)

      // Timeout after 5 minutes
      setTimeout(() => {
        clearInterval(interval)
        setConnecting(false)
      }, 300000)
    } catch (e: any) {
      console.error('Failed to start Microsoft OAuth:', e)
      setError(e.message || 'Failed to connect. Please try again.')
      setConnecting(false)
    }
  }

  async function handleDisconnect() {
    try {
      await fetch('/api/microsoft/status', { method: 'POST' })
      setConnected(false)
      onStatusChange?.(false)
    } catch (e) {
      console.error('Failed to disconnect Microsoft:', e)
    }
  }

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: '#9CA3AF' }}>
        <Loader2 size={14} className="animate-spin" /> Connecting...
      </div>
    )
  }

  if (connected) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{
          display: 'flex', alignItems: 'center', gap: 5,
          fontSize: 12, color: '#16A34A', fontWeight: 500,
        }}>
          <Link2 size={14} /> Microsoft 365 Connected
        </span>
        <button
          onClick={handleDisconnect}
          style={{
            fontSize: 11, color: '#9CA3AF', background: 'none', border: 'none',
            cursor: 'pointer', textDecoration: 'underline',
          }}
        >
          Disconnect
        </button>
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
      <button
        onClick={handleConnect}
        disabled={connecting}
        style={{
          display: 'flex', alignItems: 'center', gap: 6,
          padding: '6px 12px', fontSize: 12, fontWeight: 500,
          background: '#fff', color: '#374151',
          border: '1px solid #D1D5DB', borderRadius: 6,
          cursor: connecting ? 'wait' : 'pointer',
          opacity: connecting ? 0.7 : 1,
        }}
      >
        {connecting ? (
          <><Loader2 size={14} className="animate-spin" /> Connecting...</>
        ) : (
          <><Link2Off size={14} /> Connect Microsoft 365</>
        )}
      </button>
      {error && (
        <span style={{ fontSize: 11, color: '#DC2626', maxWidth: 250, textAlign: 'right' }}>
          {error}
        </span>
      )}
    </div>
  )
}
