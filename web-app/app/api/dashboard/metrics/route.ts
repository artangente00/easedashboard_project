import { NextRequest, NextResponse } from 'next/server'
import { serverApi } from '@/lib/api-client'

export const dynamic = 'force-dynamic'

const EMPTY: Record<string, any> = {
  summary: { totalClients: 0, activeClients: 0, averageRiskScore: '0.0', highRiskClients: 0, inProgressAudits: 0 },
  bsaRiskAssessment: { clientsOverdue: 0, overdueClients: [] },
  complianceHuddle: { completedThisMonth: 0, outstandingFollowUps: 0 },
  policiesProcedures: { percentUpdatedThisYear: 0, overdueForReview: 0, missingAcknowledgment: 0 },
  companyLicensing: { openOrders: 0, recentlyApproved: 0, pendingAgencyAction: 0, deficiencies: 0, averageTurnaroundDays: 0, mapData: {} },
  mloLicensing: { openFiles: 0 },
  mloTraining: { annualCompletionPercent: 0, coursesOverdue: 0, coursesExpiring30Days: 0 },
  mortgageCallReport: { completionPercent: 0, clientsMissingData: 0 },
  loanAudits: { filesAuditedThisMonth: 0, averageFindingsPerFile: 0, topFindings: [] },
  examinations: { activeExams: 0, deadlinesApproaching: 0, outstandingCorrectiveActions: 0 },
  complianceCommittee: { nextMeetingDate: null, openActionItems: 0 },
  bsaAmlOfacAudit: { clientsMissingAudit: 0, clientsList: [] },
  registeredAgentServices: { totalEntitiesManaged: 0, averagePerClient: 0, percentWithActiveCoverage: 0 },
  openTasksByCategory: {},
  tickets: { openTickets: 0, byQueue: {}, averageResponseTime: 0, slaCompliance: 0 },
  projects: { activeProjects: 0, atRiskProjects: 0, completionRate: 0 },
  sarReports: { overdueSARs: 0, dueSoonSARs: 0, filingComplianceRate: 0 },
  consumerComplaints: { openComplaints: 0, unresolvedOver30Days: 0, byCategory: {} },
  auditFindings: { criticalFindings: 0, highPriorityFindings: 0, topClients: [] },
  stateFilings: { overdueFilings: 0, upcomingDeadlines: 0 },
  operationalMetrics: null,
  completionThroughput: { serviceOrdersCompletedLast7Days: 0, serviceOrdersCompletedLast30Days: 0, projectsCompletedLast7Days: 0, tasksCompletedLast7Days: 0, averageCompletionTimeByService: {} },
  expiringLicenses: [],
}

export async function GET(_request: NextRequest) {
  try {
    const data = await serverApi.get<Record<string, any>>('/dashboard/metrics')
    // Map FastAPI flat response into the nested shape the dashboard expects
    const merged = {
      ...EMPTY,
      summary: {
        ...EMPTY.summary,
        totalClients: data.totalClients ?? data.total_clients ?? 0,
        activeClients: data.activeClients ?? data.active_clients ?? 0,
      },
      companyLicensing: {
        ...EMPTY.companyLicensing,
        openOrders: data.totalLicenses ?? 0,
        recentlyApproved: data.activeLicenses ?? 0,
        deficiencies: data.expiredLicenses ?? 0,
      },
      tickets: { ...EMPTY.tickets, openTickets: data.openTickets ?? 0 },
      expiringLicenses: data.expiringLicenses ?? [],
    }
    return NextResponse.json(merged)
  } catch {
    return NextResponse.json(EMPTY)
  }
}
