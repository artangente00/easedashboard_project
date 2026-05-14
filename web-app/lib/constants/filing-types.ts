/**
 * Shared filing type label mappings for service orders.
 *
 * These use the snake_case keys returned by the backend service-order system.
 * For the UPPER_CASE enum-based labels used by the RA-services / filing-request
 * domain, import FILING_TYPE_LABELS from '@/lib/types/elite-registered-agent'.
 */

export const SERVICE_ORDER_FILING_TYPE_LABELS: Record<string, string> = {
  registered_agent: 'Registered Agent',
  corp_annual_report: 'Corp Annual Report',
  llc_annual_report: 'LLC Annual Report',
  dba_trade_name: 'DBA / Trade Name',
  amendment: 'Amendment',
  change_of_agent: 'Change of Agent',
  change_of_registered_agent: 'Change of Registered Agent',
  dissolution: 'Dissolution',
  withdrawal: 'Withdrawal',
  foreign_qualification: 'Foreign Qualification',
  certificate_of_authority: 'Certificate of Authority / Foreign Qualification',
  conversion: 'Conversion',
  reinstatement: 'Reinstatement',
  certificate_of_good_standing: 'Certificate of Good Standing',
  registered_agent_annual: 'Registered Agent (Annual Service)',
  annual_report: 'Annual Report',
  biennial_report: 'Biennial Report',
  statement_of_information: 'Statement of Information',
  dba_registration: 'DBA Registration',
  dba_renewal: 'DBA Renewal',
  ein_application: 'EIN Application',
  miscellaneous: 'Miscellaneous',
  other: 'Other',
}

/** All known filing type keys (for SoS detail admin views) */
export const SOS_FILING_TYPES = [
  'corp_annual_report',
  'llc_annual_report',
  'dba_trade_name',
  'amendment',
  'change_of_registered_agent',
  'dissolution',
  'withdrawal',
  'certificate_of_authority',
  'conversion',
  'reinstatement',
  'certificate_of_good_standing',
  'registered_agent_annual',
  'miscellaneous',
  'other',
] as const
