'use client'

import React, { useState, useEffect } from 'react'
import { Search, Calendar, AlertCircle, Shield, CreditCard } from 'lucide-react'
import type { RAAnnualService } from '@/lib/types/elite-registered-agent'
import { adaptRAServicesToUI } from '@/lib/elite-registered-agent/ra-service-adapter'
import RAServiceDetailPanel from './RAServiceDetailPanel'

// ── Constants ──────────────────────────────────────────────────────

const RA_STATUS_CONFIG: Record<string, { label: string; color: string }> = {
  Active: {
    label: 'Active',
    color: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
  },
  'Pending Renewal': {
    label: 'Pending Renewal',
    color: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
  },
  'At Risk': {
    label: 'At Risk',
    color: 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400',
  },
  Lapsed: {
    label: 'Lapsed',
    color: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400',
  },
  Inactive: {
    label: 'Inactive',
    color: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300',
  },
  Cancelled: {
    label: 'Cancelled',
    color: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400',
  },
}

const STRIPE_STATUS_COLORS: Record<string, string> = {
  active: 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400',
  past_due: 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400',
  canceled: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400',
  trialing: 'bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400',
  unpaid: 'bg-orange-100 text-orange-700 dark:bg-orange-900/20 dark:text-orange-400',
}

// ── Helpers ────────────────────────────────────────────────────────

function deriveRAStatus(service: RAAnnualService): string {
  if (service.status === 'Cancelled') return 'Cancelled'
  if (service.status === 'Inactive') return 'Inactive'

  const nextBilling = new Date(service.nextRABillingDate)
  const today = new Date()
  const daysUntil = Math.ceil((nextBilling.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))

  if (daysUntil < 0) return 'Lapsed'
  if (daysUntil <= 14) return 'At Risk'
  if (daysUntil <= 60) return 'Pending Renewal'
  return 'Active'
}

function getDaysUntilRenewal(dateStr: string): number {
  const d = new Date(dateStr)
  const today = new Date()
  return Math.ceil((d.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
}

function getDaysColor(days: number): string {
  if (days < 0) return 'text-red-600 dark:text-red-400 font-semibold'
  if (days <= 30) return 'text-orange-600 dark:text-orange-400 font-medium'
  if (days <= 60) return 'text-yellow-600 dark:text-yellow-400'
  return 'text-green-600 dark:text-green-400'
}

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount)
}

// ── Component ──────────────────────────────────────────────────────

export default function RAAnnualServiceTab() {
  const [raServices, setRAServices] = useState<RAAnnualService[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [jurisdictionFilter, setJurisdictionFilter] = useState<string>('all')
  const [selectedService, setSelectedService] = useState<RAAnnualService | null>(null)

  useEffect(() => {
    const fetchRAServices = async () => {
      setLoading(true)
      setError(null)
      try {
        const response = await fetch('/api/elite-registered-agent/ra-services')
        if (!response.ok) throw new Error('Failed to fetch RA services')
        const data = await response.json()
        // Backend returns paginated { items, total, ... } after PERF-002;
        // fall back to array for legacy responses.
        const services = Array.isArray(data) ? data : (data?.items ?? [])
        const adaptedServices = adaptRAServicesToUI(services)
        setRAServices(adaptedServices)
      } catch (err) {
        console.error('Error fetching RA services:', err)
        setError(err instanceof Error ? err.message : 'Failed to load RA services')
      } finally {
        setLoading(false)
      }
    }
    fetchRAServices()
  }, [])

  const filteredServices = raServices.filter((service) => {
    const matchesSearch =
      searchTerm === '' ||
      service.entityName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      service.jurisdiction.toLowerCase().includes(searchTerm.toLowerCase())

    const raStatus = deriveRAStatus(service)
    const matchesStatus = statusFilter === 'all' || raStatus === statusFilter

    const matchesJurisdiction = jurisdictionFilter === 'all' || service.jurisdiction === jurisdictionFilter

    return matchesSearch && matchesStatus && matchesJurisdiction
  })

  const jurisdictions = Array.from(new Set(raServices.map(s => s.jurisdiction))).sort()

  // Summary stats
  const statusCounts = raServices.reduce((acc, s) => {
    const st = deriveRAStatus(s)
    acc[st] = (acc[st] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-gray-500">Loading RA services...</div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-red-500">Error: {error}</div>
      </div>
    )
  }

  return (
    <>
      <div>
        {/* Summary Cards */}
        <div className="mb-6 grid grid-cols-2 md:grid-cols-4 gap-4">
          {['Active', 'Pending Renewal', 'At Risk', 'Lapsed'].map(status => {
            const cfg = RA_STATUS_CONFIG[status] ?? { label: status, color: 'bg-gray-100 text-gray-800' }
            return (
              <button
                key={status}
                onClick={() => setStatusFilter(statusFilter === status ? 'all' : status)}
                className={`p-4 rounded-lg border transition-all ${
                  statusFilter === status
                    ? 'border-blue-400 ring-2 ring-blue-200 dark:ring-blue-800'
                    : 'border-gray-200 dark:border-gray-700'
                } bg-white dark:bg-gray-800 hover:shadow`}
              >
                <div className="text-2xl font-bold text-gray-900 dark:text-white">{statusCounts[status] || 0}</div>
                <div className="text-xs text-gray-500 dark:text-gray-400">{cfg.label}</div>
              </button>
            )
          })}
        </div>

        {/* Filters */}
        <div className="mb-6 flex items-center gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search by entity name or jurisdiction..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
            />
          </div>
          <select
            value={jurisdictionFilter}
            onChange={(e) => setJurisdictionFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
          >
            <option value="all">All Jurisdictions</option>
            {jurisdictions.map(j => <option key={j} value={j}>{j}</option>)}
          </select>
        </div>

        {/* Table */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-900">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Entity Name</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Jurisdiction</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Entity Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">RA Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Annual Fee</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Service Start</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Next Renewal</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Next Billing</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Days Until Renewal</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Subscription</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {filteredServices.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-6 py-12 text-center text-gray-500">
                    No RA services found
                  </td>
                </tr>
              ) : (
                filteredServices.map((service) => {
                  const raStatus = deriveRAStatus(service)
                  const statusCfg = RA_STATUS_CONFIG[raStatus] ?? { label: 'Inactive', color: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300' }
                  const daysUntil = getDaysUntilRenewal(service.nextRABillingDate)
                  const daysColor = getDaysColor(daysUntil)

                  return (
                    <tr
                      key={service.id}
                      onClick={() => setSelectedService(service)}
                      className="hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer"
                    >
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                        <div className="flex items-center gap-2">
                          <span>{service.entityName}</span>
                          {service.is_orphaned && (
                            <span
                              title="No registered_agents row links to this service. Data integrity issue — operator should reconcile."
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-semibold rounded bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400"
                            >
                              <AlertCircle className="w-3 h-3" />
                              Orphan
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {service.jurisdiction}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {service.entityType}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-full ${statusCfg.color}`}>
                          <Shield className="w-3 h-3" />
                          {statusCfg.label}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                        {formatCurrency(service.annualFee)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {new Date(service.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {service.nextPeriodicReportDueDate
                          ? new Date(service.nextPeriodicReportDueDate).toLocaleDateString()
                          : '—'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {new Date(service.nextRABillingDate).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          {daysUntil < 0 ? (
                            <AlertCircle className="w-4 h-4 text-red-500" />
                          ) : daysUntil <= 30 ? (
                            <Calendar className="w-4 h-4 text-orange-500" />
                          ) : (
                            <Calendar className="w-4 h-4 text-gray-400" />
                          )}
                          <span className={`text-sm ${daysColor}`}>
                            {daysUntil < 0 ? `${Math.abs(daysUntil)}d overdue` : `${daysUntil}d`}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded ${STRIPE_STATUS_COLORS.active}`}>
                          <CreditCard className="w-3 h-3" />
                          Active
                        </span>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detail Panel Overlay */}
      {selectedService && (
        <>
          <div
            className="fixed inset-0 bg-black bg-opacity-50 z-40"
            onClick={() => setSelectedService(null)}
          />
          <RAServiceDetailPanel
            raService={selectedService}
            onClose={() => setSelectedService(null)}
          />
        </>
      )}
    </>
  )
}
