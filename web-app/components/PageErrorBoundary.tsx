'use client'
import { Component, ErrorInfo, ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'
import * as Sentry from '@sentry/nextjs'

interface Props { children: ReactNode; pageName?: string }
interface State { hasError: boolean; error?: Error }

export class PageErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }
  static getDerivedStateFromError(error: Error): State { return { hasError: true, error } }
  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Report to Sentry — pre-fix this boundary swallowed crashes silently
    // (2026-05-06 audit finding #4).
    Sentry.captureException(error, {
      contexts: { react: { componentStack: errorInfo.componentStack } },
      tags: { pageName: this.props.pageName ?? 'unknown' },
    })
  }
  render() {
    if (this.state.hasError) return (
      <div style={{ padding: 48, textAlign: 'center', maxWidth: 480, margin: '80px auto' }}>
        <div style={{ width: 56, height: 56, background: '#FEF2F2', borderRadius: '50%',
          display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
          <AlertTriangle style={{ width: 28, height: 28, color: '#DC3545' }} />
        </div>
        <h2 style={{ fontSize: 20, fontWeight: 700, color: '#111827', marginBottom: 8 }}>
          Something went wrong
        </h2>
        <p style={{ color: '#6B7280', fontSize: 14, marginBottom: 24 }}>
          {this.props.pageName ? `The ${this.props.pageName} page` : 'This page'} encountered an error.
        </p>
        <p style={{ fontFamily: 'monospace', fontSize: 11, color: '#9CA3AF',
          background: '#F9FAFB', padding: '8px 12px', borderRadius: 6, textAlign: 'left' }}>
          {this.state.error?.message}
        </p>
        <button onClick={() => this.setState({ hasError: false })}
          style={{ marginTop: 24, padding: '8px 20px', background: '#1B3A5C', color: 'white',
            border: 'none', borderRadius: 6, cursor: 'pointer', fontSize: 14 }}>
          Try again
        </button>
      </div>
    )
    return this.props.children
  }
}
