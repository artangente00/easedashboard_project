'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Eye, EyeOff } from 'lucide-react'
import {
  cognitoSignIn,
  cognitoCompleteNewPassword,
  cognitoConfirmTOTP,
} from '@/lib/cognito'

export default function LoginView() {
  const router = useRouter()
  const defaultBackgroundUrl = '/login-background-basketball.jpg'
  const [backgroundImageUrl, setBackgroundImageUrl] = useState<string>(defaultBackgroundUrl)

  const emailRef = useRef<HTMLInputElement>(null)
  const passwordRef = useRef<HTMLInputElement>(null)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [totpCode, setTotpCode] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isRedirecting, setIsRedirecting] = useState(false)
  const [challenge, setChallenge] = useState<string | null>(null)
  const [showForgotPassword, setShowForgotPassword] = useState(false)
  const [resetEmail, setResetEmail] = useState('')
  const [resetSent, setResetSent] = useState(false)

  // Load background image URL from localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return
    const savedUrl = localStorage.getItem('loginBackgroundImageUrl')
    if (savedUrl && savedUrl.trim() && !savedUrl.includes('drive.google.com')) {
      setBackgroundImageUrl(savedUrl.trim())
    } else {
      setBackgroundImageUrl(defaultBackgroundUrl)
    }
  }, [])

  // Surface any ?sso_error=... that the Cognito OAuth callback bounced us back with.
  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    const ssoErr = params.get('sso_error')
    if (!ssoErr) return
    const map: Record<string, string> = {
      not_provisioned:
        'Your Microsoft account isn\'t provisioned on EASE Dashboard yet. Ask an administrator to invite you.',
      token_exchange_failed: 'Microsoft sign-in failed during token exchange. Please try again.',
      incomplete_tokens: 'Microsoft returned incomplete sign-in tokens. Please try again.',
      bad_id_token: 'Microsoft returned an invalid ID token. Please try again.',
      no_email_claim: 'Microsoft did not provide an email for your account.',
      user_lookup_failed: 'Could not verify your account. Please try again in a moment.',
      session_write_failed: 'Sign-in succeeded but the session could not be saved. Please try again.',
      missing_code: 'Microsoft sign-in was cancelled or returned no authorization code.',
      state_mismatch: 'Sign-in session expired or was tampered with. Please try again.',
      missing_pkce_verifier: 'Sign-in session is missing a required security token. Please try again.',
    }
    setError(map[ssoErr] ?? `Microsoft sign-in error: ${ssoErr}`)
    // Strip the query param so a refresh doesn't re-show the error.
    window.history.replaceState(null, '', window.location.pathname)
  }, [])

  /** Kick off the Microsoft SSO flow via our server-side /sso-init route,
   * which generates + sets the CSRF state + PKCE verifier cookies before
   * redirecting to Cognito. Client-side just navigates. */
  const handleMicrosoftSSO = () => {
    window.location.href = '/api/auth/sso-init'
  }

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsSubmitting(true)

    // Safety timeout: never leave button disabled forever
    const safetyTimer = setTimeout(() => {
      setIsSubmitting(false)
      setIsRedirecting(false)
      setError('Sign in is taking too long. Please try again.')
    }, 20000)

    // Fallback to DOM values when browser autofill skips onChange
    const emailValue = email || emailRef.current?.value || ''
    const passwordValue = password || passwordRef.current?.value || ''

    if (!emailValue || !passwordValue) {
      clearTimeout(safetyTimer)
      setError('Please enter your email and password.')
      setIsSubmitting(false)
      return
    }

    try {
      const result = await cognitoSignIn(emailValue, passwordValue, rememberMe)

      if (result.success) {
        setIsRedirecting(true)
        router.push('/continue')
        // Fallback if Next.js router is slow
        setTimeout(() => {
          window.location.href = '/continue'
        }, 5000)
        return
      }

      if (result.challengeName === 'CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED') {
        setChallenge('NEW_PASSWORD')
        clearTimeout(safetyTimer)
        setIsSubmitting(false)
        return
      }

      if (result.challengeName === 'CONFIRM_SIGN_IN_WITH_TOTP_CODE') {
        setChallenge('TOTP')
        clearTimeout(safetyTimer)
        setIsSubmitting(false)
        return
      }

      if (result.challengeName === 'CONFIRM_SIGN_IN_WITH_SMS_CODE') {
        setChallenge('SMS_MFA')
        clearTimeout(safetyTimer)
        setIsSubmitting(false)
        return
      }

      setError(result.error || 'Sign in failed. Please check your credentials.')
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred')
    } finally {
      clearTimeout(safetyTimer)
      if (!isRedirecting) setIsSubmitting(false)
    }
  }

  const handleNewPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      const result = await cognitoCompleteNewPassword(newPassword)
      if (result.success) {
        router.push('/continue')
        return
      }
      setError(result.error || 'Failed to set new password')
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleTOTP = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsSubmitting(true)

    try {
      const result = await cognitoConfirmTOTP(totpCode)
      if (result.success) {
        router.push('/continue')
        return
      }
      setError(result.error || 'Invalid verification code')
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsSubmitting(true)
    try {
      const { resetPassword } = await import('@aws-amplify/auth')
      await resetPassword({ username: resetEmail || email })
      setResetSent(true)
    } catch (err: any) {
      setError(err.message || 'Unable to send reset email. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '8px 12px',
    border: '1px solid #D1D5DB',
    borderRadius: 6,
    fontSize: 14,
    color: '#111827',
    background: '#FFFFFF',
    outline: 'none',
    boxSizing: 'border-box' as const,
  }

  return (
    <>
      <div
        className="min-h-screen flex items-center justify-center relative"
        style={{
          backgroundImage: `url(${backgroundImageUrl})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
        }}
      >
        <div className="w-full max-w-md px-4 sm:px-6 py-8 mx-auto">
          <div
            style={{
              background: 'rgba(255,255,255,0.95)',
              borderRadius: 8,
              boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
              border: '1px solid rgba(229,231,235,0.2)',
              padding: '24px 32px',
              backdropFilter: 'blur(16px)',
            }}
          >
            {/* Logo */}
            <div className="flex flex-col items-center justify-center mb-6">
              <div className="w-64 h-auto relative flex items-center justify-center">
                <img
                  src="/ease-logo.png"
                  alt="EASE Compliance Advisors Logo"
                  className="object-contain"
                  style={{ width: 'auto', height: 'auto', maxWidth: '100%' }}
                  onError={(e) => {
                    const target = e.target as HTMLImageElement
                    target.style.display = 'none'
                  }}
                />
              </div>
            </div>

            {/* Error message */}
            {error && (
              <div style={{ marginBottom: 16, padding: 12, background: '#FEF2F2', border: '1px solid #FECACA', borderRadius: 6 }}>
                <p style={{ color: '#DC2626', fontSize: 14, margin: 0 }}>{error}</p>
              </div>
            )}

            {/* Forgot Password Form */}
            {showForgotPassword && !challenge && (
              <div>
                {resetSent ? (
                  <div style={{ textAlign: 'center' }}>
                    <p style={{ fontSize: 14, color: '#374151', marginBottom: 16 }}>
                      If an account exists for <strong>{resetEmail || email}</strong>, a password reset code has been sent.
                    </p>
                    <button
                      onClick={() => { setShowForgotPassword(false); setResetSent(false) }}
                      style={{
                        fontSize: 14, color: '#035F9E', background: 'none', border: 'none',
                        cursor: 'pointer', fontWeight: 500, textDecoration: 'underline',
                      }}
                    >
                      Back to Sign In
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleForgotPassword} className="space-y-4">
                    <p style={{ fontSize: 14, color: '#6B7280', marginBottom: 8 }}>
                      Enter your email address and we will send you a reset code.
                    </p>
                    <div>
                      <label htmlFor="resetEmail" style={{ display: 'block', fontSize: 14, fontWeight: 500, color: '#374151', marginBottom: 4 }}>
                        Email
                      </label>
                      <input
                        id="resetEmail"
                        type="email"
                        value={resetEmail || email}
                        onChange={(e) => setResetEmail(e.target.value)}
                        required
                        autoComplete="email"
                        style={inputStyle}
                        placeholder="Enter your email"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      style={{
                        width: '100%', background: '#035F9E', color: 'white', fontWeight: 500,
                        padding: '10px 16px', borderRadius: 6, border: 'none', fontSize: 14,
                        cursor: isSubmitting ? 'not-allowed' : 'pointer', opacity: isSubmitting ? 0.5 : 1,
                      }}
                    >
                      {isSubmitting ? 'Sending...' : 'Send Reset Code'}
                    </button>
                    <div style={{ textAlign: 'center' }}>
                      <button
                        type="button"
                        onClick={() => setShowForgotPassword(false)}
                        style={{
                          fontSize: 13, color: '#035F9E', background: 'none', border: 'none',
                          cursor: 'pointer', fontWeight: 500,
                        }}
                      >
                        Back to Sign In
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* Sign In Form */}
            {!challenge && !showForgotPassword && (
              <form onSubmit={handleSignIn} className="space-y-4">
                <div>
                  <label htmlFor="email" style={{ display: 'block', fontSize: 14, fontWeight: 500, color: '#374151', marginBottom: 4 }}>
                    Email
                  </label>
                  <input
                    ref={emailRef}
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="email"
                    style={inputStyle}
                    placeholder="Enter your email"
                  />
                </div>
                <div>
                  <label htmlFor="password" style={{ display: 'block', fontSize: 14, fontWeight: 500, color: '#374151', marginBottom: 4 }}>
                    Password
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      ref={passwordRef}
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      autoComplete="current-password"
                      style={{ ...inputStyle, paddingRight: 40 }}
                      placeholder="Enter your password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      style={{
                        position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                        background: 'none', border: 'none', cursor: 'pointer', padding: 2,
                        display: 'flex', alignItems: 'center', color: '#9CA3AF',
                      }}
                      tabIndex={-1}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                {/* Remember me + Forgot password */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 13, color: '#374151' }}>
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      style={{ width: 14, height: 14, accentColor: '#035F9E', cursor: 'pointer' }}
                    />
                    Remember me
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowForgotPassword(true)}
                    style={{
                      fontSize: 13, color: '#035F9E', background: 'none', border: 'none',
                      cursor: 'pointer', fontWeight: 500, padding: 0,
                    }}
                  >
                    Forgot your password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  style={{
                    width: '100%', background: '#035F9E', color: 'white', fontWeight: 500,
                    padding: '10px 16px', borderRadius: 6, border: 'none', fontSize: 14,
                    cursor: isSubmitting ? 'not-allowed' : 'pointer', opacity: isSubmitting ? 0.5 : 1,
                    transition: 'background 0.15s',
                  }}
                  onMouseEnter={(e) => { if (!isSubmitting) (e.target as HTMLElement).style.background = '#024a7a' }}
                  onMouseLeave={(e) => { (e.target as HTMLElement).style.background = '#035F9E' }}
                >
                  {isRedirecting ? 'Redirecting...' : isSubmitting ? 'Signing in...' : 'Sign In'}
                </button>

                {/* ── Divider ──────────────────────────────── */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '4px 0' }}>
                  <div style={{ flex: 1, height: 1, background: '#E5E7EB' }} />
                  <span style={{ fontSize: 11, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em' }}>or</span>
                  <div style={{ flex: 1, height: 1, background: '#E5E7EB' }} />
                </div>

                {/* ── Microsoft SSO ───────────────────────── */}
                <button
                  type="button"
                  onClick={handleMicrosoftSSO}
                  disabled={isSubmitting}
                  aria-label="Sign in with Microsoft"
                  style={{
                    width: '100%', background: 'white', color: '#1F2937', fontWeight: 500,
                    padding: '10px 16px', borderRadius: 6, border: '1px solid #D1D5DB', fontSize: 14,
                    cursor: isSubmitting ? 'not-allowed' : 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
                  }}
                  onMouseEnter={(e) => { if (!isSubmitting) (e.target as HTMLElement).style.background = '#F9FAFB' }}
                  onMouseLeave={(e) => { (e.target as HTMLElement).style.background = 'white' }}
                >
                  {/* Microsoft logo — four-square mark */}
                  <svg width="16" height="16" viewBox="0 0 21 21" aria-hidden="true">
                    <rect width="9" height="9"   x="1"  y="1"  fill="#f25022" />
                    <rect width="9" height="9"   x="11" y="1"  fill="#7fba00" />
                    <rect width="9" height="9"   x="1"  y="11" fill="#00a4ef" />
                    <rect width="9" height="9"   x="11" y="11" fill="#ffb900" />
                  </svg>
                  Sign in with Microsoft
                </button>

                {/* Forgot username link */}
                <div style={{ textAlign: 'center' }}>
                  <span style={{ fontSize: 12, color: '#9CA3AF' }}>
                    Forgot your username?{' '}
                    <a
                      href="mailto:support@easecompliance.com?subject=Forgot%20Username"
                      style={{ color: '#035F9E', fontWeight: 500, textDecoration: 'none' }}
                    >
                      Contact Support
                    </a>
                  </span>
                </div>
              </form>
            )}

            {/* New Password Challenge */}
            {challenge === 'NEW_PASSWORD' && (
              <form onSubmit={handleNewPassword} className="space-y-4">
                <p style={{ fontSize: 14, color: '#6B7280', marginBottom: 8 }}>
                  You must set a new password before continuing.
                </p>
                <div>
                  <label htmlFor="newPassword" style={{ display: 'block', fontSize: 14, fontWeight: 500, color: '#374151', marginBottom: 4 }}>
                    New Password
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      id="newPassword"
                      type={showNewPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      autoComplete="new-password"
                      style={{ ...inputStyle, paddingRight: 40 }}
                      placeholder="Enter new password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      style={{
                        position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                        background: 'none', border: 'none', cursor: 'pointer', padding: 2,
                        display: 'flex', alignItems: 'center', color: '#9CA3AF',
                      }}
                      tabIndex={-1}
                      aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                    >
                      {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  style={{
                    width: '100%', background: '#035F9E', color: 'white', fontWeight: 500,
                    padding: '10px 16px', borderRadius: 6, border: 'none', fontSize: 14,
                    cursor: isSubmitting ? 'not-allowed' : 'pointer', opacity: isSubmitting ? 0.5 : 1,
                  }}
                >
                  {isSubmitting ? 'Setting password...' : 'Set New Password'}
                </button>
              </form>
            )}

            {/* TOTP / SMS MFA Challenge */}
            {(challenge === 'TOTP' || challenge === 'SMS_MFA') && (
              <form onSubmit={handleTOTP} className="space-y-4">
                <p style={{ fontSize: 14, color: '#6B7280', marginBottom: 8 }}>
                  {challenge === 'TOTP'
                    ? 'Enter the code from your authenticator app.'
                    : 'Enter the code sent to your phone.'}
                </p>
                <div>
                  <label htmlFor="totpCode" style={{ display: 'block', fontSize: 14, fontWeight: 500, color: '#374151', marginBottom: 4 }}>
                    Verification Code
                  </label>
                  <input
                    id="totpCode"
                    type="text"
                    value={totpCode}
                    onChange={(e) => setTotpCode(e.target.value)}
                    required
                    autoComplete="one-time-code"
                    style={{ ...inputStyle, textAlign: 'center', fontSize: 18, letterSpacing: '0.2em' }}
                    placeholder="000000"
                    maxLength={6}
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  style={{
                    width: '100%', background: '#035F9E', color: 'white', fontWeight: 500,
                    padding: '10px 16px', borderRadius: 6, border: 'none', fontSize: 14,
                    cursor: isSubmitting ? 'not-allowed' : 'pointer', opacity: isSubmitting ? 0.5 : 1,
                  }}
                >
                  {isSubmitting ? 'Verifying...' : 'Verify'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
