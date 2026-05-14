import { PrismaClient } from '@prisma/client'
import { config } from 'dotenv'
import { resolve } from 'path'

// Load .env.local file
config({ path: resolve(process.cwd(), '.env.local') })

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding Complaint Audit data...')

  // Get first client
  const client = await prisma.clients.findFirst({
    where: { is_active: true },
  })

  if (!client) {
    console.error('❌ No active client found. Please create a client first.')
    process.exit(1)
  }

  console.log(`✅ Using client: ${client.name} (${client.id})`)

  // Get first user as lead auditor
  const user = await prisma.public_users.findFirst({
    where: { role: { not: 'CLIENT' } },
  })

  if (!user) {
    console.error('❌ No internal user found. Please create a user first.')
    process.exit(1)
  }

  console.log(`👤 Using lead auditor: ${user.first_name} ${user.last_name} (${user.id})`)

  // Get some people for LO assignments
  const people = await prisma.people.findMany({
    where: { client_id: client.id },
    take: 3,
  })

  // Create audit
  const audit = await prisma.complaint_audits.create({
    data: {
      client_id: client.id,
      name: '2025 Q1 Consumer Complaint Program Review',
      period_start: new Date('2025-01-01'),
      period_end: new Date('2025-03-31'),
      period_label: 'Q1 2025',
      scope_summary: 'All complaints from internal log + CFPB portal for Q1 2025; includes all products and channels. Reviewed 8 complaints total.',
      objective: 'Evaluate the adequacy of the consumer complaint handling program, identify trends and root causes, flag UDAAP and Fair Lending risks, and produce an examiner-ready report.',
      lead_auditor_id: user.id,
      status: 'FINALIZED',
      risk_rating: 'Moderate',
      risk_score: 65,
      total_complaints: 8,
      high_risk_complaint_count: 3,
      repeat_actor_complaint_count: 2,
      avg_time_to_resolve_days: 12.5,
      percent_within_policy_timeline: 75.0,
      udaap_flag_count: 2,
      fair_lending_flag_count: 1,
      trend_summary: 'Key themes identified: (1) Repeated fee disputes related to TRID timing issues - 3 complaints, (2) LO communication problems - 2 complaints, (3) Underwriting decision delays - 2 complaints, (4) Appraisal concerns - 1 complaint. The fee dispute pattern suggests potential TRID compliance gaps that require immediate attention.',
      hotspot_summary: 'LO John Smith has 2 complaints (both fee-related). Branch "Phoenix Main" has 3 complaints. Vendor "AppraisalCo" involved in 2 complaints. State of Arizona shows 4 complaints (50% of total).',
      metrics_notes: 'Spike in Q1 due to new investor onboarding process changes. Average resolution time increased from 8 days in Q4 2024 to 12.5 days in Q1 2025. 75% within policy timeline is below target of 90%.',
      summary_conclusion: 'The consumer complaint handling program demonstrates adequate governance and documentation. However, several operational issues were identified, particularly around TRID fee disclosure timing and LO communication protocols. The increase in resolution times and the pattern of fee-related complaints require immediate management attention. Two UDAAP flags and one Fair Lending flag were identified, requiring further investigation and potential remediation.',
      key_recommendations: '1. Implement enhanced TRID fee disclosure training for all LOs\n2. Review and update complaint response timeline policy to ensure 90% compliance\n3. Conduct root cause analysis on fee dispute pattern\n4. Enhance LO communication protocols and training\n5. Investigate UDAAP and Fair Lending flagged complaints with legal/compliance\n6. Implement quarterly complaint trend reviews\n7. Update escalation process for high-risk complaints',
      internal_notes: 'Client was responsive during the review. Complaint files were generally well-documented. The fee dispute pattern is concerning and warrants deeper investigation. UDAAP flags should be escalated to compliance officer.',
      client_summary_notes: 'Thank you for your cooperation during this review. We identified some areas for improvement that will help ensure ongoing compliance and reduce consumer complaints. The fee dispute pattern requires immediate attention.',
      finalized_at: new Date(),
    },
  })

  console.log(`✅ Created audit: ${audit.id}`)

  // Create complaint items
  const complaints = [
    {
      complaint_id: 'CFPB-2025-001',
      received_date: new Date('2025-01-15'),
      source: 'CFPB',
      channel: 'WEB_PORTAL',
      consumer_name: 'Jane Doe',
      loan_number: 'LN-2025-1234',
      state: 'AZ',
      product_type: 'Conventional',
      issue_category: 'FEES_CHARGES',
      issue_subcategory: 'TRID Timing',
      complaint_summary: 'Consumer alleges fees were not properly disclosed in initial Loan Estimate. Claims fees increased at closing without adequate explanation.',
      investigation_summary: 'Review of file shows initial LE was issued 3 days before closing, which may not meet TRID timing requirements. Fees did increase by $450 due to rate lock extension.',
      root_cause_category: 'PROCESS_ERROR',
      root_cause_notes: 'LO did not properly account for rate lock extension when preparing initial LE. Process gap in fee change communication.',
      resolution_summary: 'Refunded $450 fee difference. Provided additional TRID training to LO. Updated fee change communication process.',
      resolution_date: new Date('2025-01-28'),
      time_to_resolve_days: 13,
      within_policy_timeline: true,
      status: 'RESOLVED',
      escalation_level: 'COMPLIANCE',
      severity: 'HIGH',
      udaap_flag: true,
      fair_lending_flag: false,
      documentation_complete: true,
      vendor_involved: false,
      lo_id: people[0]?.id || null,
      lo_name: people[0]?.full_name || 'John Smith',
      branch_name: 'Phoenix Main',
      notes: 'UDAAP flag due to potential unfair fee disclosure practices.',
    },
    {
      complaint_id: 'CFPB-2025-002',
      received_date: new Date('2025-01-22'),
      source: 'CFPB',
      channel: 'WEB_PORTAL',
      consumer_name: 'Robert Williams',
      loan_number: 'LN-2025-1456',
      state: 'CA',
      product_type: 'FHA',
      issue_category: 'FEES_CHARGES',
      issue_subcategory: 'TRID Timing',
      complaint_summary: 'Similar to CFPB-2025-001. Consumer claims fees were not properly disclosed and increased at closing.',
      investigation_summary: 'Initial LE issued 2 days before closing. Fees increased due to rate lock extension. Same LO as previous complaint.',
      root_cause_category: 'LO_BEHAVIOR',
      root_cause_notes: 'Same LO (John Smith) involved. Pattern suggests training gap or process non-compliance.',
      resolution_summary: 'Refunded fee difference. LO placed on remediation plan. Enhanced monitoring.',
      resolution_date: new Date('2025-02-05'),
      time_to_resolve_days: 14,
      within_policy_timeline: true,
      status: 'RESOLVED',
      escalation_level: 'MANAGEMENT',
      severity: 'HIGH',
      udaap_flag: true,
      fair_lending_flag: false,
      documentation_complete: true,
      vendor_involved: false,
      lo_id: people[0]?.id || null,
      lo_name: people[0]?.full_name || 'John Smith',
      branch_name: 'Phoenix Main',
      notes: 'Repeat LO pattern identified. UDAAP flag due to pattern of behavior.',
    },
    {
      complaint_id: 'INT-2025-003',
      received_date: new Date('2025-02-10'),
      source: 'INTERNAL',
      channel: 'PHONE',
      consumer_name: 'Mary Johnson',
      loan_number: 'LN-2025-1789',
      state: 'AZ',
      product_type: 'Conventional',
      issue_category: 'LO_CONDUCT',
      issue_subcategory: 'Communication',
      complaint_summary: 'Consumer alleges LO was unresponsive to calls and emails during loan process. Multiple attempts to contact went unanswered for 5+ days.',
      investigation_summary: 'Review of communication logs shows LO did not respond to 3 voicemails and 2 emails over 5-day period. Consumer had to escalate to branch manager.',
      root_cause_category: 'LO_BEHAVIOR',
      root_cause_notes: 'LO workload management issue. No documented reason for non-responsiveness.',
      resolution_summary: 'LO provided apology and explanation. Branch manager implemented check-in protocol. Consumer satisfied with resolution.',
      resolution_date: new Date('2025-02-18'),
      time_to_resolve_days: 8,
      within_policy_timeline: true,
      status: 'RESOLVED',
      escalation_level: 'MANAGEMENT',
      severity: 'MODERATE',
      udaap_flag: false,
      fair_lending_flag: false,
      documentation_complete: true,
      vendor_involved: false,
      lo_id: people[1]?.id || null,
      lo_name: people[1]?.full_name || 'Sarah Johnson',
      branch_name: 'Phoenix Main',
      notes: 'Communication protocol updated.',
    },
    {
      complaint_id: 'INT-2025-004',
      received_date: new Date('2025-02-15'),
      source: 'INTERNAL',
      channel: 'EMAIL',
      consumer_name: 'David Brown',
      loan_number: 'LN-2025-1901',
      state: 'AZ',
      product_type: 'Non-QM',
      issue_category: 'UNDERWRITING_DECISION',
      issue_subcategory: 'Delay',
      complaint_summary: 'Consumer complains of excessive delays in underwriting decision. Application submitted 30 days ago, still no decision.',
      investigation_summary: 'Underwriting review took 28 days due to complex non-QM product requirements. Additional documentation requested twice. Process within policy but consumer expectations not managed.',
      root_cause_category: 'MISCOMMUNICATION',
      root_cause_notes: 'LO did not set proper expectations about non-QM timeline. Underwriting process was normal but not communicated.',
      resolution_summary: 'Provided timeline explanation. Loan approved. Enhanced communication protocol for non-QM products.',
      resolution_date: new Date('2025-02-25'),
      time_to_resolve_days: 10,
      within_policy_timeline: true,
      status: 'RESOLVED',
      escalation_level: 'NONE',
      severity: 'LOW',
      udaap_flag: false,
      fair_lending_flag: false,
      documentation_complete: true,
      vendor_involved: false,
      lo_id: people[2]?.id || null,
      lo_name: people[2]?.full_name || 'Michael Chen',
      branch_name: 'Remote',
      notes: 'Process improvement needed for expectation setting.',
    },
    {
      complaint_id: 'NMLS-2025-005',
      received_date: new Date('2025-03-01'),
      source: 'NMLS',
      channel: 'WEB_PORTAL',
      consumer_name: 'Lisa Anderson',
      loan_number: 'LN-2025-2123',
      state: 'TX',
      product_type: 'FHA',
      issue_category: 'APPRAISAL',
      issue_subcategory: 'Vendor Issue',
      complaint_summary: 'Consumer alleges appraisal was inaccurate and delayed closing. Appraisal value came in $25k below expected, causing loan restructuring.',
      investigation_summary: 'Appraisal completed by AppraisalCo. Review shows appraisal was within acceptable range. Delay was due to vendor scheduling, not quality issue. However, consumer perception of inaccuracy is valid concern.',
      root_cause_category: 'VENDOR_ERROR',
      root_cause_notes: 'AppraisalCo scheduling delays. No quality issues but timing impacted consumer experience.',
      resolution_summary: 'Provided explanation of appraisal process. Loan restructured successfully. Consumer satisfied. Vendor relationship reviewed.',
      resolution_date: new Date('2025-03-12'),
      time_to_resolve_days: 11,
      within_policy_timeline: true,
      status: 'RESOLVED',
      escalation_level: 'NONE',
      severity: 'MODERATE',
      udaap_flag: false,
      fair_lending_flag: false,
      documentation_complete: true,
      vendor_involved: true,
      vendor_name: 'AppraisalCo',
      lo_id: people[0]?.id || null,
      lo_name: people[0]?.full_name || 'John Smith',
      branch_name: 'Phoenix Main',
      notes: 'Vendor performance review scheduled.',
    },
    {
      complaint_id: 'INT-2025-006',
      received_date: new Date('2025-03-05'),
      source: 'INTERNAL',
      channel: 'PHONE',
      consumer_name: 'James Wilson',
      loan_number: 'LN-2025-2234',
      state: 'AZ',
      product_type: 'Conventional',
      issue_category: 'CLOSING_DELAY',
      issue_subcategory: 'Scheduling',
      complaint_summary: 'Closing delayed 3 times due to scheduling conflicts. Consumer frustrated with last-minute changes.',
      investigation_summary: 'Closing coordinator scheduling issues. Three reschedules due to title company and consumer availability conflicts. Process issue, not policy violation.',
      root_cause_category: 'PROCESS_ERROR',
      root_cause_notes: 'Closing coordination process needs improvement. Better advance scheduling required.',
      resolution_summary: 'Closing completed successfully. Apology provided. Closing coordination process updated.',
      resolution_date: new Date('2025-03-15'),
      time_to_resolve_days: 10,
      within_policy_timeline: true,
      status: 'RESOLVED',
      escalation_level: 'NONE',
      severity: 'LOW',
      udaap_flag: false,
      fair_lending_flag: false,
      documentation_complete: true,
      vendor_involved: false,
      lo_id: people[1]?.id || null,
      lo_name: people[1]?.full_name || 'Sarah Johnson',
      branch_name: 'Phoenix Main',
      notes: 'Process improvement implemented.',
    },
    {
      complaint_id: 'CFPB-2025-007',
      received_date: new Date('2025-03-10'),
      source: 'CFPB',
      channel: 'WEB_PORTAL',
      consumer_name: 'Patricia Martinez',
      loan_number: 'LN-2025-2345',
      state: 'AZ',
      product_type: 'Conventional',
      issue_category: 'FAIR_LENDING',
      issue_subcategory: 'Pricing',
      complaint_summary: 'Consumer alleges discriminatory pricing based on protected class. Claims similar borrowers received better rates.',
      investigation_summary: 'Preliminary review shows pricing was within policy guidelines. However, pattern analysis needed to determine if protected class factor influenced pricing. Requires further investigation.',
      root_cause_category: 'COMPLIANCE_FAILURE',
      root_cause_notes: 'Potential Fair Lending violation. Requires compliance and legal review. Pricing analysis ongoing.',
      resolution_summary: 'Under investigation. Compliance team reviewing pricing patterns. Legal counsel consulted.',
      resolution_date: null,
      time_to_resolve_days: null,
      within_policy_timeline: null,
      status: 'IN_PROGRESS',
      escalation_level: 'LEGAL',
      severity: 'CRITICAL',
      udaap_flag: false,
      fair_lending_flag: true,
      documentation_complete: true,
      vendor_involved: false,
      lo_id: people[2]?.id || null,
      lo_name: people[2]?.full_name || 'Michael Chen',
      branch_name: 'Remote',
      notes: 'CRITICAL - Fair Lending investigation ongoing. Legal involved.',
    },
    {
      complaint_id: 'INT-2025-008',
      received_date: new Date('2025-03-20'),
      source: 'INTERNAL',
      channel: 'EMAIL',
      consumer_name: 'Thomas Lee',
      loan_number: 'LN-2025-2456',
      state: 'NV',
      product_type: 'FHA',
      issue_category: 'LO_CONDUCT',
      issue_subcategory: 'Communication',
      complaint_summary: 'Consumer alleges LO provided incorrect information about FHA requirements, causing application delays.',
      investigation_summary: 'LO provided outdated FHA guidelines. Consumer had to resubmit documentation. Training gap identified.',
      root_cause_category: 'TRAINING_GAP',
      root_cause_notes: 'LO not current on FHA guideline updates. Training needed.',
      resolution_summary: 'Corrected information provided. Application processed. LO scheduled for FHA training update.',
      resolution_date: new Date('2025-03-28'),
      time_to_resolve_days: 8,
      within_policy_timeline: true,
      status: 'RESOLVED',
      escalation_level: 'NONE',
      severity: 'MODERATE',
      udaap_flag: false,
      fair_lending_flag: false,
      documentation_complete: true,
      vendor_involved: false,
      lo_id: people[0]?.id || null,
      lo_name: people[0]?.full_name || 'John Smith',
      branch_name: 'Phoenix Main',
      notes: 'Training scheduled.',
    },
  ]

  for (const complaint of complaints) {
    await prisma.complaint_audit_items.create({
      data: {
        audit_id: audit.id,
        complaint_id: complaint.complaint_id,
        received_date: complaint.received_date,
        source: complaint.source as any,
        channel: complaint.channel as any,
        consumer_name: complaint.consumer_name,
        loan_number: complaint.loan_number,
        state: complaint.state,
        product_type: complaint.product_type,
        issue_category: complaint.issue_category as any,
        issue_subcategory: complaint.issue_subcategory,
        complaint_summary: complaint.complaint_summary,
        investigation_summary: complaint.investigation_summary,
        root_cause_category: complaint.root_cause_category as any,
        root_cause_notes: complaint.root_cause_notes,
        resolution_summary: complaint.resolution_summary,
        resolution_date: complaint.resolution_date,
        time_to_resolve_days: complaint.time_to_resolve_days,
        within_policy_timeline: complaint.within_policy_timeline,
        status: complaint.status as any,
        escalation_level: complaint.escalation_level as any,
        severity: complaint.severity as any,
        udaap_flag: complaint.udaap_flag,
        fair_lending_flag: complaint.fair_lending_flag,
        documentation_complete: complaint.documentation_complete,
        vendor_involved: complaint.vendor_involved,
        vendor_name: complaint.vendor_name,
        lo_id: complaint.lo_id,
        lo_name: complaint.lo_name,
        branch_name: complaint.branch_name,
        notes: complaint.notes,
      },
    })
  }

  console.log(`✅ Created ${complaints.length} complaint items`)

  // Create findings
  const findings = [
    {
      category: 'UDAAP_RISK',
      severity: 'HIGH',
      title: 'Pattern of TRID Fee Disclosure Issues',
      description: 'Two complaints (CFPB-2025-001 and CFPB-2025-002) involving the same LO show a pattern of TRID fee disclosure problems. Both complaints involve fees not properly disclosed in initial Loan Estimates, with fees increasing at closing due to rate lock extensions. This pattern suggests potential UDAAP risk and requires immediate remediation.',
      reg_citation: 'UDAAP standard - Unfair, Deceptive, or Abusive Acts or Practices',
      policy_ref: 'Complaint Policy §4.2 - Fee Disclosure Requirements',
      control_impact: 'Pattern of behavior by single LO suggests systemic issue. If not addressed, could lead to regulatory action or consumer harm. Reputation risk and potential financial liability.',
      recommendation: '1. Immediate remediation plan for LO John Smith including enhanced TRID training\n2. Review all loans by this LO in Q1 for similar issues\n3. Implement enhanced fee change communication protocol\n4. Consider disciplinary action if pattern continues\n5. Update LO training curriculum to emphasize TRID timing requirements',
      management_response: 'Management acknowledges the pattern and has placed LO on remediation plan. Enhanced monitoring implemented. Training scheduled.',
      complaint_audit_item_id: null, // Pattern finding, not tied to single complaint
      resolved: false,
    },
    {
      category: 'GOVERNANCE_ISSUE',
      severity: 'MODERATE',
      title: 'Complaint Response Timeline Compliance Below Target',
      description: 'Only 75% of resolved complaints met the internal policy timeline (target is 90%). Average resolution time increased from 8 days in Q4 2024 to 12.5 days in Q1 2025. This suggests process inefficiencies or resource constraints.',
      reg_citation: 'CFPB CMS – Complaint Response Requirements',
      policy_ref: 'Complaint Policy §5.1 - Response Timeline Policy',
      control_impact: 'Failure to meet response timelines could lead to regulatory scrutiny. Consumer satisfaction may be impacted. Process inefficiencies may indicate resource constraints.',
      recommendation: '1. Review complaint handling workflow for bottlenecks\n2. Assess staffing levels for complaint resolution team\n3. Implement automated tracking and escalation for approaching deadlines\n4. Conduct root cause analysis on resolution time increase\n5. Set quarterly targets and monitor progress',
      management_response: 'Process review scheduled. Additional resources being considered.',
      complaint_audit_item_id: null,
      resolved: false,
    },
    {
      category: 'FAIR_LENDING_RISK',
      severity: 'CRITICAL',
      title: 'Potential Fair Lending Violation - Pricing Discrimination',
      description: 'Complaint CFPB-2025-007 alleges discriminatory pricing based on protected class. Consumer claims similar borrowers received better rates. This requires immediate investigation by compliance and legal teams. Fair Lending flag has been raised.',
      reg_citation: 'ECOA/Reg B, Fair Lending Act',
      policy_ref: 'Fair Lending Policy §3.1 - Prohibited Basis Pricing',
      control_impact: 'CRITICAL - Potential Fair Lending violation. If substantiated, could result in regulatory action, financial penalties, and reputational damage. Requires immediate escalation and investigation.',
      recommendation: '1. Immediate compliance and legal review of pricing patterns\n2. Statistical analysis of pricing by protected class\n3. Review of LO pricing discretion and guidelines\n4. Enhanced Fair Lending training for all LOs\n5. Implement pricing review process for protected class complaints\n6. Document investigation findings and remediation steps',
      management_response: 'Investigation ongoing. Legal counsel consulted. Compliance team conducting statistical analysis.',
      complaint_audit_item_id: null, // Will be linked to complaint after creation
      resolved: false,
    },
    {
      category: 'DOCUMENTATION_GAP',
      severity: 'LOW',
      title: 'Inconsistent Root Cause Documentation',
      description: 'Review of complaint files shows inconsistent root cause documentation. Some complaints have detailed root cause analysis, while others have minimal notes. This makes trend analysis and remediation planning more difficult.',
      reg_citation: 'CFPB CMS – Complaint Documentation Requirements',
      policy_ref: 'Complaint Policy §6.2 - Root Cause Documentation',
      control_impact: 'Inconsistent documentation makes it difficult to identify systemic issues and implement effective remediation. May impact exam readiness.',
      recommendation: '1. Standardize root cause documentation template\n2. Provide training on root cause analysis methodology\n3. Implement quality review process for complaint files\n4. Require root cause category selection for all complaints',
      management_response: 'Documentation template update in progress. Training scheduled.',
      complaint_audit_item_id: null,
      resolved: false,
    },
  ]

  // Get the Fair Lending complaint to link the finding
  const fairLendingComplaint = await prisma.complaint_audit_items.findFirst({
    where: {
      audit_id: audit.id,
      fair_lending_flag: true,
    },
  })

  for (const finding of findings) {
    await prisma.complaint_audit_findings.create({
      data: {
        audit_id: audit.id,
        category: finding.category as any,
        severity: finding.severity as any,
        title: finding.title,
        description: finding.description,
        reg_citation: finding.reg_citation,
        policy_ref: finding.policy_ref,
        control_impact: finding.control_impact,
        recommendation: finding.recommendation,
        management_response: finding.management_response,
        complaint_audit_item_id: finding.category === 'FAIR_LENDING_RISK' && fairLendingComplaint ? fairLendingComplaint.id : null,
        resolved: finding.resolved,
      },
    })
  }

  console.log(`✅ Created ${findings.length} findings`)

  // Create documents
  const documents = [
    {
      type: 'COMPLAINT_POLICY',
      label: 'Consumer Complaint Handling Policy v2.1',
      url: 'https://example.com/documents/complaint-policy.pdf',
      notes: 'Current complaint policy document',
    },
    {
      type: 'COMPLAINT_LOG_EXPORT',
      label: 'Q1 2025 Complaint Log Export',
      url: 'https://example.com/documents/q1-complaint-log.csv',
      notes: 'Complete complaint log for Q1 2025 period',
    },
    {
      type: 'CFPB_PORTAL_EXPORT',
      label: 'CFPB Portal Export - Q1 2025',
      url: 'https://example.com/documents/cfpb-export-q1.csv',
      notes: 'CFPB complaints received in Q1 2025',
    },
    {
      type: 'SAMPLE_COMPLAINT_FILES',
      label: 'Sample Complaint Files - CFPB-2025-001',
      url: 'https://example.com/documents/sample-complaint-001.pdf',
      notes: 'Example complaint file documentation',
    },
    {
      type: 'BOARD_REPORT',
      label: 'Q1 2025 Complaint Summary - Board Report',
      url: 'https://example.com/documents/board-report-q1.pdf',
      notes: 'Board-level summary report',
    },
  ]

  for (const doc of documents) {
    await prisma.complaint_audit_documents.create({
      data: {
        audit_id: audit.id,
        type: doc.type as any,
        label: doc.label,
        url: doc.url,
        notes: doc.notes,
      },
    })
  }

  console.log(`✅ Created ${documents.length} documents`)

  // Create governance review
  await prisma.complaint_audit_governance.create({
    data: {
      audit_id: audit.id,
      has_complaint_policy: true,
      complaint_policy_adequate: true,
      complaint_policy_comments: 'Policy is comprehensive and up-to-date. Covers all required elements including intake, investigation, resolution, and reporting.',
      has_documented_procedures: true,
      procedures_adequate: true,
      procedures_comments: 'Procedures are well-documented and accessible to staff. Flow charts and checklists are helpful.',
      has_centralized_log: true,
      log_completeness_adequate: true,
      log_comments: 'Centralized log is maintained in CRM system. All complaints are logged. Some fields could be more consistently populated.',
      has_multiple_intake_channels: true,
      intake_channels_comments: 'Complaints can be received via phone, email, web portal, CFPB, NMLS, and internal channels. Good coverage.',
      has_defined_response_timelines: true,
      response_timeline_comments: 'Response timelines are defined in policy (5 days for acknowledgment, 15 days for resolution target). However, compliance is at 75%, below 90% target.',
      has_escalation_process: true,
      escalation_comments: 'Escalation process is documented. Used appropriately for high-risk complaints. Could benefit from automated escalation triggers.',
      mgmt_reporting_in_place: true,
      board_reporting_in_place: true,
      reporting_comments: 'Management receives monthly complaint reports. Board receives quarterly summaries. Reports are comprehensive and timely.',
      trend_analysis_performed: true,
      trend_analysis_comments: 'Trend analysis is performed quarterly. This review identified key patterns including fee disputes and LO communication issues.',
      remediation_process_documented: true,
      remediation_comments: 'Remediation process is documented. Findings are tracked to resolution. Could improve tracking of remediation completion.',
      program_reviewed_annually: true,
      last_review_date: new Date('2024-12-15'),
      governance_overall_comments: 'Overall, the complaint handling program demonstrates adequate governance. Policy and procedures are in place. Main areas for improvement are timeline compliance and root cause documentation consistency.',
    },
  })

  console.log(`✅ Created governance review`)

  console.log('✅ Seeding complete!')
  console.log(`\n📊 Summary:`)
  console.log(`   - Audit: ${audit.name}`)
  console.log(`   - Complaints: ${complaints.length}`)
  console.log(`   - Findings: ${findings.length}`)
  console.log(`   - Documents: ${documents.length}`)
  console.log(`   - Governance: Complete`)
  console.log(`\n🔗 View audit at: /clients/${client.id}/complaint-audits/${audit.id}`)
}

main()
  .catch((e) => {
    console.error('❌ Error seeding:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })





