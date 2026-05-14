'use client'

import { useState, useEffect, useMemo } from 'react'
import { Search, Download, ExternalLink, Loader2, RefreshCw } from 'lucide-react'
import { api } from '@/lib/api-client'
import { useAuth } from '@/context/AuthContext'
import { useClients } from '@/context/ClientContext'

interface StripeInvoice {
  id: string
  number: string | null
  status: string
  amount_due: number
  amount_paid: number
  currency: string
  created: string
  due_date: string | null
  hosted_url: string | null
  pdf_url: string | null
  description: string | null
}

interface ClientInvoices {
  clientId: string
  clientName: string
  invoices: StripeInvoice[]
}

const STATUS_CONFIG: Record<string, { bg: string; text: string; label: string }> = {
  paid:           { bg: 'bg-green-100', text: 'text-green-700', label: 'Paid' },
  open:           { bg: 'bg-amber-100', text: 'text-amber-700', label: 'Open' },
  void:           { bg: 'bg-gray-100', text: 'text-gray-600', label: 'Void' },
  uncollectible:  { bg: 'bg-red-100', text: 'text-red-700', label: 'Uncollectible' },
  draft:          { bg: 'bg-gray-100', text: 'text-gray-600', label: 'Draft' },
}

export default function InvoiceHistoryTab() {
  const [data, setData] = useState<ClientInvoices[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const { user } = useAuth()
  const { clients } = useClients()
  const isEaseTeam = user?.isEaseTeam

  const fetchInvoices = async () => {
    try {
      setLoading(true)
      setError(null)

      if (isEaseTeam && clients.length > 0) {
        const results: ClientInvoices[] = []
        const clientList = clients.filter((c: any) => c.status === 'Active')

        for (let i = 0; i < clientList.length; i += 10) {
          const batch = clientList.slice(i, i + 10)
          const promises = batch.map(async (c: any) => {
            try {
              const invoices = await api.get<StripeInvoice[]>(`/billing/invoices/${c.id}`)
              if (invoices && invoices.length > 0) {
                return { clientId: c.id, clientName: c.name || c.company_name, invoices }
              }
            } catch {
              // Skip clients without stripe
            }
            return null
          })
          const batchResults = await Promise.all(promises)
          for (const r of batchResults) {
            if (r) results.push(r)
          }
        }
        setData(results)
      } else if (user?.clientId) {
        const invoices = await api.get<StripeInvoice[]>(`/billing/invoices/${user.clientId}`)
        setData([{ clientId: user.clientId, clientName: 'My Organization', invoices: invoices || [] }])
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load invoices')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (clients.length > 0 || user?.clientId) {
      fetchInvoices()
    }
  }, [clients.length, user?.clientId])

  const allInvoices = useMemo(() => {
    const flat: (StripeInvoice & { clientName: string })[] = []
    for (const ci of data) {
      for (const inv of ci.invoices) {
        flat.push({ ...inv, clientName: ci.clientName })
      }
    }
    // Sort newest first
    flat.sort((a, b) => new Date(b.created).getTime() - new Date(a.created).getTime())
    return flat
  }, [data])

  const filtered = useMemo(() => {
    if (!searchQuery) return allInvoices
    const q = searchQuery.toLowerCase()
    return allInvoices.filter(inv =>
      (inv.number || '').toLowerCase().includes(q) ||
      inv.clientName.toLowerCase().includes(q) ||
      (inv.description || '').toLowerCase().includes(q) ||
      inv.status.includes(q)
    )
  }, [allInvoices, searchQuery])

  const formatCurrency = (cents: number) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100)

  const formatDate = (iso: string | null) => {
    if (!iso) return 'N/A'
    return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <span className="ml-3 text-gray-600">Loading invoices from Stripe...</span>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Invoice History</h2>
          <p className="text-sm text-gray-600">
            {filtered.length} invoice{filtered.length !== 1 ? 's' : ''} from Stripe
          </p>
        </div>
        <button
          onClick={fetchInvoices}
          className="px-3 py-2 text-gray-600 hover:text-blue-600 rounded-lg hover:bg-gray-100 transition-colors"
          title="Refresh"
        >
          <RefreshCw className="w-5 h-5" />
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <p className="text-red-600">{error}</p>
        </div>
      )}

      {/* Search */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search by invoice #, client, description, or status..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Invoice Table */}
      {filtered.length > 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Invoice #</th>
                  {isEaseTeam && (
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Client</th>
                  )}
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filtered.map((inv) => {
                  const statusInfo = STATUS_CONFIG[inv.status] || STATUS_CONFIG['draft']
                  return (
                    <tr key={inv.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm font-medium text-blue-600">
                          {inv.number || '—'}
                        </span>
                      </td>
                      {isEaseTeam && (
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {inv.clientName}
                        </td>
                      )}
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {formatDate(inv.created)}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600 max-w-xs truncate">
                        {inv.description || '—'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">
                        {formatCurrency(inv.amount_due)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 text-xs font-medium ${statusInfo?.bg ?? ''} ${statusInfo?.text ?? ''}`}
                          style={{ borderRadius: '6px' }}
                        >
                          {statusInfo?.label ?? inv.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          {inv.pdf_url && (
                            <a
                              href={inv.pdf_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                              title="Download PDF"
                            >
                              <Download className="w-4 h-4" />
                            </a>
                          )}
                          {inv.status === 'open' && inv.hosted_url && (
                            <a
                              href={inv.hosted_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center px-3 py-1.5 text-xs font-medium text-blue-600 border border-blue-300 rounded-md hover:bg-blue-50 transition-colors"
                            >
                              <ExternalLink className="w-3.5 h-3.5 mr-1" />
                              Pay Now
                            </a>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="px-6 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
            <p className="text-xs text-gray-500">
              {filtered.length} invoice{filtered.length !== 1 ? 's' : ''} · Total: <span className="font-semibold text-gray-700">
                {formatCurrency(filtered.reduce((sum, inv) => sum + inv.amount_due, 0))}
              </span>
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <p className="text-gray-600">
            {searchQuery ? 'No invoices match your search criteria.' : 'No Stripe invoices found.'}
          </p>
        </div>
      )}
    </div>
  )
}
