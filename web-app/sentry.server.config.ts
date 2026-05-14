/**
 * Sentry init for Next.js server-side code (route handlers, server components).
 * Captures uncaught errors in /api/* handlers — exactly the surface that was
 * silently 500-ing during the SSO rollout.
 */
import * as Sentry from '@sentry/nextjs'

const dsn = process.env.SENTRY_DSN

if (dsn) {
  Sentry.init({
    dsn,
    release: process.env.GIT_SHA || process.env.NEXT_PUBLIC_GIT_SHA || 'unknown',
    tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
    environment: process.env.SENTRY_ENV || process.env.NODE_ENV,
    enabled: process.env.NODE_ENV === 'production',
  })
}
