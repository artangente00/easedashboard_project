'use client'

import { useState, useEffect } from 'react'
import { X, Download, Send, Loader2 } from 'lucide-react'
import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'

interface InvoicePreviewModalProps {
  invoiceId: string
  billingItemId: string
  onClose: () => void
}

interface InvoiceData {
  invoice_id: string
  invoice_number: string
  issue_date: string
  due_date: string
  subtotal: number
  tax: number
  total: number
  status: string
  clients: {
    id: string
    name: string
  }
  billing_items: Array<{
    billing_item_id: string
    description: string
    provider_cost: number | null
    state_fee: number | null
    elite_margin: number
    total_amount: number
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
  }>
}

export default function InvoicePreviewModal({
  invoiceId,
  billingItemId,
  onClose,
}: InvoicePreviewModalProps) {
  const [invoice, setInvoice] = useState<InvoiceData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [generatingPDF, setGeneratingPDF] = useState(false)
  const [sendingEmail, setSendingEmail] = useState(false)

  useEffect(() => {
    const fetchInvoice = async () => {
      try {
        setLoading(true)
        setError(null)
        const response = await fetch(`/api/elite-registered-agent/invoices?invoice_id=${invoiceId}`)
        
        if (!response.ok) {
          throw new Error('Failed to fetch invoice')
        }

        const invoices = await response.json()
        const invoiceData = Array.isArray(invoices) 
          ? invoices.find((inv: InvoiceData) => inv.invoice_id === invoiceId)
          : invoices

        if (!invoiceData) {
          throw new Error('Invoice not found')
        }

        setInvoice(invoiceData)
      } catch (err: any) {
        console.error('Error fetching invoice:', err)
        setError(err.message || 'Failed to load invoice')
      } finally {
        setLoading(false)
      }
    }

    fetchInvoice()
  }, [invoiceId])

  const generatePDF = async () => {
    if (!invoice) return

    setGeneratingPDF(true)
    try {
      const invoiceElement = document.getElementById('invoice-preview-content')
      if (!invoiceElement) {
        throw new Error('Invoice content not found')
      }

      const canvas = await html2canvas(invoiceElement, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
      })

      const imgData = canvas.toDataURL('image/png')
      const imgWidth = 8.5
      const imgHeight = (canvas.height * imgWidth) / canvas.width
      const pageHeight = 11.0

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'in',
        format: 'letter',
      })

      let heightLeft = imgHeight
      let position = 0

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight)
      heightLeft -= pageHeight

      while (heightLeft > 0) {
        position = heightLeft - imgHeight
        pdf.addPage()
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight)
        heightLeft -= pageHeight
      }

      const fileName = `Invoice_${invoice.invoice_number}_${new Date().toISOString().split('T')[0]}.pdf`
      pdf.save(fileName)

      const { toastSuccess } = await import('@/components/ui/Toast')
      toastSuccess('PDF generated successfully')
    } catch (error: any) {
      console.error('Error generating PDF:', error)
      const { toastError } = await import('@/components/ui/Toast')
      toastError('Failed to generate PDF. Please try again.')
    } finally {
      setGeneratingPDF(false)
    }
  }

  const handleSendInvoice = async () => {
    if (!invoice) return

    setSendingEmail(true)
    try {
      const response = await fetch(`/api/elite-registered-agent/invoices/${invoiceId}/send-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || 'Failed to send invoice')
      }

      const { toastSuccess } = await import('@/components/ui/Toast')
      toastSuccess('Invoice sent successfully to client')

      // Refresh invoice data to get updated status
      const refreshResponse = await fetch(`/api/elite-registered-agent/invoices?invoice_id=${invoiceId}`)
      if (refreshResponse.ok) {
        const refreshedInvoice = await refreshResponse.json()
        if (refreshedInvoice) {
          setInvoice(refreshedInvoice)
        }
      }
    } catch (error: any) {
      console.error('Error sending invoice:', error)
      const { toastError } = await import('@/components/ui/Toast')
      toastError(error.message || 'Failed to send invoice. Please try again.')
    } finally {
      setSendingEmail(false)
    }
  }

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto" />
          <p className="mt-4 text-gray-600 dark:text-gray-400">Loading invoice...</p>
        </div>
      </div>
    )
  }

  if (error || !invoice) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Error</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
          <p className="text-red-600 dark:text-red-400">{error || 'Invoice not found'}</p>
          <button
            onClick={onClose}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Close
          </button>
        </div>
      </div>
    )
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Invoice Preview</h2>
          <div className="flex items-center gap-3">
            <button
              onClick={generatePDF}
              disabled={generatingPDF}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {generatingPDF ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              Download PDF
            </button>
            <button
              onClick={handleSendInvoice}
              disabled={sendingEmail}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {sendingEmail ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              Send to Client
            </button>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Invoice Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div id="invoice-preview-content" className="bg-white p-8 rounded-lg">
            {/* Invoice Header */}
            <div className="flex justify-between items-start mb-8">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 mb-2">INVOICE</h1>
                <p className="text-gray-600">Invoice #{invoice.invoice_number}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-600 mb-1">Issue Date:</p>
                <p className="font-semibold text-gray-900">{formatDate(invoice.issue_date)}</p>
                <p className="text-sm text-gray-600 mt-3 mb-1">Due Date:</p>
                <p className="font-semibold text-gray-900">{formatDate(invoice.due_date)}</p>
              </div>
            </div>

            {/* Bill To */}
            <div className="mb-8">
              <h3 className="text-sm font-semibold text-gray-700 mb-2">Bill To:</h3>
              <p className="text-gray-900 font-medium">{invoice.clients.name}</p>
            </div>

            {/* Invoice Items */}
            <div className="mb-8">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b-2 border-gray-300">
                    <th className="text-left py-3 px-4 font-semibold text-gray-900">Description</th>
                    <th className="text-right py-3 px-4 font-semibold text-gray-900">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.billing_items.map((item) => (
                    <tr key={item.billing_item_id} className="border-b border-gray-200">
                      <td className="py-4 px-4">
                        <div>
                          <p className="font-medium text-gray-900">{item.description}</p>
                          {item.ra_service && (
                            <p className="text-sm text-gray-600 mt-1">
                              {item.ra_service.entity_name} - {item.ra_service.jurisdiction}
                            </p>
                          )}
                          {item.filing_request && (
                            <p className="text-sm text-gray-600 mt-1">
                              {item.filing_request.entity_name} - {item.filing_request.jurisdiction}
                            </p>
                          )}
                          <div className="text-xs text-gray-500 mt-2">
                            {item.state_fee && item.state_fee > 0 && (
                              <span>State Fee: ${Number(item.state_fee).toFixed(2)} • </span>
                            )}
                            {item.provider_cost && item.provider_cost > 0 && (
                              <span>Provider Cost: ${Number(item.provider_cost).toFixed(2)} • </span>
                            )}
                            <span>Service Fee: ${Number(item.elite_margin).toFixed(2)}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-right font-medium text-gray-900">
                        ${Number(item.total_amount).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals */}
            <div className="flex justify-end mb-8">
              <div className="w-64">
                <div className="flex justify-between py-2 border-b border-gray-200">
                  <span className="text-gray-600">Subtotal:</span>
                  <span className="font-semibold text-gray-900">${Number(invoice.subtotal).toFixed(2)}</span>
                </div>
                {invoice.tax > 0 && (
                  <div className="flex justify-between py-2 border-b border-gray-200">
                    <span className="text-gray-600">Tax:</span>
                    <span className="font-semibold text-gray-900">${Number(invoice.tax).toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between py-3 mt-2 border-t-2 border-gray-300">
                  <span className="text-lg font-bold text-gray-900">Total:</span>
                  <span className="text-lg font-bold text-gray-900">${Number(invoice.total).toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="mt-12 pt-8 border-t border-gray-200 text-center text-sm text-gray-500">
              <p>Thank you for your business!</p>
              <p className="mt-2">Please remit payment by the due date.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
