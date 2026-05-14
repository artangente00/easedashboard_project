'use client'

import React, { useState, useEffect, useMemo } from 'react'
import { Search, ChevronDown, Info, ArrowUpDown, Edit, Printer, Trash2, ExternalLink, X } from 'lucide-react'
import type { Invoice } from '@/lib/types/elite-registered-agent'
import { INVOICE_STATUS_LABELS, FILING_TYPE_LABELS } from '@/lib/types/elite-registered-agent'

interface PendingService {
  ra_service_id: string
  entity_name: string
  entity_type: string
  jurisdiction: string
  filing_type?: string
  dba_name?: string | null
  status: string
  created_at: string
  days_pending: number
  client: {
    id: string
    name: string
  }
  billing_item: {
    billing_item_id: string
    total_amount: number
    description: string
  } | null
}

interface ClientGroup {
  client: { id: string; name: string }
  services: PendingService[]
  total_amount: number
  service_count: number
}

interface PendingServicesResponse {
  clients: ClientGroup[]
  total_services: number
  total_amount: number
}

interface InvoiceRow {
  id: string
  invoiceNumber: string
  dueDate: string
  description: string
  company: string
  state: string
  amount: number | null
  status: 'payable' | 'incomplete'
  feeBreakdown?: {
    serviceFee: number
    filingFee: number
  }
  billingItemId?: string
  raServiceId?: string
}

export default function BillingTab() {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [pendingServices, setPendingServices] = useState<PendingServicesResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [pendingLoading, setPendingLoading] = useState(true)
  const [searchInvoiceNumber, setSearchInvoiceNumber] = useState('')
  const [searchDescription, setSearchDescription] = useState('')
  const [companyFilter, setCompanyFilter] = useState('all')
  const [selectedInvoices, setSelectedInvoices] = useState<Set<string>>(new Set())
  const [expandedInvoices, setExpandedInvoices] = useState<Set<string>>(new Set())
  const [showFilters, setShowFilters] = useState(false)

  useEffect(() => {
    fetchInvoices()
    fetchPendingServices()
  }, [])

  const fetchInvoices = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/elite-registered-agent/invoices')
      if (!response.ok) throw new Error('Failed to fetch invoices')
      
      const data = await response.json()
      setInvoices(data)
    } catch (error) {
      console.error('Error fetching invoices:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchPendingServices = async () => {
    try {
      setPendingLoading(true)
      const response = await fetch('/api/elite-registered-agent/ra-services/pending')
      if (!response.ok) throw new Error('Failed to fetch pending services')
      
      const data: PendingServicesResponse = await response.json()
      setPendingServices(data)
    } catch (error) {
      console.error('Error fetching pending services:', error)
    } finally {
      setPendingLoading(false)
    }
  }

  // Transform pending services into invoice rows
  const invoiceRows = useMemo((): InvoiceRow[] => {
    if (!pendingServices) return []
    
    return pendingServices.clients.flatMap((group) =>
      group.services.map((service) => ({
        id: service.ra_service_id,
        invoiceNumber: service.billing_item?.billing_item_id
          ? `C-${service.billing_item.billing_item_id.substring(0, 7).toUpperCase()}`
          : `C-${service.ra_service_id.substring(0, 7).toUpperCase()}`,
        dueDate: 'Service will commence upon payment.',
        description: service.filing_type
          ? FILING_TYPE_LABELS[service.filing_type as keyof typeof FILING_TYPE_LABELS] || service.filing_type
          : 'Registered Agent',
        company: service.entity_name,
        state: service.jurisdiction,
        amount: service.billing_item?.total_amount || null,
        status: service.billing_item?.total_amount ? 'payable' : 'incomplete',
        feeBreakdown: service.billing_item?.total_amount
          ? {
              serviceFee: service.billing_item.total_amount,
              filingFee: 0,
            }
          : undefined,
        billingItemId: service.billing_item?.billing_item_id,
        raServiceId: service.ra_service_id,
      }))
    )
  }, [pendingServices])

  const filteredInvoices = useMemo(() => {
    return invoiceRows.filter((invoice) => {
      if (searchInvoiceNumber && !invoice.invoiceNumber.toLowerCase().includes(searchInvoiceNumber.toLowerCase())) {
        return false
      }
      if (searchDescription && !invoice.description.toLowerCase().includes(searchDescription.toLowerCase())) {
        return false
      }
      if (companyFilter !== 'all' && invoice.company !== companyFilter) {
        return false
      }
      return true
    })
  }, [invoiceRows, searchInvoiceNumber, searchDescription, companyFilter])

  const selectedInvoicesData = useMemo(() => {
    return filteredInvoices.filter((inv) => selectedInvoices.has(inv.id) && inv.amount !== null)
  }, [filteredInvoices, selectedInvoices])

  const summary = useMemo(() => {
    const serviceFees = selectedInvoicesData.reduce((sum, inv) => sum + (inv.feeBreakdown?.serviceFee || inv.amount || 0), 0)
    const filingFees = selectedInvoicesData.reduce((sum, inv) => sum + (inv.feeBreakdown?.filingFee || 0), 0)
    return {
      serviceFees,
      filingFees,
      total: serviceFees + filingFees,
    }
  }, [selectedInvoicesData])

  const toggleInvoiceSelection = (invoiceId: string) => {
    const newSelected = new Set(selectedInvoices)
    if (newSelected.has(invoiceId)) {
      newSelected.delete(invoiceId)
    } else {
      newSelected.add(invoiceId)
    }
    setSelectedInvoices(newSelected)
  }

  const toggleSelectAll = () => {
    const payableInvoices = filteredInvoices.filter((inv) => inv.amount !== null)
    if (selectedInvoices.size === payableInvoices.length && payableInvoices.length > 0) {
      setSelectedInvoices(new Set())
    } else {
      setSelectedInvoices(new Set(payableInvoices.map((inv) => inv.id)))
    }
  }

  const clearFilters = () => {
    setSearchInvoiceNumber('')
    setSearchDescription('')
    setCompanyFilter('all')
  }

  const toggleFeeBreakdown = (invoiceId: string) => {
    const newExpanded = new Set(expandedInvoices)
    if (newExpanded.has(invoiceId)) {
      newExpanded.delete(invoiceId)
    } else {
      newExpanded.add(invoiceId)
    }
    setExpandedInvoices(newExpanded)
  }

  const allPayableSelected = filteredInvoices.filter((inv) => inv.amount !== null).length > 0 &&
    filteredInvoices.filter((inv) => inv.amount !== null).every((inv) => selectedInvoices.has(inv.id))

  const uniqueCompanies = useMemo(() => {
    const companies = new Set(invoiceRows.map((inv) => inv.company).filter(Boolean))
    return Array.from(companies).sort()
  }, [invoiceRows])

  return (
    <div className="flex gap-6">
      {/* Main Content */}
      <div className="flex-1">
        <div className="mb-6">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Invoices Due</h2>
          <p className="text-gray-600 dark:text-gray-400">Review your invoices and submit payments.</p>
          <button className="mt-2 text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 text-sm">
            Key Details About Your Invoices
            <ChevronDown className="w-4 h-4" />
          </button>
        </div>

        {/* Search and Filters */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search Invoice #"
                value={searchInvoiceNumber}
                onChange={(e) => setSearchInvoiceNumber(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder='e.g. "Registered Agent"'
                value={searchDescription}
                onChange={(e) => setSearchDescription(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
            <div className="relative">
              <select
                value={companyFilter}
                onChange={(e) => setCompanyFilter(e.target.value)}
                className="w-full pl-4 pr-10 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white appearance-none"
              >
                <option value="all">Company</option>
                {uniqueCompanies.map((company) => (
                  <option key={company} value={company}>
                    {company}
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 pointer-events-none" />
            </div>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="px-4 py-2 border border-blue-500 text-blue-600 dark:text-blue-400 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 flex items-center gap-2"
            >
              <Info className="w-4 h-4" />
              Show Filters
            </button>
            <button onClick={clearFilters} className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200">
              Clear Filters
            </button>
          </div>
        </div>

        {/* Invoice Table */}
        {pendingLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-gray-500">Loading invoices...</div>
          </div>
        ) : filteredInvoices.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-12 text-center">
            <p className="text-gray-500 dark:text-gray-400">
              No invoices found.
            </p>
          </div>
        ) : (
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={allPayableSelected}
                        onChange={toggleSelectAll}
                        className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span>PAY ALL</span>
                    </div>
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    <div className="flex items-center gap-2">
                      INVOICE #
                      <Info className="w-4 h-4" />
                      <ArrowUpDown className="w-4 h-4" />
                    </div>
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    <div className="flex items-center gap-2">
                      DUE DATE
                      <ArrowUpDown className="w-4 h-4" />
                    </div>
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    <div className="flex items-center gap-2">
                      DESCRIPTION
                      <ArrowUpDown className="w-4 h-4" />
                    </div>
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    <div className="flex items-center gap-2">
                      AMOUNT
                      <ArrowUpDown className="w-4 h-4" />
                    </div>
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {filteredInvoices.map((invoice) => (
                  <tr
                    key={invoice.id}
                    className={invoice.status === 'incomplete' ? 'bg-red-50 dark:bg-red-900/10 border-l-4 border-red-500' : ''}
                  >
                    <td className="px-4 py-4">
                      {invoice.amount !== null ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={selectedInvoices.has(invoice.id)}
                            onChange={() => toggleInvoiceSelection(invoice.id)}
                            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                          />
                          <span className="text-sm text-blue-600 dark:text-blue-400">Pay Now</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <input type="checkbox" disabled className="rounded border-gray-300 opacity-50" />
                          <span className="text-sm text-gray-400">Pay Now</span>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-sm font-medium text-gray-900 dark:text-white">#{invoice.invoiceNumber}</span>
                    </td>
                    <td className="px-4 py-4">
                      <span className="text-sm text-gray-600 dark:text-gray-400">{invoice.dueDate}</span>
                    </td>
                    <td className="px-4 py-4">
                      <div>
                        <div className="text-sm font-medium text-gray-900 dark:text-white">{invoice.description}</div>
                        {invoice.company && (
                          <>
                            <div className="text-sm text-gray-600 dark:text-gray-400">{invoice.company}</div>
                            {invoice.state && <div className="text-sm text-gray-600 dark:text-gray-400">{invoice.state}</div>}
                          </>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      {invoice.amount !== null ? (
                        <div>
                          <div className="text-sm font-medium text-gray-900 dark:text-white">
                            ${invoice.amount.toFixed(2)}
                          </div>
                          <button
                            onClick={() => toggleFeeBreakdown(invoice.id)}
                            className="text-xs text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 mt-1"
                          >
                            Fee Breakdown
                            <ChevronDown className={`w-3 h-3 transition-transform ${expandedInvoices.has(invoice.id) ? 'rotate-180' : ''}`} />
                          </button>
                          {expandedInvoices.has(invoice.id) && invoice.feeBreakdown && (
                            <div className="mt-2 text-xs text-gray-600 dark:text-gray-400 space-y-1">
                              <div>Service Fee: ${invoice.feeBreakdown.serviceFee.toFixed(2)}</div>
                              <div>Filing Fee: ${invoice.feeBreakdown.filingFee.toFixed(2)}</div>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div>
                          <div className="text-sm font-medium text-red-600 dark:text-red-400">
                            Continue questionnaire to determine price.
                          </div>
                          <button
                            onClick={() => toggleFeeBreakdown(invoice.id)}
                            className="text-xs text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 mt-1"
                          >
                            Fee Breakdown
                            <ChevronDown className={`w-3 h-3 transition-transform ${expandedInvoices.has(invoice.id) ? 'rotate-180' : ''}`} />
                          </button>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center justify-end gap-3">
                        <button className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 flex items-center gap-1 text-sm">
                          <Edit className="w-4 h-4" />
                          Edit Questionnaire
                        </button>
                        {invoice.amount !== null && (
                          <button className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 flex items-center gap-1 text-sm">
                            <Printer className="w-4 h-4" />
                            Print Invoice
                          </button>
                        )}
                        <button className="text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 flex items-center gap-1 text-sm">
                          <Trash2 className="w-4 h-4" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Sidebar */}
      <div className="w-80 flex-shrink-0">
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 sticky top-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Summary</h3>
          <div className="space-y-3 mb-6">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">Service Fees</span>
              <span className="text-sm font-medium text-gray-900 dark:text-white">${summary.serviceFees.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-1">
                <span className="text-sm text-gray-600 dark:text-gray-400">Filing Fees</span>
                <Info className="w-4 h-4 text-gray-400" />
              </div>
              <span className="text-sm font-medium text-gray-900 dark:text-white">${summary.filingFees.toFixed(2)}</span>
            </div>
            <div className="border-t border-gray-200 dark:border-gray-700 pt-3 flex justify-between items-center">
              <span className="text-sm font-semibold text-gray-900 dark:text-white">Amount</span>
              <span className="text-sm font-semibold text-gray-900 dark:text-white">${summary.total.toFixed(2)}</span>
            </div>
          </div>
          <button className="w-full px-4 py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-medium flex items-center justify-center gap-2 transition-colors">
            Check Out
            <ExternalLink className="w-4 h-4" />
          </button>
          <div className="mt-4 space-y-2">
            <button className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center justify-center gap-2 text-sm">
              <Printer className="w-4 h-4" />
              Download Invoices to PDF
            </button>
            <button className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center justify-center gap-2 text-sm">
              <ExternalLink className="w-4 h-4" />
              Download Invoices to Excel
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
