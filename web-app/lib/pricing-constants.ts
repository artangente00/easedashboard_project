/**
 * EASE Pricing & Service Alignment Constants
 * Used for lead service fit analysis and revenue projection.
 *
 * Source: contracts.py tier_subscription_prices, alacarte_pricing table,
 * and EASEca_Pricing Breakdown v3.
 */

// ─── Tier Subscription Base Prices (monthly) ────────────────────────────────
export const TIER_SUBSCRIPTION_PRICES: Record<string, number> = {
  Launch:           999,
  Grow:            1499,
  Scale:           2599,
  Thrive:          4999,
  Enterprise:      5999,
  'Enterprise Plus': 7999,
}

// ─── Tier Recommendation Logic ──────────────────────────────────────────────
// Based on states_licensed count + company_size_lo_count
export function recommendTier(statesLicensed: number, loCount: number | null): string {
  if (loCount && loCount >= 100) return 'Enterprise Plus'
  if (statesLicensed >= 13) return 'Enterprise'
  if (statesLicensed >= 6) return 'Thrive'
  if (statesLicensed >= 2) return 'Scale'
  if (statesLicensed >= 1) return 'Grow'
  return 'Launch'
}

// ─── Interested-In Category → EASE Service Mapping ──────────────────────────
// Maps lead's interested_in categories to specific EASE services (by service ID
// from servicesData.ts)
export const INTEREST_TO_SERVICES: Record<string, Array<{ id: string; name: string }>> = {
  LICENSING: [
    { id: 'company-licensing', name: 'Company Licensing Orders' },
    { id: 'mlo-licensing', name: 'MLO Licensing' },
    { id: 'registered-agent', name: 'Registered Agent Services' },
    { id: 'state-filings', name: 'State Filings' },
  ],
  COMPLIANCE_MANAGEMENT: [
    { id: 'compliance-huddle', name: 'Compliance Huddle' },
    { id: 'compliance-committee', name: 'Compliance Committee' },
    { id: 'compliance-blueprint', name: 'Compliance Blueprint Assessment' },
    { id: 'consumer-complaint-tracker', name: 'Consumer Complaint Tracker' },
    { id: 'vendor-management-tool', name: 'Vendor Management Tool' },
  ],
  MCR_FILINGS: [
    { id: 'mortgage-call-report', name: 'Mortgage Call Report' },
    { id: 'state-filings', name: 'State Filings' },
  ],
  TRAINING: [
    { id: 'mlo-training', name: 'MLO Training' },
    { id: 'lms-training', name: 'LMS Training' },
    { id: 'training-audit', name: 'Training Audit' },
  ],
  BSA_AML: [
    { id: 'bsa-risk', name: 'BSA Risk Assessment' },
    { id: 'bsa-aml-ofac-audit', name: 'BSA/AML & OFAC Audit' },
    { id: 'suspicious-activity-tracker', name: 'Suspicious Activity Tracker' },
  ],
  POLICY_REVIEW: [
    { id: 'policies-procedures', name: 'Policies and Procedures' },
    { id: 'marketing-reviews', name: 'Marketing Reviews' },
  ],
  AUDIT_PREP: [
    { id: 'loan-audits', name: 'Loan Audits' },
    { id: 'mlo-compensation-audit', name: 'MLO Compensation Audit' },
    { id: 'bond-audit', name: 'Bond Audit' },
    { id: 'i9-audit', name: 'I9 Audit' },
    { id: 'examinations', name: 'Examinations' },
    { id: 'audit-hound', name: 'Audit Hound' },
    { id: 'glba-it-security', name: 'GLBA / IT Security Assessment' },
  ],
  OTHER: [
    { id: 'pipeline-management', name: 'Pipeline Management' },
    { id: 'additional-services', name: 'Additional Services' },
  ],
}

// ─── Talking Points per Interest Category ───────────────────────────────────
export const INTEREST_TALKING_POINTS: Record<string, string> = {
  LICENSING:
    'Discuss Company Licensing Orders for new/renewal state licenses, MLO Licensing for individual originators, and Registered Agent services for multi-state compliance.',
  COMPLIANCE_MANAGEMENT:
    'Highlight the Compliance Huddle (regular compliance check-ins), Compliance Committee facilitation, and the Compliance Blueprint Assessment for a full program review.',
  MCR_FILINGS:
    'Emphasize our Mortgage Call Report service that handles quarterly/annual MCR filings and State Filings management.',
  TRAINING:
    'Cover MLO Training (SAFE Act CE), LMS Training platform access, and Training Audit to ensure compliance with state-specific requirements.',
  BSA_AML:
    'Lead with BSA Risk Assessment, then BSA/AML & OFAC Audit for comprehensive anti-money laundering compliance, plus the Suspicious Activity Tracker for ongoing monitoring.',
  POLICY_REVIEW:
    'Present Policies & Procedures review/update services and Marketing Reviews to ensure advertising compliance.',
  AUDIT_PREP:
    'Cover our full audit suite: Loan Audits, MLO Compensation Audit, Bond Audit, I-9 Audit, Examinations support, and the GLBA/IT Security Assessment.',
  OTHER:
    'Discuss Pipeline Management for loan tracking and any additional custom services that may fit their needs.',
}

// ─── Revenue Projection Helpers ─────────────────────────────────────────────
// Estimate additional a-la-carte revenue beyond base tier subscription.
// Average a-la-carte add-on per interest category (conservative estimate).
const AVG_ALACARTE_PER_CATEGORY = 250  // $/month

export function projectMonthlyRevenue(
  tier: string,
  interestedInCount: number,
): { baseTier: number; estimatedAddOns: number; total: number } {
  const baseTier = TIER_SUBSCRIPTION_PRICES[tier] || 0
  // Assume ~1 add-on service per interested-in category beyond what's included in tier
  const estimatedAddOns = Math.max(0, interestedInCount - 2) * AVG_ALACARTE_PER_CATEGORY
  return {
    baseTier,
    estimatedAddOns,
    total: baseTier + estimatedAddOns,
  }
}
