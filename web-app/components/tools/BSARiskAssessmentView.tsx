'use client'

import { useState, useEffect } from 'react'
import { Shield, ChevronDown, ChevronRight, Paperclip, Building2, Hash, Calendar, User, UserCheck, FileText as FileTextIcon, Image as ImageIcon, Upload, Download, Lock, Save, CheckCircle } from 'lucide-react'
import { useClients } from '@/context/ClientContext'
import { useAuth } from '@/context/AuthContext'
import ClientLogo from '@/components/client/ClientLogo'
import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'

type TabId = 'inputs' | 'heatmap'

// NOTE:
// This is a structural skeleton for the BSA Risk Assessment module.
// Once you provide the exact Risk Factors, Categories, and data points,
// we will replace the placeholder config and scales below with your
// precise specification (no extra fields, no omissions).

interface RiskMatrixRow {
  inherentRiskLevel: string
  performanceRange: string
  controlStrengthScore: number
  residualRiskLevel: string
  likelihood: number
  impact: number
  residualRiskScore: number
  controlStrengthDescription: string
}

interface RiskFactor {
  id: string
  category: string
  name: string
  whyItMatters?: string
  impactOfChanges?: string
  controlFactorNotes?: string
  matrix?: RiskMatrixRow[]
}

interface RiskFactorInput {
  inherentRiskDefinition?: string
  controlStrength?: string
  // The following are derived outputs that will come from your scoring tables.
  likelihoodScore?: number
  impactScore?: number
  residualRisk?: string
  residualScore?: number
}

const sampleRiskFactors: RiskFactor[] = [
  {
    id: 'prod-agency',
    category: 'Products & Services Risk Factors',
    name: 'Agency Loan Products (Conventional, FHA, VA, USDA)',
    // This long narrative is the true "Why It Matters" text for this factor
    whyItMatters:
      'Agency-backed and conforming loans carry lower inherent AML risk because of standardized underwriting, investor oversight, and data transparency. However, examiners expect full CIP/CDD and OFAC checks to prevent reliance on investor diligence alone.',
    // Shorter note about how changes affect risk
    impactOfChanges:
      'Shifts toward higher-risk or non-agency products (e.g., non-traditional features) may require enhanced due diligence and monitoring.',
    // Generic control note used when no specific matrix row applies (other factors may rely on this)
    controlFactorNotes:
      'Centralized product governance with documented approval process and periodic review helps mitigate residual risk.',
    matrix: [
      // Low inherent risk, >80% of total loans
      {
        inherentRiskLevel: 'Low',
        performanceRange: '>80% of total loans',
        controlStrengthScore: 1,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No consistent agency/non-agency segmentation. Reliance on investor or correspondent due diligence without internal validation.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '>80% of total loans',
        controlStrengthScore: 2,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Basic loan type tracking; limited internal re-verification or OFAC sampling.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '>80% of total loans',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Documented monitoring of agency/non-agency mix; periodic QC on investor files.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '>80% of total loans',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated loan type tagging; secondary review and independent AML validation testing in place.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '>80% of total loans',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully integrated system linking origination, AML monitoring, and investor reporting. Continuous analytics validate investor QC and internal CIP/CDD alignment.',
      },
      // Moderate inherent risk, 50–80% of total loans
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '50–80% of total loans',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No consistent agency/non-agency segmentation. Reliance on investor or correspondent due diligence without internal validation.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '50–80% of total loans',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Basic loan type tracking; limited internal re-verification or OFAC sampling.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '50–80% of total loans',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Documented monitoring of agency/non-agency mix; periodic QC on investor files.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '50–80% of total loans',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated loan type tagging; secondary review and independent AML validation testing in place.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '50–80% of total loans',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully integrated system linking origination, AML monitoring, and investor reporting. Continuous analytics validate investor QC and internal CIP/CDD alignment.',
      },
      // High inherent risk, <50% of total loans
      {
        inherentRiskLevel: 'High',
        performanceRange: '<50% of total loans',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No consistent agency/non-agency segmentation. Reliance on investor or correspondent due diligence without internal validation.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '<50% of total loans',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Basic loan type tracking; limited internal re-verification or OFAC sampling.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '<50% of total loans',
        controlStrengthScore: 3,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Documented monitoring of agency/non-agency mix; periodic QC on investor files.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '<50% of total loans',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated loan type tagging; secondary review and independent AML validation testing in place.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '<50% of total loans',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully integrated system linking origination, AML monitoring, and investor reporting. Continuous analytics validate investor QC and internal CIP/CDD alignment.',
      },
    ],
  },
  {
    id: 'prod-heloc',
    category: 'Products & Services Risk Factors',
    name: 'Home Equity Lines of Credit (HELOCs)',
    // This long narrative is the true "Why It Matters" text for this factor
    whyItMatters:
      'HELOCs present higher AML risk due to their revolving nature, which can facilitate layering, structuring, or rapid fund movement. FinCEN classifies open-end mortgage lending as a moderate to high-risk activity without enhanced monitoring.',
    // Shorter note about how changes affect risk
    impactOfChanges:
      'Rapid growth or marketing campaigns can increase exposure and drive additional monitoring requirements.',
    // Generic control note used when no specific matrix row applies (other factors may rely on this)
    controlFactorNotes:
      'Strong underwriting standards and periodic line reviews help manage residual risk.',
    matrix: [
      // Low inherent risk, <5% of total loans
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<5% of total loans',
        controlStrengthScore: 1,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Limited tracking of draws or repayments; manual monitoring only during underwriting.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<5% of total loans',
        controlStrengthScore: 2,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Periodic balance reviews but no ongoing behavioral or transactional analysis.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<5% of total loans',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Utilization reports reviewed monthly; suspicious activity manually escalated.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<5% of total loans',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated utilization thresholds and transaction monitoring linked to AML systems.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<5% of total loans',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully automated real-time monitoring of line usage, linked to behavioral analytics, with alerts feeding directly into SAR workflow and EDD case management.',
      },
      // Moderate inherent risk, 5–15% of total loans
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '5–15% of total loans',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Limited tracking of draws or repayments; manual monitoring only during underwriting.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '5–15% of total loans',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Periodic balance reviews but no ongoing behavioral or transactional analysis.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '5–15% of total loans',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Utilization reports reviewed monthly; suspicious activity manually escalated.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '5–15% of total loans',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated utilization thresholds and transaction monitoring linked to AML systems.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '5–15% of total loans',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully automated real-time monitoring of line usage, linked to behavioral analytics, with alerts feeding directly into SAR workflow and EDD case management.',
      },
      // High inherent risk, >15% of total loans
      {
        inherentRiskLevel: 'High',
        performanceRange: '>15% of total loans',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Limited tracking of draws or repayments; manual monitoring only during underwriting.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>15% of total loans',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Periodic balance reviews but no ongoing behavioral or transactional analysis.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>15% of total loans',
        controlStrengthScore: 3,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Utilization reports reviewed monthly; suspicious activity manually escalated.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>15% of total loans',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated utilization thresholds and transaction monitoring linked to AML systems.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>15% of total loans',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully automated real-time monitoring of line usage, linked to behavioral analytics, with alerts feeding directly into SAR workflow and EDD case management.',
      },
    ],
  },
  {
    id: 'prod-fraud-cases',
    category: 'Products & Services Risk Factors',
    name: 'Confirmed or Suspected Mortgage Fraud Cases (%)',
    whyItMatters:
      'Detected or confirmed fraud cases are a direct measure of control effectiveness and red-flag detection. Examiners assess whether SARs were filed timely and QC findings were addressed through corrective actions. Rising fraud trends signal deficiencies in underwriting or monitoring and elevate inherent risk. Declining cases generally indicate effective prevention, employee training, or system improvements.',
    impactOfChanges:
      'Increasing fraud rates may indicate systemic weaknesses requiring immediate remediation and enhanced controls. Declining rates should be validated to ensure they reflect genuine improvements rather than detection gaps or reporting deficiencies.',
    matrix: [
      // Low inherent risk, <0.5% of total loans
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<0.5% of total loans',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Manual or reactive fraud detection; inconsistent SAR escalation and limited QC validation.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<0.5% of total loans',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Basic training and reactive monitoring; limited trend analysis or case documentation.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<0.5% of total loans',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Established QC sampling, periodic fraud reviews, and consistent SAR filing.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<0.5% of total loans',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated detection triggers, escalation protocols, and post-mortem fraud root-cause reviews.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<0.5% of total loans',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Integrated fraud analytics platform linking origination data, QC systems, and SAR decisioning; predictive red-flag detection and continuous control testing.',
      },
      // Moderate inherent risk, 0.5–1.5% of total loans
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '0.5–1.5% of total loans',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Manual or reactive fraud detection; inconsistent SAR escalation and limited QC validation.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '0.5–1.5% of total loans',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Basic training and reactive monitoring; limited trend analysis or case documentation.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '0.5–1.5% of total loans',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Established QC sampling, periodic fraud reviews, and consistent SAR filing.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '0.5–1.5% of total loans',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated detection triggers, escalation protocols, and post-mortem fraud root-cause reviews.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '0.5–1.5% of total loans',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Integrated fraud analytics platform linking origination data, QC systems, and SAR decisioning; predictive red-flag detection and continuous control testing.',
      },
      // High inherent risk, >1.5% of total loans
      {
        inherentRiskLevel: 'High',
        performanceRange: '>1.5% of total loans',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Manual or reactive fraud detection; inconsistent SAR escalation and limited QC validation.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>1.5% of total loans',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Basic training and reactive monitoring; limited trend analysis or case documentation.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>1.5% of total loans',
        controlStrengthScore: 3,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Established QC sampling, periodic fraud reviews, and consistent SAR filing.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>1.5% of total loans',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated detection triggers, escalation protocols, and post-mortem fraud root-cause reviews.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>1.5% of total loans',
        controlStrengthScore: 5,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Integrated fraud analytics platform linking origination data, QC systems, and SAR decisioning; predictive red-flag detection and continuous control testing.',
      },
    ],
  },
  {
    id: 'prod-conventional',
    category: 'Products & Services Risk Factors',
    name: 'Residential Conventional Loans (%)',
    whyItMatters:
      'Conventional residential loans follow standardized guidelines and robust documentation, which lower AML exposure and reduce borrower misrepresentation risk. A decrease in conventional share increases reliance on alternative or non-QM products, raising inherent risk. Higher conventional concentrations enhance portfolio stability and control predictability.',
    impactOfChanges:
      'Shifting away from conventional loans toward alternative or non-QM products increases inherent risk and may require enhanced due diligence and monitoring controls.',
    matrix: [
      // Low inherent risk, >70% of total loans
      {
        inherentRiskLevel: 'Low',
        performanceRange: '>70% of total loans',
        controlStrengthScore: 1,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Minimal internal QC validation; reliance on investor findings or post-closing reviews only.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '>70% of total loans',
        controlStrengthScore: 2,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Basic sampling without automated verification; inconsistent documentation revalidation.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '>70% of total loans',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Structured QC reviews with defined sampling and exception tracking.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '>70% of total loans',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated QC, investor feedback reconciliation, and integrated monitoring for underwriting exceptions.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '>70% of total loans',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully automated control environment with predictive QC analytics, integrated AML red-flag detection, and feedback loops between QC, audit, and compliance functions.',
      },
      // Moderate inherent risk, 40–70% of total loans
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '40–70% of total loans',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Minimal internal QC validation; reliance on investor findings or post-closing reviews only.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '40–70% of total loans',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Basic sampling without automated verification; inconsistent documentation revalidation.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '40–70% of total loans',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Structured QC reviews with defined sampling and exception tracking.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '40–70% of total loans',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated QC, investor feedback reconciliation, and integrated monitoring for underwriting exceptions.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '40–70% of total loans',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully automated control environment with predictive QC analytics, integrated AML red-flag detection, and feedback loops between QC, audit, and compliance functions.',
      },
      // High inherent risk, <40% of total loans
      {
        inherentRiskLevel: 'High',
        performanceRange: '<40% of total loans',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Minimal internal QC validation; reliance on investor findings or post-closing reviews only.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '<40% of total loans',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Basic sampling without automated verification; inconsistent documentation revalidation.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '<40% of total loans',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Structured QC reviews with defined sampling and exception tracking.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '<40% of total loans',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated QC, investor feedback reconciliation, and integrated monitoring for underwriting exceptions.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '<40% of total loans',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully automated control environment with predictive QC analytics, integrated AML red-flag detection, and feedback loops between QC, audit, and compliance functions.',
      },
    ],
  },
  {
    id: 'prod-arms',
    category: 'Products & Services Risk Factors',
    name: 'Residential Adjustable-Rate Mortgages (ARMs) (%)',
    whyItMatters:
      'ARMs can attract speculative borrowers or short-term investors seeking rapid turnover, creating layering or property-flipping risks. Examiners assess whether borrower qualification and repayment testing are consistent across rate structures. An increase in ARM loans raises repayment risk and monitoring complexity, requiring enhanced borrower intent verification. A decrease reduces volatility and program complexity.',
    impactOfChanges:
      'Increasing ARM concentration raises repayment risk and monitoring complexity, requiring enhanced borrower intent verification and rate-change monitoring. Decreasing ARM share reduces volatility and program complexity.',
    matrix: [
      // Low inherent risk, <10% of total loans
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<10% of total loans',
        controlStrengthScore: 1,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Minimal ARM tracking; borrower testing only at origination.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<10% of total loans',
        controlStrengthScore: 2,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Periodic manual reviews; inconsistent repricing validation.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<10% of total loans',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Standardized QC samples and documented ARM repricing audits.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<10% of total loans',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated rate-change alerts, affordability tracking, and borrower notification verification.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<10% of total loans',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Predictive risk modeling, integrated stress testing, and AI-driven borrower repayment forecasting within the AML/monitoring framework.',
      },
      // Moderate inherent risk, 10–25% of total loans
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '10–25% of total loans',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Minimal ARM tracking; borrower testing only at origination.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '10–25% of total loans',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Periodic manual reviews; inconsistent repricing validation.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '10–25% of total loans',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Standardized QC samples and documented ARM repricing audits.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '10–25% of total loans',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated rate-change alerts, affordability tracking, and borrower notification verification.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '10–25% of total loans',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Predictive risk modeling, integrated stress testing, and AI-driven borrower repayment forecasting within the AML/monitoring framework.',
      },
      // High inherent risk, >25% of total loans
      {
        inherentRiskLevel: 'High',
        performanceRange: '>25% of total loans',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Minimal ARM tracking; borrower testing only at origination.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>25% of total loans',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Periodic manual reviews; inconsistent repricing validation.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>25% of total loans',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Standardized QC samples and documented ARM repricing audits.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>25% of total loans',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated rate-change alerts, affordability tracking, and borrower notification verification.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>25% of total loans',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Predictive risk modeling, integrated stress testing, and AI-driven borrower repayment forecasting within the AML/monitoring framework.',
      },
    ],
  },
  {
    id: 'prod-reverse-mortgage',
    category: 'Products & Services Risk Factors',
    name: 'Reverse Mortgage Loans (%)',
    whyItMatters:
      'Reverse mortgages are higher-risk due to borrower vulnerability and complex payout structures. They can be exploited for elder abuse or misuse of funds. Regulators expect targeted training and enhanced fraud detection around these products. Growth in reverse mortgages elevates AML and fraud exposure, especially where oversight and counseling controls are weak. Lower volumes reduce risk but still demand vigilance due to customer vulnerability.',
    impactOfChanges:
      'Growth in reverse mortgages elevates AML and fraud exposure, especially where oversight and counseling controls are weak. Lower volumes reduce risk but still demand vigilance due to customer vulnerability.',
    matrix: [
      // Low inherent risk, <2% of total loans
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<2% of total loans',
        controlStrengthScore: 1,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Minimal elder abuse training; reactive fraud investigation; limited data review.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<2% of total loans',
        controlStrengthScore: 2,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Basic staff training; manual monitoring of disbursements or borrower counseling.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<2% of total loans',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Documented verification of counseling; routine payout reviews; exception reporting.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<2% of total loans',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated payout validation, red-flag indicators, and EDD procedures for senior borrowers.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<2% of total loans',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Integrated fraud analytics, centralized transaction surveillance, and AI-driven pattern detection to identify elder abuse or financial exploitation.',
      },
      // Moderate inherent risk, 2–5% of total loans
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '2–5% of total loans',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Minimal elder abuse training; reactive fraud investigation; limited data review.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '2–5% of total loans',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Basic staff training; manual monitoring of disbursements or borrower counseling.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '2–5% of total loans',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Documented verification of counseling; routine payout reviews; exception reporting.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '2–5% of total loans',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated payout validation, red-flag indicators, and EDD procedures for senior borrowers.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '2–5% of total loans',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Integrated fraud analytics, centralized transaction surveillance, and AI-driven pattern detection to identify elder abuse or financial exploitation.',
      },
      // High inherent risk, >5% of total loans
      {
        inherentRiskLevel: 'High',
        performanceRange: '>5% of total loans',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Minimal elder abuse training; reactive fraud investigation; limited data review.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>5% of total loans',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Basic staff training; manual monitoring of disbursements or borrower counseling.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>5% of total loans',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Documented verification of counseling; routine payout reviews; exception reporting.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>5% of total loans',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated payout validation, red-flag indicators, and EDD procedures for senior borrowers.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>5% of total loans',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Integrated fraud analytics, centralized transaction surveillance, and AI-driven pattern detection to identify elder abuse or financial exploitation.',
      },
    ],
  },
  {
    id: 'prod-non-qm',
    category: 'Products & Services Risk Factors',
    name: 'Non-Qualified Mortgage (Non-QM) Loans (%)',
    whyItMatters:
      'Non-qualified mortgages fall outside conventional underwriting standards, heightening income-misrepresentation, layering, and fraud risk. Examiners assess whether specialized training, exception tracking, and due-diligence processes exist for these products.',
    impactOfChanges:
      'Higher percentages of Non-QM loans increase inherent credit and AML exposure. Without enhanced verification controls or risk-based underwriting reviews, residual compliance and fraud risk rise sharply.',
    matrix: [
      // Low inherent risk, <10% of total loans
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<10% of total loans',
        controlStrengthScore: 1,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Minimal verification; no formal exception tracking or secondary review.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<10% of total loans',
        controlStrengthScore: 2,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Manual review of income/assets; limited policy documentation.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<10% of total loans',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Defined Non-QM policies and exception reports; regular QC testing.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<10% of total loans',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Centralized underwriting oversight and automated fraud scoring.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<10% of total loans',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully automated borrower validation and predictive fraud modeling.',
      },
      // Moderate inherent risk, 10–30% of total loans
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '10–30% of total loans',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Minimal verification; no formal exception tracking or secondary review.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '10–30% of total loans',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Manual review of income/assets; limited policy documentation.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '10–30% of total loans',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Defined Non-QM policies and exception reports; regular QC testing.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '10–30% of total loans',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Centralized underwriting oversight and automated fraud scoring.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '10–30% of total loans',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully automated borrower validation and predictive fraud modeling.',
      },
      // High inherent risk, >30% of total loans
      {
        inherentRiskLevel: 'High',
        performanceRange: '>30% of total loans',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Minimal verification; no formal exception tracking or secondary review.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>30% of total loans',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Manual review of income/assets; limited policy documentation.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>30% of total loans',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Defined Non-QM policies and exception reports; regular QC testing.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>30% of total loans',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Centralized underwriting oversight and automated fraud scoring.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>30% of total loans',
        controlStrengthScore: 5,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully automated borrower validation and predictive fraud modeling.',
      },
    ],
  },
  {
    id: 'prod-dscr',
    category: 'Products & Services Risk Factors',
    name: 'Debt Service Coverage Ratio (DSCR) Loans (%)',
    whyItMatters:
      'DSCR loans rely on property income rather than borrower income verification, creating elevated exposure to misstated income, inflated rent projections, and investment-driven laundering schemes. FinCEN identifies these as higher-risk products.',
    impactOfChanges:
      'Growth in DSCR lending increases risk unless supported by third-party rent verification, collateral validation, and independent review. Lack of such oversight raises examiner concern over documentation reliability.',
    matrix: [
      // Low inherent risk, <5% of total loans
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<5% of total loans',
        controlStrengthScore: 1,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Reliance on borrower-supplied income/rent data; limited documentation or third-party review.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<5% of total loans',
        controlStrengthScore: 2,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Manual rent verification; inconsistent documentation and property validation.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<5% of total loans',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Defined DSCR underwriting process with periodic QC reviews and independent appraisals.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<5% of total loans',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated data validation (rent, appraisal, entity screening) and dual-review controls.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<5% of total loans',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully integrated third-party validation and continuous monitoring of property/ownership risk.',
      },
      // Moderate inherent risk, 5–15% of total loans
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '5–15% of total loans',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Reliance on borrower-supplied income/rent data; limited documentation or third-party review.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '5–15% of total loans',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Manual rent verification; inconsistent documentation and property validation.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '5–15% of total loans',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Defined DSCR underwriting process with periodic QC reviews and independent appraisals.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '5–15% of total loans',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated data validation (rent, appraisal, entity screening) and dual-review controls.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '5–15% of total loans',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully integrated third-party validation and continuous monitoring of property/ownership risk.',
      },
      // High inherent risk, >15% of total loans
      {
        inherentRiskLevel: 'High',
        performanceRange: '>15% of total loans',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Reliance on borrower-supplied income/rent data; limited documentation or third-party review.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>15% of total loans',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Manual rent verification; inconsistent documentation and property validation.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>15% of total loans',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Defined DSCR underwriting process with periodic QC reviews and independent appraisals.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>15% of total loans',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated data validation (rent, appraisal, entity screening) and dual-review controls.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>15% of total loans',
        controlStrengthScore: 5,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully integrated third-party validation and continuous monitoring of property/ownership risk.',
      },
    ],
  },
  {
    id: 'prod-investment-business',
    category: 'Products & Services Risk Factors',
    name: 'Investment or Business-Purpose Loans (%)',
    whyItMatters:
      'Investment and business-purpose loans pose elevated AML risk due to possible shell entities, layered ownership, and opaque funding sources. Examiners expect robust CDD and beneficial-ownership verification under 31 CFR § 1010.230.',
    impactOfChanges:
      'Growth in investment lending increases documentation and EDD demands. Absent strong controls, inherent misuse and tax-evasion risk rise, especially when borrower intent or ownership is unclear.',
    matrix: [
      // Low inherent risk, <10% of total loans
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<10% of total loans',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No consistent ownership documentation; limited entity screening; reactive EDD.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<10% of total loans',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Manual BO reviews; inconsistent CDD updates.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<10% of total loans',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Standardized CDD/EDD procedures; ownership validation and funding-source checks.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<10% of total loans',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated entity screening and risk-based re-verification.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<10% of total loans',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully integrated BO verification and AI-assisted entity linkage detection.',
      },
      // Moderate inherent risk, 10–25% of total loans
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '10–25% of total loans',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No consistent ownership documentation; limited entity screening; reactive EDD.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '10–25% of total loans',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Manual BO reviews; inconsistent CDD updates.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '10–25% of total loans',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Standardized CDD/EDD procedures; ownership validation and funding-source checks.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '10–25% of total loans',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated entity screening and risk-based re-verification.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '10–25% of total loans',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully integrated BO verification and AI-assisted entity linkage detection.',
      },
      // High inherent risk, >25% of total loans
      {
        inherentRiskLevel: 'High',
        performanceRange: '>25% of total loans',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No consistent ownership documentation; limited entity screening; reactive EDD.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>25% of total loans',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Manual BO reviews; inconsistent CDD updates.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>25% of total loans',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Standardized CDD/EDD procedures; ownership validation and funding-source checks.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>25% of total loans',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated entity screening and risk-based re-verification.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>25% of total loans',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully integrated BO verification and AI-assisted entity linkage detection.',
      },
    ],
  },
  {
    id: 'prod-qc-fraud',
    category: 'Products & Services Risk Factors',
    name: 'QC Fraud Findings (%)',
    whyItMatters:
      'Quality Control (QC) fraud findings measure the effectiveness of CIP, verification, underwriting controls, and fraud-detection systems. Elevated findings indicate breakdowns in identity verification, document validation, or governance.',
    impactOfChanges:
      'An upward trend in QC fraud findings indicates material increases in operational and inherent AML risk, signaling gaps in CIP, verification, and document-fraud controls. High findings often reflect recurring process failures, inadequate escalation, or weaknesses in training or sampling methodologies. A downward trend suggests stronger QC oversight, improved fraud-detection analytics, and more effective corrective-action governance.',
    matrix: [
      // Low inherent risk, <1% of loans reviewed
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<1% of loans reviewed',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Limited QC coverage; minimal root-cause analysis; no integrated fraud analytics.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<1% of loans reviewed',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Manual QC review; inconsistent documentation of corrective actions.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<1% of loans reviewed',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Standardized QC procedures; trend reporting; documented corrective actions.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<1% of loans reviewed',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated data validation; centralized QC dashboards; independent testing.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<1% of loans reviewed',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Predictive fraud modeling; real-time alerts; fully integrated QC/AML data.',
      },
      // Moderate inherent risk, 1–3% of loans reviewed
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '1–3% of loans reviewed',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Limited QC coverage; minimal root-cause analysis; no integrated fraud analytics.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '1–3% of loans reviewed',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Manual QC review; inconsistent documentation of corrective actions.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '1–3% of loans reviewed',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Standardized QC procedures; trend reporting; documented corrective actions.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '1–3% of loans reviewed',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated data validation; centralized QC dashboards; independent testing.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '1–3% of loans reviewed',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Predictive fraud modeling; real-time alerts; fully integrated QC/AML data.',
      },
      // High inherent risk, >3% of loans reviewed
      {
        inherentRiskLevel: 'High',
        performanceRange: '>3% of loans reviewed',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Limited QC coverage; minimal root-cause analysis; no integrated fraud analytics.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>3% of loans reviewed',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Manual QC review; inconsistent documentation of corrective actions.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>3% of loans reviewed',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Standardized QC procedures; trend reporting; documented corrective actions.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>3% of loans reviewed',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated data validation; centralized QC dashboards; independent testing.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>3% of loans reviewed',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Predictive fraud modeling; real-time alerts; fully integrated QC/AML data.',
      },
    ],
  },
  {
    id: 'prod-cyber-wire-fraud',
    category: 'Products & Services Risk Factors',
    name: 'Cyber or Wire Fraud Attempts (Number of Incidents)',
    whyItMatters:
      'Cybercrime—including phishing, spoofing, and wire diversion—is one of the most frequent AML-adjacent risks for mortgage brokers. Regulators expect documented incident response and staff training.',
    impactOfChanges:
      'More attempted or successful cyber or wire-fraud incidents increase inherent fraud, operational, and AML risk. Weak MFA controls, insufficient phishing simulations, outdated wire-verification processes, or poor incident-response documentation escalate exposure. A downward trend indicates stronger cybersecurity governance, improved staff training, and more mature monitoring aligned with FFIEC IT and Cybersecurity guidance.',
    matrix: [
      // Low inherent risk, 0–1 per year
      {
        inherentRiskLevel: 'Low',
        performanceRange: '0–1 per year',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Minimal cybersecurity framework; no phishing testing; no automated wire verification.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '0–1 per year',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Basic training; manual wire verification; inconsistent incident documentation.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '0–1 per year',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Documented incident response program; phishing simulations; MFA enabled.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '0–1 per year',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Continuous monitoring; automated wire screening; SOC-managed escalation.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '0–1 per year',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Predictive threat intelligence; anomaly detection; continuous penetration testing.',
      },
      // Moderate inherent risk, 2–5 per year
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '2–5 per year',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Minimal cybersecurity framework; no phishing testing; no automated wire verification.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '2–5 per year',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Basic training; manual wire verification; inconsistent incident documentation.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '2–5 per year',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Documented incident response program; phishing simulations; MFA enabled.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '2–5 per year',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Continuous monitoring; automated wire screening; SOC-managed escalation.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '2–5 per year',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Predictive threat intelligence; anomaly detection; continuous penetration testing.',
      },
      // High inherent risk, >5 per year
      {
        inherentRiskLevel: 'High',
        performanceRange: '>5 per year',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Minimal cybersecurity framework; no phishing testing; no automated wire verification.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>5 per year',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Basic training; manual wire verification; inconsistent incident documentation.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>5 per year',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Documented incident response program; phishing simulations; MFA enabled.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>5 per year',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Continuous monitoring; automated wire screening; SOC-managed escalation.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>5 per year',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Predictive threat intelligence; anomaly detection; continuous penetration testing.',
      },
    ],
  },
  {
    id: 'prod-vendor-relationships',
    category: 'Products & Services Risk Factors',
    name: 'Third-Party Vendor Relationships (Count)',
    whyItMatters:
      'Third-party vendors (e.g., VOE, credit, doc prep, compliance tech providers) introduce risks of data exposure, weak security controls, and insufficient oversight. Examiners evaluate SOC reports, contracts, and due-diligence reviews for these vendors.',
    impactOfChanges:
      'An increase in the number of vendors or a reduction in oversight activities raises inherent third-party risk. Missing SOC reports, outdated contracts, and undocumented annual reviews elevate operational and compliance exposure. Improved due-diligence workflows, automated monitoring, and structured vendor reviews reduce inherent risk and strengthen governance maturity.',
    matrix: [
      // Low inherent risk, <5 vendors
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<5 vendors',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No formal vendor management policy; undocumented or minimal due diligence.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<5 vendors',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Basic contract review; inconsistent vendor monitoring.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<5 vendors',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Documented vendor management program; annual reviews; risk-based vendor tiers.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<5 vendors',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated SOC tracking; centralized VRM system; defined escalation paths.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<5 vendors',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Automated vendor scoring; continuous monitoring; board-level reporting.',
      },
      // Moderate inherent risk, 5–10 vendors
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '5–10 vendors',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No formal vendor management policy; undocumented or minimal due diligence.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '5–10 vendors',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Basic contract review; inconsistent vendor monitoring.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '5–10 vendors',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Documented vendor management program; annual reviews; risk-based vendor tiers.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '5–10 vendors',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated SOC tracking; centralized VRM system; defined escalation paths.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '5–10 vendors',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Automated vendor scoring; continuous monitoring; board-level reporting.',
      },
      // High inherent risk, >10 vendors
      {
        inherentRiskLevel: 'High',
        performanceRange: '>10 vendors',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No formal vendor management policy; undocumented or minimal due diligence.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>10 vendors',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Basic contract review; inconsistent vendor monitoring.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>10 vendors',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Documented vendor management program; annual reviews; risk-based vendor tiers.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>10 vendors',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated SOC tracking; centralized VRM system; defined escalation paths.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>10 vendors',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Automated vendor scoring; continuous monitoring; board-level reporting.',
      },
    ],
  },
  {
    id: 'prog-wire-handling',
    category: 'Program Compliance & Governance',
    name: 'Wire Instruction Handling (Manual Exceptions %)',
    whyItMatters:
      'Wires pose one of the highest fraud and money-movement risks in mortgage operations. Manual wire instructions and exceptions are especially vulnerable to interception, manipulation, or phishing. Examiners assess whether dual controls, secure transmission, and callback verification are consistently applied. Increases in manual or exception wires elevate exposure to cybercrime, business-email compromise (BEC), and unauthorized fund transfers. A decrease reflects stronger automation and internal-control maturity.',
    impactOfChanges:
      'Increases in manual or exception wires elevate exposure to cybercrime, business-email compromise (BEC), and unauthorized fund transfers. A decrease reflects stronger automation and internal-control maturity.',
    matrix: [
      // Low inherent risk, <2% of total wires
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<2% of total wires',
        controlStrengthScore: 1,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Manual wire entry common; limited callbacks; high reliance on email confirmations.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<2% of total wires',
        controlStrengthScore: 2,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Partial dual control and basic callbacks; inconsistent documentation.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<2% of total wires',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Defined segregation of duties; routine callbacks; password-protected transmission.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<2% of total wires',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated approval routing, secure data transfer, multi-factor authentication, and consistent validation logs.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<2% of total wires',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Full automation, behavioral anomaly detection, tokenized authentication, and centralized monitoring integrated with AML/fraud systems.',
      },
      // Moderate inherent risk, 2–5% manual exceptions
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '2–5% manual exceptions',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Manual wire entry common; limited callbacks; high reliance on email confirmations.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '2–5% manual exceptions',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Partial dual control and basic callbacks; inconsistent documentation.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '2–5% manual exceptions',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Defined segregation of duties; routine callbacks; password-protected transmission.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '2–5% manual exceptions',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated approval routing, secure data transfer, multi-factor authentication, and consistent validation logs.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '2–5% manual exceptions',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Full automation, behavioral anomaly detection, tokenized authentication, and centralized monitoring integrated with AML/fraud systems.',
      },
      // High inherent risk, >5% manual exceptions
      {
        inherentRiskLevel: 'High',
        performanceRange: '>5% manual exceptions',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Manual wire entry common; limited callbacks; high reliance on email confirmations.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>5% manual exceptions',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Partial dual control and basic callbacks; inconsistent documentation.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>5% manual exceptions',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Defined segregation of duties; routine callbacks; password-protected transmission.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>5% manual exceptions',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated approval routing, secure data transfer, multi-factor authentication, and consistent validation logs.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>5% manual exceptions',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Full automation, behavioral anomaly detection, tokenized authentication, and centralized monitoring integrated with AML/fraud systems.',
      },
    ],
  },
  {
    id: 'prog-cip-cdd-accuracy',
    category: 'Program Compliance & Governance',
    name: 'CIP / CDD Completion Accuracy (%)',
    whyItMatters:
      'The accuracy and completeness of Customer Identification Program (CIP) and Customer Due Diligence (CDD) data are foundational to BSA compliance. Inaccuracies in identity verification or missing beneficial ownership documentation undermine AML controls and increase the likelihood of undetected suspicious activity. Examiners evaluate CIP and CDD exceptions as direct indicators of program strength.',
    impactOfChanges:
      'A decrease in accuracy or rise in exceptions indicates inadequate verification, training, or technology controls. Significant variances in CIP quality or missing CDD data heighten the risk of exam findings, enforcement actions, or downstream SAR failures.',
    matrix: [
      // Low inherent risk, >98%
      {
        inherentRiskLevel: 'Low',
        performanceRange: '>98%',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Manual onboarding; inconsistent document collection; no system validation.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '>98%',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Partial CIP/CDD automation; limited exception tracking or review cadence.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '>98%',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Regular CIP audits; documented ownership verification; exception management process in place.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '>98%',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated identity validation; dynamic CDD reviews; integrated workflow reporting.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '>98%',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Real-time KYC monitoring, automated exception remediation, and independent QA validation.',
      },
      // Moderate inherent risk, 95–98%
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '95–98%',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Manual onboarding; inconsistent document collection; no system validation.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '95–98%',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Partial CIP/CDD automation; limited exception tracking or review cadence.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '95–98%',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Regular CIP audits; documented ownership verification; exception management process in place.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '95–98%',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated identity validation; dynamic CDD reviews; integrated workflow reporting.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '95–98%',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Real-time KYC monitoring, automated exception remediation, and independent QA validation.',
      },
      // High inherent risk, <95%
      {
        inherentRiskLevel: 'High',
        performanceRange: '<95%',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Manual onboarding; inconsistent document collection; no system validation.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '<95%',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Partial CIP/CDD automation; limited exception tracking or review cadence.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '<95%',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Regular CIP audits; documented ownership verification; exception management process in place.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '<95%',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated identity validation; dynamic CDD reviews; integrated workflow reporting.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '<95%',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Real-time KYC monitoring, automated exception remediation, and independent QA validation.',
      },
    ],
  },
  {
    id: 'prog-sar-timeliness',
    category: 'Program Compliance & Governance',
    name: 'SAR Filing Timeliness (Average Days from Detection)',
    whyItMatters:
      'Timely filing of Suspicious Activity Reports (SARs) is a critical regulatory requirement under 31 CFR 1029.320. Delays diminish the value of SARs for law enforcement and signal weak escalation procedures. Examiners assess adherence to both internal deadlines and FinCEN\'s 30-day rule from detection.',
    impactOfChanges:
      'Increases in average filing time reflect workflow bottlenecks or oversight issues. Persistent delays may lead to examiner criticism for insufficient escalation processes or inadequate monitoring capacity.',
    matrix: [
      // Low inherent risk, Avg ≤ 15 days
      {
        inherentRiskLevel: 'Low',
        performanceRange: 'Avg ≤ 15 days',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Manual SAR tracking; no automated case aging or escalation alerts.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: 'Avg ≤ 15 days',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Partial tracking via spreadsheets or periodic review meetings.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: 'Avg ≤ 15 days',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Structured escalation process; documented review timeline but limited automation.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: 'Avg ≤ 15 days',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated workflow management; real-time alert tracking; SLA-based review targets.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: 'Avg ≤ 15 days',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Integrated case management with live dashboards, auto-escalation triggers, and ongoing timeliness QA.',
      },
      // Moderate inherent risk, 16–25 days
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '16–25 days',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Manual SAR tracking; no automated case aging or escalation alerts.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '16–25 days',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Partial tracking via spreadsheets or periodic review meetings.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '16–25 days',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Structured escalation process; documented review timeline but limited automation.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '16–25 days',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated workflow management; real-time alert tracking; SLA-based review targets.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '16–25 days',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Integrated case management with live dashboards, auto-escalation triggers, and ongoing timeliness QA.',
      },
      // High inherent risk, >25 days
      {
        inherentRiskLevel: 'High',
        performanceRange: '>25 days',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Manual SAR tracking; no automated case aging or escalation alerts.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>25 days',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Partial tracking via spreadsheets or periodic review meetings.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>25 days',
        controlStrengthScore: 3,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Structured escalation process; documented review timeline but limited automation.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>25 days',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated workflow management; real-time alert tracking; SLA-based review targets.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>25 days',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Integrated case management with live dashboards, auto-escalation triggers, and ongoing timeliness QA.',
      },
    ],
  },
  {
    id: 'prog-aml-training',
    category: 'Program Compliance & Governance',
    name: 'AML / BSA Training Completion Rate (%)',
    whyItMatters:
      'Comprehensive and timely AML training ensures staff can identify red flags and apply program procedures effectively. Regulators require annual AML and OFAC training for all covered employees, with additional training for high-risk roles.',
    impactOfChanges:
      'A decline in completion rates or late training cycles increases inherent risk and regulatory scrutiny. Gaps in training among production staff or LOs often correlate with higher fraud or CIP exceptions.',
    matrix: [
      // Low inherent risk, >95% trained
      {
        inherentRiskLevel: 'Low',
        performanceRange: '>95% trained',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No centralized tracking; inconsistent or ad hoc training schedules.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '>95% trained',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Manual completion records; limited management oversight of delinquent staff.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '>95% trained',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Documented training plan; annual refreshers tracked but not automated.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '>95% trained',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated LMS tracking with role-based escalation and reporting.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '>95% trained',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Adaptive, data-driven LMS; real-time dashboards; audit-verified coverage and continuous updates.',
      },
      // Moderate inherent risk, 85–95% trained
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '85–95% trained',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No centralized tracking; inconsistent or ad hoc training schedules.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '85–95% trained',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Manual completion records; limited management oversight of delinquent staff.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '85–95% trained',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Documented training plan; annual refreshers tracked but not automated.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '85–95% trained',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated LMS tracking with role-based escalation and reporting.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '85–95% trained',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Adaptive, data-driven LMS; real-time dashboards; audit-verified coverage and continuous updates.',
      },
      // High inherent risk, <85% trained
      {
        inherentRiskLevel: 'High',
        performanceRange: '<85% trained',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No centralized tracking; inconsistent or ad hoc training schedules.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '<85% trained',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Manual completion records; limited management oversight of delinquent staff.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '<85% trained',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Documented training plan; annual refreshers tracked but not automated.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '<85% trained',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated LMS tracking with role-based escalation and reporting.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '<85% trained',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Adaptive, data-driven LMS; real-time dashboards; audit-verified coverage and continuous updates.',
      },
    ],
  },
  {
    id: 'prog-independent-testing',
    category: 'Program Compliance & Governance',
    name: 'Independent Testing Frequency and Quality',
    whyItMatters:
      'Independent testing validates the effectiveness of the AML program, identifies gaps, and ensures regulatory compliance. Examiners expect annual, risk-based testing performed by an independent and qualified party, with documented remediation of findings.',
    impactOfChanges:
      'Reduced frequency or scope of testing increases residual compliance risk. Gaps exceeding 18 months or limited coverage (e.g., omitting CIP or SAR review) heighten the likelihood of material exam findings.',
    matrix: [
      // Low inherent risk, Annual or more frequent testing; full scope; findings remediated
      {
        inherentRiskLevel: 'Low',
        performanceRange:
          'Annual or more frequent testing; full scope; findings remediated.',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No documented test plan; unqualified or internal testing team; no follow-up process.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange:
          'Annual or more frequent testing; full scope; findings remediated.',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Ad hoc testing; partial coverage or delayed reviews; informal remediation tracking.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange:
          'Annual or more frequent testing; full scope; findings remediated.',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Annual or biennial testing; defined issue management but limited revalidation.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange:
          'Annual or more frequent testing; full scope; findings remediated.',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Risk-based scoping; documented remediation follow-up; independent QA of testing results.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange:
          'Annual or more frequent testing; full scope; findings remediated.',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: External or internal-audit-led continuous testing; automated issue tracking and executive-level reporting.',
      },
      // Moderate inherent risk, Every 12–18 months; minor scope or timing gaps
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: 'Every 12–18 months; minor scope or timing gaps.',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No documented test plan; unqualified or internal testing team; no follow-up process.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: 'Every 12–18 months; minor scope or timing gaps.',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Ad hoc testing; partial coverage or delayed reviews; informal remediation tracking.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: 'Every 12–18 months; minor scope or timing gaps.',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Annual or biennial testing; defined issue management but limited revalidation.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: 'Every 12–18 months; minor scope or timing gaps.',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Risk-based scoping; documented remediation follow-up; independent QA of testing results.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: 'Every 12–18 months; minor scope or timing gaps.',
        controlStrengthScore: 5,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 5 – Strong: External or internal-audit-led continuous testing; automated issue tracking and executive-level reporting.',
      },
      // High inherent risk, No testing or >18 months; limited or non-independent scope
      {
        inherentRiskLevel: 'High',
        performanceRange:
          'No testing or >18 months; limited or non-independent scope.',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No documented test plan; unqualified or internal testing team; no follow-up process.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange:
          'No testing or >18 months; limited or non-independent scope.',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Ad hoc testing; partial coverage or delayed reviews; informal remediation tracking.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange:
          'No testing or >18 months; limited or non-independent scope.',
        controlStrengthScore: 3,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Annual or biennial testing; defined issue management but limited revalidation.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange:
          'No testing or >18 months; limited or non-independent scope.',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Risk-based scoping; documented remediation follow-up; independent QA of testing results.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange:
          'No testing or >18 months; limited or non-independent scope.',
        controlStrengthScore: 5,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 5 – Strong: External or internal-audit-led continuous testing; automated issue tracking and executive-level reporting.',
      },
    ],
  },
  {
    id: 'prog-bsa-officer',
    category: 'Program Compliance & Governance',
    name: 'Appointed BSA / AML Compliance Officer (Experience and Qualifications)',
    whyItMatters:
      'The qualifications, tenure, and mortgage industry experience of the appointed BSA/AML Compliance Officer directly impact program governance and examiner confidence. Regulators evaluate whether the officer possesses sufficient AML/BSA knowledge, mortgage operational experience, and authority to manage compliance risk effectively. A seasoned professional with both AML and mortgage lending experience strengthens oversight, enhances risk identification, and ensures alignment between compliance and line-of-business operations.',
    impactOfChanges:
      'Limited BSA or mortgage experience increases residual governance risk due to potential gaps in transaction monitoring understanding, SAR escalation, and regulatory interpretation. Cross-industry experience—particularly in mortgage origination, servicing, or QC—enhances control effectiveness by improving red flag recognition and internal coordination. Ongoing AML certification (e.g., CAMS, CRCM), continuous professional education, and consistent interaction with examiners further mitigate inherent risk.',
    matrix: [
      // Low inherent risk, Officer has 5+ years of combined BSA/AML leadership and mortgage industry experience, holds certification, full-time authority
      {
        inherentRiskLevel: 'Low',
        performanceRange:
          'Officer has 5+ years of combined BSA/AML leadership and mortgage industry experience, holds certification, full-time authority.',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 1,
        impact: 3,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Officer lacks relevant experience, certification, or executive-level authority.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange:
          'Officer has 5+ years of combined BSA/AML leadership and mortgage industry experience, holds certification, full-time authority.',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 1,
        impact: 3,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Officer has limited AML or mortgage background; relies heavily on consultants.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange:
          'Officer has 5+ years of combined BSA/AML leadership and mortgage industry experience, holds certification, full-time authority.',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 2,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Officer meets baseline expectations but has limited tenure or exposure.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange:
          'Officer has 5+ years of combined BSA/AML leadership and mortgage industry experience, holds certification, full-time authority.',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 2,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Officer is certified, experienced, and actively engaged.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange:
          'Officer has 5+ years of combined BSA/AML leadership and mortgage industry experience, holds certification, full-time authority.',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Highly experienced, certified, integrated compliance leader.',
      },
      // Moderate inherent risk, Officer has 2–5 years of mortgage or AML compliance experience; newly appointed (<18 months)
      {
        inherentRiskLevel: 'Moderate',
        performanceRange:
          'Officer has 2–5 years of mortgage or AML compliance experience; newly appointed (<18 months).',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Officer lacks relevant experience, certification, or executive-level authority.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange:
          'Officer has 2–5 years of mortgage or AML compliance experience; newly appointed (<18 months).',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Officer has limited AML or mortgage background; relies heavily on consultants.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange:
          'Officer has 2–5 years of mortgage or AML compliance experience; newly appointed (<18 months).',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Officer meets baseline expectations but has limited tenure or exposure.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange:
          'Officer has 2–5 years of mortgage or AML compliance experience; newly appointed (<18 months).',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Officer is certified, experienced, and actively engaged.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange:
          'Officer has 2–5 years of mortgage or AML compliance experience; newly appointed (<18 months).',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Highly experienced, certified, integrated compliance leader.',
      },
      // High inherent risk, Officer has <2 years AML or mortgage experience; lacks certification; part-time
      {
        inherentRiskLevel: 'High',
        performanceRange:
          'Officer has <2 years AML or mortgage experience; lacks certification; part-time.',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Officer lacks relevant experience, certification, or executive-level authority.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange:
          'Officer has <2 years AML or mortgage experience; lacks certification; part-time.',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Officer has limited AML or mortgage background; relies heavily on consultants.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange:
          'Officer has <2 years AML or mortgage experience; lacks certification; part-time.',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Officer meets baseline expectations but has limited tenure or exposure.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange:
          'Officer has <2 years AML or mortgage experience; lacks certification; part-time.',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Officer is certified, experienced, and actively engaged.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange:
          'Officer has <2 years AML or mortgage experience; lacks certification; part-time.',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Highly experienced, certified, integrated compliance leader.',
      },
    ],
  },
  {
    id: 'prog-bsa-officer-capacity',
    category: 'Program Compliance & Governance',
    name: 'BSA / AML Officer Capacity (% of Role Dedicated)',
    whyItMatters:
      'The BSA/AML Officer\'s authority, experience, and time commitment directly determine program strength.',
    impactOfChanges:
      'Reduced capacity or time dedicated to BSA duties increases governance risk. High workloads or limited resources can delay reviews, SAR filings, and training updates—potentially leading to exam findings for insufficient oversight.',
    matrix: [
      // Low inherent risk, >75% of time
      {
        inherentRiskLevel: 'Low',
        performanceRange: '>75% of time',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Officer has minimal time or authority; oversight fragmented or reactive.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '>75% of time',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Partial role dedication; limited delegation or unclear responsibilities.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '>75% of time',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Defined duties; some support staff but constrained by workload or overlapping roles.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '>75% of time',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Documented authority, deputy coverage, and strong management visibility.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '>75% of time',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Dedicated leadership with independent staffing review, automation, and succession planning.',
      },
      // Moderate inherent risk, 50–75% of time
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '50–75% of time',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Officer has minimal time or authority; oversight fragmented or reactive.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '50–75% of time',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Partial role dedication; limited delegation or unclear responsibilities.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '50–75% of time',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Defined duties; some support staff but constrained by workload or overlapping roles.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '50–75% of time',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Documented authority, deputy coverage, and strong management visibility.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '50–75% of time',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Dedicated leadership with independent staffing review, automation, and succession planning.',
      },
      // High inherent risk, <50% of time
      {
        inherentRiskLevel: 'High',
        performanceRange: '<50% of time',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 1,
        impact: 3,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Officer has minimal time or authority; oversight fragmented or reactive.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '<50% of time',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 1,
        impact: 3,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Partial role dedication; limited delegation or unclear responsibilities.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '<50% of time',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 2,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Defined duties; some support staff but constrained by workload or overlapping roles.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '<50% of time',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 2,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Documented authority, deputy coverage, and strong management visibility.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '<50% of time',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Dedicated leadership with independent staffing review, automation, and succession planning.',
      },
    ],
  },
  {
    id: 'prog-policy-currency',
    category: 'Program Compliance & Governance',
    name: 'Policy & Procedure Currency (Last Update Date)',
    whyItMatters:
      'Written BSA/AML policies and procedures form the foundation of compliance governance.',
    impactOfChanges:
      'Delays in policy updates increase examiner concern and may suggest a reactive or outdated compliance posture. Policies not reviewed within 24 months are typically cited for governance weaknesses.',
    matrix: [
      // Low inherent risk, Updated <12 months
      {
        inherentRiskLevel: 'Low',
        performanceRange: 'Updated <12 months',
        controlStrengthScore: 1,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 2,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Policies outdated or missing; minimal documentation; no review schedule.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: 'Updated <12 months',
        controlStrengthScore: 2,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 2,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Policies exist but are inconsistently updated or unapproved by leadership.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: 'Updated <12 months',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Documented policies reviewed periodically; partial version tracking.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: 'Updated <12 months',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Policies reviewed annually, independently validated, and tracked for change control.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: 'Updated <12 months',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully automated policy management system with regulatory alerts, version tracking, and integrated compliance attestation.',
      },
      // Moderate inherent risk, 12–24 months
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '12–24 months',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Policies outdated or missing; minimal documentation; no review schedule.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '12–24 months',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Policies exist but are inconsistently updated or unapproved by leadership.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '12–24 months',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Documented policies reviewed periodically; partial version tracking.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '12–24 months',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Policies reviewed annually, independently validated, and tracked for change control.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '12–24 months',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully automated policy management system with regulatory alerts, version tracking, and integrated compliance attestation.',
      },
      // High inherent risk, >24 months
      {
        inherentRiskLevel: 'High',
        performanceRange: '>24 months',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Policies outdated or missing; minimal documentation; no review schedule.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>24 months',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Policies exist but are inconsistently updated or unapproved by leadership.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>24 months',
        controlStrengthScore: 3,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Documented policies reviewed periodically; partial version tracking.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>24 months',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Policies reviewed annually, independently validated, and tracked for change control.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>24 months',
        controlStrengthScore: 5,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully automated policy management system with regulatory alerts, version tracking, and integrated compliance attestation.',
      },
    ],
  },
  {
    id: 'prog-enterprise-risk-assessment',
    category: 'Program Compliance & Governance',
    name: 'BSA/AML Enterprise Risk Assessment',
    whyItMatters:
      'Annual AML/CFT risk assessment required. The institution\'s risk assessment identifies, measures, and documents AML/CFT risks across products, services, customers, and geographies.',
    impactOfChanges:
      'The ERA defines inherent risk and guides control design.',
    matrix: [
      // Low inherent risk, Updated ≤12 months, complete, board-reviewed
      {
        inherentRiskLevel: 'Low',
        performanceRange: 'Updated ≤12 months, complete, board-reviewed',
        controlStrengthScore: 1,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 2,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No documented risk assessment or >3 years old; lacks board review.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: 'Updated ≤12 months, complete, board-reviewed',
        controlStrengthScore: 2,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 2,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Outdated or incomplete assessment; limited methodology; missing areas of exposure.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: 'Updated ≤12 months, complete, board-reviewed',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Updated biennially; adequate documentation but lacks data integration or testing alignment.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: 'Updated ≤12 months, complete, board-reviewed',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Annual updates; board-approved; linked to training, staffing, and monitoring adjustments.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: 'Updated ≤12 months, complete, board-reviewed',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Dynamic, data-driven assessment; independent validation; integrated into governance and audit cycles.',
      },
      // Moderate inherent risk, 13–24 months old or partial coverage
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '13–24 months old or partial coverage',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No documented risk assessment or >3 years old; lacks board review.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '13–24 months old or partial coverage',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Outdated or incomplete assessment; limited methodology; missing areas of exposure.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '13–24 months old or partial coverage',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Updated biennially; adequate documentation but lacks data integration or testing alignment.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '13–24 months old or partial coverage',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Annual updates; board-approved; linked to training, staffing, and monitoring adjustments.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '13–24 months old or partial coverage',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Dynamic, data-driven assessment; independent validation; integrated into governance and audit cycles.',
      },
      // High inherent risk, >24 months old or incomplete
      {
        inherentRiskLevel: 'High',
        performanceRange: '>24 months old or incomplete',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No documented risk assessment or >3 years old; lacks board review.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>24 months old or incomplete',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Outdated or incomplete assessment; limited methodology; missing areas of exposure.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>24 months old or incomplete',
        controlStrengthScore: 3,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Updated biennially; adequate documentation but lacks data integration or testing alignment.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>24 months old or incomplete',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Annual updates; board-approved; linked to training, staffing, and monitoring adjustments.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>24 months old or incomplete',
        controlStrengthScore: 5,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Dynamic, data-driven assessment; independent validation; integrated into governance and audit cycles.',
      },
    ],
  },
  {
    id: 'cust-self-employed-risk',
    category: 'Customer & Entity Risk',
    name: 'Self-Employed Borrowers (%)',
    whyItMatters:
      'Self-employed borrowers present higher inherent risk because their income sources are less stable and more difficult to verify. These borrowers often use complex financial statements or multiple entities, which can obscure the true source of funds. Examiners expect reliable tax return verification or third-party CPA confirmation to mitigate misrepresentation and fraud.',
    impactOfChanges:
      'Increases in self-employed borrowers elevate inherent documentation and income-verification risk. Complex financial statements, layered entities, and fluctuating income require enhanced verification. If controls such as transcript validation, CPA confirmation, or automated income-consistency testing are not consistently applied, residual AML and fraud exposure increases.',
    matrix: [
      // Low inherent risk, <10% of borrowers
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<10% of borrowers',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No standardized verification; reliance on self-reported or unaudited financials.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<10% of borrowers',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Some CPA or transcript validation, but applied inconsistently.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<10% of borrowers',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Documented procedures for transcript and CPA verification; manual QC sampling.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<10% of borrowers',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated income verification tools; secondary QC review and anomaly detection.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<10% of borrowers',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully integrated verification automation; predictive analytics and real-time flag escalation.',
      },
      // Moderate inherent risk, 10–30% of borrowers
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '10–30% of borrowers',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No standardized verification; reliance on self-reported or unaudited financials.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '10–30% of borrowers',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Some CPA or transcript validation, but applied inconsistently.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '10–30% of borrowers',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Documented procedures for transcript and CPA verification; manual QC sampling.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '10–30% of borrowers',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated income verification tools; secondary QC review and anomaly detection.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '10–30% of borrowers',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully integrated verification automation; predictive analytics and real-time flag escalation.',
      },
      // High inherent risk, >30% of borrowers
      {
        inherentRiskLevel: 'High',
        performanceRange: '>30% of borrowers',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No standardized verification; reliance on self-reported or unaudited financials.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>30% of borrowers',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Some CPA or transcript validation, but applied inconsistently.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>30% of borrowers',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Documented procedures for transcript and CPA verification; manual QC sampling.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>30% of borrowers',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated income verification tools; secondary QC review and anomaly detection.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>30% of borrowers',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully integrated verification automation; predictive analytics and real-time flag escalation.',
      },
    ],
  },
  {
    id: 'cust-growth',
    category: 'Customer & Entity Risk',
    name: 'Year-Over-Year Customer Growth (%)',
    whyItMatters:
      'Rapid growth in the borrower base increases exposure to onboarding errors, incomplete CIP/CDD, and staff training gaps. Examiners focus on whether compliance staffing, systems, and monitoring capacity scale appropriately with growth.',
    impactOfChanges:
      'Rising customer-growth rates require proportional scaling of compliance staffing, onboarding capacity, and monitoring systems. If compliance infrastructure does not grow with borrower volume, delays in ID verification, incomplete CIP/CDD, training backlogs, and QC deficiencies increase residual AML and fraud exposure.',
    matrix: [
      // Low inherent risk, ≤10% annual growth
      {
        inherentRiskLevel: 'Low',
        performanceRange: '≤10% annual growth',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No growth forecasting; manual onboarding; inconsistent KYC reviews.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '≤10% annual growth',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Basic staff planning; minimal onboarding automation; reactive adjustments to growth.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '≤10% annual growth',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Documented onboarding processes; risk-based QC reviews; limited automation.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '≤10% annual growth',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated onboarding workflows; predictive staffing models; integrated compliance oversight.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '≤10% annual growth',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully scalable onboarding and monitoring systems with predictive analytics and real-time compliance metrics.',
      },
      // Moderate inherent risk, 11–30% annual growth
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '11–30% annual growth',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No growth forecasting; manual onboarding; inconsistent KYC reviews.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '11–30% annual growth',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Basic staff planning; minimal onboarding automation; reactive adjustments to growth.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '11–30% annual growth',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Documented onboarding processes; risk-based QC reviews; limited automation.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '11–30% annual growth',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated onboarding workflows; predictive staffing models; integrated compliance oversight.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '11–30% annual growth',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully scalable onboarding and monitoring systems with predictive analytics and real-time compliance metrics.',
      },
      // High inherent risk, >30% annual growth
      {
        inherentRiskLevel: 'High',
        performanceRange: '>30% annual growth',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No growth forecasting; manual onboarding; inconsistent KYC reviews.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>30% annual growth',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Basic staff planning; minimal onboarding automation; reactive adjustments to growth.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>30% annual growth',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Documented onboarding processes; risk-based QC reviews; limited automation.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>30% annual growth',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated onboarding workflows; predictive staffing models; integrated compliance oversight.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>30% annual growth',
        controlStrengthScore: 5,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully scalable onboarding and monitoring systems with predictive analytics and real-time compliance metrics.',
      },
    ],
  },
  {
    id: 'cust-foreign-national-risk',
    category: 'Customer & Entity Risk',
    name: 'Foreign National Borrowers (%)',
    whyItMatters:
      'Lending to foreign nationals introduces risks related to identity verification, non-U.S. documentation, and potential exposure to cross-border financial activity. Regulators expect enhanced due diligence (EDD), including passport and visa verification and OFAC screening, for these customers.',
    impactOfChanges:
      'As the percentage of foreign national borrowers increases, AML and sanctions risk rises due to reliance on non-U.S. identification, foreign documentation, and potential exposure to high-risk jurisdictions. Weak document validation, incomplete OFAC screening, or inconsistent EDD workflows may result in unverified identities, sanctions violations, or elevated cross-border financial-crime exposure.',
    matrix: [
      // Low inherent risk, <1%
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<1%',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Minimal EDD; manual OFAC checks; reliance on unverified foreign documentation.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<1%',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Some EDD procedures; inconsistent screening or document retention.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<1%',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Standardized passport/visa verification; documented OFAC reviews.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<1%',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated EDD and sanctions screening; cross-system validation; staff training.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<1%',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Integrated global ID verification; AI-assisted sanctions screening; continuous monitoring and governance reporting.',
      },
      // Moderate inherent risk, 1–5%
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '1–5%',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Minimal EDD; manual OFAC checks; reliance on unverified foreign documentation.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '1–5%',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Some EDD procedures; inconsistent screening or document retention.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '1–5%',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Standardized passport/visa verification; documented OFAC reviews.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '1–5%',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated EDD and sanctions screening; cross-system validation; staff training.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '1–5%',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Integrated global ID verification; AI-assisted sanctions screening; continuous monitoring and governance reporting.',
      },
      // High inherent risk, >5%
      {
        inherentRiskLevel: 'High',
        performanceRange: '>5%',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Minimal EDD; manual OFAC checks; reliance on unverified foreign documentation.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>5%',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Some EDD procedures; inconsistent screening or document retention.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>5%',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Standardized passport/visa verification; documented OFAC reviews.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>5%',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated EDD and sanctions screening; cross-system validation; staff training.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>5%',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Integrated global ID verification; AI-assisted sanctions screening; continuous monitoring and governance reporting.',
      },
    ],
  },
  {
    id: 'cust-referral-builder',
    category: 'Customer & Entity Risk',
    name: 'Referral or Builder-Introduced Borrowers (%)',
    whyItMatters:
      'Third-party referral partners (e.g., realtors, builders, brokers) can introduce customers without proper initial vetting. Examiners evaluate whether the broker performs due diligence and periodic reviews of referral relationships to prevent misuse or conflicts of interest.',
    impactOfChanges:
      'As the percentage of referral-introduced borrowers increases, the institution becomes more dependent on third-party sourcing. Weak partner vetting, inconsistent referral tracking, or lack of due diligence increases exposure to unverified or higher-risk borrowers, as well as potential fraud, conflicts of interest, or regulatory findings related to inadequate third-party oversight.',
    matrix: [
      // Low inherent risk, <25%
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<25%',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No formal vetting; verbal or informal referral processes; minimal oversight.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<25%',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Basic agreements in place; limited or inconsistent partner screening.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<25%',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Standard referral contracts and periodic partner reviews; manual tracking.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<25%',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated due diligence workflows, partner risk assessments, and QC verification.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<25%',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Continuous third-party monitoring, centralized governance, EDD scoring, and automated compliance alerts.',
      },
      // Moderate inherent risk, 25–50%
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '25–50%',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No formal vetting; verbal or informal referral processes; minimal oversight.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '25–50%',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Basic agreements in place; limited or inconsistent partner screening.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '25–50%',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Standard referral contracts and periodic partner reviews; manual tracking.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '25–50%',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated due diligence workflows, partner risk assessments, and QC verification.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '25–50%',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Continuous third-party monitoring, centralized governance, EDD scoring, and automated compliance alerts.',
      },
      // High inherent risk, >50%
      {
        inherentRiskLevel: 'High',
        performanceRange: '>50%',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No formal vetting; verbal or informal referral processes; minimal oversight.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>50%',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Basic agreements in place; limited or inconsistent partner screening.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>50%',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Standard referral contracts and periodic partner reviews; manual tracking.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>50%',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated due diligence workflows, partner risk assessments, and QC verification.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>50%',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Continuous third-party monitoring, centralized governance, EDD scoring, and automated compliance alerts.',
      },
    ],
  },
  {
    id: 'cust-intermediaries',
    category: 'Customer & Entity Risk',
    name: 'Transactions Involving Intermediaries (POA / Gift Donors) (%)',
    whyItMatters:
      'The use of powers of attorney, gift donors, or other intermediaries can obscure the true borrower or source of funds. Examiners assess whether documentation and verification procedures confirm the legitimacy and relationship of all parties involved.',
    impactOfChanges:
      'Higher volumes of transactions involving intermediaries increase inherent risk. Lack of verification, inadequate retention of supporting documents, or missing relationship disclosures elevate residual AML risk.',
    matrix: [
      // Low inherent risk, <2%
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<2%',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No verification of intermediaries; incomplete or missing relationship documentation.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<2%',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Limited checks on authority; inconsistent donor or POA verification.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<2%',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Standardized documentation requirements and manual relationship reviews.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<2%',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated verification of donor and POA identities; audit trail validation; QC sampling.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<2%',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Continuous relationship monitoring, automated document linkage, digital verification systems, and integrated OFAC/EDD screening.',
      },
      // Moderate inherent risk, 2–5%
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '2–5%',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No verification of intermediaries; incomplete or missing relationship documentation.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '2–5%',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Limited checks on authority; inconsistent donor or POA verification.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '2–5%',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Standardized documentation requirements and manual relationship reviews.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '2–5%',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated verification of donor and POA identities; audit trail validation; QC sampling.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '2–5%',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Continuous relationship monitoring, automated document linkage, digital verification systems, and integrated OFAC/EDD screening.',
      },
      // High inherent risk, >5%
      {
        inherentRiskLevel: 'High',
        performanceRange: '>5%',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No verification of intermediaries; incomplete or missing relationship documentation.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>5%',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Limited checks on authority; inconsistent donor or POA verification.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>5%',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Standardized documentation requirements and manual relationship reviews.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>5%',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated verification of donor and POA identities; audit trail validation; QC sampling.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>5%',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Continuous relationship monitoring, automated document linkage, digital verification systems, and integrated OFAC/EDD screening.',
      },
    ],
  },
  {
    id: 'cust-entity-borrowers',
    category: 'Customer & Entity Risk',
    name: 'Entity Borrowers (LLCs, Trusts) (%)',
    whyItMatters:
      'Loans to entities (e.g., LLCs or trusts) carry higher AML risk due to possible opacity in ownership. FinCEN\'s Customer Due Diligence Rule (31 CFR 1010.230) requires collection and verification of beneficial ownership information.',
    impactOfChanges:
      'Growth in entity borrower volume increases inherent risk unless beneficial ownership collection and verification controls are in place. Missing or outdated BO records are a key focus area for examiners.',
    matrix: [
      // Low inherent risk, <5%
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<5%',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No centralized CDD system; incomplete ownership data; manual processes.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<5%',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Partial data collection; inconsistent documentation; limited EDD triggers.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<5%',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Standardized CDD templates and periodic manual ownership verification.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<5%',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated collection, real-time OFAC validation, and recurring ownership reviews.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<5%',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Dynamic ownership mapping, cross-jurisdiction verification, and continuous CDD monitoring.',
      },
      // Moderate inherent risk, 5–15%
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '5–15%',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No centralized CDD system; incomplete ownership data; manual processes.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '5–15%',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Partial data collection; inconsistent documentation; limited EDD triggers.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '5–15%',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Standardized CDD templates and periodic manual ownership verification.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '5–15%',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated collection, real-time OFAC validation, and recurring ownership reviews.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '5–15%',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Dynamic ownership mapping, cross-jurisdiction verification, and continuous CDD monitoring.',
      },
      // High inherent risk, >15%
      {
        inherentRiskLevel: 'High',
        performanceRange: '>15%',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No centralized CDD system; incomplete ownership data; manual processes.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>15%',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Partial data collection; inconsistent documentation; limited EDD triggers.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>15%',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Standardized CDD templates and periodic manual ownership verification.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>15%',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated collection, real-time OFAC validation, and recurring ownership reviews.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>15%',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Dynamic ownership mapping, cross-jurisdiction verification, and continuous CDD monitoring.',
      },
    ],
  },
  {
    id: 'cust-peps',
    category: 'Customer & Entity Risk',
    name: 'Politically Exposed Persons (PEPs)',
    whyItMatters:
      'PEPs present elevated AML risk because of their potential access to public funds, government contracts, or political influence that can facilitate corruption or money laundering. Examiners expect a documented EDD process for identifying, verifying, and monitoring PEP relationships, including domestic and foreign officials and their close associates.',
    impactOfChanges:
      'Increases in PEP customers elevate inherent AML and reputational risk. Without robust screening, periodic reviews, and senior management approval, residual exposure remains high. Reductions indicate stronger customer risk control or portfolio refocus toward lower-risk borrowers.',
    matrix: [
      // Low inherent risk, No identified PEPs
      {
        inherentRiskLevel: 'Low',
        performanceRange: 'No identified PEPs',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No formal PEP process; reliance on self-identification; no EDD or documentation.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: 'No identified PEPs',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Basic manual screening; inconsistent updates or EDD follow-up.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: 'No identified PEPs',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: PEP screening software and manual verification; periodic list refreshes.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: 'No identified PEPs',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated EDD reviews, risk-based revalidation, and escalation to compliance.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: 'No identified PEPs',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Real-time global PEP/sanctions integration, adverse media monitoring, and board-level oversight.',
      },
      // Moderate inherent risk, 1–3 active PEP borrowers
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '1–3 active PEP borrowers',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No formal PEP process; reliance on self-identification; no EDD or documentation.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '1–3 active PEP borrowers',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Basic manual screening; inconsistent updates or EDD follow-up.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '1–3 active PEP borrowers',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: PEP screening software and manual verification; periodic list refreshes.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '1–3 active PEP borrowers',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated EDD reviews, risk-based revalidation, and escalation to compliance.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '1–3 active PEP borrowers',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Real-time global PEP/sanctions integration, adverse media monitoring, and board-level oversight.',
      },
      // High inherent risk, >3 or no EDD/PEP monitoring
      {
        inherentRiskLevel: 'High',
        performanceRange: '>3 or no EDD/PEP monitoring',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No formal PEP process; reliance on self-identification; no EDD or documentation.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>3 or no EDD/PEP monitoring',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Basic manual screening; inconsistent updates or EDD follow-up.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>3 or no EDD/PEP monitoring',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: PEP screening software and manual verification; periodic list refreshes.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>3 or no EDD/PEP monitoring',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated EDD reviews, risk-based revalidation, and escalation to compliance.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>3 or no EDD/PEP monitoring',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Real-time global PEP/sanctions integration, adverse media monitoring, and board-level oversight.',
      },
    ],
  },
  {
    id: 'cust-branches-teams',
    category: 'Customer & Entity Risk',
    name: 'Branches or Teams Operating Outside Corporate (Count)',
    whyItMatters:
      'Remote or satellite offices increase operational, training, and supervision risk. Dispersed teams may experience inconsistent policy implementation or weaker compliance oversight. Regulators expect periodic onsite reviews and centralized monitoring to mitigate these risks.',
    impactOfChanges:
      'Growth in branches or teams outside corporate raises inherent operational and BSA oversight risk. If supervisory or audit coverage does not scale with growth, examiner concern increases. Consolidation or enhanced oversight reduces residual risk.',
    matrix: [
      // Low inherent risk, 0–2 branches/teams
      {
        inherentRiskLevel: 'Low',
        performanceRange: '0–2 branches/teams',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No centralized oversight; branch independence limits visibility.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '0–2 branches/teams',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Limited periodic monitoring; manual audit process; inconsistent training.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '0–2 branches/teams',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Regular remote reviews; standardized policy documentation; limited automation.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '0–2 branches/teams',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated branch monitoring; integrated compliance reporting; routine training.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '0–2 branches/teams',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Real-time oversight dashboards; continuous audit linkage; regional compliance leads and escalation protocols.',
      },
      // Moderate inherent risk, 3–5 branches/teams
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '3–5 branches/teams',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No centralized oversight; branch independence limits visibility.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '3–5 branches/teams',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Limited periodic monitoring; manual audit process; inconsistent training.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '3–5 branches/teams',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Regular remote reviews; standardized policy documentation; limited automation.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '3–5 branches/teams',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated branch monitoring; integrated compliance reporting; routine training.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '3–5 branches/teams',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Real-time oversight dashboards; continuous audit linkage; regional compliance leads and escalation protocols.',
      },
      // High inherent risk, >5 branches/teams
      {
        inherentRiskLevel: 'High',
        performanceRange: '>5 branches/teams',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No centralized oversight; branch independence limits visibility.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>5 branches/teams',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Limited periodic monitoring; manual audit process; inconsistent training.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>5 branches/teams',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Regular remote reviews; standardized policy documentation; limited automation.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>5 branches/teams',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated branch monitoring; integrated compliance reporting; routine training.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>5 branches/teams',
        controlStrengthScore: 5,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Real-time oversight dashboards; continuous audit linkage; regional compliance leads and escalation protocols.',
      },
    ],
  },
  {
    id: 'cust-high-risk-geography',
    category: 'Customer & Entity Risk',
    name: 'High-Risk Geographic Jurisdictions (%)',
    whyItMatters:
      'Lending or financial activity in designated High-Intensity Financial Crime Areas (HIFCAs), High-Intensity Drug Trafficking Areas (HIDTAs), or sanctioned regions presents elevated AML and sanctions risk. Examiners expect monitoring of origination geography and property location to detect exposure to these areas.',
    impactOfChanges:
      'Increases in loan activity within or adjacent to high-risk or sanctioned areas raise the need for enhanced EDD, OFAC screening, and SAR review. A rise in such exposure without strengthened geographic risk controls will trigger examiner concern.',
    matrix: [
      // Low inherent risk, <1%
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<1%',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No formal tracking of high-risk geography; manual address checks only.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<1%',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Limited geographic reporting; infrequent OFAC screening.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<1%',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Standard address verification and periodic high-risk geography reviews.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<1%',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated address monitoring, geo-risk analysis, and EDD triggers for flagged areas.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<1%',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Real-time geolocation screening, dynamic sanctions integration, and continuous portfolio-level risk mapping.',
      },
      // Moderate inherent risk, 1–5%
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '1–5%',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No formal tracking of high-risk geography; manual address checks only.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '1–5%',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Limited geographic reporting; infrequent OFAC screening.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '1–5%',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Standard address verification and periodic high-risk geography reviews.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '1–5%',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated address monitoring, geo-risk analysis, and EDD triggers for flagged areas.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '1–5%',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Real-time geolocation screening, dynamic sanctions integration, and continuous portfolio-level risk mapping.',
      },
      // High inherent risk, >5%
      {
        inherentRiskLevel: 'High',
        performanceRange: '>5%',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No formal tracking of high-risk geography; manual address checks only.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>5%',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Limited geographic reporting; infrequent OFAC screening.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>5%',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Standard address verification and periodic high-risk geography reviews.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>5%',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated address monitoring, geo-risk analysis, and EDD triggers for flagged areas.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>5%',
        controlStrengthScore: 5,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Real-time geolocation screening, dynamic sanctions integration, and continuous portfolio-level risk mapping.',
      },
    ],
  },
  {
    id: 'global-loan-volume',
    category: 'Global Business Metrics',
    name: 'Total Loan Volume (Count / Dollar Amount)',
    whyItMatters:
      'Loan volume directly influences inherent BSA/AML exposure because each transaction represents a potential channel for illicit activity. As loan count and total funded volume increase, exposure to suspicious activity, CIP/CDD workload, and data monitoring requirements also rises.',
    impactOfChanges:
      'Higher loan volumes heighten the likelihood of undetected suspicious activity and can strain monitoring systems, staffing, and training capacity. Reduced volume lowers exposure but may hide control degradation if compliance resources are cut too quickly.',
    matrix: [
      // Low inherent risk, <250 loans or <$75M annually
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<250 loans or <$75M annually',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 1,
        impact: 2,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No formal process exists to align staffing, training, or system capacity with loan growth. Monitoring and CIP/CDD reviews are manual or inconsistent, resulting in delayed SAR filings or missing red-flag identification. Reporting thresholds or suspicious-activity reviews may not adjust for loan volume increases.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<250 loans or <$75M annually',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 1,
        impact: 2,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Some basic controls exist, such as manual QC sampling or ad hoc volume tracking. However, monitoring is reactive rather than risk-driven, and resource allocation does not scale with loan growth. Limited management reporting or escalation paths exist, and examiners would note inconsistent control application.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<250 loans or <$75M annually',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Documented policies address monitoring thresholds, staffing ratios, and QC reviews tied to production levels. Systems are partially automated, but alert thresholds or backlogs may still occur during volume spikes. Independent review occurs periodically, and findings are remediated with some delay.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<250 loans or <$75M annually',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 4 – Effective: The compliance function uses automated monitoring systems and data analytics aligned with production volume. Staffing and system thresholds scale dynamically with new loan activity. Independent testing validates program capacity and resource sufficiency. Management reporting is routine, and escalation paths for control breaches are clearly defined.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<250 loans or <$75M annually',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Controls are fully integrated and proactively managed through automated workflows, dynamic resource scaling, and continuous capacity testing. The AML monitoring system and QC review cycles are independently validated, with results reported directly to senior management or the Board. Trend analyses and key risk indicators (KRIs) inform staffing, system tuning, and audit planning. Examiners would view this control environment as mature and sustainably resourced.',
      },
      // Moderate inherent risk, 250–1,000 loans or $75M–$300M annually
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '250–1,000 loans or $75M–$300M annually',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No formal process exists to align staffing, training, or system capacity with loan growth. Monitoring and CIP/CDD reviews are manual or inconsistent, resulting in delayed SAR filings or missing red-flag identification. Reporting thresholds or suspicious-activity reviews may not adjust for loan volume increases.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '250–1,000 loans or $75M–$300M annually',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Some basic controls exist, such as manual QC sampling or ad hoc volume tracking. However, monitoring is reactive rather than risk-driven, and resource allocation does not scale with loan growth. Limited management reporting or escalation paths exist, and examiners would note inconsistent control application.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '250–1,000 loans or $75M–$300M annually',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Documented policies address monitoring thresholds, staffing ratios, and QC reviews tied to production levels. Systems are partially automated, but alert thresholds or backlogs may still occur during volume spikes. Independent review occurs periodically, and findings are remediated with some delay.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '250–1,000 loans or $75M–$300M annually',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 4 – Effective: The compliance function uses automated monitoring systems and data analytics aligned with production volume. Staffing and system thresholds scale dynamically with new loan activity. Independent testing validates program capacity and resource sufficiency. Management reporting is routine, and escalation paths for control breaches are clearly defined.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '250–1,000 loans or $75M–$300M annually',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Controls are fully integrated and proactively managed through automated workflows, dynamic resource scaling, and continuous capacity testing. The AML monitoring system and QC review cycles are independently validated, with results reported directly to senior management or the Board. Trend analyses and key risk indicators (KRIs) inform staffing, system tuning, and audit planning. Examiners would view this control environment as mature and sustainably resourced.',
      },
      // High inherent risk, >1,000 loans or >$300M annually
      {
        inherentRiskLevel: 'High',
        performanceRange: '>1,000 loans or >$300M annually',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No formal process exists to align staffing, training, or system capacity with loan growth. Monitoring and CIP/CDD reviews are manual or inconsistent, resulting in delayed SAR filings or missing red-flag identification. Reporting thresholds or suspicious-activity reviews may not adjust for loan volume increases.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>1,000 loans or >$300M annually',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Some basic controls exist, such as manual QC sampling or ad hoc volume tracking. However, monitoring is reactive rather than risk-driven, and resource allocation does not scale with loan growth. Limited management reporting or escalation paths exist, and examiners would note inconsistent control application.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>1,000 loans or >$300M annually',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Documented policies address monitoring thresholds, staffing ratios, and QC reviews tied to production levels. Systems are partially automated, but alert thresholds or backlogs may still occur during volume spikes. Independent review occurs periodically, and findings are remediated with some delay.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>1,000 loans or >$300M annually',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 4 – Effective: The compliance function uses automated monitoring systems and data analytics aligned with production volume. Staffing and system thresholds scale dynamically with new loan activity. Independent testing validates program capacity and resource sufficiency. Management reporting is routine, and escalation paths for control breaches are clearly defined.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>1,000 loans or >$300M annually',
        controlStrengthScore: 5,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Controls are fully integrated and proactively managed through automated workflows, dynamic resource scaling, and continuous capacity testing. The AML monitoring system and QC review cycles are independently validated, with results reported directly to senior management or the Board. Trend analyses and key risk indicators (KRIs) inform staffing, system tuning, and audit planning. Examiners would view this control environment as mature and sustainably resourced.',
      },
    ],
  },
  {
    id: 'global-loan-volume-change',
    category: 'Global Business Metrics',
    name: 'Year-Over-Year Loan Volume Change (%)',
    whyItMatters:
      'Annual changes in loan production directly affect the broker\'s inherent BSA/AML risk profile. Significant growth or decline can indicate strategic expansion, new product launches, or market concentration shifts—all of which can alter control needs and data monitoring demands.',
    impactOfChanges:
      'Increases greater than 10–30% may outpace compliance capacity, leading to delays in CIP verification, QC reviews, and SAR decisioning. Significant decreases can create staffing inefficiencies or mask risk through reduced sampling.',
    matrix: [
      // Low inherent risk, 0–10%
      {
        inherentRiskLevel: 'Low',
        performanceRange: '0–10%',
        controlStrengthScore: 1,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No structured process links loan growth to compliance adjustments. Staffing and system thresholds remain static despite production changes. Management reporting is backward-looking, and compliance resources are often overwhelmed following surges in volume.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '0–10%',
        controlStrengthScore: 2,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Ad hoc adjustments occur following material volume shifts, but decisions are reactive. Monitoring thresholds are manually revised, and changes are not documented or validated through independent review.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '0–10%',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Documented processes exist to adjust compliance capacity semi-annually or as needed, with moderate forecasting accuracy. Compliance uses loan trend reports but may not integrate them into automated resource planning. Independent review occurs but may not assess responsiveness to growth.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '0–10%',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Compliance forecasting models anticipate workload changes based on production pipelines. Staffing levels, alert volumes, and review capacity are routinely benchmarked against production activity. Independent validation confirms that monitoring thresholds remain effective during growth cycles.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '0–10%',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Real-time monitoring dashboards connect production, compliance, and QC workloads, enabling proactive capacity allocation. Management reviews loan growth impact quarterly or more frequently. Predictive analytics and automation prevent lag in CIP/CDD and SAR decisioning. Examiners would view this level as demonstrating adaptive, data-driven governance.',
      },
      // Moderate inherent risk, 11–30%
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '11–30%',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No structured process links loan growth to compliance adjustments. Staffing and system thresholds remain static despite production changes. Management reporting is backward-looking, and compliance resources are often overwhelmed following surges in volume.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '11–30%',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Ad hoc adjustments occur following material volume shifts, but decisions are reactive. Monitoring thresholds are manually revised, and changes are not documented or validated through independent review.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '11–30%',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Documented processes exist to adjust compliance capacity semi-annually or as needed, with moderate forecasting accuracy. Compliance uses loan trend reports but may not integrate them into automated resource planning. Independent review occurs but may not assess responsiveness to growth.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '11–30%',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Compliance forecasting models anticipate workload changes based on production pipelines. Staffing levels, alert volumes, and review capacity are routinely benchmarked against production activity. Independent validation confirms that monitoring thresholds remain effective during growth cycles.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '11–30%',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Real-time monitoring dashboards connect production, compliance, and QC workloads, enabling proactive capacity allocation. Management reviews loan growth impact quarterly or more frequently. Predictive analytics and automation prevent lag in CIP/CDD and SAR decisioning. Examiners would view this level as demonstrating adaptive, data-driven governance.',
      },
      // High inherent risk, >30%
      {
        inherentRiskLevel: 'High',
        performanceRange: '>30%',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No structured process links loan growth to compliance adjustments. Staffing and system thresholds remain static despite production changes. Management reporting is backward-looking, and compliance resources are often overwhelmed following surges in volume.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>30%',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Ad hoc adjustments occur following material volume shifts, but decisions are reactive. Monitoring thresholds are manually revised, and changes are not documented or validated through independent review.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>30%',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Documented processes exist to adjust compliance capacity semi-annually or as needed, with moderate forecasting accuracy. Compliance uses loan trend reports but may not integrate them into automated resource planning. Independent review occurs but may not assess responsiveness to growth.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>30%',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Compliance forecasting models anticipate workload changes based on production pipelines. Staffing levels, alert volumes, and review capacity are routinely benchmarked against production activity. Independent validation confirms that monitoring thresholds remain effective during growth cycles.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>30%',
        controlStrengthScore: 5,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Real-time monitoring dashboards connect production, compliance, and QC workloads, enabling proactive capacity allocation. Management reviews loan growth impact quarterly or more frequently. Predictive analytics and automation prevent lag in CIP/CDD and SAR decisioning. Examiners would view this level as demonstrating adaptive, data-driven governance.',
      },
    ],
  },
  {
    id: 'global-states-licensed',
    category: 'Global Business Metrics',
    name: 'States Licensed (Total Active)',
    whyItMatters:
      'Each state introduces unique licensing, regulatory, and AML oversight requirements. Differences in disclosure, escrow, ID verification, and record retention standards can vary widely. As the number of licensed jurisdictions grows, the compliance environment becomes more complex and resource-intensive.',
    impactOfChanges:
      'Adding licenses increases inherent risk due to greater complexity in maintaining compliance with varied state rules and examiners. Insufficient scaling of compliance oversight or staff knowledge may trigger findings during multistate exams.',
    matrix: [
      // Low inherent risk, 1–3 states
      {
        inherentRiskLevel: 'Low',
        performanceRange: '1–3 states',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 1,
        impact: 3,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Licensing compliance is tracked manually or inconsistently. No centralized database or dashboard exists to track renewals, disclosures, or rule changes. Compliance responses are reactive to examiner findings or license lapses.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '1–3 states',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 1,
        impact: 3,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Some documentation exists, but procedures for monitoring new or changing state laws are informal. Updates rely on individual staff awareness rather than structured review. Training is infrequent and may not differentiate by jurisdiction.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '1–3 states',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 2,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: A defined licensing management process exists with assigned ownership and periodic review. A shared repository tracks renewal dates and state regulatory changes, but automation or workflow integration is limited.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '1–3 states',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 2,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 4 – Effective: A centralized license management system automates renewal alerts, document tracking, and compliance certifications. Regulatory monitoring is formalized, and training is regularly updated to reflect each state\'s requirements.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '1–3 states',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Licensing oversight is fully automated and integrated into the CMS. State-specific requirements are dynamically tracked through regulatory intelligence tools or third-party feeds. Independent testing confirms that policies, disclosures, and recordkeeping align with every jurisdiction. Senior management receives quarterly dashboards on licensing risk status, ensuring sustained compliance maturity.',
      },
      // Moderate inherent risk, 4–10 states
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '4–10 states',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Licensing compliance is tracked manually or inconsistently. No centralized database or dashboard exists to track renewals, disclosures, or rule changes. Compliance responses are reactive to examiner findings or license lapses.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '4–10 states',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Some documentation exists, but procedures for monitoring new or changing state laws are informal. Updates rely on individual staff awareness rather than structured review. Training is infrequent and may not differentiate by jurisdiction.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '4–10 states',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: A defined licensing management process exists with assigned ownership and periodic review. A shared repository tracks renewal dates and state regulatory changes, but automation or workflow integration is limited.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '4–10 states',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 4 – Effective: A centralized license management system automates renewal alerts, document tracking, and compliance certifications. Regulatory monitoring is formalized, and training is regularly updated to reflect each state\'s requirements.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '4–10 states',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Licensing oversight is fully automated and integrated into the CMS. State-specific requirements are dynamically tracked through regulatory intelligence tools or third-party feeds. Independent testing confirms that policies, disclosures, and recordkeeping align with every jurisdiction. Senior management receives quarterly dashboards on licensing risk status, ensuring sustained compliance maturity.',
      },
      // High inherent risk, >11 states
      {
        inherentRiskLevel: 'High',
        performanceRange: '>11 states',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Licensing compliance is tracked manually or inconsistently. No centralized database or dashboard exists to track renewals, disclosures, or rule changes. Compliance responses are reactive to examiner findings or license lapses.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>11 states',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Some documentation exists, but procedures for monitoring new or changing state laws are informal. Updates rely on individual staff awareness rather than structured review. Training is infrequent and may not differentiate by jurisdiction.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>11 states',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: A defined licensing management process exists with assigned ownership and periodic review. A shared repository tracks renewal dates and state regulatory changes, but automation or workflow integration is limited.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>11 states',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 4 – Effective: A centralized license management system automates renewal alerts, document tracking, and compliance certifications. Regulatory monitoring is formalized, and training is regularly updated to reflect each state\'s requirements.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>11 states',
        controlStrengthScore: 5,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Licensing oversight is fully automated and integrated into the CMS. State-specific requirements are dynamically tracked through regulatory intelligence tools or third-party feeds. Independent testing confirms that policies, disclosures, and recordkeeping align with every jurisdiction. Senior management receives quarterly dashboards on licensing risk status, ensuring sustained compliance maturity.',
      },
    ],
  },
  {
    id: 'global-new-state-licenses',
    category: 'Global Business Metrics',
    name: 'New State Licenses Issued',
    whyItMatters:
      'Rapid expansion into new jurisdictions can elevate inherent risk before policies and staff are fully adjusted. Regulators expect documented due diligence before expansion to ensure the AML program covers new areas.',
    impactOfChanges:
      'Each new license added without corresponding control updates or training raises residual risk. Growth without updated AML coverage or state-specific procedures may result in exam findings for inadequate geographic risk mitigation.',
    matrix: [
      // Low inherent risk, 0–1 new state licenses per year
      {
        inherentRiskLevel: 'Low',
        performanceRange: '0–1 new state licenses per year',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 1,
        impact: 2,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No structured due diligence is performed before licensing expansion. AML and compliance functions are updated post-approval, leading to exposure gaps and delayed examiner readiness.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '0–1 new state licenses per year',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 1,
        impact: 2,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Expansion reviews are informal or occur after licenses are issued. Policies and procedures are updated inconsistently across jurisdictions. Staff may not be trained on new state-specific requirements until after operations begin.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '0–1 new state licenses per year',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: A standardized process exists for new licensing reviews, but risk assessments are reactive. Licensing and AML teams coordinate post-approval to align state requirements, with partial documentation and limited testing.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '0–1 new state licenses per year',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Each new license is preceded by a documented pre-launch compliance review and risk assessment. Checklists for AML coverage, disclosure requirements, and examiner communication are completed prior to license activation. Management oversight ensures timely implementation.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '0–1 new state licenses per year',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 5 – Strong: The licensing and compliance functions operate under an integrated governance framework. State onboarding includes pre-licensing AML gap analysis, automated policy alignment, jurisdiction-specific staff training, and system configuration. Independent validation confirms readiness before operational launch.',
      },
      // Moderate inherent risk, 2–3 new licenses per year
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '2–3 new licenses per year',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No structured due diligence is performed before licensing expansion. AML and compliance functions are updated post-approval, leading to exposure gaps and delayed examiner readiness.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '2–3 new licenses per year',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Expansion reviews are informal or occur after licenses are issued. Policies and procedures are updated inconsistently across jurisdictions. Staff may not be trained on new state-specific requirements until after operations begin.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '2–3 new licenses per year',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: A standardized process exists for new licensing reviews, but risk assessments are reactive. Licensing and AML teams coordinate post-approval to align state requirements, with partial documentation and limited testing.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '2–3 new licenses per year',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Each new license is preceded by a documented pre-launch compliance review and risk assessment. Checklists for AML coverage, disclosure requirements, and examiner communication are completed prior to license activation. Management oversight ensures timely implementation.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '2–3 new licenses per year',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 5 – Strong: The licensing and compliance functions operate under an integrated governance framework. State onboarding includes pre-licensing AML gap analysis, automated policy alignment, jurisdiction-specific staff training, and system configuration. Independent validation confirms readiness before operational launch.',
      },
      // High inherent risk, 4 or more new licenses per year
      {
        inherentRiskLevel: 'High',
        performanceRange: '4 or more new licenses per year',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No structured due diligence is performed before licensing expansion. AML and compliance functions are updated post-approval, leading to exposure gaps and delayed examiner readiness.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '4 or more new licenses per year',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Expansion reviews are informal or occur after licenses are issued. Policies and procedures are updated inconsistently across jurisdictions. Staff may not be trained on new state-specific requirements until after operations begin.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '4 or more new licenses per year',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: A standardized process exists for new licensing reviews, but risk assessments are reactive. Licensing and AML teams coordinate post-approval to align state requirements, with partial documentation and limited testing.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '4 or more new licenses per year',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Each new license is preceded by a documented pre-launch compliance review and risk assessment. Checklists for AML coverage, disclosure requirements, and examiner communication are completed prior to license activation. Management oversight ensures timely implementation.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '4 or more new licenses per year',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: The licensing and compliance functions operate under an integrated governance framework. State onboarding includes pre-licensing AML gap analysis, automated policy alignment, jurisdiction-specific staff training, and system configuration. Independent validation confirms readiness before operational launch.',
      },
    ],
  },
  {
    id: 'global-active-los',
    category: 'Global Business Metrics',
    name: 'Active Loan Officers (Count)',
    whyItMatters:
      'The number of loan originators drives customer-onboarding volume and affects the size of the monitored population. A higher count amplifies the need for consistent BSA/AML training, oversight, and technology controls.',
    impactOfChanges:
      'Increases in active LOs expand exposure to potential noncompliance or fraud. If growth outpaces compliance staffing or training schedules, examiners may cite insufficient control structure or program scalability.',
    matrix: [
      // Low inherent risk, < 10 LOs
      {
        inherentRiskLevel: 'Low',
        performanceRange: '< 10 LOs',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 1,
        impact: 2,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Minimal or undocumented control framework for tracking active LOs. Training records are manually kept, and compliance has limited visibility into origination activity or alert workload per LO.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '< 10 LOs',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 1,
        impact: 2,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Some formal tracking of LO training and oversight exists but is not centralized. Monitoring relies on periodic manual review; AML certifications may be delayed or incomplete.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '< 10 LOs',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: A defined onboarding and training program exists with semi-automated reporting. Compliance performs periodic reviews, but training frequency and data access are not fully integrated across systems.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '< 10 LOs',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Centralized HR or compliance systems automatically track AML certifications, production data, and escalation trends by LO. Training is completed within established timeframes, and periodic independent testing confirms coverage accuracy.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '< 10 LOs',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully automated governance with role-based system access, real-time LO oversight dashboards, and integrated monitoring of production-to-review ratios. Independent reviews validate AML readiness quarterly, and control owners receive automatic alerts for overdue or high-risk staff activity.',
      },
      // Moderate inherent risk, 10–50 LOs
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '10–50 LOs',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Minimal or undocumented control framework for tracking active LOs. Training records are manually kept, and compliance has limited visibility into origination activity or alert workload per LO.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '10–50 LOs',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Some formal tracking of LO training and oversight exists but is not centralized. Monitoring relies on periodic manual review; AML certifications may be delayed or incomplete.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '10–50 LOs',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: A defined onboarding and training program exists with semi-automated reporting. Compliance performs periodic reviews, but training frequency and data access are not fully integrated across systems.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '10–50 LOs',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Centralized HR or compliance systems automatically track AML certifications, production data, and escalation trends by LO. Training is completed within established timeframes, and periodic independent testing confirms coverage accuracy.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '10–50 LOs',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully automated governance with role-based system access, real-time LO oversight dashboards, and integrated monitoring of production-to-review ratios. Independent reviews validate AML readiness quarterly, and control owners receive automatic alerts for overdue or high-risk staff activity.',
      },
      // High inherent risk, > 50 LOs
      {
        inherentRiskLevel: 'High',
        performanceRange: '> 50 LOs',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Minimal or undocumented control framework for tracking active LOs. Training records are manually kept, and compliance has limited visibility into origination activity or alert workload per LO.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '> 50 LOs',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Some formal tracking of LO training and oversight exists but is not centralized. Monitoring relies on periodic manual review; AML certifications may be delayed or incomplete.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '> 50 LOs',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: A defined onboarding and training program exists with semi-automated reporting. Compliance performs periodic reviews, but training frequency and data access are not fully integrated across systems.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '> 50 LOs',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Centralized HR or compliance systems automatically track AML certifications, production data, and escalation trends by LO. Training is completed within established timeframes, and periodic independent testing confirms coverage accuracy.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '> 50 LOs',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully automated governance with role-based system access, real-time LO oversight dashboards, and integrated monitoring of production-to-review ratios. Independent reviews validate AML readiness quarterly, and control owners receive automatic alerts for overdue or high-risk staff activity.',
      },
    ],
  },
  {
    id: 'global-new-hires',
    category: 'Global Business Metrics',
    name: 'New Hires During Period',
    whyItMatters:
      'New employees present higher risk of noncompliance until trained and supervised. Examiners often test whether onboarding includes AML, OFAC, and suspicious activity procedures.',
    impactOfChanges:
      'A rise in new hires increases inherent operational risk until training completion. If onboarding gaps exist, the likelihood of missed red flags or improper identification rises.',
    matrix: [
      // Low inherent risk, <10% of staff
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<10% of staff',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 1,
        impact: 2,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Onboarding lacks structure or documentation. AML and OFAC training is ad hoc, and new hires may receive system access before completing regulatory training or background checks.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<10% of staff',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 1,
        impact: 2,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 2 – Developing: A basic onboarding plan exists but lacks automated tracking or consistent enforcement. Training completion may not be validated before work begins, and refresher intervals are not standardized.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<10% of staff',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Defined onboarding and AML training processes exist with centralized reporting. Some manual oversight remains, and delays may occur during high-volume hiring periods.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<10% of staff',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated tracking tools link HR systems to compliance training status. New hires are restricted from initiating or approving transactions until certification is complete. Supervisory checks ensure adherence to AML protocols within 30 days of hire.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<10% of staff',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully integrated onboarding and compliance management systems ensure real-time alignment of HR, access control, and training data. Pre-access certifications, automated reminders, and independent review of completion metrics minimize exposure. Continuous dashboards provide management assurance that all new hires are AML-ready before performing critical functions.',
      },
      // Moderate inherent risk, 10–25% of staff
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '10–25% of staff',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Onboarding lacks structure or documentation. AML and OFAC training is ad hoc, and new hires may receive system access before completing regulatory training or background checks.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '10–25% of staff',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: A basic onboarding plan exists but lacks automated tracking or consistent enforcement. Training completion may not be validated before work begins, and refresher intervals are not standardized.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '10–25% of staff',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Defined onboarding and AML training processes exist with centralized reporting. Some manual oversight remains, and delays may occur during high-volume hiring periods.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '10–25% of staff',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated tracking tools link HR systems to compliance training status. New hires are restricted from initiating or approving transactions until certification is complete. Supervisory checks ensure adherence to AML protocols within 30 days of hire.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '10–25% of staff',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully integrated onboarding and compliance management systems ensure real-time alignment of HR, access control, and training data. Pre-access certifications, automated reminders, and independent review of completion metrics minimize exposure. Continuous dashboards provide management assurance that all new hires are AML-ready before performing critical functions.',
      },
      // High inherent risk, >25% of staff
      {
        inherentRiskLevel: 'High',
        performanceRange: '>25% of staff',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Onboarding lacks structure or documentation. AML and OFAC training is ad hoc, and new hires may receive system access before completing regulatory training or background checks.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>25% of staff',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: A basic onboarding plan exists but lacks automated tracking or consistent enforcement. Training completion may not be validated before work begins, and refresher intervals are not standardized.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>25% of staff',
        controlStrengthScore: 3,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Defined onboarding and AML training processes exist with centralized reporting. Some manual oversight remains, and delays may occur during high-volume hiring periods.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>25% of staff',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Automated tracking tools link HR systems to compliance training status. New hires are restricted from initiating or approving transactions until certification is complete. Supervisory checks ensure adherence to AML protocols within 30 days of hire.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>25% of staff',
        controlStrengthScore: 5,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully integrated onboarding and compliance management systems ensure real-time alignment of HR, access control, and training data. Pre-access certifications, automated reminders, and independent review of completion metrics minimize exposure. Continuous dashboards provide management assurance that all new hires are AML-ready before performing critical functions.',
      },
    ],
  },
  {
    id: 'global-remote-los',
    category: 'Global Business Metrics',
    name: 'Remote Loan Officers (%)',
    whyItMatters:
      'Remote operations elevate cybersecurity, supervision, and document control risk. FinCEN emphasizes maintaining oversight regardless of work location.',
    impactOfChanges:
      'Higher remote ratios increase dependency on digital controls and management systems. Lack of remote monitoring, secure data channels, or periodic reviews can significantly heighten residual risk.',
    matrix: [
      // Low inherent risk, <25% remote
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<25% remote',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 1,
        impact: 2,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Remote staff use personal or unsecured devices; no centralized monitoring or audit capability exists. Sensitive data may be transmitted through unencrypted channels.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<25% remote',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 1,
        impact: 2,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Some remote access controls (e.g., passwords, manual check-ins) are in place, but system monitoring is limited. File-sharing or communication tools may lack compliance oversight.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<25% remote',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Standardized remote access policies exist with MFA and VPN requirements. Compliance periodically reviews data transfers and performs ad hoc audits of user activity.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<25% remote',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Device management is centralized with real-time security monitoring. Remote activity logs are reviewed regularly, and access permissions are linked to role-based compliance validation.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<25% remote',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully integrated enterprise systems with automated access provisioning, DLP, encryption, and independent cybersecurity audits. Continuous monitoring dashboards track remote activity, and exceptions trigger compliance escalation.',
      },
      // Moderate inherent risk, 25–75% remote
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '25–75% remote',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Remote staff use personal or unsecured devices; no centralized monitoring or audit capability exists. Sensitive data may be transmitted through unencrypted channels.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '25–75% remote',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Some remote access controls (e.g., passwords, manual check-ins) are in place, but system monitoring is limited. File-sharing or communication tools may lack compliance oversight.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '25–75% remote',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Standardized remote access policies exist with MFA and VPN requirements. Compliance periodically reviews data transfers and performs ad hoc audits of user activity.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '25–75% remote',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Device management is centralized with real-time security monitoring. Remote activity logs are reviewed regularly, and access permissions are linked to role-based compliance validation.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '25–75% remote',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully integrated enterprise systems with automated access provisioning, DLP, encryption, and independent cybersecurity audits. Continuous monitoring dashboards track remote activity, and exceptions trigger compliance escalation.',
      },
      // High inherent risk, >75% remote
      {
        inherentRiskLevel: 'High',
        performanceRange: '>75% remote',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Remote staff use personal or unsecured devices; no centralized monitoring or audit capability exists. Sensitive data may be transmitted through unencrypted channels.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>75% remote',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Some remote access controls (e.g., passwords, manual check-ins) are in place, but system monitoring is limited. File-sharing or communication tools may lack compliance oversight.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>75% remote',
        controlStrengthScore: 3,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Standardized remote access policies exist with MFA and VPN requirements. Compliance periodically reviews data transfers and performs ad hoc audits of user activity.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>75% remote',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Device management is centralized with real-time security monitoring. Remote activity logs are reviewed regularly, and access permissions are linked to role-based compliance validation.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>75% remote',
        controlStrengthScore: 5,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully integrated enterprise systems with automated access provisioning, DLP, encryption, and independent cybersecurity audits. Continuous monitoring dashboards track remote activity, and exceptions trigger compliance escalation.',
      },
    ],
  },
  {
    id: 'global-company-devices',
    category: 'Global Business Metrics',
    name: 'Employees Using Company-Managed Devices (%)',
    whyItMatters:
      'Use of company-managed hardware ensures control over security protocols, audit trails, and software updates. Allowing personal devices increases vulnerability to cybercrime and data breaches.',
    impactOfChanges:
      'A decline in the use of company devices raises cybersecurity exposure. Regulators view unmanaged devices as weak points for customer data leakage or phishing-related wire fraud.',
    matrix: [
      // Low inherent risk, >90% on company devices
      {
        inherentRiskLevel: 'Low',
        performanceRange: '>90% on company devices',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 1,
        impact: 2,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No formal endpoint management or inventory tracking. Staff may use personal devices without encryption or secure connections.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '>90% on company devices',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 1,
        impact: 2,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Basic antivirus and password controls are in place but not standardized. Device tracking is manual, and patching schedules vary by user.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '>90% on company devices',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Company-approved devices use standard security protocols. BYOD users are subject to limited technical controls (e.g., VPN, mobile policy enforcement).',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '>90% on company devices',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Centralized endpoint management platform enforces updates, MFA, and remote wipe capability. Regular audits ensure device compliance.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '>90% on company devices',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully integrated endpoint detection and response (EDR) system linked to SIEM tools for continuous monitoring. Automated quarantine and alerting for non-compliant or unregistered devices.',
      },
      // Moderate inherent risk, 60–90% on company devices
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '60–90% on company devices',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No formal endpoint management or inventory tracking. Staff may use personal devices without encryption or secure connections.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '60–90% on company devices',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Basic antivirus and password controls are in place but not standardized. Device tracking is manual, and patching schedules vary by user.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '60–90% on company devices',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Company-approved devices use standard security protocols. BYOD users are subject to limited technical controls (e.g., VPN, mobile policy enforcement).',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '60–90% on company devices',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Centralized endpoint management platform enforces updates, MFA, and remote wipe capability. Regular audits ensure device compliance.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '60–90% on company devices',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully integrated endpoint detection and response (EDR) system linked to SIEM tools for continuous monitoring. Automated quarantine and alerting for non-compliant or unregistered devices.',
      },
      // High inherent risk, <60% on company devices
      {
        inherentRiskLevel: 'High',
        performanceRange: '<60% on company devices',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No formal endpoint management or inventory tracking. Staff may use personal devices without encryption or secure connections.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '<60% on company devices',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Basic antivirus and password controls are in place but not standardized. Device tracking is manual, and patching schedules vary by user.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '<60% on company devices',
        controlStrengthScore: 3,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Company-approved devices use standard security protocols. BYOD users are subject to limited technical controls (e.g., VPN, mobile policy enforcement).',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '<60% on company devices',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Centralized endpoint management platform enforces updates, MFA, and remote wipe capability. Regular audits ensure device compliance.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '<60% on company devices',
        controlStrengthScore: 5,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully integrated endpoint detection and response (EDR) system linked to SIEM tools for continuous monitoring. Automated quarantine and alerting for non-compliant or unregistered devices.',
      },
    ],
  },
  {
    id: 'global-staff-turnover',
    category: 'Global Business Metrics',
    name: 'Staff Turnover Rate (%)',
    whyItMatters:
      'High turnover disrupts control continuity, weakens institutional knowledge, and elevates the risk of untrained or unvetted staff engaging with customers.',
    impactOfChanges:
      'An increase in turnover leads to repeated training cycles, inconsistent control application, and possible missed reporting. Sustained high turnover may be cited by examiners as a governance weakness.',
    matrix: [
      // Low inherent risk, <15% annually
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<15% annually',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 1,
        impact: 2,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No formal retention or succession planning. Training gaps persist following staff exits; responsibilities are redistributed informally.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<15% annually',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 1,
        impact: 2,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Some retention strategies exist but lack monitoring or continuity procedures. Coverage of critical AML roles is reactive.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<15% annually',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Standardized onboarding/offboarding checklists and periodic HR–Compliance coordination meetings exist. Knowledge transfer occurs but not always timely.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<15% annually',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Structured succession planning and documented role coverage plans ensure uninterrupted compliance operations. Exit and access controls are consistently applied.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<15% annually',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Integrated HR and Compliance systems enable real-time vacancy alerts, access removal automation, and cross-training dashboards. Predictive analytics identify turnover trends early to maintain full control continuity.',
      },
      // Moderate inherent risk, 15–30% annually
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '15–30% annually',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No formal retention or succession planning. Training gaps persist following staff exits; responsibilities are redistributed informally.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '15–30% annually',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Some retention strategies exist but lack monitoring or continuity procedures. Coverage of critical AML roles is reactive.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '15–30% annually',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Standardized onboarding/offboarding checklists and periodic HR–Compliance coordination meetings exist. Knowledge transfer occurs but not always timely.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '15–30% annually',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Structured succession planning and documented role coverage plans ensure uninterrupted compliance operations. Exit and access controls are consistently applied.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '15–30% annually',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Integrated HR and Compliance systems enable real-time vacancy alerts, access removal automation, and cross-training dashboards. Predictive analytics identify turnover trends early to maintain full control continuity.',
      },
      // High inherent risk, >30% annually
      {
        inherentRiskLevel: 'High',
        performanceRange: '>30% annually',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No formal retention or succession planning. Training gaps persist following staff exits; responsibilities are redistributed informally.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>30% annually',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Some retention strategies exist but lack monitoring or continuity procedures. Coverage of critical AML roles is reactive.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>30% annually',
        controlStrengthScore: 3,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Standardized onboarding/offboarding checklists and periodic HR–Compliance coordination meetings exist. Knowledge transfer occurs but not always timely.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>30% annually',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Structured succession planning and documented role coverage plans ensure uninterrupted compliance operations. Exit and access controls are consistently applied.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>30% annually',
        controlStrengthScore: 5,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Integrated HR and Compliance systems enable real-time vacancy alerts, access removal automation, and cross-training dashboards. Predictive analytics identify turnover trends early to maintain full control continuity.',
      },
    ],
  },
  {
    id: 'global-time-to-fill',
    category: 'Global Business Metrics',
    name: 'Time to Fill Compliance-Critical Roles (Days)',
    whyItMatters:
      'Vacancies in compliance or risk-sensitive roles increase the likelihood of missed alerts or reporting deadlines. Regulators expect timely replacement of BSA-critical staff.',
    impactOfChanges:
      'Longer backfill times directly increase residual risk by weakening second-line oversight. Delays exceeding 60 days in compliance-critical roles can result in monitoring gaps and late SAR filings.',
    matrix: [
      // Low inherent risk, <30 days
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<30 days',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 1,
        impact: 2,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No structured backfill or interim coverage plan. Work queues and investigations remain unmonitored when staff depart.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<30 days',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 1,
        impact: 2,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Ad hoc temporary assignments exist but lack documentation or tracking. Coverage depends on individual discretion.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<30 days',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Formal interim coverage plans exist with designated backups. Limited automation or monitoring of reassigned workloads.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<30 days',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Centralized resource tracking ensures coverage of all critical AML functions. Task reassignment is automated, with compliance oversight.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<30 days',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Predictive staffing analytics and automated workload redistribution maintain continuous coverage. Independent validation ensures all key monitoring and filing obligations remain on schedule.',
      },
      // Moderate inherent risk, 30–60 days
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '30–60 days',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No structured backfill or interim coverage plan. Work queues and investigations remain unmonitored when staff depart.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '30–60 days',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Ad hoc temporary assignments exist but lack documentation or tracking. Coverage depends on individual discretion.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '30–60 days',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Formal interim coverage plans exist with designated backups. Limited automation or monitoring of reassigned workloads.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '30–60 days',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Centralized resource tracking ensures coverage of all critical AML functions. Task reassignment is automated, with compliance oversight.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '30–60 days',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Predictive staffing analytics and automated workload redistribution maintain continuous coverage. Independent validation ensures all key monitoring and filing obligations remain on schedule.',
      },
      // High inherent risk, >60 days
      {
        inherentRiskLevel: 'High',
        performanceRange: '>60 days',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No structured backfill or interim coverage plan. Work queues and investigations remain unmonitored when staff depart.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>60 days',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Ad hoc temporary assignments exist but lack documentation or tracking. Coverage depends on individual discretion.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>60 days',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Formal interim coverage plans exist with designated backups. Limited automation or monitoring of reassigned workloads.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>60 days',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Centralized resource tracking ensures coverage of all critical AML functions. Task reassignment is automated, with compliance oversight.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>60 days',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Predictive staffing analytics and automated workload redistribution maintain continuous coverage. Independent validation ensures all key monitoring and filing obligations remain on schedule.',
      },
    ],
  },
  {
    id: 'global-last-bsa-test',
    category: 'Global Business Metrics',
    name: 'Date of Last Independent BSA/AML Test',
    whyItMatters:
      'Independent testing verifies program adequacy and identifies control gaps. If testing is outdated, management cannot demonstrate active oversight or timely remediation.',
    impactOfChanges:
      'The longer the gap since the last test, the higher the examiner concern for unmonitored control weaknesses. A lapse over 18 months is considered a material risk under FFIEC expectations.',
    matrix: [
      // Low inherent risk, <12 months ago
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<12 months ago',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 1,
        impact: 2,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Independent testing absent or significantly overdue. Findings are not tracked or validated.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<12 months ago',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 1,
        impact: 2,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Testing occurs irregularly; follow-up validation and documentation are inconsistent.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<12 months ago',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Annual or biennial testing occurs with basic remediation tracking but limited root cause analysis.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<12 months ago',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Testing is comprehensive, independently reviewed, and remediation is validated and tracked via an established issue management system.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '<12 months ago',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Testing is automated, risk-based, and integrated with real-time compliance monitoring. Full remediation lifecycle tracking ensures continuous audit readiness.',
      },
      // Moderate inherent risk, 12–18 months
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '12–18 months',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Independent testing absent or significantly overdue. Findings are not tracked or validated.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '12–18 months',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Testing occurs irregularly; follow-up validation and documentation are inconsistent.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '12–18 months',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Annual or biennial testing occurs with basic remediation tracking but limited root cause analysis.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '12–18 months',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Testing is comprehensive, independently reviewed, and remediation is validated and tracked via an established issue management system.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '12–18 months',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Testing is automated, risk-based, and integrated with real-time compliance monitoring. Full remediation lifecycle tracking ensures continuous audit readiness.',
      },
      // High inherent risk, >18 months ago
      {
        inherentRiskLevel: 'High',
        performanceRange: '>18 months ago',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Independent testing absent or significantly overdue. Findings are not tracked or validated.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>18 months ago',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Testing occurs irregularly; follow-up validation and documentation are inconsistent.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>18 months ago',
        controlStrengthScore: 3,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Annual or biennial testing occurs with basic remediation tracking but limited root cause analysis.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>18 months ago',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Testing is comprehensive, independently reviewed, and remediation is validated and tracked via an established issue management system.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '>18 months ago',
        controlStrengthScore: 5,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Testing is automated, risk-based, and integrated with real-time compliance monitoring. Full remediation lifecycle tracking ensures continuous audit readiness.',
      },
    ],
  },
  {
    id: 'global-findings-remediated',
    category: 'Global Business Metrics',
    name: 'Findings Remediated (%)',
    whyItMatters:
      'This measures how effectively the company addresses deficiencies identified in internal or independent audits. Unresolved findings indicate weak governance or compliance culture.',
    impactOfChanges:
      'Lower remediation rates signal ongoing compliance deficiencies and increase the likelihood of repeat findings during regulatory exams.',
    matrix: [
      // Low inherent risk, >90% fixed
      {
        inherentRiskLevel: 'Low',
        performanceRange: '>90% fixed',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 1,
        impact: 2,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No formal remediation tracking. Issues remain unresolved or are closed without validation.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '>90% fixed',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 1,
        impact: 2,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Tracking exists but lacks root cause analysis or accountability. Closure documentation incomplete.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '>90% fixed',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Centralized issue tracking implemented. Findings tracked through management reporting with limited validation.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '>90% fixed',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Comprehensive remediation program with escalation, validation testing, and board-level reporting.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '>90% fixed',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully automated issue management integrated with risk analytics. Root cause trends are monitored and used for continuous process improvement.',
      },
      // Moderate inherent risk, 60–90% fixed
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '60–90% fixed',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No formal remediation tracking. Issues remain unresolved or are closed without validation.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '60–90% fixed',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Tracking exists but lacks root cause analysis or accountability. Closure documentation incomplete.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '60–90% fixed',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Centralized issue tracking implemented. Findings tracked through management reporting with limited validation.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '60–90% fixed',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Comprehensive remediation program with escalation, validation testing, and board-level reporting.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '60–90% fixed',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully automated issue management integrated with risk analytics. Root cause trends are monitored and used for continuous process improvement.',
      },
      // High inherent risk, <60% fixed
      {
        inherentRiskLevel: 'High',
        performanceRange: '<60% fixed',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: No formal remediation tracking. Issues remain unresolved or are closed without validation.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '<60% fixed',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Tracking exists but lacks root cause analysis or accountability. Closure documentation incomplete.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '<60% fixed',
        controlStrengthScore: 3,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Centralized issue tracking implemented. Findings tracked through management reporting with limited validation.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '<60% fixed',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Comprehensive remediation program with escalation, validation testing, and board-level reporting.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: '<60% fixed',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Fully automated issue management integrated with risk analytics. Root cause trends are monitored and used for continuous process improvement.',
      },
    ],
  },
  {
    id: 'global-assessment-period',
    category: 'Global Business Metrics',
    name: 'BSA/AML Assessment Period (Start–End)',
    whyItMatters:
      'A clearly defined assessment period allows consistent measurement of inherent risk and control effectiveness over time. Examiners expect annual updates to risk assessments tied to independent testing or program reviews.',
    impactOfChanges:
      'Undefined or inconsistent assessment periods reduce management\'s ability to demonstrate risk trends or timely mitigation. If the risk assessment covers more than 18 months or lacks alignment with audit periods, regulators may deem it inadequate.',
    matrix: [
      // Low inherent risk, 12-month period aligned with audit cycle
      {
        inherentRiskLevel: 'Low',
        performanceRange: '12-month period aligned with audit cycle',
        controlStrengthScore: 1,
        residualRiskLevel: 'Moderate',
        likelihood: 1,
        impact: 2,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Risk assessment missing, outdated, or performed inconsistently without board approval.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '12-month period aligned with audit cycle',
        controlStrengthScore: 2,
        residualRiskLevel: 'Moderate',
        likelihood: 1,
        impact: 2,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Assessments occur but lack formal documentation or linkage to testing and audit cycles.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '12-month period aligned with audit cycle',
        controlStrengthScore: 3,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Annual reviews occur with some linkage to independent testing but limited automation or real-time visibility.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '12-month period aligned with audit cycle',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Documented, board-approved cycle aligned with testing and audit schedules; interim validations performed.',
      },
      {
        inherentRiskLevel: 'Low',
        performanceRange: '12-month period aligned with audit cycle',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 1,
        impact: 1,
        residualRiskScore: 1,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Continuous risk assessment model integrating live data feeds, predictive risk metrics, and full governance tracking.',
      },
      // Moderate inherent risk, 13–18 months or overlaps with prior review
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '13–18 months or overlaps with prior review',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Risk assessment missing, outdated, or performed inconsistently without board approval.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '13–18 months or overlaps with prior review',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 2,
        impact: 3,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Assessments occur but lack formal documentation or linkage to testing and audit cycles.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '13–18 months or overlaps with prior review',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 2,
        impact: 2,
        residualRiskScore: 4,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Annual reviews occur with some linkage to independent testing but limited automation or real-time visibility.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '13–18 months or overlaps with prior review',
        controlStrengthScore: 4,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Documented, board-approved cycle aligned with testing and audit schedules; interim validations performed.',
      },
      {
        inherentRiskLevel: 'Moderate',
        performanceRange: '13–18 months or overlaps with prior review',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 2,
        impact: 1,
        residualRiskScore: 2,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Continuous risk assessment model integrating live data feeds, predictive risk metrics, and full governance tracking.',
      },
      // High inherent risk, Undefined or >18 months
      {
        inherentRiskLevel: 'High',
        performanceRange: 'Undefined or >18 months',
        controlStrengthScore: 1,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 1 – Weak: Risk assessment missing, outdated, or performed inconsistently without board approval.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: 'Undefined or >18 months',
        controlStrengthScore: 2,
        residualRiskLevel: 'High',
        likelihood: 3,
        impact: 3,
        residualRiskScore: 9,
        controlStrengthDescription:
          'Control Strength 2 – Developing: Assessments occur but lack formal documentation or linkage to testing and audit cycles.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: 'Undefined or >18 months',
        controlStrengthScore: 3,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 3 – Moderate: Annual reviews occur with some linkage to independent testing but limited automation or real-time visibility.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: 'Undefined or >18 months',
        controlStrengthScore: 4,
        residualRiskLevel: 'Moderate',
        likelihood: 3,
        impact: 2,
        residualRiskScore: 6,
        controlStrengthDescription:
          'Control Strength 4 – Effective: Documented, board-approved cycle aligned with testing and audit schedules; interim validations performed.',
      },
      {
        inherentRiskLevel: 'High',
        performanceRange: 'Undefined or >18 months',
        controlStrengthScore: 5,
        residualRiskLevel: 'Low',
        likelihood: 3,
        impact: 1,
        residualRiskScore: 3,
        controlStrengthDescription:
          'Control Strength 5 – Strong: Continuous risk assessment model integrating live data feeds, predictive risk metrics, and full governance tracking.',
      },
    ],
  },
]

// Helper option lists – for factors that don't yet have a detailed matrix
const genericInherentRiskDefinitions = ['Low', 'Moderate', 'Elevated', 'High', 'Critical']
const genericControlStrengthLevels = ['Strong', 'Acceptable', 'Weak']

interface BSARiskAssessmentViewProps {
  clientId?: string
}

interface AuditHistoryEntry {
  id: string
  clientId: string
  auditId: string
  finalizedAt: string
  finalizedBy: string
  finalizedByUserId: string
  auditType: string
  fileName: string
}

export default function BSARiskAssessmentView({ clientId }: BSARiskAssessmentViewProps) {
  const { getClient } = useClients()
  const { user, isLoading: authLoading } = useAuth()
  const isClientViewer = !authLoading && user?.role === 'client_viewer'
  const client = clientId ? getClient(clientId) : null
  
  const [activeTab, setActiveTab] = useState<TabId>('inputs')
  const [inputs, setInputs] = useState<Record<string, RiskFactorInput>>({})
  const [openDetailsId, setOpenDetailsId] = useState<Set<string>>(new Set())
  const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(new Set())
  const [comments, setComments] = useState<Record<string, string>>({})
  const [attachments, setAttachments] = useState<Record<string, File[]>>({})
  
  // Finalization state
  const [isFinalized, setIsFinalized] = useState(false)
  const [finalizedAt, setFinalizedAt] = useState<string | null>(null)
  const [auditId, setAuditId] = useState<string>(() => {
    // Generate or retrieve audit ID from localStorage
    if (typeof window !== 'undefined' && clientId) {
      const stored = localStorage.getItem(`bsa_audit_${clientId}`)
      if (stored) {
        try {
          const data = JSON.parse(stored)
          return data.auditId || `audit_${clientId}_${Date.now()}`
        } catch {
          return `audit_${clientId}_${Date.now()}`
        }
      }
    }
    return `audit_${clientId || 'default'}_${Date.now()}`
  })
  
  // Assessment header information
  const [assessmentInfo, setAssessmentInfo] = useState({
    companyName: client?.name || 'Prestige Worldwide Mortgage',
    nmlsId: client?.nmlsId || '987654',
    assessmentPeriodStart: '01/01/2025',
    assessmentPeriodEnd: '12/31/2025',
    reviewerName: 'Jane Doe',
    reviewerRole: 'Compliance Officer',
    assessmentType: 'Full Annual Review',
  })
  
  // Load saved draft and finalized status
  useEffect(() => {
    if (typeof window !== 'undefined' && clientId) {
      const stored = localStorage.getItem(`bsa_audit_${clientId}`)
      if (stored) {
        try {
          const data = JSON.parse(stored)
          if (data.inputs) setInputs(data.inputs)
          if (data.comments) setComments(data.comments)
          if (data.assessmentInfo) setAssessmentInfo(data.assessmentInfo)
          if (data.isFinalized) {
            setIsFinalized(true)
            setFinalizedAt(data.finalizedAt)
          }
        } catch (e) {
          console.error('Error loading saved audit:', e)
        }
      }
    }
  }, [clientId])
  
  // Auto-save draft periodically
  useEffect(() => {
    if (isFinalized) return // Don't save drafts if finalized
    
    const saveDraft = () => {
      if (typeof window !== 'undefined' && clientId) {
        const draftData = {
          auditId,
          inputs,
          comments,
          assessmentInfo,
          isFinalized: false,
          savedAt: new Date().toISOString(),
        }
        localStorage.setItem(`bsa_audit_${clientId}`, JSON.stringify(draftData))
      }
    }
    
    const timeoutId = setTimeout(saveDraft, 2000) // Auto-save after 2 seconds of inactivity
    return () => clearTimeout(timeoutId)
  }, [inputs, comments, assessmentInfo, clientId, auditId, isFinalized])

  // Update assessment info when client changes
  useEffect(() => {
    if (client) {
      setAssessmentInfo(prev => ({
        ...prev,
        companyName: client.name || prev.companyName,
        nmlsId: client.nmlsId || prev.nmlsId,
      }))
    }
  }, [client])

  // Check if all required inputs are completed
  const isAllRequiredInputsComplete = (): boolean => {
    return sampleRiskFactors.every((factor) => {
      const input = applyMatrixIfAvailable(factor, getInput(factor.id))
      return input.inherentRiskDefinition && input.controlStrength
    })
  }

  // Save draft manually
  const saveDraft = () => {
    if (isFinalized) return
    
    if (typeof window !== 'undefined' && clientId) {
      const draftData = {
        auditId,
        inputs,
        comments,
        assessmentInfo,
        isFinalized: false,
        savedAt: new Date().toISOString(),
      }
      localStorage.setItem(`bsa_audit_${clientId}`, JSON.stringify(draftData))
      alert('Draft saved successfully!')
    }
  }

  // Save audit history entry
  const saveAuditHistory = (entry: AuditHistoryEntry) => {
    if (typeof window !== 'undefined') {
      const history = JSON.parse(localStorage.getItem('audit_history') || '[]')
      history.push(entry)
      localStorage.setItem('audit_history', JSON.stringify(history))
    }
  }

  // Get audit history for a client
  const getAuditHistory = (clientId: string): AuditHistoryEntry[] => {
    if (typeof window !== 'undefined') {
      const history = JSON.parse(localStorage.getItem('audit_history') || '[]')
      return history.filter((entry: AuditHistoryEntry) => entry.clientId === clientId)
    }
    return []
  }

  const isReadOnly = isFinalized || isClientViewer

  const handleInputChange = (
    factorId: string,
    field: keyof RiskFactorInput,
    value: number | string | undefined,
  ) => {
    if (isReadOnly) {
      if (isFinalized) {
        alert('This audit has been finalized and cannot be modified.')
      }
      return
    }
    
    setInputs((prev) => ({
      ...prev,
      [factorId]: {
        ...prev[factorId],
        [field]: value,
      },
    }))
  }

  const getInput = (factorId: string): RiskFactorInput => inputs[factorId] || {}

  const toggleAllDetails = () => {
    if (openDetailsId.size === sampleRiskFactors.length) {
      // All are open, collapse all
      setOpenDetailsId(new Set())
    } else {
      // Not all are open, expand all
      setOpenDetailsId(new Set(sampleRiskFactors.map(f => f.id)))
    }
  }

  const toggleAllCategories = () => {
    const allCategories = Array.from(new Set(sampleRiskFactors.map((f) => f.category)))
    if (collapsedCategories.size === allCategories.length) {
      // All are collapsed, expand all
      setCollapsedCategories(new Set())
    } else {
      // Not all are collapsed, collapse all
      setCollapsedCategories(new Set(allCategories))
    }
  }

  const getInherentOptionsForFactor = (factor: RiskFactor): string[] => {
    if (factor.matrix) {
      const labels = new Set<string>()
      factor.matrix.forEach((row) => {
        labels.add(`${row.inherentRiskLevel} – ${row.performanceRange}`)
      })
      return Array.from(labels)
    }
    return genericInherentRiskDefinitions
  }

  const getControlOptionsForFactor = (factor: RiskFactor): { value: string; label: string }[] => {
    if (factor.matrix) {
      const byScore = new Map<number, string>()
      factor.matrix.forEach((row) => {
        if (!byScore.has(row.controlStrengthScore)) {
          byScore.set(row.controlStrengthScore, row.controlStrengthDescription)
        }
      })
      return Array.from(byScore.entries())
        .sort((a, b) => a[0] - b[0])
        .map(([score, desc]) => ({
          value: String(score),
          // Convert "Control Strength 1 – Weak: long text" -> "1 – Weak"
          label: (() => {
            const match = desc.match(/^Control Strength\s+(\d+)\s*–\s*([^:]+)(?::.*)?$/i)
            if (match) {
              const [, num, shortLabel] = match
              return `${num} – ${(shortLabel ?? '').trim()}`
            }
            return `${score} – ${desc}`
          })(),
        }))
    }
    return genericControlStrengthLevels.map((label) => ({ value: label, label }))
  }

  const applyMatrixIfAvailable = (factor: RiskFactor, draft: RiskFactorInput): RiskFactorInput => {
    if (!factor.matrix) return draft
    if (!draft.inherentRiskDefinition || !draft.controlStrength) {
      // Clear derived values if we don't have both selectors
      return {
        ...draft,
        likelihoodScore: undefined,
        impactScore: undefined,
        residualRisk: undefined,
        residualScore: undefined,
      }
    }

    const [levelPart, rangePart] = draft.inherentRiskDefinition.split(' – ')
    const controlScore = Number(draft.controlStrength)

    const match = factor.matrix.find(
      (row) =>
        row.inherentRiskLevel === levelPart &&
        row.performanceRange === rangePart &&
        row.controlStrengthScore === controlScore,
    )

    if (!match) {
      return {
        ...draft,
        likelihoodScore: undefined,
        impactScore: undefined,
        residualRisk: undefined,
        residualScore: undefined,
      }
    }

    return {
      ...draft,
      likelihoodScore: match.likelihood,
      impactScore: match.impact,
      residualRisk: match.residualRiskLevel,
      residualScore: match.residualRiskScore,
    }
  }

  // Helper functions to convert between MM/DD/YYYY and YYYY-MM-DD (HTML5 date format)
  const formatDateForInput = (dateStr: string): string => {
    if (!dateStr) return ''
    // Convert MM/DD/YYYY to YYYY-MM-DD
    const parts = dateStr.split('/')
    if (parts.length === 3) {
      const [month = '', day = '', year = ''] = parts
      return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
    }
    return dateStr
  }

  const formatDateFromInput = (dateStr: string): string => {
    if (!dateStr) return ''
    // Convert YYYY-MM-DD to MM/DD/YYYY
    const parts = dateStr.split('-')
    if (parts.length === 3) {
      const [year, month, day] = parts
      return `${month}/${day}/${year}`
    }
    return dateStr
  }

  // For now, count factors with at least one field filled in
  const completedCount = sampleRiskFactors.filter((f) => {
    const i = inputs[f.id]
    return i && (i.inherentRiskDefinition || i.controlStrength)
  }).length

  const renderInputs = () => (
    <div className="space-y-6">
      {/* Assessment Information Header */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md border border-gray-200 dark:border-gray-700">
        {/* Header with Logo */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Assessment Information</h2>
          <div className="w-16 h-16 border border-gray-300 dark:border-gray-600 rounded flex items-center justify-center bg-white dark:bg-gray-800 overflow-hidden flex-shrink-0">
            {clientId ? (
              <ClientLogo
                clientId={clientId}
                fallbackLogo={client?.logo || null}
                alt={`${client?.name || 'Client'} Logo`}
                className="w-full h-full object-contain p-1.5"
              />
            ) : (
              <div className="w-full h-full bg-gray-200 dark:bg-gray-700" />
            )}
          </div>
        </div>
        
        {/* Form Fields */}
        <div className="p-5">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-4">
            {/* Company Name */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide mb-1.5">
                Company Name
              </label>
              <div className="relative">
                <Building2 className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={assessmentInfo.companyName}
                  onChange={(e) => {
                    if (!isReadOnly) {
                      setAssessmentInfo({ ...assessmentInfo, companyName: e.target.value })
                    }
                  }}
                  disabled={isReadOnly}
                  className={`w-full pl-10 pr-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
                    isReadOnly ? 'bg-gray-100 dark:bg-gray-800 cursor-not-allowed' : ''
                  }`}
                />
              </div>
            </div>

            {/* NMLS ID */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide mb-1.5">
                NMLS ID
              </label>
              <div className="relative">
                <Hash className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={assessmentInfo.nmlsId}
                  onChange={(e) => {
                    if (!isReadOnly) {
                      setAssessmentInfo({ ...assessmentInfo, nmlsId: e.target.value })
                    }
                  }}
                  disabled={isReadOnly}
                  className={`w-full pl-10 pr-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
                    isReadOnly ? 'bg-gray-100 dark:bg-gray-800 cursor-not-allowed' : ''
                  }`}
                />
              </div>
            </div>

            {/* Assessment Period */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide mb-1.5">
                Assessment Period
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={formatDateForInput(assessmentInfo.assessmentPeriodStart)}
                  onChange={(e) => {
                    if (!isReadOnly) {
                      const formattedDate = formatDateFromInput(e.target.value)
                      setAssessmentInfo({ ...assessmentInfo, assessmentPeriodStart: formattedDate })
                    }
                  }}
                  disabled={isReadOnly}
                  className={`flex-1 min-w-0 px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
                    isReadOnly ? 'bg-gray-100 dark:bg-gray-800 cursor-not-allowed' : ''
                  }`}
                  required
                />
                <span className="text-gray-400 dark:text-gray-500 text-sm flex-shrink-0">-</span>
                <input
                  type="date"
                  value={formatDateForInput(assessmentInfo.assessmentPeriodEnd)}
                  onChange={(e) => {
                    if (!isReadOnly) {
                      const formattedDate = formatDateFromInput(e.target.value)
                      setAssessmentInfo({ ...assessmentInfo, assessmentPeriodEnd: formattedDate })
                    }
                  }}
                  disabled={isReadOnly}
                  className={`flex-1 min-w-0 px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
                    isReadOnly ? 'bg-gray-100 dark:bg-gray-800 cursor-not-allowed' : ''
                  }`}
                  required
                />
              </div>
            </div>

            {/* Reviewer Name */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide mb-1.5">
                Reviewer Name
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={assessmentInfo.reviewerName}
                  onChange={(e) => {
                    if (!isReadOnly) {
                      setAssessmentInfo({ ...assessmentInfo, reviewerName: e.target.value })
                    }
                  }}
                  disabled={isReadOnly}
                  className={`w-full pl-10 pr-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white ${
                    isReadOnly ? 'bg-gray-100 dark:bg-gray-800 cursor-not-allowed' : ''
                  }`}
                />
              </div>
            </div>

            {/* Reviewer Role */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide mb-1.5">
                Reviewer Role
              </label>
              <div className="relative">
                <UserCheck className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 z-10 pointer-events-none" />
                <select
                  value={assessmentInfo.reviewerRole}
                  onChange={(e) => {
                    if (!isReadOnly) {
                      setAssessmentInfo({ ...assessmentInfo, reviewerRole: e.target.value })
                    }
                  }}
                  disabled={isReadOnly}
                  className={`w-full pl-10 pr-8 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white appearance-none ${
                    isReadOnly ? 'bg-gray-100 dark:bg-gray-800 cursor-not-allowed' : ''
                  }`}
                >
                  <option value="Compliance Officer">Compliance Officer</option>
                  <option value="Senior Compliance Officer">Senior Compliance Officer</option>
                  <option value="Compliance Manager">Compliance Manager</option>
                  <option value="Risk Officer">Risk Officer</option>
                  <option value="Auditor">Auditor</option>
                </select>
                <ChevronDown className="absolute right-2.5 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>
            </div>

            {/* Assessment Type */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide mb-1.5">
                Assessment Type
              </label>
              <div className="relative">
                <FileTextIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 z-10 pointer-events-none" />
                <select
                  value={assessmentInfo.assessmentType}
                  onChange={(e) => {
                    if (!isReadOnly) {
                      setAssessmentInfo({ ...assessmentInfo, assessmentType: e.target.value })
                    }
                  }}
                  disabled={isReadOnly}
                  className={`w-full pl-10 pr-8 py-2 text-sm border-2 border-blue-500 dark:border-blue-400 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white appearance-none ${
                    isReadOnly ? 'bg-gray-100 dark:bg-gray-800 cursor-not-allowed' : ''
                  }`}
                >
                  <option value="Full Annual Review">Full Annual Review</option>
                  <option value="Interim Review">Interim Review</option>
                  <option value="Targeted Review">Targeted Review</option>
                  <option value="Follow-up Review">Follow-up Review</option>
                </select>
                <ChevronDown className="absolute right-2.5 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Header / progress */}
      <div className="flex flex-col md:flex-row md:items-baseline md:justify-between gap-2">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            Risk Assessment Input
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Enter the values for each Risk Factor exactly as provided in your BSA methodology.
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          {isFinalized && finalizedAt && (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-md">
              <Lock className="w-4 h-4 text-green-600 dark:text-green-400" />
              <span className="text-sm font-medium text-green-700 dark:text-green-300">
                Finalized: {new Date(finalizedAt).toLocaleString()}
              </span>
            </div>
          )}
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Completed Factors:{' '}
          <span className="font-semibold text-gray-900 dark:text-white">{completedCount}</span>
          <span className="text-gray-400"> / {sampleRiskFactors.length}</span>
        </p>
          <div className="flex items-center gap-1.5">
            {!isReadOnly && (
              <>
                <button
                  type="button"
                  onClick={saveDraft}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span className="whitespace-nowrap">Save Draft</span>
                </button>
                <button
                  type="button"
                  onClick={finalizeAndSaveReport}
                  disabled={!isAllRequiredInputsComplete()}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                    isAllRequiredInputsComplete()
                      ? 'bg-green-600 hover:bg-green-700 text-white'
                      : 'bg-gray-300 dark:bg-gray-600 text-gray-500 dark:text-gray-400 cursor-not-allowed'
                  }`}
                >
                  <CheckCircle className="w-3.5 h-3.5" />
                  <span className="whitespace-nowrap">Finalize & Save Report</span>
                </button>
              </>
            )}
            {!isClientViewer && (
              <button
                type="button"
                onClick={toggleAllCategories}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
                title="Collapse/Expand all categories"
              >
              {collapsedCategories.size === Array.from(new Set(sampleRiskFactors.map((f) => f.category))).length ? (
                <>
                  <ChevronRight className="w-3.5 h-3.5" />
                  <span className="whitespace-nowrap">Expand Categories</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" />
                  <span className="whitespace-nowrap">Collapse Categories</span>
                </>
              )}
              </button>
            )}
            {!isClientViewer && (
              <button
                type="button"
                onClick={toggleAllDetails}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
                title="Collapse/Expand all risk factor details"
              >
            {openDetailsId.size === sampleRiskFactors.length ? (
              <>
                  <ChevronDown className="w-3.5 h-3.5" />
                  <span className="whitespace-nowrap">Collapse All</span>
              </>
            ) : (
              <>
                  <ChevronRight className="w-3.5 h-3.5" />
                  <span className="whitespace-nowrap">Expand All</span>
              </>
            )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md overflow-hidden border border-gray-200 dark:border-gray-700">
        <div className="overflow-x-auto">
          <table className="min-w-full text-xs md:text-sm">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-200">
                  Risk Factor
                </th>
                <th className="px-0 py-3 pr-1 text-left font-semibold text-gray-600 dark:text-gray-200">
                  Inherent Risk Definition
                </th>
                <th className="px-0 py-3 pl-1 text-left font-semibold text-gray-600 dark:text-gray-200">
                  Control Strength
                </th>
                <th className="px-4 py-3 text-center font-semibold text-gray-600 dark:text-gray-200">
                  Likelihood
                </th>
                <th className="px-4 py-3 text-center font-semibold text-gray-600 dark:text-gray-200">
                  Impact
                </th>
                <th className="px-4 py-3 text-center font-semibold text-gray-600 dark:text-gray-200">
                  Residual Risk Score
                </th>
                <th className="px-4 py-3 text-center font-semibold text-gray-600 dark:text-gray-200">
                  Residual Rating
                </th>
              </tr>
            </thead>
            <tbody>
              {Array.from(new Set(sampleRiskFactors.map((f) => f.category))).map((category) => (
                <>
                  {/* Category section header row */}
                  <tr
                    key={category}
                    className="bg-gray-50 dark:bg-gray-900/40 border-t border-gray-200 dark:border-gray-700 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-900/60 transition-colors"
                    onClick={() => {
                      if (!isReadOnly) {
                        setCollapsedCategories((prev) => {
                          const newSet = new Set(prev)
                          if (newSet.has(category)) {
                            newSet.delete(category)
                          } else {
                            newSet.add(category)
                          }
                          return newSet
                        })
                      }
                    }}
                  >
                    <td colSpan={7} className="px-4 py-2">
                      <div className="flex items-center gap-2">
                        {collapsedCategories.has(category) ? (
                          <ChevronRight className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                        )}
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-gray-600 dark:text-gray-300">
                          {(() => {
                            const upperCategory = category.toUpperCase()
                            // If already contains "RISK FACTORS" or "RISK FACTOR", use as-is
                            if (upperCategory.includes('RISK FACTORS') || upperCategory.includes('RISK FACTOR')) {
                              return category
                            }
                            // If ends with " RISK" but doesn't have "FACTOR", add "FACTORS"
                            if (upperCategory.endsWith(' RISK') && !upperCategory.includes('FACTOR')) {
                              return `${category} FACTORS`
                            }
                            // Otherwise, add "RISK FACTORS"
                            return `${category} RISK FACTORS`
                          })()}
                      </span>
                        <span className="text-[10px] text-gray-500 dark:text-gray-400 ml-2">
                          ({sampleRiskFactors.filter((f) => f.category === category).length} factors)
                        </span>
                      </div>
                    </td>
                  </tr>

                  {!collapsedCategories.has(category) && sampleRiskFactors
                    .filter((factor) => factor.category === category)
                    .map((factor) => {
                      const rawInput = getInput(factor.id)
                      const effectiveInput = factor.matrix
                        ? applyMatrixIfAvailable(factor, rawInput)
                        : rawInput
                      const severity = effectiveInput.residualScore ?? null
                      const residual = effectiveInput.residualRisk ?? ''

                      return (
                        <>
                          <tr
                            key={factor.id}
                            className="border-t border-gray-200 dark:border-gray-700 align-top"
                          >
                            <td className="px-4 py-3 align-top">
                              <div className="flex items-start gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenDetailsId((prev) => {
                                      const newSet = new Set(prev)
                                      if (newSet.has(factor.id)) {
                                        newSet.delete(factor.id)
                                      } else {
                                        newSet.add(factor.id)
                                      }
                                      return newSet
                                    })
                                  }}
                                  className="mt-0.5 text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white"
                                  aria-label={
                                    openDetailsId.has(factor.id)
                                      ? 'Collapse details'
                                      : 'Expand details'
                                  }
                                >
                                  {openDetailsId.has(factor.id) ? (
                                    <ChevronDown className="w-4 h-4" />
                                  ) : (
                                    <ChevronRight className="w-4 h-4" />
                                  )}
                                </button>
                                <div>
                                  <div className="text-gray-900 dark:text-white text-sm font-medium leading-snug">
                                    {factor.name}
                                  </div>
                                </div>
                              </div>
                            </td>
                    <td className="px-0 py-3 pr-1">
                      <select
                        value={rawInput.inherentRiskDefinition ?? ''}
                        onChange={(e) => {
                          if (isReadOnly) return
                          const current = getInput(factor.id)
                          const draft: RiskFactorInput = {
                            ...current,
                            inherentRiskDefinition: e.target.value || undefined,
                          }
                          const withDerived = applyMatrixIfAvailable(factor, draft)
                          setInputs((prev) => ({
                            ...prev,
                            [factor.id]: withDerived,
                          }))
                        }}
                        disabled={isReadOnly}
                        className={`px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-full text-xs md:text-sm text-gray-900 dark:text-white whitespace-nowrap w-full ${
                          isReadOnly 
                            ? 'bg-gray-100 dark:bg-gray-800 cursor-not-allowed' 
                            : 'bg-white dark:bg-gray-700'
                        }`}
                      >
                        <option value="">Select…</option>
                        {getInherentOptionsForFactor(factor).map((label) => (
                          <option key={label} value={label}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-0 py-3 pl-1">
                      <select
                        value={rawInput.controlStrength ?? ''}
                        onChange={(e) => {
                          if (isReadOnly) return
                          const current = getInput(factor.id)
                          const draft: RiskFactorInput = {
                            ...current,
                            controlStrength: e.target.value || undefined,
                          }
                          const withDerived = applyMatrixIfAvailable(factor, draft)
                          setInputs((prev) => ({
                            ...prev,
                            [factor.id]: withDerived,
                          }))
                        }}
                        disabled={isReadOnly}
                        className={`px-2 py-1.5 border border-gray-300 dark:border-gray-600 rounded-full text-xs md:text-sm text-gray-900 dark:text-white whitespace-nowrap w-full ${
                          isReadOnly 
                            ? 'bg-gray-100 dark:bg-gray-800 cursor-not-allowed' 
                            : 'bg-white dark:bg-gray-700'
                        }`}
                      >
                        <option value="">Select…</option>
                        {getControlOptionsForFactor(factor).map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </td>
                            <td className="px-4 py-3 text-center">
                      <span className="text-sm text-gray-900 dark:text-white">
                        {effectiveInput.likelihoodScore ?? '—'}
                      </span>
                            </td>
                            <td className="px-4 py-3 text-center">
                      <span className="text-sm text-gray-900 dark:text-white">
                        {effectiveInput.impactScore ?? '—'}
                      </span>
                            </td>
                            <td className="px-4 py-3 text-center text-sm text-gray-900 dark:text-white">
                      {severity ?? '—'}
                            </td>
                            <td className="px-4 py-3 text-center">
                      {residual ? (
                        <div className="flex justify-center">
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                              residual === 'Low'
                                ? 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300'
                                : residual === 'Moderate'
                                ? 'bg-yellow-50 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300'
                                : residual === 'High'
                                ? 'bg-orange-50 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300'
                                : 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                            }`}
                          >
                            {residual}
                          </span>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-900 dark:text-white">—</span>
                      )}
                            </td>
                          </tr>
                          {openDetailsId.has(factor.id) && (
                            <tr className="border-t border-gray-100 dark:border-gray-700">
                        <td colSpan={7} className="px-4 pb-4">
                          <div className="mt-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/40 p-4 space-y-3">
                            {factor.whyItMatters && (
                              <div>
                                <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wide mb-1">
                                  Why It Matters
                                </h4>
                                <p className="text-sm text-gray-700 dark:text-gray-300">
                                  {factor.whyItMatters}
                                </p>
                              </div>
                            )}
                            {factor.impactOfChanges && (
                              <div>
                                <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wide mb-1">
                                  Impact of Changes
                                </h4>
                                <p className="text-sm text-gray-700 dark:text-gray-300">
                                  {factor.impactOfChanges}
                                </p>
                              </div>
                            )}
                            {(() => {
                              // For matrix-driven factors, prefer the selected row's controlStrengthDescription
                              let controlNotesText: string | undefined = factor.controlFactorNotes
                              if (factor.matrix) {
                                const current = getInput(factor.id)
                                const applied = applyMatrixIfAvailable(factor, current)
                                if (applied.inherentRiskDefinition && applied.controlStrength) {
                                  const [levelPart, rangePart] =
                                    applied.inherentRiskDefinition.split(' – ')
                                  const controlScore = Number(applied.controlStrength)
                                  const row = factor.matrix.find(
                                    (r) =>
                                      r.inherentRiskLevel === levelPart &&
                                      r.performanceRange === rangePart &&
                                      r.controlStrengthScore === controlScore,
                                  )
                                  if (row) {
                                    controlNotesText = row.controlStrengthDescription
                                  }
                                }
                              }
                              return controlNotesText ? (
                              <div>
                                <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wide mb-1">
                                  Control Factor Notes
                                </h4>
                                <p className="text-sm text-gray-700 dark:text-gray-300">
                                  {controlNotesText}
                                </p>
                              </div>
                              ) : null
                            })()}

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-dashed border-gray-200 dark:border-gray-700">
                              <div>
                                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wide mb-1">
                                  Examiner / Analyst Comments
                                </label>
                                <textarea
                                  rows={3}
                                  value={comments[factor.id] ?? ''}
                                  onChange={(e) => {
                                    if (!isFinalized) {
                                    setComments((prev) => ({
                                      ...prev,
                                      [factor.id]: e.target.value,
                                    }))
                                  }
                                  }}
                                  disabled={isFinalized}
                                  placeholder="Document rationale, mitigating factors, or follow-up items…"
                                  className={`w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg text-sm text-gray-900 dark:text-white ${
                                    isFinalized 
                                      ? 'bg-gray-100 dark:bg-gray-800 cursor-not-allowed' 
                                      : 'bg-white dark:bg-gray-800'
                                  }`}
                                />
                              </div>
                              <div>
                                <label className="block text-xs font-semibold text-gray-700 dark:text-gray-200 uppercase tracking-wide mb-1">
                                  Supporting Documentation
                                </label>
                                <div className="flex flex-col gap-2">
                                  <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-gray-300 dark:border-gray-600 text-xs text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-800 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700">
                                    <Paperclip className="w-4 h-4" />
                                    <span>Attach files (policies, reports, testing, etc.)</span>
                                    <input
                                      type="file"
                                      multiple
                                      className="hidden"
                                      onChange={(e) => {
                                        const files = Array.from(e.target.files || [])
                                        setAttachments((prev) => ({
                                          ...prev,
                                          [factor.id]: [...(prev[factor.id] || []), ...files],
                                        }))
                                      }}
                                    />
                                  </label>
                                  <p className="text-[11px] text-gray-500 dark:text-gray-400">
                                    Uploads are stored with this Risk Factor for exam support and internal review.
                                  </p>
                                </div>
                              </div>
                            </div>
                          </div>
                        </td>
                            </tr>
                          )}
                        </>
                      )
                    })}
                </>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )

  // Finalize and save report
  const finalizeAndSaveReport = async () => {
    if (!isAllRequiredInputsComplete()) {
      alert('Please complete all required Risk Inputs before finalizing the audit.')
      return
    }

    if (!clientId) {
      alert('Client ID is required to finalize the audit.')
      return
    }

    if (!user) {
      alert('You must be logged in to finalize an audit.')
      return
    }

    const finalizedTimestamp = new Date().toISOString()
    const finalizedDate = new Date().toISOString().split('T')[0] // YYYY-MM-DD
    
    // Generate standardized filename
    const fileName = `${assessmentInfo.companyName.replace(/[^a-zA-Z0-9]/g, '_')}_${assessmentInfo.assessmentType.replace(/[^a-zA-Z0-9]/g, '_')}_Finalized_${finalizedDate}.pdf`
    
    try {
      // Update finalized state first
      setIsFinalized(true)
      setFinalizedAt(finalizedTimestamp)
      
      // Auto-generate PDF on finalization by programmatically triggering the download
      // We'll use a ref or state to trigger the download, but for now we'll just enable it
      // The user can click download, or we can auto-trigger it
      
      // Save finalized audit data
      if (typeof window !== 'undefined') {
        const finalizedData = {
          auditId,
          inputs,
          comments,
          assessmentInfo,
          isFinalized: true,
          finalizedAt: finalizedTimestamp,
          finalizedBy: `${user.firstName} ${user.lastName}`,
          finalizedByUserId: user.id,
          fileName,
        }
        localStorage.setItem(`bsa_audit_${clientId}`, JSON.stringify(finalizedData))
        
        // Save audit history entry
        const historyEntry: AuditHistoryEntry = {
          id: `history_${Date.now()}`,
          clientId,
          auditId,
          finalizedAt: finalizedTimestamp,
          finalizedBy: `${user.firstName} ${user.lastName}`,
          finalizedByUserId: user.id,
          auditType: assessmentInfo.assessmentType,
          fileName,
        }
        saveAuditHistory(historyEntry)
        
        // Save PDF reference to client's audit folder (simulated - in production this would be a file system or cloud storage)
        const auditFiles = JSON.parse(localStorage.getItem(`audit_files_${clientId}`) || '[]')
        auditFiles.push({
          id: `file_${Date.now()}`,
          name: fileName,
          type: 'BSA Risk Assessment',
          finalizedAt: finalizedTimestamp,
          size: 'N/A', // Would be actual file size in production
          path: `audits/${fileName}`, // Simulated path
        })
        localStorage.setItem(`audit_files_${clientId}`, JSON.stringify(auditFiles))
      }
      
      alert(`Audit finalized successfully!\n\nFinalized: ${new Date(finalizedTimestamp).toLocaleString()}\nFile: ${fileName}\n\nThe audit is now locked and cannot be modified.`)
    } catch (error) {
      console.error('Error finalizing audit:', error)
      alert('Error finalizing audit. Please try again.')
    }
  }

  const renderHeatmap = () => {
    // Aggregate factors that have both likelihood and impact (from derived values)
    const factorsWithCoords = sampleRiskFactors
      .map((factor) => {
        const input = applyMatrixIfAvailable(factor, getInput(factor.id))
        // Only include factors that have both likelihood and impact scores
        if (input.likelihoodScore === undefined || input.impactScore === undefined) {
          return null
        }
        // Ensure values are valid (1-3 range)
        const likelihood = Math.max(1, Math.min(3, input.likelihoodScore))
        const impact = Math.max(1, Math.min(3, input.impactScore))
        return {
          ...factor,
          likelihood,
          impact,
          residualRisk: input.residualRisk,
          residualScore: input.residualScore,
        }
      })
      .filter(Boolean) as Array<RiskFactor & { likelihood: number; impact: number; residualRisk?: string; residualScore?: number }>

    const size = 3 // 3x3 grid for now
    
    // Group factors by their coordinates to handle overlapping points
    const factorGroups = new Map<string, typeof factorsWithCoords>()
    factorsWithCoords.forEach((factor) => {
      const key = `${factor.likelihood}-${factor.impact}`
      if (!factorGroups.has(key)) {
        factorGroups.set(key, [])
      }
      factorGroups.get(key)!.push(factor)
    })

    // Helper function to add header and footer
    const addHeaderFooter = (pdf: jsPDF, pageNumber: number, totalPages: number, title: string, logoDataUrl: string | null, pageWidth: number) => {
      // Header line
      pdf.setDrawColor(0, 0, 0)
      pdf.setLineWidth(0.003)
      pdf.line(0.75, 0.75, pageWidth - 0.75, 0.75)
      
      // Document title (centered)
      pdf.setFontSize(14)
      pdf.setFont('helvetica', 'bold')
      pdf.setTextColor(0, 0, 0)
      pdf.text(title, pageWidth / 2, 0.95, { align: 'center' })
      
      // Company logo (right side)
      if (logoDataUrl) {
        try {
          const logoWidth = 0.8
          const logoHeight = 0.8
          const logoX = pageWidth - 0.75 - logoWidth
          const logoY = 0.75
          pdf.addImage(logoDataUrl, 'PNG', logoX, logoY, logoWidth, logoHeight)
        } catch (e) {
          // Ignore logo errors
        }
      }
    }

    const generateReport = async () => {
      // Create comprehensive HTML report
      const reportDate = new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })

      const documentTitle = 'BSA Risk Assessment Report'

      // Helper function to get likelihood/impact label
      const getLikelihoodLabel = (score?: number): string => {
        if (score === undefined) return '—'
        if (score === 1) return '1 (Low)'
        if (score === 2) return '2 (Moderate)'
        if (score === 3) return '3 (High)'
        return String(score)
      }
      
      const getImpactLabel = (score?: number): string => {
        if (score === undefined) return '—'
        if (score === 1) return '1 (Low)'
        if (score === 2) return '2 (Moderate)'
        if (score === 3) return '3 (High)'
        return String(score)
      }

      // Get all risk factors with their data
      const riskFactorData = sampleRiskFactors.map((factor) => {
        const input = applyMatrixIfAvailable(factor, getInput(factor.id))
        const factorAttachments = attachments[factor.id] || []
        
        return {
          ...factor,
          inherentRiskDefinition: input.inherentRiskDefinition || 'Not Selected',
          controlStrength: input.controlStrength || 'Not Selected',
          likelihoodScore: getLikelihoodLabel(input.likelihoodScore),
          impactScore: getImpactLabel(input.impactScore),
          residualRisk: input.residualRisk || '—',
          residualScore: input.residualScore ?? '—',
          comments: comments[factor.id] || 'None',
          attachments: factorAttachments.map(f => f.name).join(', ') || 'None',
        }
      })

      // Group by category
      const factorsByCategory = riskFactorData.reduce((acc, factor) => {
        if (!acc[factor.category]) {
          acc[factor.category] = []
        }
        acc[factor.category]!.push(factor)
        return acc
      }, {} as Record<string, typeof riskFactorData>)

      // Calculate summary statistics
      const totalFactors = riskFactorData.length
      const completedFactors = riskFactorData.filter(f => 
        f.inherentRiskDefinition !== 'Not Selected' && f.controlStrength !== 'Not Selected'
      ).length
      const factorsWithScores = riskFactorData.filter(f => 
        typeof f.residualScore === 'number'
      )
      const riskDistribution = {
        low: factorsWithScores.filter(f => (f.residualScore as number) >= 7).length,
        moderate: factorsWithScores.filter(f => (f.residualScore as number) >= 5 && (f.residualScore as number) < 7).length,
        high: factorsWithScores.filter(f => (f.residualScore as number) < 5).length,
      }

      // Create a temporary container for the report
      const reportContainer = document.createElement('div')
      reportContainer.style.position = 'absolute'
      reportContainer.style.left = '-9999px'
      reportContainer.style.width = '8.5in'
      reportContainer.style.padding = '0.75in'
      reportContainer.style.fontFamily = 'Times New Roman, serif'
      reportContainer.style.fontSize = '11pt'
      reportContainer.style.lineHeight = '1.6'
      reportContainer.style.color = '#000'
      reportContainer.style.backgroundColor = '#fff'
      
      // Generate HTML content for the report body (without header/footer - we'll add those in PDF)
      const htmlContent = `
        <div style="margin-bottom: 30px;">
          <div style="text-align: right; font-size: 10pt; margin-bottom: 30px; color: #333;">
    <div><strong>Report Generated:</strong> ${reportDate}</div>
    <div><strong>Report Type:</strong> ${assessmentInfo.assessmentType}</div>
  </div>

          <div style="margin-bottom: 30px;">
            <div style="font-size: 16pt; font-weight: bold; text-transform: uppercase; border-bottom: 2px solid #000; padding-bottom: 5px; margin-bottom: 15px; margin-top: 25px;">Assessment Information</div>
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 30px;">
              <div style="margin-bottom: 10px;">
                <div style="font-weight: bold; font-size: 10pt; margin-bottom: 3px;">Company Name</div>
                <div style="font-size: 11pt; padding: 5px; border-bottom: 1px solid #ccc;">${assessmentInfo.companyName}</div>
      </div>
              <div style="margin-bottom: 10px;">
                <div style="font-weight: bold; font-size: 10pt; margin-bottom: 3px;">NMLS ID</div>
                <div style="font-size: 11pt; padding: 5px; border-bottom: 1px solid #ccc;">${assessmentInfo.nmlsId}</div>
      </div>
              <div style="margin-bottom: 10px;">
                <div style="font-weight: bold; font-size: 10pt; margin-bottom: 3px;">Assessment Period</div>
                <div style="font-size: 11pt; padding: 5px; border-bottom: 1px solid #ccc;">${assessmentInfo.assessmentPeriodStart} - ${assessmentInfo.assessmentPeriodEnd}</div>
      </div>
              <div style="margin-bottom: 10px;">
                <div style="font-weight: bold; font-size: 10pt; margin-bottom: 3px;">Reviewer Name</div>
                <div style="font-size: 11pt; padding: 5px; border-bottom: 1px solid #ccc;">${assessmentInfo.reviewerName}</div>
      </div>
              <div style="margin-bottom: 10px;">
                <div style="font-weight: bold; font-size: 10pt; margin-bottom: 3px;">Reviewer Role</div>
                <div style="font-size: 11pt; padding: 5px; border-bottom: 1px solid #ccc;">${assessmentInfo.reviewerRole}</div>
      </div>
              <div style="margin-bottom: 10px;">
                <div style="font-weight: bold; font-size: 10pt; margin-bottom: 3px;">Assessment Type</div>
                <div style="font-size: 11pt; padding: 5px; border-bottom: 1px solid #ccc;">${assessmentInfo.assessmentType}</div>
      </div>
    </div>
  </div>

          <div style="margin-bottom: 30px;">
            <div style="font-size: 16pt; font-weight: bold; text-transform: uppercase; border-bottom: 2px solid #000; padding-bottom: 5px; margin-bottom: 15px; margin-top: 25px;">Risk Heat Map</div>
            <div style="width: 100%; max-width: 600px; margin: 20px auto; background: #fff; border: 1px solid #ddd; padding: 20px;">
              <svg style="width: 100%; height: auto;" viewBox="0 0 600 600" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="heatmapGradient" x1="0%" y1="100%" x2="100%" y2="0%">
                    <stop offset="0%" style="stop-color:#4ade80;stop-opacity:1" />
                    <stop offset="33%" style="stop-color:#facc15;stop-opacity:1" />
                    <stop offset="66%" style="stop-color:#fb923c;stop-opacity:1" />
                    <stop offset="100%" style="stop-color:#ef4444;stop-opacity:1" />
                  </linearGradient>
                </defs>
                <rect width="600" height="600" fill="url(#heatmapGradient)" />
                ${factorsWithCoords.map((factor, index) => {
                  const cellCenters = [100, 300, 500]
                  const x = cellCenters[factor.likelihood - 1] || 300
                  const y = cellCenters[3 - factor.impact] || 300
                  let color = '#6b7280'
                  if (factor.residualScore !== undefined) {
                    if (factor.residualScore >= 7) color = '#22c55e'
                    else if (factor.residualScore >= 5) color = '#eab308'
                    else if (factor.residualScore >= 3) color = '#fb923c'
                    else color = '#ef4444'
                  }
                  const offsetAngle = (index % 8) * (Math.PI * 2 / 8)
                  const offsetRadius = (index % 8 < 4) ? 0 : 8
                  const offsetX = Math.cos(offsetAngle) * offsetRadius
                  const offsetY = Math.sin(offsetAngle) * offsetRadius
                  return `<circle cx="${x + offsetX}" cy="${y + offsetY}" r="10" fill="${color}" stroke="#fff" stroke-width="2" />`
                }).join('')}
                <text x="300" y="580" text-anchor="middle" font-size="14" font-weight="bold" fill="#000">LIKELIHOOD (X-Axis)</text>
                <text x="20" y="300" text-anchor="middle" font-size="14" font-weight="bold" fill="#000" transform="rotate(-90 20 300)">IMPACT (Y-Axis)</text>
              </svg>
              <div style="margin-top: 20px; text-align: center; font-size: 10pt;">
                <strong>Legend:</strong>
                <span style="margin-left: 15px;"><span style="display: inline-block; width: 12px; height: 12px; background: #22c55e; border-radius: 50%; vertical-align: middle; margin-right: 5px;"></span> Low</span>
                <span style="margin-left: 15px;"><span style="display: inline-block; width: 12px; height: 12px; background: #eab308; border-radius: 50%; vertical-align: middle; margin-right: 5px;"></span> Moderate</span>
                <span style="margin-left: 15px;"><span style="display: inline-block; width: 12px; height: 12px; background: #fb923c; border-radius: 50%; vertical-align: middle; margin-right: 5px;"></span> Elevated</span>
                <span style="margin-left: 15px;"><span style="display: inline-block; width: 12px; height: 12px; background: #ef4444; border-radius: 50%; vertical-align: middle; margin-right: 5px;"></span> High</span>
      </div>
              <p style="text-align: center; font-size: 9pt; color: #666; margin-top: 10px;">${factorsWithCoords.length} of ${totalFactors} risk factors plotted</p>
    </div>
  </div>

          <div style="margin-bottom: 30px;">
            <div style="font-size: 16pt; font-weight: bold; text-transform: uppercase; border-bottom: 2px solid #000; padding-bottom: 5px; margin-bottom: 15px; margin-top: 25px;">Risk Factor Detailed Analysis</div>
    ${Object.entries(factorsByCategory).map(([category, factors]) => `
              <div style="font-size: 14pt; font-weight: bold; text-transform: uppercase; margin-top: 30px; margin-bottom: 15px; padding: 8px; background: #e0e0e0; border-left: 4px solid #000;">${category}</div>
      ${factors.map((factor) => `
                <div style="margin-bottom: 25px; border: 1px solid #ddd; padding: 15px; background: #f9f9f9;">
                  <div style="font-size: 13pt; font-weight: bold; margin-bottom: 12px; color: #000; border-bottom: 1px solid #ccc; padding-bottom: 5px;">${factor.name}</div>
                  <table style="width: 100%; border-collapse: collapse; margin-bottom: 12px;">
                    <tr><td style="padding: 8px; border: 1px solid #ddd; vertical-align: top; font-weight: bold; width: 200px; background: #f0f0f0;">Inherent Risk Definition</td><td style="padding: 8px; border: 1px solid #ddd; vertical-align: top;">${factor.inherentRiskDefinition}</td></tr>
                    <tr><td style="padding: 8px; border: 1px solid #ddd; vertical-align: top; font-weight: bold; width: 200px; background: #f0f0f0;">Control Strength</td><td style="padding: 8px; border: 1px solid #ddd; vertical-align: top;">${factor.controlStrength}</td></tr>
                    <tr><td style="padding: 8px; border: 1px solid #ddd; vertical-align: top; font-weight: bold; width: 200px; background: #f0f0f0;">Likelihood</td><td style="padding: 8px; border: 1px solid #ddd; vertical-align: top;">${factor.likelihoodScore}</td></tr>
                    <tr><td style="padding: 8px; border: 1px solid #ddd; vertical-align: top; font-weight: bold; width: 200px; background: #f0f0f0;">Impact</td><td style="padding: 8px; border: 1px solid #ddd; vertical-align: top;">${factor.impactScore}</td></tr>
                    <tr><td style="padding: 8px; border: 1px solid #ddd; vertical-align: top; font-weight: bold; width: 200px; background: #f0f0f0;">Residual Risk Score</td><td style="padding: 8px; border: 1px solid #ddd; vertical-align: top;">${factor.residualScore}</td></tr>
                    <tr><td style="padding: 8px; border: 1px solid #ddd; vertical-align: top; font-weight: bold; width: 200px; background: #f0f0f0;">Residual Rating</td><td style="padding: 8px; border: 1px solid #ddd; vertical-align: top;">${factor.residualRisk}</td></tr>
                    <tr><td style="padding: 8px; border: 1px solid #ddd; vertical-align: top; font-weight: bold; width: 200px; background: #f0f0f0;">Why It Matters</td><td style="padding: 8px; border: 1px solid #ddd; vertical-align: top;">${factor.whyItMatters || 'Not provided'}</td></tr>
                    <tr><td style="padding: 8px; border: 1px solid #ddd; vertical-align: top; font-weight: bold; width: 200px; background: #f0f0f0;">Impact of Changes</td><td style="padding: 8px; border: 1px solid #ddd; vertical-align: top;">${factor.impactOfChanges || factor.controlFactorNotes || 'Not provided'}</td></tr>
                    ${factor.controlFactorNotes ? `<tr><td style="padding: 8px; border: 1px solid #ddd; vertical-align: top; font-weight: bold; width: 200px; background: #f0f0f0;">Control Factor Notes</td><td style="padding: 8px; border: 1px solid #ddd; vertical-align: top;">${factor.controlFactorNotes}</td></tr>` : ''}
                    <tr><td style="padding: 8px; border: 1px solid #ddd; vertical-align: top; font-weight: bold; width: 200px; background: #f0f0f0;">Examiner / Analyst Comments</td><td style="padding: 8px; border: 1px solid #ddd; vertical-align: top;">${factor.comments}</td></tr>
                    <tr><td style="padding: 8px; border: 1px solid #ddd; vertical-align: top; font-weight: bold; width: 200px; background: #f0f0f0;">Supporting Documentation</td><td style="padding: 8px; border: 1px solid #ddd; vertical-align: top;">${factor.attachments}</td></tr>
          </table>
        </div>
      `).join('')}
    `).join('')}
  </div>
  </div>
      `
      
      reportContainer.innerHTML = htmlContent
      document.body.appendChild(reportContainer)

      try {
        // Load logo image if available - try branding logo first, then fallback to client.logo
        let logoDataUrl: string | null = null
        let logoUrl: string | null = null
        
        // Try to fetch branding logo first
        try {
          const brandingResponse = await fetch(`/api/clients/${clientId}/branding`)
          if (brandingResponse.ok) {
            const brandingData = await brandingResponse.json()
            logoUrl = brandingData.primaryLogoUrl || client?.logo || null
          } else {
            logoUrl = client?.logo || null
          }
        } catch {
          logoUrl = client?.logo || null
        }
        
        if (logoUrl) {
          try {
            const img = new Image()
            img.crossOrigin = 'anonymous'
            img.src = logoUrl
            await new Promise<void>((resolve, reject) => {
              img.onload = () => {
                try {
                  const canvas = document.createElement('canvas')
                  canvas.width = img.width
                  canvas.height = img.height
                  const ctx = canvas.getContext('2d')
                  if (ctx) {
                    ctx.drawImage(img, 0, 0)
                    logoDataUrl = canvas.toDataURL('image/png')
                  }
                } catch (e) {
                  // Ignore logo errors
                }
                resolve()
              }
              img.onerror = () => resolve()
              if (img.complete) {
                try {
                  const canvas = document.createElement('canvas')
                  canvas.width = img.width
                  canvas.height = img.height
                  const ctx = canvas.getContext('2d')
                  if (ctx) {
                    ctx.drawImage(img, 0, 0)
                    logoDataUrl = canvas.toDataURL('image/png')
                  }
                } catch (e) {
                  // Ignore logo errors
                }
                resolve()
              }
            })
          } catch (e) {
            // Continue without logo
          }
        }

        // Convert HTML to canvas
        const canvas = await html2canvas(reportContainer, {
          scale: 2,
          useCORS: true,
          logging: false,
          backgroundColor: '#ffffff',
        })

        const imgData = canvas.toDataURL('image/png')
        const imgWidth = 7.0 // 8.5 - 1.5 (margins)
        const imgHeight = (canvas.height * imgWidth) / canvas.width
        const pageHeight = 11.0 - 1.5 // letter size minus margins
        const pageWidth = 8.5

        // Create PDF
        const pdf = new jsPDF({
          orientation: 'portrait',
          unit: 'in',
          format: 'letter',
        })

        let heightLeft = imgHeight
        let position = 1.2 // Start below header

        // Add first page
        addHeaderFooter(pdf, 1, 0, documentTitle, logoDataUrl, pageWidth)
        pdf.addImage(imgData, 'PNG', 0.75, position, imgWidth, imgHeight)
        heightLeft -= (pageHeight - position + 0.75)

        // Add additional pages if needed
        let pageNum = 1
        while (heightLeft > 0) {
          pdf.addPage()
          pageNum++
          addHeaderFooter(pdf, pageNum, 0, documentTitle, logoDataUrl, pageWidth)
          position = heightLeft - imgHeight + 0.75
          pdf.addImage(imgData, 'PNG', 0.75, 0.75, imgWidth, -heightLeft)
          heightLeft -= pageHeight
        }

        // Add page numbers to all pages
        const totalPages = pdf.getNumberOfPages()
        for (let i = 1; i <= totalPages; i++) {
          pdf.setPage(i)
          pdf.setFontSize(9)
          pdf.setFont('helvetica', 'normal')
          pdf.setTextColor(100, 100, 100)
          pdf.text(`Page ${i} of ${totalPages}`, pageWidth / 2, 10.5, { align: 'center' })
        }

        // Clean up
        document.body.removeChild(reportContainer)

        // Save PDF
        const fileName = `BSA_Risk_Assessment_Report_${assessmentInfo.companyName.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`
        pdf.save(fileName)
      } catch (error) {
        console.error('Error generating PDF:', error)
        if (document.body.contains(reportContainer)) {
          document.body.removeChild(reportContainer)
        }
        alert('Error generating PDF. Please try again.')
      }
    }

    return (
      <div className="space-y-6">
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Risk Heat Map</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              Each Risk Factor is plotted based on its Likelihood (X-axis) and Impact (Y-axis) values from the input grid.
            </p>
          </div>
          <button
            onClick={generateReport}
            disabled={!isFinalized}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors text-sm font-medium shadow-md ${
              isFinalized
                ? 'bg-[#035F9E] hover:bg-blue-700 text-white'
                : 'bg-gray-300 dark:bg-gray-600 text-gray-500 dark:text-gray-400 cursor-not-allowed'
            }`}
            title={!isFinalized ? 'Please finalize the audit before downloading the report' : 'Download Report'}
          >
            <Download className="w-4 h-4" />
            {isFinalized ? 'Download Report' : 'Finalize to Download'}
          </button>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-md p-6">
          <div className="flex flex-col items-center">
            {/* Heatmap grid */}
            <div className="relative w-full max-w-3xl aspect-square">
              {/* Background gradient - green bottom-left to red upper-right */}
              <div className="absolute inset-0 rounded-lg overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-tr from-green-400 via-yellow-300 via-orange-300 to-red-500 dark:from-green-600 dark:via-yellow-500 dark:via-orange-500 dark:to-red-700" />
              </div>
              
              {/* Points - render grouped factors to handle overlaps */}
              {Array.from(factorGroups.entries()).map(([key, factors]) => {
                const [likelihood = 0, impact = 0] = key.split('-').map(Number)
                // X axis: Likelihood (1-3 maps to left-right)
                // Y axis: Impact (1-3 maps to bottom-top)
                // Calculate position: map 1-3 to center of each grid cell in the padded area
                const cellCenters = [16.67, 50, 83.33]
                const xPercent = cellCenters[likelihood - 1] ?? 50
                const yPercent = cellCenters[impact - 1] ?? 50
                
                // If multiple factors at same position, use hover-based tooltip
                const isMultiple = factors.length > 1
                
                return (
                  <div
                    key={key}
                    className="absolute z-10 group"
                    style={{
                      left: `${xPercent}%`,
                      bottom: `${yPercent}%`,
                      transform: 'translate(-50%, 50%)',
                    }}
                  >
                    {isMultiple ? (
                      // Multiple factors - show as circle of dots
                      <div className="relative w-20 h-20 group">
                        {/* Center point indicator */}
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-3 w-3 rounded-full bg-gray-900 dark:bg-gray-100 border-2 border-white shadow-lg z-10" />
                        
                        {/* Circular arrangement of dots */}
                        {factors.map((f, idx) => {
                          const angle = (idx * 360) / factors.length - 90 // Start from top
                          const radius = 28 // Distance from center
                          const radian = (angle * Math.PI) / 180
                          const x = Math.cos(radian) * radius
                          const y = Math.sin(radian) * radius
                          
                          return (
                            <div
                              key={f.id}
                              className="absolute top-1/2 left-1/2 z-20"
                              style={{
                                transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`,
                              }}
                            >
                              <div className="flex flex-col items-center gap-1">
                                <div className="h-4 w-4 rounded-full bg-blue-700 border-2 border-white shadow-xl hover:bg-blue-800 hover:scale-125 transition-all cursor-pointer" />
                                <span
                                  className="text-[10px] font-medium px-2 py-0.5 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 border-2 border-gray-400 dark:border-gray-500 shadow-lg whitespace-nowrap max-w-[120px] truncate hover:max-w-none hover:z-30 hover:absolute hover:whitespace-normal hover:bg-white dark:hover:bg-gray-800 hover:shadow-xl hover:border-[#A3CF58] transition-all"
                                  title={f.name}
                                >
                                  {f.name}
                                </span>
                              </div>
                            </div>
                          )
                        })}
                        
                        {/* Connection lines (optional, subtle) */}
                        <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-20" viewBox="0 0 80 80">
                          {factors.map((_, idx) => {
                            const angle = (idx * 360) / factors.length - 90
                            const radius = 28
                            const radian = (angle * Math.PI) / 180
                            const x = 40 + Math.cos(radian) * radius
                            const y = 40 + Math.sin(radian) * radius
                            return (
                              <line
                                key={idx}
                                x1="40"
                                y1="40"
                                x2={x}
                                y2={y}
                                stroke="currentColor"
                                strokeWidth="0.5"
                                className="text-gray-500 dark:text-gray-400"
                              />
                            )
                          })}
                        </svg>
                      </div>
                    ) : (
                      // Single factor - show with hover enhancement
                      <div className="flex flex-col items-center gap-1.5">
                        <div className="h-4 w-4 rounded-full bg-blue-700 border-2 border-white shadow-xl hover:bg-blue-800 hover:scale-125 transition-all cursor-pointer" />
                        <div className="relative">
                          <span
                            className="text-[11px] font-medium px-2.5 py-1 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 border-2 border-gray-400 dark:border-gray-500 shadow-lg whitespace-nowrap max-w-[140px] truncate hover:max-w-none hover:z-20 hover:absolute hover:left-1/2 hover:-translate-x-1/2 hover:whitespace-normal hover:bg-white dark:hover:bg-gray-800 hover:shadow-xl hover:border-[#A3CF58] transition-all cursor-default"
                            title={factors[0]?.name}
                          >
                            {factors[0]?.name}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}

              {/* Axes labels */}
              <div className="absolute inset-x-0 bottom-0 flex justify-center pb-2">
                <span className="text-xs font-bold text-gray-800 dark:text-gray-100 tracking-wider bg-white/80 dark:bg-gray-800/80 px-3 py-1 rounded-md shadow-sm">
                  LIKELIHOOD (X-Axis)
                </span>
              </div>
              <div className="absolute inset-y-0 left-0 flex items-center pl-2">
                <span className="text-xs font-bold text-gray-800 dark:text-gray-100 tracking-wider transform -rotate-90 origin-left bg-white/80 dark:bg-gray-800/80 px-3 py-1 rounded-md shadow-sm whitespace-nowrap">
                  IMPACT (Y-Axis)
                </span>
              </div>
            </div>

            {/* Legend */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs text-gray-600 dark:text-gray-300">
              <span className="font-semibold mr-1">Legend:</span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-green-400" /> Low
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-yellow-400" /> Moderate
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-orange-400" /> Elevated
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-red-500" /> High
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-red-700" /> Critical
              </span>
            </div>
          </div>

          {/* Summary */}
          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              <span className="font-semibold text-gray-900 dark:text-white">
                {factorsWithCoords.length}
              </span>{' '}
              of{' '}
              <span className="font-semibold text-gray-900 dark:text-white">
                {sampleRiskFactors.length}
              </span>{' '}
              risk factors plotted
              {factorsWithCoords.length < sampleRiskFactors.length && (
                <span className="block mt-1 text-xs text-gray-500 dark:text-gray-500">
                  Select Inherent Risk Definition and Control Strength for each factor on the Risk Assessment Input tab to plot them on the heat map.
                </span>
              )}
            </p>
          </div>
          
          {factorsWithCoords.length === 0 && (
            <div className="mt-4 text-center text-sm text-gray-500 dark:text-gray-400">
              Enter Likelihood and Impact values on the Risk Assessment Input tab to populate this heat map.
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Top-level tab switcher like the reference screenshots */}
      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="flex gap-6 text-sm">
          <button
            type="button"
            onClick={() => setActiveTab('inputs')}
            className={`pb-2 border-b-2 ${
              activeTab === 'inputs'
                ? 'border-[#035F9E] text-[#035F9E] dark:text-blue-400 font-semibold'
                : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            Risk Assessment
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('heatmap')}
            className={`pb-2 border-b-2 ${
              activeTab === 'heatmap'
                ? 'border-[#035F9E] text-[#035F9E] dark:text-blue-400 font-semibold'
                : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            Risk Heat Map
          </button>
        </nav>
      </div>

      {activeTab === 'inputs' ? renderInputs() : renderHeatmap()}
    </div>
  )
}


