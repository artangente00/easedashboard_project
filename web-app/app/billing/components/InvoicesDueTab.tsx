'use client'

import { useState, useMemo, useEffect } from 'react'
import { Search, ChevronDown, Info, Trash2, Loader2, Eye, FileText, Download, ExternalLink } from 'lucide-react'
import InvoicePreviewModal from './InvoicePreviewModal'
import { api } from '@/lib/api-client'

type BillingStatus = 
  | 'Ready for Billing'
  | 'Invoice Created'
  | 'Invoice Sent'
  | 'Payment Pending'
  | 'Paid / Closed'
  | 'Disputed / Adjustment Needed'
  | 'Internal Review / Hold'

interface Invoice {
  id: string
  invoiceNumber: string
  dueDate: string
  description: string
  company: string
  state: string
  amount: number | null
  status: 'payable' | 'incomplete'
  billingStatus?: BillingStatus
  feeBreakdown?: {
    serviceFee: number
    filingFee: number
  }
  // Store original billing item data for DBA order summary
  billingItem?: BillingItem
  // For grouped DBA items, store all billing items
  billingItems?: BillingItem[]
  isGrouped?: boolean // Flag to indicate this is a grouped DBA registration
  createdAt?: string // Add created_at for sorting
  stripeInvoiceUrl?: string | null // Stripe hosted invoice URL (Elite RA account)
}

interface BillingItem {
  billing_item_id: string
  invoice_id: string | null
  description: string
  total_amount: number
  provider_cost: number | null
  state_fee: number | null
  elite_margin: number
  clients: {
    id: string
    name: string
  } | null
  ra_service: {
    ra_service_id: string
    entity_name: string
    jurisdiction: string
  } | null
  filing_request: {
    filing_request_id: string
    filing_type: string
    jurisdiction: string
    entity_name: string
  } | null
  invoice: {
    invoice_id: string
    invoice_number: string
    status: string
  } | null
  created_at: string
}

const statusConfig: Record<string, { bg: string; text: string; dot: string }> = {
  'Invoice Sent': { bg: 'bg-blue-100', text: 'text-blue-700', dot: 'bg-blue-500' },
  'Invoice Created': { bg: 'bg-gray-100', text: 'text-gray-600', dot: 'bg-gray-400' },
  'Ready for Billing': { bg: 'bg-green-100', text: 'text-green-700', dot: 'bg-green-500' },
  'Payment Pending': { bg: 'bg-teal-100', text: 'text-teal-700', dot: 'bg-teal-500' },
  'Paid / Closed': { bg: 'bg-green-100', text: 'text-green-700', dot: 'bg-green-500' },
  'Disputed / Adjustment Needed': { bg: 'bg-orange-100', text: 'text-orange-700', dot: 'bg-orange-500' },
  'Internal Review / Hold': { bg: 'bg-amber-100', text: 'text-amber-700', dot: 'bg-amber-500' },
}

export default function InvoicesDueTab() {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [savingStatus, setSavingStatus] = useState<Record<string, boolean>>({})

  const [selectedInvoiceForSummary, setSelectedInvoiceForSummary] = useState<string | null>(null)
  const [selectedInvoices, setSelectedInvoices] = useState<string[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [invoicePreview, setInvoicePreview] = useState<{ invoiceId: string; billingItemId: string } | null>(null)
  const [creatingInvoice, setCreatingInvoice] = useState<Record<string, boolean>>({})

  const fetchBillingItems = async () => {
    try {
      setLoading(true)
      setError(null)
      
      // Fetch all billing items, then filter for pending ones (not on invoices)
      const response = await fetch('/api/elite-registered-agent/billing-items')
      
      if (!response.ok) {
        throw new Error('Failed to fetch billing items')
      }
      
      const allBillingItems: BillingItem[] = await response.json()
      
      // Filter for billing items that are:
      // 1. Not yet on invoices (pending items), OR
      // 2. On invoices but still due (Invoice Sent, Payment Pending, etc.)
      const pendingBillingItems = allBillingItems.filter((item: any) => {
        // Include items not on invoices
        if (!item.invoice_id && !item.invoice) {
          return true
        }
        // Include items on invoices that are still due (not paid/closed)
        const billingStatus = item.billing_status || 'Ready for Billing'
        const isStillDue = billingStatus === 'Invoice Sent' || 
                          billingStatus === 'Payment Pending' || 
                          billingStatus === 'Invoice Created' ||
                          billingStatus === 'Disputed / Adjustment Needed' ||
                          billingStatus === 'Internal Review / Hold'
        return isStillDue
      })
        
        // Group DBA billing items by client_id, filing_type, and entity_name (created within 5 minutes)
        const dbaGroups = new Map<string, BillingItem[]>()
        const nonDbaItems: BillingItem[] = []
        
        pendingBillingItems.forEach((item) => {
          // Check if this is a DBA filing request
          const isDBA = item.filing_request?.filing_type === 'DBA_TRADE_NAME'
          
          if (isDBA && item.filing_request?.entity_name) {
            // Create a group key: client_id + entity_name + creation time window (5 minutes)
            const createdTime = new Date(item.created_at).getTime()
            const timeWindow = Math.floor(createdTime / (5 * 60 * 1000)) // 5-minute windows
            const groupKey = `${item.clients?.id || ''}_${item.filing_request.entity_name}_${timeWindow}`
            
            if (!dbaGroups.has(groupKey)) {
              dbaGroups.set(groupKey, [])
            }
            dbaGroups.get(groupKey)!.push(item)
          } else {
            nonDbaItems.push(item)
          }
        })
        
        // Transform grouped DBA items to single Invoice entries
        const groupedDBAInvoices: Invoice[] = Array.from(dbaGroups.entries()).map(([groupKey, items]) => {
          // Sort items by jurisdiction for consistent display
          items.sort((a, b) => {
            const stateA = a.filing_request?.jurisdiction || ''
            const stateB = b.filing_request?.jurisdiction || ''
            return stateA.localeCompare(stateB)
          })
          
          // Calculate totals
          const totalAmount = items.reduce((sum, item) => sum + Number(item.total_amount || 0), 0)
          const totalServiceFee = items.reduce((sum, item) => {
            const serviceFee = item.provider_cost ? Number(item.provider_cost) + Number(item.elite_margin) : Number(item.elite_margin)
            return sum + serviceFee
          }, 0)
          const totalFilingFee = items.reduce((sum, item) => sum + (Number(item.state_fee) || 0), 0)
          
          // Get states list
          const states = items.map(item => item.filing_request?.jurisdiction || '').filter(Boolean).join(', ')
          
          // Use the first item's invoice number if on invoice, otherwise generate from first billing item ID
          const firstItem = items[0]!
          const invoiceNumber = firstItem.invoice?.invoice_number || `C-${firstItem.billing_item_id.slice(0, 7)}`
          
          // Get company name
          const company = firstItem.clients?.name || ''
          
          // Get DBA name from filing request
          const dbaName = firstItem.filing_request?.entity_name || 'DBA Registration'
          
          // Get billing status (use the most advanced status, or first item's status)
          const billingStatuses = items.map(item => (item as any).billing_status || 'Ready for Billing')
          const billingStatus = billingStatuses.includes('Invoice Sent') ? 'Invoice Sent' :
                               billingStatuses.includes('Invoice Created') ? 'Invoice Created' :
                               billingStatuses.includes('Payment Pending') ? 'Payment Pending' :
                               billingStatuses[0] || 'Ready for Billing'
          
          // Use earliest created_at for sorting
          const createdAt = items.reduce((earliest, item) => {
            const itemTime = new Date(item.created_at).getTime()
            const earliestTime = new Date(earliest).getTime()
            return itemTime < earliestTime ? item.created_at : earliest
          }, items[0]!.created_at)
          
          return {
            id: `dba-group-${groupKey}`, // Use group key as ID
            invoiceNumber,
            dueDate: 'Service will commence upon payment.',
            description: `DBA / Trade Name: ${dbaName}${items.length > 1 ? ` (${items.length} states)` : ''}`,
            company,
            state: states,
            amount: totalAmount > 0 ? totalAmount : null,
            status: totalAmount > 0 ? 'payable' : 'incomplete',
            billingStatus: billingStatus as BillingStatus,
            feeBreakdown: {
              serviceFee: totalServiceFee,
              filingFee: totalFilingFee,
            },
            billingItem: firstItem, // Store first item for compatibility
            billingItems: items, // Store all items for grouped display
            isGrouped: true,
            createdAt,
            stripeInvoiceUrl: (firstItem as any).stripe_invoice_url || null,
          }
        })
        
        // Transform non-DBA items to Invoice format
        const nonDBAInvoices: Invoice[] = nonDbaItems.map((item) => {
          const serviceFee = item.provider_cost ? Number(item.provider_cost) + Number(item.elite_margin) : Number(item.elite_margin)
          const filingFee = item.state_fee ? Number(item.state_fee) : 0
          const totalAmount = Number(item.total_amount)
          
          // Use actual invoice number if item is on an invoice, otherwise generate from billing item ID
          const invoiceNumber = item.invoice?.invoice_number || `C-${item.billing_item_id.slice(0, 7)}`
          
          // Get company name
          const company = item.clients?.name || ''
          
          // Get state/jurisdiction
          const state = item.ra_service?.jurisdiction || item.filing_request?.jurisdiction || ''
          
          return {
            id: item.billing_item_id,
            invoiceNumber,
            dueDate: 'Service will commence upon payment.',
            description: item.description,
            company,
            state,
            amount: totalAmount > 0 ? totalAmount : null,
            status: totalAmount > 0 ? 'payable' : 'incomplete',
            billingStatus: (item as any).billing_status || 'Ready for Billing',
            feeBreakdown: {
              serviceFee,
              filingFee,
            },
            billingItem: item, // Store original billing item for order summary
            createdAt: item.created_at, // Include created_at for sorting
            stripeInvoiceUrl: (item as any).stripe_invoice_url || null,
          }
        })
        
        // Combine and sort by created_at descending (newest first)
        const allInvoices = [...groupedDBAInvoices, ...nonDBAInvoices]
        allInvoices.sort((a, b) => {
          const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0
          const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0
          return dateB - dateA // Descending order (newest first)
        })
        
      setInvoices(allInvoices)
    } catch (err: any) {
      console.error('Error fetching billing items:', err)
      setError(err.message || 'Failed to load invoices')
    } finally {
      setLoading(false)
    }
  }

  // Fetch billing items from API
  useEffect(() => {
    fetchBillingItems()
  }, [])

  const filteredInvoices = useMemo(() => {
    return invoices.filter((invoice) => {
      const matchSearch = invoice.invoiceNumber.toLowerCase().includes(search.toLowerCase()) ||
        invoice.description.toLowerCase().includes(search.toLowerCase()) ||
        invoice.company.toLowerCase().includes(search.toLowerCase()) ||
        invoice.state.toLowerCase().includes(search.toLowerCase())
      const matchStatus = statusFilter === 'All' || invoice.billingStatus === statusFilter
      return matchSearch && matchStatus
    })
  }, [invoices, search, statusFilter])

  // Summary calculations
  const summary = useMemo(() => {
    const totalDue = filteredInvoices
      .filter(inv => inv.amount !== null)
      .reduce((sum, inv) => sum + (inv.amount || 0), 0)
    
    const overdue = filteredInvoices
      .filter(inv => inv.billingStatus === 'Payment Pending' && inv.amount !== null)
      .reduce((sum, inv) => sum + (inv.amount || 0), 0)
    
    const invoiceSent = filteredInvoices
      .filter(inv => inv.billingStatus === 'Invoice Sent' && inv.amount !== null)
      .reduce((sum, inv) => sum + (inv.amount || 0), 0)
    
    return {
      totalDue,
      overdue,
      invoiceSent,
      totalDueCount: filteredInvoices.filter(inv => inv.amount !== null).length,
      overdueCount: filteredInvoices.filter(inv => inv.billingStatus === 'Payment Pending').length,
      invoiceSentCount: filteredInvoices.filter(inv => inv.billingStatus === 'Invoice Sent').length,
    }
  }, [filteredInvoices])

  // Checkbox selection helpers
  const toggleSelect = (id: string) => {
    setSelectedInvoices(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    )
  }

  const allSelected = filteredInvoices.length > 0 && filteredInvoices.every(i => selectedInvoices.includes(i.id))
  const toggleAll = () => {
    setSelectedInvoices(allSelected ? [] : filteredInvoices.map(i => i.id))
  }

  const selectedTotal = filteredInvoices
    .filter(i => selectedInvoices.includes(i.id) && i.amount !== null)
    .reduce((sum, i) => sum + (i.amount || 0), 0)

  // Check if an invoice is a DBA invoice
  const isDBAInvoice = (invoice: Invoice): boolean => {
    return invoice.description?.includes('DBA / Trade Name') || invoice.description?.includes('DBA:')
  }

  // Parse DBA invoice description to extract DBA name and state
  const parseDBAInvoice = (invoice: Invoice): { dbaName: string; stateName: string } | null => {
    if (!isDBAInvoice(invoice)) return null
    
    // Format: "DBA / Trade Name: [DBA Name] - [State Name]"
    const match = invoice.description.match(/DBA \/ Trade Name:\s*(.+?)\s*-\s*(.+)$/)
    if (match) {
      return {
        dbaName: (match[1] ?? '').trim(),
        stateName: (match[2] ?? '').trim(),
      }
    }

    // Fallback: try to extract from description
    const parts = invoice.description.split(' - ')
    if (parts.length >= 2) {
      const dbaPart = (parts[0] ?? '').replace('DBA / Trade Name:', '').trim()
      return {
        dbaName: dbaPart,
        stateName: (parts[parts.length - 1] ?? '').trim(),
      }
    }
    
    return {
      dbaName: invoice.description,
      stateName: invoice.state || 'Unknown',
    }
  }

  // Get selected invoice for order summary
  const selectedInvoice = useMemo(() => {
    if (!selectedInvoiceForSummary) return null
    const invoice = filteredInvoices.find(inv => inv.id === selectedInvoiceForSummary)
    return invoice || null
  }, [selectedInvoiceForSummary, filteredInvoices])

  const handleStatusChange = async (invoiceId: string, newStatus: BillingStatus) => {
    // Find the invoice to check if it's grouped
    const invoice = invoices.find(inv => inv.id === invoiceId)
    if (!invoice) return
    
    // Store the previous status in case we need to revert
    const previousStatus = invoice.billingStatus || 'Ready for Billing'
    
    // Set saving state
    setSavingStatus(prev => ({ ...prev, [invoiceId]: true }))
    
    // Optimistically update the UI
    setInvoices(prevInvoices =>
      prevInvoices.map(inv =>
        inv.id === invoiceId ? { ...inv, billingStatus: newStatus } : inv
      )
    )

    try {
      // For grouped DBA items, update all billing items in the group
      const billingItemIds = invoice.isGrouped && invoice.billingItems
        ? invoice.billingItems.map(item => item.billing_item_id)
        : [invoiceId]
      
      // Update all billing items in parallel
      const responses = await Promise.all(
        billingItemIds.map(billingItemId =>
          fetch(`/api/elite-registered-agent/billing-items/${billingItemId}/status`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: newStatus }),
          })
        )
      )
      
      // Check if any response failed
      const failedResponse = responses.find(r => !r.ok)
      if (failedResponse) {
        const errorData = await failedResponse.json().catch(() => ({}))
        throw new Error(errorData.error || 'Failed to update status')
      }
      
      // Use the first response for data
      const response = responses[0]!

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || 'Failed to update status')
      }

      const data = await response.json()
      
      // Update with the actual saved data from the server
      if (data.billingItem) {
        setInvoices(prevInvoices =>
          prevInvoices.map(inv => {
            if (inv.id === invoiceId) {
              // Map the enum value back to display string
              const statusDisplayMap: Record<string, BillingStatus> = {
                'READY_FOR_BILLING': 'Ready for Billing',
                'INVOICE_CREATED': 'Invoice Created',
                'INVOICE_SENT': 'Invoice Sent',
                'PAYMENT_PENDING': 'Payment Pending',
                'PAID_CLOSED': 'Paid / Closed',
                'DISPUTED_ADJUSTMENT_NEEDED': 'Disputed / Adjustment Needed',
                'INTERNAL_REVIEW_HOLD': 'Internal Review / Hold',
              }
              const mappedStatus: BillingStatus = data.billingItem.billing_status 
                ? (statusDisplayMap[data.billingItem.billing_status] || newStatus)
                : newStatus
              return {
                ...inv,
                billingStatus: mappedStatus
              }
            }
            return inv
          })
        )
      }
    } catch (error: any) {
      console.error('Error updating status:', error)
      
      // Revert the optimistic update on error
      setInvoices(prevInvoices =>
        prevInvoices.map(inv =>
          inv.id === invoiceId ? { ...inv, billingStatus: previousStatus } : inv
        )
      )
      
      // Show error message
      const { toastError } = await import('@/components/ui/Toast')
      toastError(error.message || 'Failed to update status. Please try again.')
    } finally {
      // Clear saving state
      setSavingStatus(prev => {
        const newState = { ...prev }
        delete newState[invoiceId]
        return newState
      })
    }
  }

  const handleCreateInvoice = async (invoice: Invoice) => {
    // Get client_id from nested clients object or flat client_id field
    const clientId = invoice.billingItem?.clients?.id || (invoice.billingItem as any)?.client_id
    if (!invoice.billingItem || !clientId) {
      const { toastError } = await import('@/components/ui/Toast')
      toastError('Cannot create invoice: Missing billing item or client information')
      return
    }

    setCreatingInvoice(prev => ({ ...prev, [invoice.id]: true }))

    try {

      // For grouped DBA items, include all billing items from the group
      const billingItemIds = invoice.isGrouped && invoice.billingItems
        ? invoice.billingItems.map(item => item.billing_item_id)
        : [invoice.id]

      // Create Stripe invoice on Elite RA account via FastAPI
      const stripeResult = await api.post<{
        invoice_id: string
        invoice_number: string
        hosted_invoice_url: string
        pdf_url: string
        amount_due: number
        status: string
      }>(`/elite-ra-billing/invoice/${clientId}`, {
        billing_item_ids: billingItemIds,
      })

      // Refresh the invoice list — billing_items now have Stripe refs + INVOICE_SENT status
      await fetchBillingItems()

      const { toastSuccess } = await import('@/components/ui/Toast')
      toastSuccess('Stripe invoice created and sent to client')

      // Open the Stripe hosted invoice in a new tab
      if (stripeResult.hosted_invoice_url) {
        window.open(stripeResult.hosted_invoice_url, '_blank')
      }
    } catch (error: any) {
      console.error('Error creating invoice:', error)
      const { toastError } = await import('@/components/ui/Toast')
      const message = error?.body?.detail || error.message || 'Failed to create invoice. Please try again.'
      toastError(message)
    } finally {
      setCreatingInvoice(prev => {
        const newState = { ...prev }
        delete newState[invoice.id]
        return newState
      })
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        <span className="ml-3 text-gray-600">Loading invoices...</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <p className="text-red-600">Error: {error}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-2 text-sm text-red-600 hover:underline"
        >
          Reload page
        </button>
      </div>
    )
  }

  return (
    <div className="flex gap-6">
      {/* Main Content */}
      <div className={selectedInvoice && selectedInvoice.billingItem ? 'flex-1' : 'w-full'}>
        {/* Summary Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16, marginBottom: 24 }}>
          <div style={{ background: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: 8, padding: '20px 24px' }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>Total Due</div>
            <div style={{ fontSize: 36, fontWeight: 700, color: '#1B3A5C', lineHeight: 1 }}>${summary.totalDue.toFixed(2)}</div>
            <div style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>{summary.totalDueCount} invoice{summary.totalDueCount !== 1 ? 's' : ''}</div>
          </div>
          <div style={{ background: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: 8, padding: '20px 24px' }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>Overdue</div>
            <div style={{ fontSize: 36, fontWeight: 700, color: '#1B3A5C', lineHeight: 1 }}>${summary.overdue.toFixed(2)}</div>
            <div style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>{summary.overdueCount} invoice{summary.overdueCount !== 1 ? '(s)' : ''}</div>
          </div>
          <div style={{ background: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: 8, padding: '20px 24px' }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>Invoice Sent</div>
            <div style={{ fontSize: 36, fontWeight: 700, color: '#1B3A5C', lineHeight: 1 }}>${summary.invoiceSent.toFixed(2)}</div>
            <div style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>{summary.invoiceSentCount} invoice{summary.invoiceSentCount !== 1 ? '(s)' : ''}</div>
          </div>
        </div>

        {/* Toolbar */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
          <div className="p-4 border-b border-gray-100 flex flex-wrap items-center gap-3">
            <div className="flex-1 relative min-w-48">
              <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search by invoice #, entity, or company..."
                className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div className="flex gap-2">
              {['All', 'Ready for Billing', 'Invoice Created', 'Invoice Sent', 'Payment Pending'].map(s => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`px-3 py-2 text-xs rounded-lg font-medium transition-colors ${
                    statusFilter === s
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
            {selectedInvoices.length > 0 && (
              <button className="ml-auto px-4 py-2 bg-red-500 text-white text-sm rounded-lg font-medium hover:bg-red-600 transition-colors shadow-sm">
                Delete Selected ({selectedInvoices.length})
              </button>
            )}
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 text-left">
                  <th className="pl-4 pr-2 py-3 w-10">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleAll}
                      className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                  </th>
                  {['Invoice #', 'Due Date', 'Description', 'Status', 'Amount', 'Actions'].map(h => (
                    <th key={h} className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredInvoices.map(inv => {
                  const sc = statusConfig[inv.billingStatus || 'Ready for Billing'] ?? statusConfig['Ready for Billing'] ?? { bg: '', text: '' }
                  const isSelected = selectedInvoices.includes(inv.id)
                  const isSummarySelected = selectedInvoiceForSummary === inv.id
                  return (
                    <tr
                      key={inv.id}
                      onClick={() => {
                        setSelectedInvoiceForSummary(isSummarySelected ? null : inv.id)
                      }}
                      className={`transition-colors cursor-pointer ${
                        isSelected ? 'bg-blue-50' : ''
                      } ${
                        isSummarySelected ? 'bg-blue-50' : ''
                      } ${
                        inv.status === 'incomplete' ? 'bg-red-50 border-l-4 border-red-500' : ''
                      } hover:bg-gray-50`}
                    >
                      <td className="pl-4 pr-2 py-4" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelect(inv.id)}
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                      </td>
                      <td className="px-4 py-4">
                        <span className="text-sm font-mono font-medium text-blue-600">#{inv.invoiceNumber}</span>
                      </td>
                      <td className="px-4 py-4">
                        <span className="text-sm text-gray-700">{inv.dueDate}</span>
                      </td>
                      <td className="px-4 py-4">
                        <div>
                          <p className="text-sm font-medium text-gray-900">{inv.description}</p>
                          <p className="text-xs text-gray-500 mt-0.5">
                            {inv.company && `${inv.company} · `}
                            {inv.state && `${inv.state}`}
                          </p>
                          <p className="text-xs text-gray-400 mt-0.5 italic">Service commences upon payment</p>
                        </div>
                      </td>
                      <td className="px-4 py-4" onClick={(e) => e.stopPropagation()}>
                        <div className="relative inline-block">
                          <select
                            value={inv.billingStatus || 'Ready for Billing'}
                            onChange={(e) => handleStatusChange(inv.id, e.target.value as BillingStatus)}
                            disabled={savingStatus[inv.id]}
                            className={`text-xs px-2.5 py-1 rounded-full border-0 focus:ring-2 focus:ring-blue-500 ${sc.bg} ${sc.text} ${
                              savingStatus[inv.id] ? 'opacity-50 cursor-wait' : 'cursor-pointer'
                            }`}
                          >
                            <option value="Ready for Billing">Ready for Billing</option>
                            <option value="Invoice Created">Invoice Created</option>
                            <option value="Invoice Sent">Invoice Sent</option>
                            <option value="Payment Pending">Payment Pending</option>
                            <option value="Paid / Closed">Paid / Closed</option>
                            <option value="Disputed / Adjustment Needed">Disputed / Adjustment Needed</option>
                            <option value="Internal Review / Hold">Internal Review / Hold</option>
                          </select>
                          {savingStatus[inv.id] && (
                            <span className="absolute -right-5 top-1/2 -translate-y-1/2">
                              <Loader2 className="w-3 h-3 text-blue-500 animate-spin" />
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        {inv.amount !== null ? (
                          <span className="text-sm font-semibold text-gray-900">${inv.amount.toFixed(2)}</span>
                        ) : (
                          <span className="text-sm font-medium text-red-600">Continue questionnaire to determine price.</span>
                        )}
                      </td>
                      <td className="px-4 py-4" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setSelectedInvoiceForSummary(isSummarySelected ? null : inv.id)}
                            className={`p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors ${
                              isSummarySelected ? 'text-blue-600 bg-blue-50' : ''
                            }`}
                            title="View"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          {inv.billingStatus === 'Ready for Billing' && (
                            <button
                              onClick={() => handleCreateInvoice(inv)}
                              disabled={creatingInvoice[inv.id]}
                              className="text-blue-600 hover:text-blue-700 flex items-center gap-1 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {creatingInvoice[inv.id] ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <FileText className="w-4 h-4" />
                              )}
                              Create Invoice
                            </button>
                          )}
                          {inv.stripeInvoiceUrl && (
                            <a
                              href={inv.stripeInvoiceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-green-600 hover:text-green-700 flex items-center gap-1 text-sm"
                            >
                              <ExternalLink className="w-4 h-4" />
                              View Invoice
                            </a>
                          )}
                          <button
                            className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>

            {filteredInvoices.length === 0 && (
              <div className="text-center py-12 text-gray-400">
                <p className="text-lg">No invoices found</p>
                <p className="text-sm mt-1">Try adjusting your search or filters</p>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-4 py-3 bg-gray-50 border-t border-gray-100 flex items-center justify-between rounded-b-xl">
            <p className="text-xs text-gray-500">
              {filteredInvoices.length} invoice{filteredInvoices.length !== 1 ? 's' : ''} · Total: <span className="font-semibold text-gray-700">${summary.totalDue.toFixed(2)}</span>
            </p>
            <button className="px-4 py-2 bg-gray-700 text-white text-sm rounded-lg font-medium hover:bg-gray-800 transition-colors shadow-sm flex items-center gap-2">
              <Download className="w-4 h-4" />
              Export Invoices
            </button>
          </div>
        </div>
      </div>

      {/* Sidebar - Only show when order summary is displayed */}
      {selectedInvoice && selectedInvoice.billingItem && (
        <div className="w-80 flex-shrink-0">
          {/* Order Summary for Selected Invoice */}
          {(() => {
            // For grouped DBA items, use all billing items; otherwise use single item
            const billingItems = selectedInvoice.isGrouped && selectedInvoice.billingItems
              ? selectedInvoice.billingItems
              : [selectedInvoice.billingItem!]
            
            const isGrouped = selectedInvoice.isGrouped && billingItems.length > 1
            
            // Calculate totals
            const totalAmount = billingItems.reduce((sum, item) => sum + Number(item.total_amount || 0), 0)
            const totalStateFee = billingItems.reduce((sum, item) => sum + (Number(item.state_fee) || 0), 0)
            const totalProviderCost = billingItems.reduce((sum, item) => sum + (Number(item.provider_cost) || 0), 0)
            const totalEliteMargin = billingItems.reduce((sum, item) => sum + Number(item.elite_margin || 0), 0)
            
            // Determine service type and entity name
            const firstItem = billingItems[0]!
            const isDBA = isDBAInvoice(selectedInvoice)
            const parsedDBA = isDBA ? parseDBAInvoice(selectedInvoice) : null
            const serviceType = isDBA ? 'DBA / Trade Name' : (firstItem.ra_service ? 'RA Annual Service' : firstItem.filing_request?.filing_type || 'Service')
            const entityName = isDBA
              ? (parsedDBA?.dbaName || selectedInvoice.description.replace(/ \(.*?\)$/, '').replace('DBA / Trade Name: ', ''))
              : (firstItem.ra_service?.entity_name || firstItem.filing_request?.entity_name || selectedInvoice.description)
            const jurisdictions = isGrouped
              ? billingItems.map(item => item.filing_request?.jurisdiction || item.ra_service?.jurisdiction || '').filter(Boolean).join(', ')
              : (firstItem.ra_service?.jurisdiction || firstItem.filing_request?.jurisdiction || parsedDBA?.stateName || selectedInvoice.state || 'N/A')
            
            return (
              <div className="bg-white rounded-lg border border-gray-200 shadow-sm sticky top-6 mb-6">
                <div className="bg-blue-600 text-white px-6 py-4 rounded-t-lg">
                  <h2 className="text-lg font-semibold">ORDER SUMMARY</h2>
                </div>
                <div className="p-6">
                  <div className="space-y-4">
                    <div className="text-center py-4">
                      <div className="text-3xl font-bold text-gray-900">
                        ${totalAmount.toFixed(2)}
                      </div>
                      <p className="text-sm text-gray-500 mt-2">
                        {serviceType}
                      </p>
                      <p className="text-xs text-gray-500">
                        {isGrouped ? `${billingItems.length} states` : jurisdictions}
                      </p>
                      {entityName && (
                        <p className="text-xs text-gray-600 mt-1">
                          {entityName}
                        </p>
                      )}
                    </div>
                    <div className="border-t border-gray-200 pt-4 space-y-2">
                      <div className="text-sm font-semibold text-gray-900 mb-2">FEE BREAKDOWN</div>
                      
                      {/* Show breakdown for each state if grouped, or single state if not */}
                      {billingItems.map((item, index) => {
                        const itemStateFee = Number(item.state_fee || 0)
                        const itemProviderCost = Number(item.provider_cost || 0)
                        const itemEliteMargin = Number(item.elite_margin || 0)
                        const itemTotal = Number(item.total_amount || 0)
                        const itemJurisdiction = item.ra_service?.jurisdiction || item.filing_request?.jurisdiction || 'N/A'
                        
                        return (
                          <div key={item.billing_item_id} className="mb-4 pb-4 border-b border-gray-200 last:border-b-0 last:pb-0 last:mb-0">
                            <div className="text-xs font-medium text-gray-700 mb-2">
                              {itemJurisdiction}
                            </div>
                            <div className="space-y-1 pl-2">
                              {itemStateFee > 0 && (
                                <div className="flex justify-between text-xs">
                                  <span className="text-gray-500">State Filing Fee</span>
                                  <span className="text-gray-700">${itemStateFee.toFixed(2)}</span>
                                </div>
                              )}
                              {itemProviderCost > 0 && (
                                <div className="flex justify-between text-xs">
                                  <span className="text-gray-500">Provider Cost</span>
                                  <span className="text-gray-700">${itemProviderCost.toFixed(2)}</span>
                                </div>
                              )}
                              <div className="flex justify-between text-xs pt-1">
                                <span className="text-gray-600">Service Fee</span>
                                <span className="text-gray-700">${itemEliteMargin.toFixed(2)}</span>
                              </div>
                              {isGrouped && (
                                <div className="flex justify-between text-xs font-medium pt-1">
                                  <span className="text-gray-700">Subtotal</span>
                                  <span className="text-gray-900">${itemTotal.toFixed(2)}</span>
                                </div>
                              )}
                            </div>
                          </div>
                        )
                      })}
                      
                      <div className="border-t border-gray-200 pt-2 flex justify-between">
                        <span className="font-semibold text-gray-900">Total</span>
                        <span className="font-semibold text-gray-900">
                          ${totalAmount.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-6 bg-blue-50 rounded-lg p-4">
                    <div className="text-sm font-medium text-gray-900 mb-1">Need help?</div>
                    <div className="text-xs text-gray-600">
                      Fees are based on the selected service type, jurisdiction, and processing speed. Contact support for custom pricing.
                    </div>
                  </div>
                </div>
              </div>
            )
          })()}
        </div>
      )}

      {/* Invoice Preview Modal */}
      {invoicePreview && (
        <InvoicePreviewModal
          invoiceId={invoicePreview.invoiceId}
          billingItemId={invoicePreview.billingItemId}
          onClose={() => setInvoicePreview(null)}
        />
      )}
    </div>
  )
}
