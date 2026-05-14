import { serverApi } from '@/lib/api-client'

export async function getLeadsDashboardData() {
  const data = await serverApi.get('/leads?archived=false&per_page=500')
  const leads: any[] = data.leads || []
  const stats = data.stats || {}

  const now = new Date()
  const todayStart = new Date(now)
  todayStart.setHours(0, 0, 0, 0)
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)

  const totalLeads = stats.total ?? leads.length
  const activeLeads = stats.active ?? leads.filter((l: any) => !['CONVERTED', 'NOT_INTERESTED'].includes(l.status)).length
  const convertedLeads = leads.filter((l: any) => l.status === 'CONVERTED').length
  const followUpsDueToday = stats.follow_ups_due_today ?? leads.filter((l: any) => {
    if (!l.next_follow_up_at) return false
    return new Date(l.next_follow_up_at) <= now && !['CONVERTED', 'NOT_INTERESTED'].includes(l.status)
  }).length
  const proposalsInPlay = stats.proposals_sent ?? leads.filter((l: any) =>
    ['PROPOSAL_SENT', 'NEGOTIATION'].includes(l.status)
  ).length

  const avgLeadAgeDays = leads.length > 0
    ? Math.round(leads.reduce((sum: number, lead: any) => {
        const age = (now.getTime() - new Date(lead.created_at).getTime()) / (1000 * 60 * 60 * 24)
        return sum + age
      }, 0) / leads.length)
    : 0

  const countsByStatus: Record<string, number> = {
    LEAD_RECEIVED: 0, CONTACTED: 0, IN_PROGRESS: 0, PROPOSAL_SENT: 0,
    NEGOTIATION: 0, COLD: 0, CONVERTED: 0, NOT_INTERESTED: 0,
  }
  leads.forEach((l: any) => {
    if (l.status in countsByStatus) countsByStatus[l.status] = (countsByStatus[l.status] ?? 0) + 1
  })

  const ownerCounts: Record<string, number> = {}
  leads.forEach((l: any) => {
    const owner = l.lead_owner_name || 'Unassigned'
    ownerCounts[owner] = (ownerCounts[owner] || 0) + 1
  })
  const countsByOwner = Object.entries(ownerCounts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)

  const sourceCounts: Record<string, number> = {}
  leads.forEach((l: any) => {
    const source = l.lead_source || 'OTHER'
    sourceCounts[source] = (sourceCounts[source] || 0) + 1
  })
  const countsBySource = Object.entries(sourceCounts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)

  const followUpBuckets = {
    dueToday: leads.filter((l: any) => {
      if (!l.next_follow_up_at) return false
      const d = new Date(l.next_follow_up_at)
      return d <= todayStart && d >= new Date(todayStart.getTime() - 24 * 60 * 60 * 1000)
    }).length,
    overdue: leads.filter((l: any) => {
      if (!l.next_follow_up_at) return false
      return new Date(l.next_follow_up_at) < new Date(todayStart.getTime() - 24 * 60 * 60 * 1000)
    }).length,
    noNextFollowUp: leads.filter((l: any) => !l.next_follow_up_at).length,
    stale30Plus: leads.filter((l: any) => {
      if (!l.last_activity_at) return true
      return new Date(l.last_activity_at) < thirtyDaysAgo
    }).length,
  }

  const hotLeads = leads
    .filter((l: any) => ['HIGH', 'HOT'].includes(l.priority) && l.status !== 'CONVERTED')
    .slice(0, 10)
    .map((l: any) => ({
      id: l.id,
      name: l.full_name,
      company: l.company_name,
      status: l.status,
      priority: l.priority,
    }))

  // Get recent activities from the API
  let recentActivities: any[] = []
  try {
    // Use the first few lead IDs to get activities, or fetch a general activity list
    const activitiesData = await serverApi.get('/leads?archived=false&per_page=5&sort=updatedAt_desc')
    const recentLeads: any[] = activitiesData.leads || []
    for (const lead of recentLeads.slice(0, 5)) {
      try {
        const actData = await serverApi.get(`/leads/${lead.id}/activities`)
        const acts: any[] = (actData.activities || actData || []).slice(0, 2)
        acts.forEach((a: any) => {
          recentActivities.push({
            id: a.id,
            timestamp: a.timestamp,
            type: a.type,
            summary: a.summary,
            actorName: a.actor_name,
            leadName: lead.full_name,
            companyName: lead.company_name,
          })
        })
      } catch {}
    }
    recentActivities = recentActivities
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 10)
  } catch {}

  // Pipeline MRR: sum proposed_mrr across active (non-converted, non-not-interested) leads
  const pipelineMrr = leads
    .filter((l: any) => !['CONVERTED', 'NOT_INTERESTED'].includes(l.status))
    .reduce((sum: number, l: any) => sum + (l.proposed_mrr || 0), 0)

  const convertedLeadsData = leads
    .filter((l: any) => l.status === 'CONVERTED' && l.converted_at)
    .map((l: any) => ({ id: l.id, converted_at: l.converted_at }))

  // Conversion funnel: leads that reached each stage (cumulative)
  const funnelOrder = ['LEAD_RECEIVED', 'CONTACTED', 'IN_PROGRESS', 'PROPOSAL_SENT', 'NEGOTIATION', 'CONVERTED']
  const funnelCounts = funnelOrder.map(stage => {
    const idx = funnelOrder.indexOf(stage)
    // Count leads that are AT or PAST this stage
    return leads.filter((l: any) => funnelOrder.indexOf(l.status) >= idx || l.status === stage).length
  })
  const conversionFunnel = funnelOrder.map((stage, i) => ({
    stage,
    count: countsByStatus[stage] ?? 0,
    cumulative: funnelCounts[i] ?? 0,
    rate: i === 0 ? 100 : (funnelCounts[0] ?? 0) > 0 ? Math.round(((funnelCounts[i] ?? 0) / (funnelCounts[0] ?? 1)) * 100) : 0,
  }))

  // Lead aging by stage: average days leads have been in each status
  const agingByStage = Object.entries(countsByStatus)
    .filter(([_, count]) => count > 0)
    .map(([stage, count]) => {
      const stageLeads = leads.filter((l: any) => l.status === stage)
      const avgDays = stageLeads.length > 0
        ? Math.round(stageLeads.reduce((sum: number, l: any) => {
            return sum + (now.getTime() - new Date(l.created_at).getTime()) / 86400000
          }, 0) / stageLeads.length)
        : 0
      return { stage, count, avgDays }
    })

  return {
    totalLeads,
    activeLeads,
    convertedLeads,
    convertedLeadsData,
    followUpsDueToday,
    proposalsInPlay,
    avgLeadAgeDays,
    countsByStatus,
    countsByOwner,
    countsBySource,
    followUpBuckets,
    hotLeads,
    recentActivities,
    pipelineMrr,
    conversionFunnel,
    agingByStage,
  }
}
