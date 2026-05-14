'use client'

import { useState } from 'react'
import { CreditCard, ExternalLink, Loader2, Shield } from 'lucide-react'
import { api } from '@/lib/api-client'
import { useAuth } from '@/context/AuthContext'

export default function PaymentOptionsTab() {
  const [portalLoading, setPortalLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { user } = useAuth()

  const handleOpenPortal = async () => {
    const clientId = user?.clientId
    if (!clientId) {
      setError('No client context found. Please access this from a client profile.')
      return
    }
    try {
      setPortalLoading(true)
      setError(null)
      const res = await api.get<{ url: string }>(`/billing/portal/${clientId}`)
      window.open(res.url, '_blank')
    } catch (err: any) {
      setError(err.message || 'Failed to open billing portal')
    } finally {
      setPortalLoading(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Payment Options</h2>
        <p className="text-gray-600">
          Manage your payment methods and billing information securely through Stripe.
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <p className="text-red-600">{error}</p>
        </div>
      )}

      {/* Main CTA Card */}
      <div className="bg-white rounded-lg border border-gray-200 p-8 text-center">
        <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <CreditCard className="w-8 h-8 text-blue-600" />
        </div>

        <h3 className="text-xl font-semibold text-gray-900 mb-3">
          Manage Payment Methods
        </h3>

        <p className="text-gray-600 mb-6 max-w-md mx-auto">
          Update your payment method, download receipts, and manage your subscription via our secure Stripe billing portal.
        </p>

        <button
          onClick={handleOpenPortal}
          disabled={portalLoading}
          className="inline-flex items-center px-6 py-3 text-base font-medium text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ backgroundColor: '#035F9E' }}
          onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#1B3A5C')}
          onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#035F9E')}
        >
          {portalLoading ? (
            <>
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              Opening Portal...
            </>
          ) : (
            <>
              <ExternalLink className="w-5 h-5 mr-2" />
              Open Billing Portal
            </>
          )}
        </button>
      </div>

      {/* Security info */}
      <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start">
          <Shield className="w-5 h-5 text-blue-600 mt-0.5 mr-3 flex-shrink-0" />
          <div>
            <h4 className="text-sm font-medium text-blue-800">
              Secure Payment Processing
            </h4>
            <p className="mt-1 text-sm text-blue-700">
              All payment information is securely processed and stored by Stripe. EASE Compliance does not store your card numbers or bank account details. Stripe is PCI Level 1 certified — the highest level of security in the payments industry.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
