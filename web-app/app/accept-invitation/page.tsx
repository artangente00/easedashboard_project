'use client'

import { useEffect, useState, Suspense } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Mail, Lock, CheckCircle, AlertCircle, Loader2, Check, X as XIcon } from 'lucide-react'
import { cognitoSignIn } from '@/lib/cognito'

interface InvitationInfo {
  email: string
  role: string
  is_ease_team: boolean
  status: string
  expires_at: string
  expired: boolean
}

const ROLE_LABELS: Record<string, string> = {
  super_admin: 'Super Administrator',
  admin: 'Administrator',
  team_member: 'Team Member',
  client_admin: 'Client Administrator',
  client_viewer: 'Client Viewer',
}

// Matches the default Cognito password policy. Keep in sync with the user pool.
interface PasswordCheck {
  label: string
  test: (pw: string) => boolean
}

// Mirrors the Cognito user pool policy (INFRA_SUMMARY.md §1).
// 12 chars min — if you change the pool policy, update this AND the
// min_length on AcceptInvitationRequest in endpoints/invitations.py.
const PASSWORD_CHECKS: PasswordCheck[] = [
  { label: 'At least 12 characters', test: (pw) => pw.length >= 12 },
  { label: 'An uppercase letter (A-Z)', test: (pw) => /[A-Z]/.test(pw) },
  { label: 'A lowercase letter (a-z)', test: (pw) => /[a-z]/.test(pw) },
  { label: 'A number (0-9)', test: (pw) => /\d/.test(pw) },
  { label: 'A special character (!@#$…)', test: (pw) => /[^A-Za-z0-9]/.test(pw) },
]

function passwordSatisfiesPolicy(pw: string): boolean {
  return PASSWORD_CHECKS.every((c) => c.test(pw))
}

function AcceptInvitationContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get('token')

  const [invitation, setInvitation] = useState<InvitationInfo | null>(null)
  const [loadingError, setLoadingError] = useState<string | null>(null)
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [success, setSuccess] = useState<'pending' | 'signing-in' | 'done-login'>('pending')

  useEffect(() => {
    if (!token) {
      setLoadingError('No invitation token provided. Check the link from your email.')
      return
    }
    ;(async () => {
      try {
        const res = await fetch(`/api/invitations/validate/${encodeURIComponent(token)}`, {
          cache: 'no-store',
        })
        const data = await res.json()
        if (!res.ok) {
          setLoadingError(data?.error || data?.detail || 'Invitation is not valid.')
          return
        }
        setInvitation(data)
        if (data.expired) {
          setLoadingError('This invitation has expired. Ask your administrator to resend it.')
        } else if (data.status !== 'pending') {
          setLoadingError(
            data.status === 'accepted'
              ? 'This invitation has already been accepted. You can log in.'
              : `This invitation is ${data.status}.`,
          )
        }
      } catch (err: any) {
        setLoadingError(err?.message ?? 'Failed to load invitation.')
      }
    })()
  }, [token])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitError(null)

    if (!firstName.trim() || !lastName.trim()) {
      setSubmitError('Please enter your first and last name.')
      return
    }
    if (!passwordSatisfiesPolicy(password)) {
      setSubmitError('Password does not meet all requirements below.')
      return
    }
    if (password !== confirmPassword) {
      setSubmitError('Passwords do not match.')
      return
    }

    setSubmitting(true)
    try {
      const res = await fetch('/api/invitations/accept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          password,
          firstName: firstName.trim(),
          lastName: lastName.trim(),
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setSubmitError(data?.error || data?.detail || 'Failed to accept invitation.')
        setSubmitting(false)
        return
      }

      // Auto sign-in with the credentials they just set.
      setSuccess('signing-in')
      const signInResult = await cognitoSignIn(invitation!.email, password, false)
      if (signInResult.success) {
        router.push('/dashboard')
      } else {
        // Account exists, but auto sign-in didn't complete — send them to /login.
        setSuccess('done-login')
        setTimeout(() => router.push('/login'), 2500)
      }
    } catch (err: any) {
      setSubmitError(err?.message ?? 'Unexpected error.')
      setSubmitting(false)
    }
  }

  if (loadingError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8 text-center">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h1 className="text-xl font-bold text-gray-900 mb-2">Unable to accept invitation</h1>
          <p className="text-gray-600 mb-6">{loadingError}</p>
          <button
            onClick={() => router.push('/login')}
            className="px-6 py-2 bg-[#035F9E] text-white rounded-lg font-medium hover:bg-blue-700"
          >
            Go to Login
          </button>
        </div>
      </div>
    )
  }

  if (!invitation) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex items-center gap-3 text-gray-600">
          <Loader2 className="w-5 h-5 animate-spin" />
          <span>Validating invitation…</span>
        </div>
      </div>
    )
  }

  if (success === 'signing-in') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8 text-center">
          <Loader2 className="w-12 h-12 text-blue-500 animate-spin mx-auto mb-4" />
          <h1 className="text-xl font-bold text-gray-900 mb-2">Signing you in…</h1>
          <p className="text-gray-600">Hang tight — you're almost there.</p>
        </div>
      </div>
    )
  }

  if (success === 'done-login') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
        <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8 text-center">
          <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
          <h1 className="text-xl font-bold text-gray-900 mb-2">Account created</h1>
          <p className="text-gray-600 mb-4">
            Redirecting you to sign in with your new credentials…
          </p>
        </div>
      </div>
    )
  }

  const roleLabel = ROLE_LABELS[invitation.role] ?? invitation.role
  const passwordsMatch = password.length > 0 && password === confirmPassword

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="max-w-md w-full bg-white rounded-xl shadow-lg overflow-hidden">
        <div style={{ background: '#035F9E' }} className="px-8 py-6 text-center">
          <h1 className="text-2xl font-bold text-white">Accept your invitation</h1>
          <p className="text-blue-100 text-sm mt-1">Welcome to EASE Dashboard</p>
        </div>
        <form onSubmit={handleSubmit} className="p-8 space-y-5">
          <div className="bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 space-y-2">
            <div className="flex items-center gap-2 text-sm">
              <Mail className="w-4 h-4 text-gray-500" />
              <span className="font-medium text-gray-700">{invitation.email}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <span className="inline-block w-4 h-4" />
              <span className="text-gray-500">Invited as</span>
              <span className="font-medium text-gray-800">{roleLabel}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="firstName" className="block text-sm font-medium text-gray-700 mb-1">
                First name
              </label>
              <input
                id="firstName"
                type="text"
                required
                autoComplete="given-name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label htmlFor="lastName" className="block text-sm font-medium text-gray-700 mb-1">
                Last name
              </label>
              <input
                id="lastName"
                type="text"
                required
                autoComplete="family-name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                id="password"
                type="password"
                required
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Choose a strong password"
              />
            </div>
            {password.length > 0 && (
              <ul className="mt-2 space-y-1">
                {PASSWORD_CHECKS.map((check) => {
                  const ok = check.test(password)
                  return (
                    <li
                      key={check.label}
                      className={`flex items-center gap-2 text-xs ${ok ? 'text-green-700' : 'text-gray-500'}`}
                    >
                      {ok ? (
                        <Check className="w-3.5 h-3.5 text-green-600" />
                      ) : (
                        <XIcon className="w-3.5 h-3.5 text-gray-400" />
                      )}
                      <span>{check.label}</span>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          <div>
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700 mb-1">
              Confirm password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                id="confirmPassword"
                type="password"
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            {confirmPassword.length > 0 && (
              <p className={`mt-1 text-xs flex items-center gap-1.5 ${passwordsMatch ? 'text-green-700' : 'text-red-600'}`}>
                {passwordsMatch ? <Check className="w-3.5 h-3.5" /> : <XIcon className="w-3.5 h-3.5" />}
                {passwordsMatch ? 'Passwords match' : 'Passwords do not match'}
              </p>
            )}
          </div>

          {submitError && (
            <div className="flex items-start gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              <AlertCircle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-red-700">{submitError}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-lg font-semibold text-white disabled:opacity-60 flex items-center justify-center gap-2"
            style={{ background: '#035F9E' }}
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {submitting ? 'Creating account…' : 'Accept & create account'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default function AcceptInvitationPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <Loader2 className="w-5 h-5 animate-spin text-gray-500" />
        </div>
      }
    >
      <AcceptInvitationContent />
    </Suspense>
  )
}
