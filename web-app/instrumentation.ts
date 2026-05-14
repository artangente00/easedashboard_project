/**
 * Next.js 14+ instrumentation hook — registers Sentry for server + edge
 * runtimes. Called once at boot. If SENTRY_DSN is unset, the imported
 * config files are no-ops.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    await import('./sentry.server.config')
  }
  if (process.env.NEXT_RUNTIME === 'edge') {
    await import('./sentry.edge.config')
  }
}
