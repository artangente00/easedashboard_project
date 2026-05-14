/**
 * Finding Templates for Loan Audit Checkpoints
 * Auto-populates finding details when a checkpoint fails
 */

export interface FindingTemplate {
  checkpointId: string
  defaultIssueSummary: string
  defaultExplanation: string
  defaultRecommendation: string
  regulatoryCitation?: string
  severityOverride?: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL'
}

export const FINDING_TEMPLATES: Record<string, FindingTemplate> = {
  intent_to_proceed: {
    checkpointId: 'intent_to_proceed',
    defaultIssueSummary: 'Intent to Proceed not properly documented',
    defaultExplanation: 'The Intent to Proceed was not obtained or documented before charging fees (except credit report fee).',
    defaultRecommendation: 'Ensure Intent to Proceed is obtained and documented before charging any fees. Review fee collection procedures to ensure compliance with TRID requirements.',
    regulatoryCitation: '12 CFR 1026.19(e)(1)(iv)',
    severityOverride: 'HIGH',
  },
  initial_loan_application: {
    checkpointId: 'initial_loan_application',
    defaultIssueSummary: 'Initial Loan Application incomplete or missing',
    defaultExplanation: 'The initial loan application is missing required information or was not properly completed.',
    defaultRecommendation: 'Ensure all required fields on the initial loan application are completed accurately and completely.',
    regulatoryCitation: '12 CFR 1002.13',
    severityOverride: 'MODERATE',
  },
  privacy_notice: {
    checkpointId: 'privacy_notice',
    defaultIssueSummary: 'Privacy Notice issue identified',
    defaultExplanation: 'The Privacy Notice contains inconsistent or unverifiable contact information, or was not provided in a timely manner.',
    defaultRecommendation: 'Standardize the phone number on all Privacy Notices to a verifiable number clearly associated with the company. Ensure the phone number is monitored and voicemail messages are returned.',
    regulatoryCitation: '12 CFR 1016.9',
    severityOverride: 'MODERATE',
  },
  us_patriot_act: {
    checkpointId: 'us_patriot_act',
    defaultIssueSummary: 'US Patriot Act disclosure missing or incomplete',
    defaultExplanation: 'The Patriot Act disclosure was not present within the loan file or was not fully executed.',
    defaultRecommendation: 'Ensure the borrower\'s identification has been verified at closing. Provide all documents, fully executed, for each borrower. Retain all executed documents within the LOS to ensure compliance with record retention requirements.',
    regulatoryCitation: '31 CFR 1020.220',
    severityOverride: 'HIGH',
  },
  trid_disclosures: {
    checkpointId: 'trid_disclosures',
    defaultIssueSummary: 'TRID disclosure timing or accuracy issue',
    defaultExplanation: 'The Loan Estimate or Closing Disclosure was not provided within required timeframes or contains inaccuracies.',
    defaultRecommendation: 'Review TRID disclosure timing requirements and ensure all disclosures are provided within required timeframes. Verify accuracy of all disclosed amounts and terms.',
    regulatoryCitation: '12 CFR 1026.19',
    severityOverride: 'HIGH',
  },
  trid_tolerances: {
    checkpointId: 'trid_tolerances',
    defaultIssueSummary: 'TRID tolerance violation',
    defaultExplanation: 'The Closing Disclosure contains fees that exceed TRID tolerance limits without a valid change of circumstance.',
    defaultRecommendation: 'Review tolerance calculations and ensure all fee increases are supported by valid changes of circumstance. Implement tolerance cures where required.',
    regulatoryCitation: '12 CFR 1026.19(e)(3)',
    severityOverride: 'HIGH',
  },
  initial_escrow_statement: {
    checkpointId: 'initial_escrow_statement',
    defaultIssueSummary: 'Initial Escrow Statement missing or unexecuted',
    defaultExplanation: 'The executed initial Escrow Statement was not present within the loan files.',
    defaultRecommendation: 'Include the initial Escrow Statement with all other documents. Retain all documentation throughout the loan process to ensure compliance with record retention requirements.',
    regulatoryCitation: '12 CFR 1024.17',
    severityOverride: 'MODERATE',
  },
  security_instrument: {
    checkpointId: 'security_instrument',
    defaultIssueSummary: 'Security Instrument missing or unexecuted',
    defaultExplanation: 'The Security Instrument was present but not fully executed within the loan file.',
    defaultRecommendation: 'Provide all documents, fully executed, for each borrower to ensure the most accurate audit results. Maintain all executed documents within the LOS to ensure compliance with record retention requirements.',
    regulatoryCitation: 'State-specific',
    severityOverride: 'HIGH',
  },
  note: {
    checkpointId: 'note',
    defaultIssueSummary: 'Note missing or unexecuted',
    defaultExplanation: 'The Note was present but not fully executed within the loan file.',
    defaultRecommendation: 'Provide all documents, fully executed, for each borrower. Maintain all executed documents within the LOS to ensure compliance with record retention requirements.',
    regulatoryCitation: 'State-specific',
    severityOverride: 'HIGH',
  },
  right_to_cancel: {
    checkpointId: 'right_to_cancel',
    defaultIssueSummary: 'Right to Cancel notice missing or unexecuted',
    defaultExplanation: 'The Notice of Right to Cancel was present but not fully executed within the loan file.',
    defaultRecommendation: 'Ensure the Notice of Right to Cancel is properly executed and retained. Maintain all executed documents within the LOS.',
    regulatoryCitation: '12 CFR 1026.23',
    severityOverride: 'HIGH',
  },
  safe_act: {
    checkpointId: 'safe_act',
    defaultIssueSummary: 'SAFE Act compliance issue',
    defaultExplanation: 'SAFE Act license information is missing, incorrect, or not properly disclosed on required documents.',
    defaultRecommendation: 'Verify all loan originators have appropriate licenses and that NMLS information is correctly disclosed on the note and mortgage.',
    regulatoryCitation: '12 CFR 1026.36',
    severityOverride: 'HIGH',
  },
  risk_based_pricing_notice: {
    checkpointId: 'risk_based_pricing_notice',
    defaultIssueSummary: 'Risk-Based Pricing Notice issue',
    defaultExplanation: 'The Risk-Based Pricing Notice was not provided, was provided untimely, or contains inaccuracies.',
    defaultRecommendation: 'Ensure Risk-Based Pricing Notices are provided to all applicants within required timeframes and contain accurate information.',
    regulatoryCitation: '12 CFR 1022.72',
    severityOverride: 'MODERATE',
  },
  state_disclosures: {
    checkpointId: 'state_disclosures',
    defaultIssueSummary: 'State-specific disclosure missing or incomplete',
    defaultExplanation: 'Required state-specific disclosures are missing or incomplete for the property state.',
    defaultRecommendation: 'Review state-specific disclosure requirements and ensure all required disclosures are provided and properly executed.',
    regulatoryCitation: 'State-specific',
    severityOverride: 'MODERATE',
  },
}

/**
 * Get finding template for a checkpoint
 */
export function getFindingTemplate(checkpointId: string): FindingTemplate | null {
  return FINDING_TEMPLATES[checkpointId] || null
}

/**
 * Generate finding from template
 */
export function generateFindingFromTemplate(checkpointId: string): Partial<FindingTemplate> | null {
  const template = getFindingTemplate(checkpointId)
  if (!template) return null

  return {
    defaultIssueSummary: template.defaultIssueSummary,
    defaultExplanation: template.defaultExplanation,
    defaultRecommendation: template.defaultRecommendation,
    regulatoryCitation: template.regulatoryCitation,
    severityOverride: template.severityOverride,
  }
}



