export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

/** POST /api/microsoft/callback — exchange OAuth code for tokens (internal API) */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const data = await serverApi.post<any>('/microsoft/callback', body)
    return NextResponse.json(data)
  } catch (error: any) {
    console.error('Error in Microsoft callback:', error)
    return NextResponse.json({ error: error.message || 'Failed to complete OAuth' }, { status: 500 })
  }
}

/** GET /api/microsoft/callback — handles the OAuth redirect from Microsoft.
 *  Microsoft redirects here with ?code=... after user logs in.
 *  We exchange the code for tokens, then return HTML that auto-closes the popup.
 */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code')
  const state = request.nextUrl.searchParams.get('state')
  const error = request.nextUrl.searchParams.get('error')
  const errorDescription = request.nextUrl.searchParams.get('error_description')

  if (error) {
    return new NextResponse(
      renderHTML(false, `Microsoft login failed: ${errorDescription || error}`),
      { status: 200, headers: { 'Content-Type': 'text/html' } }
    )
  }

  if (!code) {
    return new NextResponse(
      renderHTML(false, 'No authorization code received from Microsoft.'),
      { status: 200, headers: { 'Content-Type': 'text/html' } }
    )
  }

  try {
    // Use the public callback endpoint — this GET handler runs in the OAuth
    // redirect popup which has no auth cookies. The state param carries the
    // user_id that was set server-side when generating the auth URL.
    await serverApi.post<any>('/microsoft/callback-public', { code, state: state || '' })
    return new NextResponse(
      renderHTML(true, 'Microsoft 365 connected successfully!'),
      { status: 200, headers: { 'Content-Type': 'text/html' } }
    )
  } catch (err: any) {
    console.error('Error exchanging Microsoft OAuth code:', err)
    const detail = err.body?.detail || err.message || 'Failed to connect Microsoft 365. Please try again.'
    return new NextResponse(
      renderHTML(false, detail),
      { status: 200, headers: { 'Content-Type': 'text/html' } }
    )
  }
}

function renderHTML(success: boolean, message: string): string {
  const color = success ? '#16A34A' : '#DC2626'
  const icon = success ? '&#10003;' : '&#10007;'
  return `<!DOCTYPE html>
<html>
<head><title>Microsoft 365 Connection</title></head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background: #F9FAFB;">
  <div style="text-align: center; padding: 40px;">
    <div style="font-size: 48px; color: ${color}; margin-bottom: 16px;">${icon}</div>
    <h2 style="color: #111827; margin: 0 0 8px 0; font-size: 20px;">${success ? 'Connected!' : 'Connection Failed'}</h2>
    <p style="color: #6B7280; margin: 0 0 20px 0; font-size: 14px;">${message}</p>
    <p style="color: #9CA3AF; font-size: 12px;">${success ? 'This window will close automatically...' : ''}</p>
    <button onclick="window.close()" style="margin-top: 12px; padding: 8px 20px; background: #035F9E; color: white; border: none; border-radius: 6px; cursor: pointer; font-size: 13px;">Close Window</button>
  </div>
  ${success ? '<script>setTimeout(function(){ window.close(); }, 1500);</script>' : ''}
</body>
</html>`
}
