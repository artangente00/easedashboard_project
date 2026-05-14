import { serverApi } from './api-client'
// TODO: Remove prisma stub - migrate all queries below to use serverApi
const prisma: any = null

/**
 * Helper function to recompute audit metrics for complaint audits
 */
export async function recomputeAuditMetrics(auditId: string) {
  const items = await prisma.complaint_audit_items.findMany({
    where: { audit_id: auditId },
  })

  const totalComplaints = items.length
  const highRiskComplaints = items.filter((item: any) => 
    item.severity === 'HIGH' || item.severity === 'CRITICAL' || 
    item.udaap_flag || item.fair_lending_flag
  ).length
  const udaapFlags = items.filter((item: any) => item.udaap_flag).length
  const fairLendingFlags = items.filter((item: any) => item.fair_lending_flag).length

  // Calculate repeat actors (LOs, branches, vendors with 2+ complaints)
  const loCounts: Record<string, number> = {}
  const branchCounts: Record<string, number> = {}
  const vendorCounts: Record<string, number> = {}
  
  items.forEach((item: any) => {
    if (item.lo_id) {
      loCounts[item.lo_id] = (loCounts[item.lo_id] || 0) + 1
    }
    if (item.branch_name) {
      branchCounts[item.branch_name] = (branchCounts[item.branch_name] || 0) + 1
    }
    if (item.vendor_name) {
      vendorCounts[item.vendor_name] = (vendorCounts[item.vendor_name] || 0) + 1
    }
  })

  const repeatActorCount = Object.values(loCounts).filter((c: number) => c >= 2).length +
    Object.values(branchCounts).filter((c: number) => c >= 2).length +
    Object.values(vendorCounts).filter((c: number) => c >= 2).length

  // Calculate average time to resolve
  const resolvedItems = items.filter((item: any) => item.time_to_resolve_days !== null)
  const avgTimeToResolve = resolvedItems.length > 0
    ? resolvedItems.reduce((sum: number, item: any) => sum + (item.time_to_resolve_days || 0), 0) / resolvedItems.length
    : null

  // Calculate percent within policy timeline
  const withinPolicy = items.filter((item: any) => item.within_policy_timeline === true).length
  const percentWithinPolicy = resolvedItems.length > 0
    ? (withinPolicy / resolvedItems.length) * 100
    : null

  await prisma.complaint_audits.update({
    where: { id: auditId },
    data: {
      total_complaints: totalComplaints,
      high_risk_complaint_count: highRiskComplaints,
      repeat_actor_complaint_count: repeatActorCount,
      avg_time_to_resolve_days: avgTimeToResolve,
      percent_within_policy_timeline: percentWithinPolicy,
      udaap_flag_count: udaapFlags,
      fair_lending_flag_count: fairLendingFlags,
    },
  })
}
