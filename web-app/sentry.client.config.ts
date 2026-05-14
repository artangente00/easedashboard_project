/**
 * Sentry client-side init. Runs in the browser; captures uncaught exceptions
 * and unhandled promise rejections from React + app code.
 *
 * Gated on NEXT_PUBLIC_SENTRY_DSN — if unset, Sentry init is a no-op and
 * nothing ships off to Sentry. Safe to deploy without a DSN.
 */
import * as Sentry from '@sentry/nextjs'

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN

if (dsn) {
  Sentry.init({
    dsn,
    // Pin every error to the deploy SHA so we can correlate spikes to a
    // specific release. Falls back to "unknown" if the build forgot to
    // pass NEXT_PUBLIC_GIT_SHA — better than no release at all.
    release: process.env.NEXT_PUBLIC_GIT_SHA || 'unknown',
    // Track ~10% of transactions in prod to stay in the free tier; can bump later.
    tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1.0,
    // Capture a 10-second replay around any error so we can see what the
    // user was doing when it broke. No background recording (cost-free).
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 0.1,
    integrations: [
      Sentry.replayIntegration({
        // Mask anything that could be PII; keep the visual structure.
        maskAllText: true,
        blockAllMedia: true,
      }),
    ],
    environment: process.env.NEXT_PUBLIC_SENTRY_ENV || process.env.NODE_ENV,
    // Don't report noise from local dev.
    enabled: process.env.NODE_ENV === 'production',
    // Filter known-benign noise. The biggest offender is ChunkLoadError
    // after a deploy — `app/error.tsx` already auto-reloads to recover,
    // so the user sees no failure, but Sentry was getting flooded.
    beforeSend(event, hint) {
      const err = hint?.originalException as Error | undefined
      const name = err?.name || ''
      const msg = err?.message || ''
      if (
        name === 'ChunkLoadError' ||
        /Loading chunk \d+ failed/i.test(msg) ||
        /Failed to fetch dynamically imported module/i.test(msg)
      ) {
        return null
      }
      return event
    },
  })
}
