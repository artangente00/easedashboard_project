export const dynamic = 'force-dynamic'
import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

// Available services list (matches servicesData.ts)
const allServicesList = [
  { id: 'bsa-risk', name: 'BSA Risk Assessment', description: 'Bank Secrecy Act risk assessment and compliance tracking' },
  { id: 'bond-audit', name: 'Bond Audit', description: 'Comprehensive bond audit and compliance review' },
  { id: 'branch-team-mapping', name: 'Branch & Team Mapping Module', description: 'Map and manage branch locations and team structures' },
  { id: 'it-security-risk', name: 'IT Security Risk Assessment', description: 'Information technology security risk evaluation and assessment' },
  { id: 'training-audit', name: 'Training Audit', description: 'Training audit and compliance review' },
  { id: 'compliance-huddle', name: 'Compliance Huddle' },
  { id: 'policies-procedures', name: 'Policies and Procedures' },
  { id: 'company-licensing', name: 'Company Licensing Orders' },
  { id: 'mlo-licensing', name: 'MLO Licensing' },
  { id: 'mlo-training', name: 'MLO Training' },
  { id: 'lms-training', name: 'LMS Training', description: 'Learning Management System training and compliance tracking' },
  { id: 'mlo-compensation-audit', name: 'MLO Compensation Audit', description: 'Mortgage Loan Originator compensation audit and compliance review' },
  { id: 'mortgage-call-report', name: 'Mortgage Call Report' },
  { id: 'state-filings', name: 'State Filings' },
  { id: 'loan-audits', name: 'Loan Audits' },
  { id: 'examinations', name: 'Examinations' },
  { id: 'compliance-committee', name: 'Compliance Committee' },
  { id: 'i9-audit', name: 'I9 Audit', description: 'I-9 Employment Eligibility Verification audit and compliance review' },
  { id: 'marketing-reviews', name: 'Marketing Reviews' },
  { id: 'pipeline-management', name: 'Pipeline Management' },
  { id: 'bsa-aml-ofac-audit', name: 'BSA/AML & OFAC Audit' },
  { id: 'glba-it-security', name: 'GLBA / IT Security Assessment' },
  { id: 'compliance-blueprint', name: 'Compliance Blueprint Assessment' },
  { id: 'registered-agent', name: 'Registered Agent Services' },
  { id: 'additional-services', name: 'Additional Services' },
  { id: 'suspicious-activity-tracker', name: 'Suspicious Activity Tracker', description: 'Track and manage suspicious activity reports and monitoring' },
  { id: 'consumer-complaint-tracker', name: 'Consumer Complaint Tracker', description: 'Track and manage consumer complaints and resolutions' },
  { id: 'consumer-complaint-program-review', name: 'Consumer Complaint Program Review', description: 'Comprehensive review and assessment of consumer complaint program' },
  { id: 'vendor-management-tool', name: 'Vendor Management Tool', description: 'Manage and track vendor relationships, contracts, and compliance' },
  { id: 'audit-hound', name: 'Audit Hound', description: 'Comprehensive audit tracking and management service' },
]

/**
 * GET /api/clients/[id]/service-orders
 * Returns the client's selected services (from Services & Audit Tools)
 * Also includes licensing orders if requested
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: clientId } = await params
    const { searchParams } = new URL(request.url)
    const includeLicensingOrders = searchParams.get('includeLicensingOrders') === 'true'

    console.log(`[Service Orders API] Fetching services for clientId: ${clientId}`)

    // Fetch client with services from FastAPI. Be tolerant of the occasional
    // 404 from RLS/context timing — prefer to render an empty list rather than
    // break the whole tab.
    let client: any = null
    try {
      client = await serverApi.get(`/clients/${clientId}`)
    } catch (err: any) {
      console.warn(`[Service Orders API] /clients/${clientId} returned`, err?.status, '— treating as empty')
    }

    if (!client) {
      return NextResponse.json({ serviceOrders: [] })
    }

    console.log(`[Service Orders API] Client found: ${client.name} (${client.id})`)

    // Get selected service IDs from FastAPI
    const clientServices = await serverApi.get(`/clients/${clientId}/services`)

    let selectedServiceIds = Array.isArray(clientServices)
      ? clientServices.map((cs: any) => cs.service_id)
      : []

    // If no services in client_services, check legacy client.services field for migration
    if (selectedServiceIds.length === 0 && client.services) {
      try {
        // Try parsing as JSON first
        const parsed = JSON.parse(client.services)
        selectedServiceIds = Array.isArray(parsed) ? parsed : []
      } catch {
        // If not JSON, try splitting by comma
        selectedServiceIds = client.services.split(',').map((s: string) => s.trim()).filter(Boolean)
      }
    }

    // Only return services that were explicitly selected - no default services
    // If no services stored anywhere, return empty array

    console.log(`[Service Orders API] Selected service IDs:`, selectedServiceIds)

    // Map selected service IDs to full service objects
    const serviceOrders: Array<{
      id: string
      type: 'SERVICE' | 'COMPANY_LICENSE' | 'MLO_LICENSE'
      displayName: string
      detail: string
      status: string
      createdAt: Date | null
      updatedAt: Date | null
    }> = allServicesList
      .filter(service => selectedServiceIds.includes(service.id))
      .map(service => ({
        id: service.id,
        type: 'SERVICE' as const,
        displayName: service.name,
        detail: service.description || '',
        status: 'Active',
        createdAt: null,
        updatedAt: null,
      }))

    // Optionally include licensing orders
    if (includeLicensingOrders) {
      const companyOrders = await serverApi.get(`/clients/${clientId}/company-license-orders`)

      const mloOrders = await serverApi.get(`/clients/${clientId}/mlo-licensing-orders`, { is_closed: false })

      const companyOrdersList = Array.isArray(companyOrders) ? companyOrders : (companyOrders?.items || [])
      const mloOrdersList = Array.isArray(mloOrders) ? mloOrders : (mloOrders?.items || [])

      serviceOrders.push(
        ...companyOrdersList.map((order: any) => ({
          id: order.id,
          type: 'COMPANY_LICENSE' as const,
          displayName: `${order.state} - ${order.license_name}`,
          detail: order.license_type || '',
          status: order.overall_status,
          createdAt: order.created_at,
          updatedAt: order.updated_at,
        })),
        ...mloOrdersList.map((order: any) => ({
          id: order.id,
          type: 'MLO_LICENSE' as const,
          displayName: `${order.state_name} - ${order.order_type} (${order.loan_officer_name})`,
          detail: order.loan_officer_name,
          status: order.overall_status,
          createdAt: order.created_at,
          updatedAt: order.updated_at,
        }))
      )
    }

    console.log(`[Service Orders API] Returning ${serviceOrders.length} services`)
    console.log(`[Service Orders API] Services:`, serviceOrders.map(so => so.displayName))

    return NextResponse.json({ serviceOrders })
  } catch (error: any) {
    // Keep the tab renderable — 404 from a sub-call (missing licensing orders,
    // client services list, etc.) shouldn't black out the whole view. Log and
    // return an empty list.
    console.warn('[Service Orders API] sub-call failed:', error?.status, error?.message)
    if (error?.status === 404) {
      return NextResponse.json({ serviceOrders: [] })
    }
    return NextResponse.json(
      { error: error.message || 'Failed to fetch service orders', serviceOrders: [] },
      { status: 500 }
    )
  }
}
