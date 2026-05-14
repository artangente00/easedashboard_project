'use client'

import { useState, useEffect, useMemo, useRef } from 'react'
import { Search, ExternalLink, Loader2, RefreshCw, Plus, MoreVertical, ArrowUpDown, XCircle } from 'lucide-react'
import { api } from '@/lib/api-client'
import { useAuth } from '@/context/AuthContext'
import { useClients } from '@/context/ClientContext'
import CreateSubscriptionModal from './CreateSubscriptionModal'
import ChangeTierModal from './ChangeTierModal'
import CancelSubscriptionModal from './CancelSubscriptionModal'

interface SubscriptionItem {
  price_id: string
  product_name: string
  amount: number
  quantity: number
}

interface Subscription {
  id: string
  status: string
  tier_name: string
  amount: number
  interval: string
  period_start: string
  period_end: string
  cancel_at_period_end: boolean
  items: SubscriptionItem[]
}

interface ClientSubscription {
  clientId: string
  clientName: string
  subscriptions: Subscription[]
}

const STATUS_BADGES: Record<string, { bg: string; text: string; label: string }> = {
  active:    { bg: 'bg-green-100', text: 'text-green-700', label: 'Active' },
  past_due:  { bg: 'bg-orange-100', text: 'text-orange-700', label: 'Past Due' },
  canceled:  { bg: 'bg-red-100', text: 'text-red-700', label: 'Canceled' },
  trialing:  { bg: 'bg-blue-100', text: 'text-blue-700', label: 'Trialing' },
  incomplete: { bg: 'bg-yellow-100', text: 'text-yellow-700', label: 'Incomplete' },
  unpaid:    { bg: 'bg-red-100', text: 'text-red-700', label: 'Unpaid' },
}

function tierLabel(tier: string): string {
  const map: Record<string, string> = {
    launch: 'Launch', grow: 'Grow', scale: 'Scale',
    thrive: 'Thrive', enterprise: 'Enterprise', enterprise_plus: 'Enterprise Plus',
  }
  return map[tier] || tier
}

export default function SubscriptionsTab() {
  const [searchQuery, setSearchQuery] = useState('')
  const [data, setData] = useState<ClientSubscription[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { user } = useAuth()
  const { clients } = useClients()
  const isEaseTeam = user?.isEaseTeam

  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [changeTierTarget, setChangeTierTarget] = useState<{ clientId: string; clientName: string; currentTier: string } | null>(null)
  const [cancelTarget, setCancelTarget] = useState<{ clientId: string; clientName: string; currentTier: string } | null>(null)
  const [openMenuId, setOpenMenuId] = useState<string | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenuId(null)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const fetchSubscriptions = async () => {
    try {
      setLoading(true)
      setError(null)

      if (isEaseTeam && clients.length > 0) {
        const results: ClientSubscription[] = []
        const clientList = clients.filter((c: any) => c.status === 'Active')

        for (let i = 0; i < clientList.length; i += 10) {
          const batch = clientList.slice(i, i + 10)
          const promises = batch.map(async (c: any) => {
            try {
              const subs = await api.get<Subscription[]>(`/billing/subscriptions/${c.id}`)
              if (subs && subs.length > 0) {
                return { clientId: c.id, clientName: c.name || c.company_name, subscriptions: subs }
              }
            } catch {
              // Skip clients without stripe setup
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
        const subs = await api.get<Subscription[]>(`/billing/subscriptions/${user.clientId}`)
        setData([{ clientId: user.clientId, clientName: 'My Organization', subscriptions: subs || [] }])
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load subscriptions')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (clients.length > 0 || user?.clientId) {
      fetchSubscriptions()
    }
  }, [clients.length, user?.clientId])

  const allSubs = useMemo(() => {
    const flat: (Subscription & { clientId: string; clientName: string })[] = []
    for (const cs of data) {
      for (const sub of cs.subscriptions) {
        flat.push({ ...sub, clientId: cs.clientId, clientName: cs.clientName })
      }
    }
    return flat
  }, [data])

  const filtered = useMemo(() => {
    if (!searchQuery) return allSubs
    const q = searchQuery.toLowerCase()
    return allSubs.filter(s =>
      s.tier_name.toLowerCase().includes(q) ||
      s.clientName.toLowerCase().includes(q) ||
      s.status.includes(q)
    )
  }, [allSubs, searchQuery])

  const clientsWithoutSubs = useMemo(() => {
    const subClientIds = new Set(data.map(d => d.clientId))
    return clients
      .filter((c: any) => c.status === 'Active' && !subClientIds.has(c.id))
      .map((c: any) => ({ id: c.id, name: c.name || c.company_name }))
  }, [clients, data])

  const formatCurrency = (cents: number) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100)

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })

  const handleOpenPortal = async (clientId: string) => {
    try {
      const res = await api.get<{ url: string }>(`/billing/portal/${clientId}`)
      window.open(res.url, '_blank')
    } catch (err) {
      console.error('Failed to open portal', err)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <span className="ml-3 text-gray-600">Loading subscriptions...</span>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Subscriptions</h2>
          <p className="text-gray-600">
            {filtered.length} subscription{filtered.length !== 1 ? 's' : ''} across {data.length} client{data.length !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {isEaseTeam && (
            <button
              onClick={() => setCreateModalOpen(true)}
              className="inline-flex items-center px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors hover:opacity-90"
              style={{ backgroundColor: '#035F9E' }}
            >
              <Plus className="w-4 h-4 mr-2" />
              New Subscription
            </button>
          )}
          <button
            onClick={fetchSubscriptions}
            className="px-3 py-2 text-gray-600 hover:text-blue-600 rounded-lg hover:bg-gray-100 transition-colors"
            title="Refresh"
          >
            <RefreshCw className="w-5 h-5" />
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
          <p className="text-red-600">{error}</p>
        </div>
      )}

      {/* Search */}
      <div className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
        <div className="flex items-center gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search by plan, client, or status..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg bg-white text-gray-900"
            />
          </div>
        </div>
      </div>

      {/* Subscriptions Table */}
      {filtered.length > 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  {isEaseTeam && (
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Client</th>
                  )}
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Plan Name</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Amount</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Billing Period</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Next Renewal</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filtered.map((sub) => {
                  const badge = STATUS_BADGES[sub.status] ?? STATUS_BADGES['active'] ?? { bg: '', text: '', label: sub.status }
                  return (
                    <tr key={sub.id} className="hover:bg-gray-50 transition-colors">
                      {isEaseTeam && (
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-medium">
                          {sub.clientName}
                        </td>
                      )}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm font-semibold text-gray-900">
                          {tierLabel(sub.tier_name)}
                        </span>
                        {sub.items.length > 1 && (
                          <span className="ml-2 text-xs text-gray-500">
                            + {sub.items.length - 1} add-on{sub.items.length > 2 ? 's' : ''}
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium ${badge.bg} ${badge.text}`}
                          style={{ borderRadius: '6px' }}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">
                        {formatCurrency(sub.amount)}/{sub.interval}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {formatDate(sub.period_start)} — {formatDate(sub.period_end)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                        {sub.cancel_at_period_end ? (
                          <span className="text-red-600">Cancels {formatDate(sub.period_end)}</span>
                        ) : (
                          formatDate(sub.period_end)
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {isEaseTeam ? (
                          <div className="relative" ref={openMenuId === sub.id ? menuRef : undefined}>
                            <button
                              onClick={() => setOpenMenuId(openMenuId === sub.id ? null : sub.id)}
                              className="inline-flex items-center px-2 py-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-md transition-colors"
                            >
                              <MoreVertical className="w-4 h-4" />
                            </button>
                            {openMenuId === sub.id && (
                              <div className="absolute right-0 mt-1 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-20 py-1">
                                <button
                                  onClick={() => {
                                    setOpenMenuId(null)
                                    setChangeTierTarget({ clientId: sub.clientId, clientName: sub.clientName, currentTier: sub.tier_name })
                                  }}
                                  className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2 transition-colors"
                                >
                                  <ArrowUpDown className="w-4 h-4" />
                                  Change Tier
                                </button>
                                <button
                                  onClick={() => {
                                    setOpenMenuId(null)
                                    handleOpenPortal(sub.clientId)
                                  }}
                                  className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2 transition-colors"
                                >
                                  <ExternalLink className="w-4 h-4" />
                                  Manage in Stripe
                                </button>
                                {!sub.cancel_at_period_end && sub.status !== 'canceled' && (
                                  <button
                                    onClick={() => {
                                      setOpenMenuId(null)
                                      setCancelTarget({ clientId: sub.clientId, clientName: sub.clientName, currentTier: sub.tier_name })
                                    }}
                                    className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 transition-colors"
                                  >
                                    <XCircle className="w-4 h-4" />
                                    Cancel
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        ) : (
                          <button
                            onClick={() => handleOpenPortal(data.find(d => d.subscriptions.some(s => s.id === sub.id))?.clientId || '')}
                            className="inline-flex items-center px-3 py-1.5 text-xs font-medium text-blue-600 border border-blue-300 rounded-md hover:bg-blue-50 transition-colors"
                          >
                            <ExternalLink className="w-3.5 h-3.5 mr-1" />
                            Manage
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <div className="px-6 py-3 bg-gray-50 border-t border-gray-200">
            <p className="text-xs text-gray-500">
              Total MRR: <span className="font-semibold text-gray-700">
                {formatCurrency(filtered.reduce((sum, s) => sum + (s.status === 'active' ? s.amount : 0), 0))}
              </span>
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <p className="text-gray-600">
            {searchQuery ? 'No subscriptions match your search.' : 'No active subscriptions found.'}
          </p>
        </div>
      )}

      {/* Modals */}
      <CreateSubscriptionModal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onCreated={fetchSubscriptions}
        clients={clientsWithoutSubs}
      />

      {changeTierTarget && (
        <ChangeTierModal
          isOpen={!!changeTierTarget}
          onClose={() => setChangeTierTarget(null)}
          onChanged={fetchSubscriptions}
          clientId={changeTierTarget.clientId}
          clientName={changeTierTarget.clientName}
          currentTier={changeTierTarget.currentTier}
        />
      )}

      {cancelTarget && (
        <CancelSubscriptionModal
          isOpen={!!cancelTarget}
          onClose={() => setCancelTarget(null)}
          onCancelled={fetchSubscriptions}
          clientId={cancelTarget.clientId}
          clientName={cancelTarget.clientName}
          currentTier={cancelTarget.currentTier}
        />
      )}
    </div>
  )
}
