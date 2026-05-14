'use client'

import React, { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Download, Send, CheckCircle, X, AlertCircle, BarChart3, TrendingUp, TrendingDown, FileText } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'

interface QuarterlyLoanAuditReportViewProps {
  clientId: string
  cycleId: string
}

interface QuarterlyReportData {
  cycle: {
    id: string
    cycleLabel: string | null
    cyclePeriodStart: string
    cyclePeriodEnd: string
    status: string
    reportGeneratedAt: string | null
    reportSentToClientAt: string | null
  }
  summary: {
    totalLoans: number
    completedLoans: number
    passCount: number
    passWithFindingsCount: number
    failCount: number
    passRate: number
    averageFindingsPerLoan: number
  }
  findings: {
    total: number
    bySeverity: {
      low: number
      moderate: number
      high: number
      critical: number
    }
    byCategory: Record<string, any[]>
  }
  patterns: {
    recurringIssues: Array<{
      checkpointId: string
      frequency: number
      affectedLoans: string[]
      severity: string
    }>
  }
  loanSummary: Array<{
    id: string
    loanNumber: string
    status: string
    overallResult: string | null
    findingCount: number
    passCount: number
    failCount: number
    borrowerNames: string | null
    closingDate: string | null
  }>
}

interface ClientResponse {
  id: string
  finding_id: string | null
  category: string | null
  response_type: string
  response_text: string
  remediation_plan: string | null
  target_date: string | null
  acknowledged_by: any
  acknowledged_at: string | null
  verified_by: any
  verified_at: string | null
  verification_notes: string | null
  finding?: {
    id: string
    issue_summary: string
    severity: string
  }
}

export default function QuarterlyLoanAuditReportView({ clientId, cycleId }: QuarterlyLoanAuditReportViewProps) {
  const router = useRouter()
  const { user } = useAuth()
  const isClientViewer = user?.role === 'client_viewer'
  
  const [reportData, setReportData] = useState<QuarterlyReportData | null>(null)
  const [responses, setResponses] = useState<ClientResponse[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    loadReport()
    loadResponses()
  }, [clientId, cycleId])

  const loadReport = async () => {
    try {
      setIsLoading(true)
      const response = await fetch(`/api/clients/${clientId}/loan-audit-cycles/${cycleId}/quarterly-report`)
      if (response.ok) {
        const data = await response.json()
        setReportData(data)
      }
    } catch (error) {
      console.error('Error loading quarterly report:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const loadResponses = async () => {
    try {
      const response = await fetch(`/api/clients/${clientId}/loan-audit-cycles/${cycleId}/responses`)
      if (response.ok) {
        const data = await response.json()
        setResponses(data.responses || [])
      }
    } catch (error) {
      console.error('Error loading responses:', error)
    }
  }

  const handleGeneratePDF = () => {
    window.open(`/api/clients/${clientId}/loan-audit-cycles/${cycleId}/quarterly-report/pdf`, '_blank')
  }

  const handleSendToClient = async () => {
    if (!confirm('Send this quarterly report to the client?')) return

    try {
      setIsSaving(true)
      const response = await fetch(`/api/clients/${clientId}/loan-audit-cycles/${cycleId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reportSentToClientAt: new Date().toISOString(),
          status: 'REPORT_SENT',
        }),
      })

      if (response.ok) {
        await loadReport()
        alert('Report sent to client successfully')
      }
    } catch (error) {
      console.error('Error sending report:', error)
      alert('Failed to send report')
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="text-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#3b82f6] mx-auto mb-4"></div>
        <p className="text-gray-600 dark:text-gray-400">Loading quarterly report...</p>
      </div>
    )
  }

  if (!reportData) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600 dark:text-gray-400">Report not found</p>
      </div>
    )
  }

  const severityColors = {
    low: 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400',
    moderate: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
    high: 'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400',
    critical: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400',
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.push(`/clients/${clientId}/services/loan-audits`)}
              className="text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                Quarterly Loan Audit Report
              </h1>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                {reportData.cycle.cycleLabel} - {new Date(reportData.cycle.cyclePeriodStart).toLocaleDateString()} to {new Date(reportData.cycle.cyclePeriodEnd).toLocaleDateString()}
              </p>
            </div>
          </div>
          {!isClientViewer && (
            <div className="flex items-center gap-2">
              <button
                onClick={handleGeneratePDF}
                className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600"
              >
                <Download className="w-4 h-4" />
                Generate PDF
              </button>
              {!reportData.cycle.reportSentToClientAt && (
                <button
                  onClick={handleSendToClient}
                  disabled={isSaving}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#3b82f6] hover:bg-blue-700 text-white rounded-lg disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  Send to Client
                </button>
              )}
            </div>
          )}
        </div>
        {reportData.cycle.reportSentToClientAt && (
          <div className="text-sm text-green-600 dark:text-green-400">
            Report sent to client on {new Date(reportData.cycle.reportSentToClientAt).toLocaleDateString()}
          </div>
        )}
      </div>

      {/* Executive Summary */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Executive Summary</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
            <div className="text-sm text-gray-600 dark:text-gray-400">Total Loans</div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white">{reportData.summary.totalLoans}</div>
          </div>
          <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
            <div className="text-sm text-gray-600 dark:text-gray-400">Pass Rate</div>
            <div className="text-2xl font-bold text-green-600 dark:text-green-400">
              {reportData.summary.passRate.toFixed(1)}%
            </div>
          </div>
          <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
            <div className="text-sm text-gray-600 dark:text-gray-400">Total Findings</div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white">{reportData.findings.total}</div>
          </div>
          <div className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
            <div className="text-sm text-gray-600 dark:text-gray-400">Avg Findings/Loan</div>
            <div className="text-2xl font-bold text-gray-900 dark:text-white">
              {reportData.summary.averageFindingsPerLoan.toFixed(1)}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4 mt-4">
          <div className="p-4 border border-green-200 dark:border-green-800 rounded-lg bg-green-50 dark:bg-green-900/20">
            <div className="text-sm text-gray-600 dark:text-gray-400">Pass</div>
            <div className="text-xl font-bold text-green-600 dark:text-green-400">{reportData.summary.passCount}</div>
          </div>
          <div className="p-4 border border-yellow-200 dark:border-yellow-800 rounded-lg bg-yellow-50 dark:bg-yellow-900/20">
            <div className="text-sm text-gray-600 dark:text-gray-400">Pass with Findings</div>
            <div className="text-xl font-bold text-yellow-600 dark:text-yellow-400">{reportData.summary.passWithFindingsCount}</div>
          </div>
          <div className="p-4 border border-red-200 dark:border-red-800 rounded-lg bg-red-50 dark:bg-red-900/20">
            <div className="text-sm text-gray-600 dark:text-gray-400">Fail</div>
            <div className="text-xl font-bold text-red-600 dark:text-red-400">{reportData.summary.failCount}</div>
          </div>
        </div>
      </div>

      {/* Loan-Level Summary Table */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Loan-Level Summary</h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-700/50">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Loan Number</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Borrower</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Status</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Result</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Findings</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase">Pass/Fail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {reportData.loanSummary.map((loan) => (
                <tr key={loan.id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                  <td className="px-4 py-3 text-sm font-medium text-gray-900 dark:text-white">
                    {loan.loanNumber}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                    {loan.borrowerNames || 'N/A'}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                    {loan.status.replace('_', ' ')}
                  </td>
                  <td className="px-4 py-3">
                    {loan.overallResult ? (
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                        loan.overallResult === 'PASS'
                          ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400'
                          : loan.overallResult === 'PASS_WITH_FINDINGS'
                          ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400'
                          : 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400'
                      }`}>
                        {loan.overallResult.replace('_', ' ')}
                      </span>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                    {loan.findingCount}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                    {loan.passCount} / {loan.failCount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Findings by Severity */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Findings by Severity</h2>
        <div className="grid grid-cols-4 gap-4">
          <div className="p-4 border border-blue-200 dark:border-blue-800 rounded-lg">
            <div className="text-sm text-gray-600 dark:text-gray-400">Low</div>
            <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {reportData.findings.bySeverity.low}
            </div>
          </div>
          <div className="p-4 border border-yellow-200 dark:border-yellow-800 rounded-lg">
            <div className="text-sm text-gray-600 dark:text-gray-400">Moderate</div>
            <div className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">
              {reportData.findings.bySeverity.moderate}
            </div>
          </div>
          <div className="p-4 border border-orange-200 dark:border-orange-800 rounded-lg">
            <div className="text-sm text-gray-600 dark:text-gray-400">High</div>
            <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
              {reportData.findings.bySeverity.high}
            </div>
          </div>
          <div className="p-4 border border-red-200 dark:border-red-800 rounded-lg">
            <div className="text-sm text-gray-600 dark:text-gray-400">Critical</div>
            <div className="text-2xl font-bold text-red-600 dark:text-red-400">
              {reportData.findings.bySeverity.critical}
            </div>
          </div>
        </div>
      </div>

      {/* Pattern Analysis - Recurring Issues */}
      {reportData.patterns.recurringIssues.length > 0 && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Pattern Analysis - Recurring Issues</h2>
          <div className="space-y-3">
            {reportData.patterns.recurringIssues.map((issue, index) => (
              <div key={index} className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium text-gray-900 dark:text-white">{issue.checkpointId}</span>
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    {issue.frequency} occurrence(s) across {issue.affectedLoans.length} loan(s)
                  </span>
                </div>
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  Affected Loans: {issue.affectedLoans.join(', ')}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Client Responses Section */}
      {reportData.cycle.reportSentToClientAt && (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Client Responses</h2>
          {responses.length === 0 ? (
            <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">
              No client responses yet
            </p>
          ) : (
            <div className="space-y-4">
              {responses.map((response) => (
                <div key={response.id} className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      {response.finding && (
                        <div className="font-medium text-gray-900 dark:text-white mb-1">
                          {response.finding.issue_summary}
                        </div>
                      )}
                      {response.category && (
                        <div className="text-sm text-gray-600 dark:text-gray-400">
                          Category: {response.category}
                        </div>
                      )}
                    </div>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {response.acknowledged_at 
                        ? `Acknowledged ${new Date(response.acknowledged_at).toLocaleDateString()}`
                        : 'Pending acknowledgment'}
                    </span>
                  </div>
                  <div className="text-sm text-gray-700 dark:text-gray-300 mb-2">
                    <strong>Response:</strong> {response.response_text}
                  </div>
                  {response.remediation_plan && (
                    <div className="text-sm text-gray-700 dark:text-gray-300 mb-2">
                      <strong>Remediation Plan:</strong> {response.remediation_plan}
                    </div>
                  )}
                  {response.target_date && (
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      Target Date: {new Date(response.target_date).toLocaleDateString()}
                    </div>
                  )}
                  {response.verified_at && (
                    <div className="mt-2 text-sm text-green-600 dark:text-green-400">
                      ✓ Verified on {new Date(response.verified_at).toLocaleDateString()}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}



