'use client'

import { useParams, useRouter } from 'next/navigation'
import { useState, useEffect } from 'react'
import Layout from '@/components/Layout'
import Header from '@/components/Header'
import { useClients } from '@/context/ClientContext'
import { Eye, Edit, Download, CheckCircle, Clock, AlertCircle, FileText, AlertTriangle } from 'lucide-react'
import ComplaintAuditWizard from '@/components/tools/ComplaintAuditWizard'

interface ComplaintAudit {
  id: string
  name: string
  period_start: string | null
  period_end: string | null
  period_label: string | null
  status: 'DRAFT' | 'IN_PROGRESS' | 'FINAL_REVIEW' | 'FINALIZED'
  risk_rating: string | null
  risk_score: number | null
  total_complaints: number | null
  high_risk_complaint_count: number | null
  avg_time_to_resolve_days: number | null
  percent_within_policy_timeline: number | null
  udaap_flag_count: number | null
  fair_lending_flag_count: number | null
  trend_summary: string | null
  hotspot_summary: string | null
  summary_conclusion: string | null
  key_recommendations: string | null
  lead_auditor: {
    id: string
    first_name: string | null
    last_name: string | null
    email: string
  } | null
  finalized_at: string | null
  created_at: string
  updated_at: string
  complaints: any[]
  findings: any[]
  documents: any[]
  governance_review: any
}

export default function ComplaintAuditDetailPage() {
  const params = useParams()
  const router = useRouter()
  const clientId = params.id as string
  const auditId = params.auditId as string
  const { getClient } = useClients()
  const client = getClient(clientId)
  const [audit, setAudit] = useState<ComplaintAudit | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)

  useEffect(() => {
    loadAudit()
  }, [clientId, auditId])

  const loadAudit = async () => {
    if (!clientId || clientId === 'undefined' || !auditId || auditId === 'undefined') return
    try {
      setIsLoading(true)
      const response = await fetch(`/api/clients/${clientId}/complaint-audits/${auditId}`)
      if (response.ok) {
        const data = await response.json()
        setAudit(data.audit)
      }
    } catch (error) {
      console.error('Error loading audit:', error)
    } finally {
      setIsLoading(false)
    }
  }

  if (!client) {
    return (
      <Layout>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Client Not Found</h2>
          </div>
        </div>
      </Layout>
    )
  }

  if (isLoading) {
    return (
      <Layout>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#035F9E] mx-auto mb-4"></div>
            <p className="text-gray-600 dark:text-gray-400">Loading audit...</p>
          </div>
        </div>
      </Layout>
    )
  }

  if (!audit) {
    return (
      <Layout>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Audit Not Found</h2>
          </div>
        </div>
      </Layout>
    )
  }

  const statusColors = {
    DRAFT: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300',
    IN_PROGRESS: 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-400',
    FINAL_REVIEW: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-400',
    FINALIZED: 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
  }

  const statusIcons = {
    DRAFT: FileText,
    IN_PROGRESS: Clock,
    FINAL_REVIEW: AlertCircle,
    FINALIZED: CheckCircle,
  }

  const StatusIcon = statusIcons[audit.status]
  const canEdit = audit.status !== 'FINALIZED'

  if (isEditing && canEdit) {
    return (
      <Layout>
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header
            title="Edit Consumer Complaint Program Review"
            subtitle={`Service for ${client.name}`}
            logo={client.logo}
            logoAlt={`${client.name} Logo`}
            clientId={clientId}
          />
          <div className="flex-1 overflow-y-auto p-8">
            <ComplaintAuditWizard clientId={clientId} auditId={auditId} />
          </div>
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header
          title={audit.name}
          subtitle={`Consumer Complaint Program Review - ${client.name}`}
          logo={client.logo}
          logoAlt={`${client.name} Logo`}
          clientId={clientId}
        />
        <div className="flex-1 overflow-y-auto p-8">
          <div className="max-w-6xl mx-auto">
            {/* Header Actions */}
            <div className="mb-6 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${statusColors[audit.status]}`}>
                  <StatusIcon className="w-4 h-4" />
                  {audit.status.replace('_', ' ')}
                </span>
                {audit.risk_rating && (
                  <span className="px-3 py-1 bg-gray-100 dark:bg-gray-800 rounded-full text-sm">
                    Risk: {audit.risk_rating}
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                {canEdit && (
                  <button
                    onClick={() => setIsEditing(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-600"
                  >
                    <Edit className="w-4 h-4" />
                    Edit
                  </button>
                )}
                <button
                  onClick={() => {/* TODO: Implement PDF export */}}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg"
                >
                  <Download className="w-4 h-4" />
                  Download Report
                </button>
              </div>
            </div>

            {/* Key Metrics */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-6">
              <h3 className="text-lg font-semibold mb-4">Key Metrics</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Total Complaints</div>
                  <div className="text-2xl font-bold">{audit.total_complaints || 0}</div>
                </div>
                <div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">High-Risk Complaints</div>
                  <div className="text-2xl font-bold text-red-600">{audit.high_risk_complaint_count || 0}</div>
                </div>
                <div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">Avg Days to Resolve</div>
                  <div className="text-2xl font-bold">{audit.avg_time_to_resolve_days?.toFixed(1) || 'N/A'}</div>
                </div>
                <div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">% Within Policy</div>
                  <div className="text-2xl font-bold">{audit.percent_within_policy_timeline?.toFixed(1) || '0'}%</div>
                </div>
              </div>
            </div>

            {/* Summary Conclusion */}
            {audit.summary_conclusion && (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-6">
                <h3 className="text-lg font-semibold mb-3">Summary Conclusion</h3>
                <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{audit.summary_conclusion}</p>
              </div>
            )}

            {/* Key Recommendations */}
            {audit.key_recommendations && (
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-6">
                <h3 className="text-lg font-semibold mb-3">Key Recommendations</h3>
                <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{audit.key_recommendations}</p>
              </div>
            )}

            {/* Complaints Table */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-6">
              <h3 className="text-lg font-semibold mb-4">Complaints in Scope ({audit.complaints?.length || 0})</h3>
              {audit.complaints && audit.complaints.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
                    <thead className="bg-gray-50 dark:bg-gray-900/50">
                      <tr>
                        <th className="px-4 py-3 text-left text-xs font-semibold">ID</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold">Received</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold">Source</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold">Category</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold">Severity</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                      {audit.complaints.map((complaint: any) => (
                        <tr key={complaint.id}>
                          <td className="px-4 py-3 text-sm">{complaint.complaint_id || 'N/A'}</td>
                          <td className="px-4 py-3 text-sm">
                            {complaint.received_date ? new Date(complaint.received_date).toLocaleDateString() : 'N/A'}
                          </td>
                          <td className="px-4 py-3 text-sm">{complaint.source}</td>
                          <td className="px-4 py-3 text-sm">{complaint.issue_category.replace(/_/g, ' ')}</td>
                          <td className="px-4 py-3 text-sm">
                            <span className={`px-2 py-1 rounded text-xs ${
                              complaint.severity === 'CRITICAL' ? 'bg-red-100 text-red-800' :
                              complaint.severity === 'HIGH' ? 'bg-orange-100 text-orange-800' :
                              complaint.severity === 'MODERATE' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-gray-100 text-gray-800'
                            }`}>
                              {complaint.severity}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm">{complaint.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-gray-500">No complaints added to this review.</p>
              )}
            </div>

            {/* Findings */}
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 mb-6">
              <h3 className="text-lg font-semibold mb-4">Findings ({audit.findings?.length || 0})</h3>
              {audit.findings && audit.findings.length > 0 ? (
                <div className="space-y-4">
                  {audit.findings.map((finding: any) => (
                    <div key={finding.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4">
                      <div className="flex items-start justify-between mb-2">
                        <h4 className="font-semibold">{finding.title}</h4>
                        <span className={`px-2 py-1 rounded text-xs ${
                          finding.severity === 'CRITICAL' ? 'bg-red-100 text-red-800' :
                          finding.severity === 'HIGH' ? 'bg-orange-100 text-orange-800' :
                          finding.severity === 'MODERATE' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {finding.severity}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">{finding.description}</p>
                      <p className="text-sm font-medium">Recommendation: {finding.recommendation}</p>
                      {finding.management_response && (
                        <p className="text-sm mt-2 text-gray-600 dark:text-gray-400">
                          Management Response: {finding.management_response}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500">No findings added to this review.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}

