/**
 * Shared helpers for Next.js proxy routes that call FastAPI via serverApi.
 *
 * The goal is a uniform error contract. Every proxy error response looks like:
 *   { error: string, detail?: string | object | array, status?: number }
 *
 * - `error` — short wrapper message (e.g. the ApiError.message). Always present.
 * - `detail` — the actual backend cause: Pydantic validation array, DB error
 *   text, or a handler's custom detail string. Prefer this when displaying to
 *   the user; the generic `error` is mostly useful for triage.
 * - `status` — the HTTP status the backend returned, echoed for UI logic.
 *
 * Usage in a route.ts:
 *
 *   try { ... }
 *   catch (e: any) { return jsonError(e, 'Failed to create foo') }
 *
 * The helper pulls `e.status` and `e.body.{detail,error}` if present (these are
 * set by the ApiError class in lib/api-client.ts), and returns a NextResponse
 * with the correct status code.
 */
import { NextResponse } from 'next/server'

export function jsonError(err: any, fallbackMessage = 'Request failed') {
  const status = err?.status || 500
  const detail =
    err?.body?.detail ?? err?.body?.error ?? err?.body ?? err?.message
  const message = err?.message || fallbackMessage
  // Log server-side so prod CloudWatch has the full picture even if the
  // client-visible message is terse.
  // eslint-disable-next-line no-console
  console.error('[proxy error]', status, detail)
  return NextResponse.json({ error: message, detail, status }, { status })
}
