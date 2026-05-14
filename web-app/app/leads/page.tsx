import { getLeadsDashboardData } from './dashboard-data'
import LeadsPageClient from './LeadsPageClient'

export default async function LeadsPage() {
  try {
    const dashboardData = await getLeadsDashboardData()
    return <LeadsPageClient dashboardData={dashboardData} />
  } catch (error: any) {
    // If database tables don't exist yet, return empty data
    console.error('Error fetching leads dashboard data:', error)
    const emptyData = {
      totalLeads: 0,
      activeLeads: 0,
      convertedLeads: 0,
      convertedLeadsData: [],
      followUpsDueToday: 0,
      proposalsInPlay: 0,
      avgLeadAgeDays: 0,
      countsByStatus: {
        LEAD_RECEIVED: 0,
        CONTACTED: 0,
        IN_PROGRESS: 0,
        PROPOSAL_SENT: 0,
        NEGOTIATION: 0,
        COLD: 0,
        CONVERTED: 0,
        NOT_INTERESTED: 0,
      },
      countsByOwner: [],
      countsBySource: [],
      followUpBuckets: {
        dueToday: 0,
        overdue: 0,
        noNextFollowUp: 0,
        stale30Plus: 0,
      },
      hotLeads: [],
      recentActivities: [],
      pipelineMrr: 0,
      conversionFunnel: [],
      agingByStage: [],
    }
    return <LeadsPageClient dashboardData={emptyData} />
  }
}
