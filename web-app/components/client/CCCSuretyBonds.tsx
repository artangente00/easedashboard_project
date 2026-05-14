'use client'

// Surety bonds table with state minimums and renewal alerts
// Fetches from /api/clients/{clientId}/surety-bonds

import { useEffect, useState } from 'react'
import { AlertTriangle, Plus, X, ChevronUp, ChevronDown } from 'lucide-react'

interface SuretyBond {
  id: string
  client_id: string
  state: string
  required_amount: number | null
  current_amount: number | null
  bond_provider: string | null
  bond_number: string | null
  effective_date: string | null
  expiration_date: string | null
  premium_amount: number | null
  status: string
  notes: string | null
  created_at: string
  updated_at: string
}

interface Props {
  clientId: string
}

const STATES = [
  'AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA','KS',
  'KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ','NM','NY',
  'NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT','VA','WA','WV',
  'WI','WY','DC',
]

function formatDate(d: string | null) {
  if (!d) return '—'
  const dt = new Date(d)
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function formatMoney(n: number | null) {
  if (n == null || n === undefined) return '—'
  return '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 })
}

function daysUntil(dateStr: string | null): number | null {
  if (!dateStr) return null
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const exp = new Date(dateStr)
  exp.setHours(0, 0, 0, 0)
  return Math.floor((exp.getTime() - today.getTime()) / 86400000)
}

function getBondStatus(bond: SuretyBond): 'active' | 'expiring_soon' | 'expired' | 'insufficient' {
  // Insufficient overrides: current < required
  if (
    bond.required_amount != null &&
    bond.current_amount != null &&
    bond.current_amount < bond.required_amount
  ) {
    return 'insufficient'
  }
  const days = daysUntil(bond.expiration_date)
  if (days !== null && days < 0) return 'expired'
  if (days !== null && days <= 90) return 'expiring_soon'
  return 'active'
}

const STATUS_STYLES: Record<string, string> = {
  active: 'bg-green-100 text-green-800 border border-green-200',
  expiring_soon: 'bg-amber-100 text-amber-800 border border-amber-200',
  expired: 'bg-red-100 text-red-800 border border-red-200',
  insufficient: 'bg-red-100 text-red-800 border border-red-200',
}

const STATUS_LABELS: Record<string, string> = {
  active: 'Active',
  expiring_soon: 'Expiring Soon',
  expired: 'Expired',
  insufficient: 'Insufficient',
}

const EMPTY_FORM = {
  state: '',
  required_amount: '',
  current_amount: '',
  bond_provider: '',
  bond_number: '',
  effective_date: '',
  expiration_date: '',
  premium_amount: '',
  notes: '',
}

type SortField = 'state' | 'expiration_date' | 'status' | 'required_amount'

export default function CCCSuretyBonds({ clientId }: Props) {
  const [bonds, setBonds] = useState<SuretyBond[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ ...EMPTY_FORM })
  const [saving, setSaving] = useState(false)
  const [sortField, setSortField] = useState<SortField>('state')
  const [sortAsc, setSortAsc] = useState(true)
  const [formError, setFormError] = useState<string | null>(null)

  async function load() {
    setLoading(true)
    try {
      const res = await fetch(`/api/clients/${clientId}/surety-bonds`)
      const data = await res.json()
      setBonds(Array.isArray(data) ? data : [])
    } catch {
      setBonds([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [clientId])

  async function handleAdd() {
    if (!form.state) { setFormError('State is required.'); return }
    setSaving(true)
    setFormError(null)
    try {
      const payload = {
        state: form.state,
        required_amount: form.required_amount ? parseFloat(form.required_amount) : null,
        current_amount: form.current_amount ? parseFloat(form.current_amount) : null,
        bond_provider: form.bond_provider || null,
        bond_number: form.bond_number || null,
        effective_date: form.effective_date || null,
        expiration_date: form.expiration_date || null,
        premium_amount: form.premium_amount ? parseFloat(form.premium_amount) : null,
        notes: form.notes || null,
      }
      const res = await fetch(`/api/clients/${clientId}/surety-bonds`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) {
        const err = await res.json()
        setFormError(err.error || 'Failed to save bond.')
        return
      }
      setShowModal(false)
      setForm({ ...EMPTY_FORM })
      load()
    } catch (e: any) {
      setFormError(String(e))
    } finally {
      setSaving(false)
    }
  }

  function toggleSort(field: SortField) {
    if (sortField === field) setSortAsc(!sortAsc)
    else { setSortField(field); setSortAsc(true) }
  }

  const enriched = bonds.map(b => ({ ...b, _computed: getBondStatus(b) }))

  const expiringSoon45 = enriched.filter(b => {
    const d = daysUntil(b.expiration_date)
    return d !== null && d >= 0 && d <= 45
  })

  const sorted = [...enriched].sort((a, b) => {
    let va: any, vb: any
    if (sortField === 'state') { va = a.state; vb = b.state }
    else if (sortField === 'expiration_date') { va = a.expiration_date ?? '9999'; vb = b.expiration_date ?? '9999' }
    else if (sortField === 'status') { va = a._computed; vb = b._computed }
    else if (sortField === 'required_amount') { va = a.required_amount ?? -1; vb = b.required_amount ?? -1 }
    if (va < vb) return sortAsc ? -1 : 1
    if (va > vb) return sortAsc ? 1 : -1
    return 0
  })

  function SortIcon({ field }: { field: SortField }) {
    if (sortField !== field) return <ChevronUp className="w-3 h-3 text-gray-300 ml-1 inline" />
    return sortAsc
      ? <ChevronUp className="w-3 h-3 text-[#2563EB] ml-1 inline" />
      : <ChevronDown className="w-3 h-3 text-[#2563EB] ml-1 inline" />
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
        <h2 className="text-base font-semibold text-[#1B3A5C]">Surety Bonds</h2>
        <button
          onClick={() => { setShowModal(true); setFormError(null); setForm({ ...EMPTY_FORM }) }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-white bg-[#2563EB] rounded-md hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Bond
        </button>
      </div>

      {/* Alert banner */}
      {expiringSoon45.length > 0 && (
        <div className="mx-5 mt-4 flex items-center gap-2.5 px-4 py-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-800">
          <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
          <span className="font-medium">
            {expiringSoon45.length} bond{expiringSoon45.length > 1 ? 's' : ''} expiring within 45 days
          </span>
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto px-0 pb-2 mt-4">
        {loading ? (
          <div className="px-5 py-10 text-center text-sm text-gray-400">Loading...</div>
        ) : sorted.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-gray-500">
            No surety bonds recorded. Add bonds to track state requirements and renewal dates.
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                {[
                  { label: 'State', field: 'state' as SortField },
                  { label: 'Required ($)', field: 'required_amount' as SortField },
                  { label: 'Current ($)', field: null },
                  { label: 'Provider', field: null },
                  { label: 'Bond #', field: null },
                  { label: 'Effective', field: null },
                  { label: 'Expiration', field: 'expiration_date' as SortField },
                  { label: 'Premium', field: null },
                  { label: 'Status', field: 'status' as SortField },
                ].map(col => (
                  <th
                    key={col.label}
                    onClick={col.field ? () => toggleSort(col.field!) : undefined}
                    className={`text-left px-4 py-2.5 text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap ${col.field ? 'cursor-pointer select-none hover:text-gray-700' : ''}`}
                  >
                    {col.label}
                    {col.field && <SortIcon field={col.field} />}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sorted.map(bond => (
                <tr key={bond.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-[#1B3A5C]">{bond.state}</td>
                  <td className="px-4 py-3 text-gray-700 tabular-nums">{formatMoney(bond.required_amount)}</td>
                  <td className="px-4 py-3 text-gray-700 tabular-nums">{formatMoney(bond.current_amount)}</td>
                  <td className="px-4 py-3 text-gray-600">{bond.bond_provider || '—'}</td>
                  <td className="px-4 py-3 text-gray-600 font-mono text-xs">{bond.bond_number || '—'}</td>
                  <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{formatDate(bond.effective_date)}</td>
                  <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{formatDate(bond.expiration_date)}</td>
                  <td className="px-4 py-3 text-gray-700 tabular-nums">{formatMoney(bond.premium_amount)}</td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${STATUS_STYLES[bond._computed]}`}>
                      {STATUS_LABELS[bond._computed]}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Add Bond Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <h3 className="text-base font-semibold text-[#1B3A5C]">Add Surety Bond</h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="px-6 py-5 space-y-4 max-h-[70vh] overflow-y-auto">
              {formError && (
                <div className="px-3 py-2 bg-red-50 border border-red-200 rounded text-sm text-red-700">
                  {formError}
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    State <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={form.state}
                    onChange={e => setForm(f => ({ ...f, state: e.target.value }))}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-[#2563EB]"
                  >
                    <option value="">Select state</option>
                    {STATES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Required Amount ($)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.required_amount}
                    onChange={e => setForm(f => ({ ...f, required_amount: e.target.value }))}
                    placeholder="0.00"
                    className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-[#2563EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Current Amount ($)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.current_amount}
                    onChange={e => setForm(f => ({ ...f, current_amount: e.target.value }))}
                    placeholder="0.00"
                    className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-[#2563EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Premium Amount ($)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.premium_amount}
                    onChange={e => setForm(f => ({ ...f, premium_amount: e.target.value }))}
                    placeholder="0.00"
                    className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-[#2563EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Bond Provider</label>
                  <input
                    type="text"
                    value={form.bond_provider}
                    onChange={e => setForm(f => ({ ...f, bond_provider: e.target.value }))}
                    placeholder="e.g. Travelers"
                    className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-[#2563EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Bond Number</label>
                  <input
                    type="text"
                    value={form.bond_number}
                    onChange={e => setForm(f => ({ ...f, bond_number: e.target.value }))}
                    placeholder="Bond #"
                    className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-[#2563EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Effective Date</label>
                  <input
                    type="date"
                    value={form.effective_date}
                    onChange={e => setForm(f => ({ ...f, effective_date: e.target.value }))}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-[#2563EB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Expiration Date</label>
                  <input
                    type="date"
                    value={form.expiration_date}
                    onChange={e => setForm(f => ({ ...f, expiration_date: e.target.value }))}
                    className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-[#2563EB]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Notes</label>
                <textarea
                  value={form.notes}
                  onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                  rows={3}
                  placeholder="Optional notes..."
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB] focus:border-[#2563EB] resize-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 px-6 py-4 border-t border-gray-200 bg-gray-50">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleAdd}
                disabled={saving}
                className="px-4 py-2 text-sm font-medium text-white bg-[#2563EB] rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Add Bond'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
