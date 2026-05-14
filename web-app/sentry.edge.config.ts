/**
 * Sentry init for the Edge runtime (middleware.ts). Our middleware currently
 * runs the JWT verification + public-path routing — errors here turn into
 * user-facing auth failures, so we want them captured.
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
