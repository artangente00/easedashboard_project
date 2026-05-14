import { PrismaClient } from '@prisma/client'
import { randomBytes } from 'crypto'
import { config } from 'dotenv'
import { resolve } from 'path'

// Load .env.local file
config({ path: resolve(process.cwd(), '.env.local') })

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding Training Audit data...')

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

  // Create audit
  const audit = await prisma.training_audits.create({
    data: {
      client_id: client.id,
      name: '2025 Annual Training Audit - Demo',
      period_start: new Date('2025-01-01'),
      period_end: new Date('2025-12-31'),
      period_label: 'Calendar Year 2025',
      scope_summary: 'Full population audit of all active staff members. Evaluated training compliance for LO, Processor, Underwriter, and Compliance roles across all licensed states.',
      objective: 'This audit evaluates the adequacy of the regulatory compliance training program, including AML/BSA, GLBA, Fair Lending, TRID, SAFE Act, LO Comp, and other required trainings to ensure they are examinable and defensible.',
      lead_auditor_id: user.id,
      status: 'FINALIZED',
      risk_rating: 'Moderate',
      risk_score: 72,
      total_participants: 5,
      total_training_records: 35,
      overall_completion_rate: 85.7,
      high_risk_exception_count: 2,
      summary_conclusion: 'The training program demonstrates overall compliance with regulatory requirements. However, gaps were identified in AML/BSA training completion for two loan officers, requiring immediate remediation. The governance structure is adequate with documented policies and annual training plans.',
      key_recommendations: '1. Implement automated training completion tracking system\n2. Enhance escalation process for overdue trainings\n3. Conduct quarterly training compliance reviews\n4. Provide additional AML/BSA training for identified gaps\n5. Update role-based training matrix to reflect current regulatory requirements',
      internal_notes: 'Client was cooperative throughout the audit. Training records were well-documented, but some completion gaps were identified. No critical violations found.',
      client_summary_notes: 'Thank you for your cooperation during this audit. We identified some areas for improvement that will help ensure ongoing compliance with training requirements.',
      finalized_at: new Date(),
    },
  })

  console.log(`✅ Created audit: ${audit.id}`)

  // Create participants
  const participants = [
    {
      name: 'John Smith',
      role: 'Loan Officer',
      department: 'Sales',
      location: 'Phoenix, AZ',
      states_covered: 'AZ, CA, NV',
      start_date: new Date('2023-06-15'),
      active_during_period: true,
      required_training_count: 8,
      completed_training_count: 6,
      completion_rate: 75.0,
      has_high_risk_gaps: true,
      notes: 'Missing AML/BSA and GLBA training. On remediation plan.',
    },
    {
      name: 'Sarah Johnson',
      role: 'Loan Officer',
      department: 'Sales',
      location: 'Remote',
      states_covered: 'TX, FL, GA',
      start_date: new Date('2022-03-01'),
      active_during_period: true,
      required_training_count: 8,
      completed_training_count: 8,
      completion_rate: 100.0,
      has_high_risk_gaps: false,
      notes: 'All required trainings completed on time.',
    },
    {
      name: 'Michael Chen',
      role: 'Processor',
      department: 'Operations',
      location: 'Phoenix, AZ',
      states_covered: 'AZ',
      start_date: new Date('2024-01-10'),
      active_during_period: true,
      required_training_count: 7,
      completed_training_count: 7,
      completion_rate: 100.0,
      has_high_risk_gaps: false,
      notes: 'New hire completed all onboarding trainings.',
    },
    {
      name: 'Emily Rodriguez',
      role: 'Underwriter',
      department: 'Operations',
      location: 'Remote',
      states_covered: 'All States',
      start_date: new Date('2021-09-20'),
      active_during_period: true,
      required_training_count: 7,
      completed_training_count: 6,
      completion_rate: 85.7,
      has_high_risk_gaps: false,
      notes: 'Missing one non-critical training. Scheduled for completion.',
    },
    {
      name: 'David Thompson',
      role: 'Compliance Officer',
      department: 'Compliance',
      location: 'Phoenix, AZ',
      states_covered: 'All States',
      start_date: new Date('2020-05-01'),
      active_during_period: true,
      required_training_count: 5,
      completed_training_count: 5,
      completion_rate: 100.0,
      has_high_risk_gaps: false,
      notes: 'Compliance role requires fewer trainings but all completed.',
    },
  ]

  const createdParticipants = []
  for (const p of participants) {
    const participant = await prisma.training_audit_participants.create({
      data: {
        audit_id: audit.id,
        name: p.name,
        role: p.role,
        department: p.department,
        location: p.location,
        states_covered: p.states_covered,
        start_date: p.start_date,
        active_during_period: p.active_during_period,
        required_training_count: p.required_training_count,
        completed_training_count: p.completed_training_count,
        completion_rate: p.completion_rate,
        has_high_risk_gaps: p.has_high_risk_gaps,
        notes: p.notes,
      },
    })
    createdParticipants.push(participant)
    console.log(`  ✅ Created participant: ${p.name}`)
  }

  // Create training records
  const trainingRecords = [
    // John Smith - Missing some trainings
    { participant: createdParticipants[0], name: 'AML/BSA Annual Training 2025', category: 'AML_BSA', frequency: 'ANNUAL', required: true, status: 'INCOMPLETE', dueDate: '2025-06-30' },
    { participant: createdParticipants[0], name: 'GLBA Privacy Training 2025', category: 'GLBA_PRIVACY', frequency: 'ANNUAL', required: true, status: 'INCOMPLETE', dueDate: '2025-06-30' },
    { participant: createdParticipants[0], name: 'Fair Lending Training 2025', category: 'FAIR_LENDING', frequency: 'ANNUAL', required: true, status: 'COMPLETE', completedDate: '2025-03-15', score: 95 },
    { participant: createdParticipants[0], name: 'TRID Training 2025', category: 'TRID', frequency: 'ANNUAL', required: true, status: 'COMPLETE', completedDate: '2025-02-20', score: 88 },
    { participant: createdParticipants[0], name: 'SAFE Act Training 2025', category: 'SAFE_ACT', frequency: 'ANNUAL', required: true, status: 'COMPLETE', completedDate: '2025-01-10', score: 92 },
    { participant: createdParticipants[0], name: 'LO Comp Rule Training', category: 'LO_COMP_RULE', frequency: 'ANNUAL', required: true, status: 'COMPLETE', completedDate: '2025-02-05', score: 90 },
    { participant: createdParticipants[0], name: 'Code of Conduct Training', category: 'CODE_OF_CONDUCT', frequency: 'ANNUAL', required: true, status: 'COMPLETE', completedDate: '2025-01-15', score: 100 },
    { participant: createdParticipants[0], name: 'State-Specific Training - AZ', category: 'STATE_SPECIFIC', frequency: 'ANNUAL', required: true, status: 'COMPLETE', completedDate: '2025-03-01', score: 85 },

    // Sarah Johnson - All complete
    { participant: createdParticipants[1], name: 'AML/BSA Annual Training 2025', category: 'AML_BSA', frequency: 'ANNUAL', required: true, status: 'COMPLETE', completedDate: '2025-01-20', score: 98 },
    { participant: createdParticipants[1], name: 'GLBA Privacy Training 2025', category: 'GLBA_PRIVACY', frequency: 'ANNUAL', required: true, status: 'COMPLETE', completedDate: '2025-01-25', score: 95 },
    { participant: createdParticipants[1], name: 'Fair Lending Training 2025', category: 'FAIR_LENDING', frequency: 'ANNUAL', required: true, status: 'COMPLETE', completedDate: '2025-02-10', score: 97 },
    { participant: createdParticipants[1], name: 'TRID Training 2025', category: 'TRID', frequency: 'ANNUAL', required: true, status: 'COMPLETE', completedDate: '2025-02-15', score: 96 },
    { participant: createdParticipants[1], name: 'SAFE Act Training 2025', category: 'SAFE_ACT', frequency: 'ANNUAL', required: true, status: 'COMPLETE', completedDate: '2025-01-12', score: 94 },
    { participant: createdParticipants[1], name: 'LO Comp Rule Training', category: 'LO_COMP_RULE', frequency: 'ANNUAL', required: true, status: 'COMPLETE', completedDate: '2025-02-01', score: 92 },
    { participant: createdParticipants[1], name: 'Code of Conduct Training', category: 'CODE_OF_CONDUCT', frequency: 'ANNUAL', required: true, status: 'COMPLETE', completedDate: '2025-01-08', score: 100 },
    { participant: createdParticipants[1], name: 'State-Specific Training - TX', category: 'STATE_SPECIFIC', frequency: 'ANNUAL', required: true, status: 'COMPLETE', completedDate: '2025-03-05', score: 89 },

    // Michael Chen - New hire, all onboarding complete
    { participant: createdParticipants[2], name: 'AML/BSA Onboarding Training', category: 'AML_BSA', frequency: 'ONBOARDING', required: true, status: 'COMPLETE', completedDate: '2025-01-15', score: 92 },
    { participant: createdParticipants[2], name: 'GLBA Privacy Onboarding', category: 'GLBA_PRIVACY', frequency: 'ONBOARDING', required: true, status: 'COMPLETE', completedDate: '2025-01-18', score: 88 },
    { participant: createdParticipants[2], name: 'Fair Lending Basics', category: 'FAIR_LENDING', frequency: 'ONBOARDING', required: true, status: 'COMPLETE', completedDate: '2025-01-20', score: 90 },
    { participant: createdParticipants[2], name: 'TRID Overview', category: 'TRID', frequency: 'ONBOARDING', required: true, status: 'COMPLETE', completedDate: '2025-01-22', score: 85 },
    { participant: createdParticipants[2], name: 'Code of Conduct', category: 'CODE_OF_CONDUCT', frequency: 'ONBOARDING', required: true, status: 'COMPLETE', completedDate: '2025-01-10', score: 100 },
    { participant: createdParticipants[2], name: 'QC/QA Training', category: 'QC_QA', frequency: 'ONBOARDING', required: true, status: 'COMPLETE', completedDate: '2025-01-25', score: 87 },
    { participant: createdParticipants[2], name: 'State-Specific - AZ', category: 'STATE_SPECIFIC', frequency: 'ONBOARDING', required: true, status: 'COMPLETE', completedDate: '2025-01-28', score: 91 },

    // Emily Rodriguez - Missing one
    { participant: createdParticipants[3], name: 'AML/BSA Annual Training 2025', category: 'AML_BSA', frequency: 'ANNUAL', required: true, status: 'COMPLETE', completedDate: '2025-02-01', score: 96 },
    { participant: createdParticipants[3], name: 'GLBA Privacy Training 2025', category: 'GLBA_PRIVACY', frequency: 'ANNUAL', required: true, status: 'COMPLETE', completedDate: '2025-02-05', score: 94 },
    { participant: createdParticipants[3], name: 'Fair Lending Training 2025', category: 'FAIR_LENDING', frequency: 'ANNUAL', required: true, status: 'COMPLETE', completedDate: '2025-02-10', score: 95 },
    { participant: createdParticipants[3], name: 'TRID Training 2025', category: 'TRID', frequency: 'ANNUAL', required: true, status: 'COMPLETE', completedDate: '2025-02-15', score: 93 },
    { participant: createdParticipants[3], name: 'HMDA Training 2025', category: 'HMDA', frequency: 'ANNUAL', required: true, status: 'INCOMPLETE', dueDate: '2025-06-30' },
    { participant: createdParticipants[3], name: 'Code of Conduct Training', category: 'CODE_OF_CONDUCT', frequency: 'ANNUAL', required: true, status: 'COMPLETE', completedDate: '2025-01-20', score: 100 },
    { participant: createdParticipants[3], name: 'QC/QA Training 2025', category: 'QC_QA', frequency: 'ANNUAL', required: true, status: 'COMPLETE', completedDate: '2025-03-01', score: 89 },

    // David Thompson - Compliance role, fewer trainings
    { participant: createdParticipants[4], name: 'AML/BSA Advanced Training 2025', category: 'AML_BSA', frequency: 'ANNUAL', required: true, status: 'COMPLETE', completedDate: '2025-01-15', score: 98 },
    { participant: createdParticipants[4], name: 'GLBA Privacy Advanced', category: 'GLBA_PRIVACY', frequency: 'ANNUAL', required: true, status: 'COMPLETE', completedDate: '2025-01-20', score: 97 },
    { participant: createdParticipants[4], name: 'Fair Lending Advanced', category: 'FAIR_LENDING', frequency: 'ANNUAL', required: true, status: 'COMPLETE', completedDate: '2025-02-01', score: 99 },
    { participant: createdParticipants[4], name: 'Regulatory Updates 2025', category: 'GENERAL_COMPLIANCE', frequency: 'ANNUAL', required: true, status: 'COMPLETE', completedDate: '2025-02-10', score: 96 },
    { participant: createdParticipants[4], name: 'Code of Conduct Training', category: 'CODE_OF_CONDUCT', frequency: 'ANNUAL', required: true, status: 'COMPLETE', completedDate: '2025-01-10', score: 100 },
  ]

  for (const tr of trainingRecords) {
    await prisma.training_audit_records.create({
      data: {
        audit_id: audit.id,
        participant_id: tr.participant.id,
        training_name: tr.name,
        training_category: tr.category as any,
        required_frequency: tr.frequency as any,
        is_required: tr.required,
        assigned_date: new Date('2025-01-01'),
        due_date: tr.dueDate ? new Date(tr.dueDate) : new Date('2025-06-30'),
        completed_date: tr.completedDate ? new Date(tr.completedDate) : null,
        status: tr.status as any,
        score: tr.score || null,
        version_label: 'v2025.1',
      },
    })
  }
  console.log(`  ✅ Created ${trainingRecords.length} training records`)

  // Create findings
  const findings = [
    {
      category: 'NONCOMPLIANCE',
      severity: 'HIGH',
      title: 'Missing AML/BSA Training for Loan Officer',
      description: 'John Smith (Loan Officer) has not completed required AML/BSA Annual Training for 2025. This is a critical regulatory requirement for all loan officers.',
      reg_citation: 'BSA/AML Examination Manual - Training Component',
      policy_ref: 'Training Policy §4.1 - Annual AML/BSA Training',
      control_impact: 'Failure to complete required AML/BSA training creates regulatory risk and potential examination findings.',
      recommendation: 'Immediate remediation required. John Smith must complete AML/BSA training within 30 days. Implement automated tracking to prevent future occurrences.',
      participant_id: createdParticipants[0].id,
      resolved: false,
    },
    {
      category: 'NONCOMPLIANCE',
      severity: 'MODERATE',
      title: 'Missing GLBA Privacy Training',
      description: 'John Smith (Loan Officer) has not completed required GLBA Privacy Training for 2025.',
      reg_citation: 'GLBA Privacy Rule - Training Requirements',
      policy_ref: 'Training Policy §4.2 - GLBA Training',
      control_impact: 'GLBA training gaps may result in privacy compliance issues.',
      recommendation: 'Complete GLBA Privacy Training within 30 days. Review training assignment process to ensure all required trainings are properly assigned.',
      participant_id: createdParticipants[0].id,
      resolved: false,
    },
    {
      category: 'DOCUMENTATION_GAP',
      severity: 'LOW',
      title: 'Training Completion Certificates Not Centralized',
      description: 'Training completion certificates are stored in multiple locations (LMS, email, paper files). No centralized repository for audit purposes.',
      policy_ref: 'Training Policy §5.2 - Documentation Requirements',
      control_impact: 'Makes audit and examination preparation more difficult. Risk of missing documentation during regulatory reviews.',
      recommendation: 'Implement centralized document repository for all training certificates. Consider integrating with LMS system for automatic certificate storage.',
      resolved: false,
    },
  ]

  for (const f of findings) {
    await prisma.training_audit_findings.create({
      data: {
        audit_id: audit.id,
        category: f.category as any,
        severity: f.severity as any,
        title: f.title,
        description: f.description,
        reg_citation: f.reg_citation,
        policy_ref: f.policy_ref,
        control_impact: f.control_impact,
        recommendation: f.recommendation,
        participant_id: f.participant_id,
        resolved: f.resolved,
      },
    })
  }
  console.log(`  ✅ Created ${findings.length} findings`)

  // Create governance review
  await prisma.training_audit_governance.create({
    data: {
      audit_id: audit.id,
      has_training_policy: true,
      training_policy_adequate: true,
      training_policy_comments: 'Training policy is comprehensive and covers all regulatory requirements. Policy is reviewed annually and updated as needed.',
      has_annual_training_plan: true,
      plan_covers_reg_requirements: true,
      annual_plan_comments: 'Annual training plan covers AML/BSA, GLBA, Fair Lending, TRID, SAFE Act, and other required trainings. Plan is role-based and updated quarterly.',
      has_role_based_matrix: true,
      role_matrix_comments: 'Role-based training matrix clearly defines required trainings for each role (LO, Processor, Underwriter, Compliance). Matrix is maintained and updated.',
      uses_lms_or_tracking_system: true,
      tracking_system_comments: 'Company uses LMS system for training delivery and tracking. System provides completion reports and reminders. Integration with HR system could be improved.',
      has_escalation_process: true,
      escalation_comments: 'Escalation process exists but could be more automated. Currently relies on manual follow-up for overdue trainings.',
      program_reviewed_annually: true,
      last_review_date: new Date('2024-12-15'),
      governance_overall_comments: 'Overall governance structure is adequate. Training program is well-documented and generally compliant. Recommendations focus on automation and process improvements.',
    },
  })
  console.log(`  ✅ Created governance review`)

  // Create sample documents (note: these won't have actual files, just records)
  const documents = [
    {
      type: 'TRAINING_POLICY',
      label: 'Training Policy - Effective 2025-01-01',
      url: 'https://example.com/training-policy-2025.pdf',
      notes: 'Current training policy document',
    },
    {
      type: 'ANNUAL_TRAINING_PLAN',
      label: 'Annual Training Plan 2025',
      url: 'https://example.com/annual-training-plan-2025.pdf',
      notes: 'Comprehensive annual training plan covering all regulatory requirements',
    },
    {
      type: 'ROLE_TRAINING_MATRIX',
      label: 'Role-Based Training Matrix 2025',
      url: 'https://example.com/role-training-matrix-2025.xlsx',
      notes: 'Matrix defining required trainings by role',
    },
    {
      type: 'LMS_EXPORT',
      label: 'LMS Training Completion Report - Q1 2025',
      url: 'https://example.com/lms-export-q1-2025.csv',
      notes: 'Export from LMS system showing training completions',
    },
  ]

  for (const d of documents) {
    await prisma.training_audit_documents.create({
      data: {
        audit_id: audit.id,
        type: d.type as any,
        label: d.label,
        url: d.url,
        notes: d.notes,
      },
    })
  }
  console.log(`  ✅ Created ${documents.length} document records`)

  console.log('\n✅ Training Audit seed completed successfully!')
  console.log(`\n📊 Summary:`)
  console.log(`   - Audit: ${audit.name}`)
  console.log(`   - Participants: ${participants.length}`)
  console.log(`   - Training Records: ${trainingRecords.length}`)
  console.log(`   - Findings: ${findings.length}`)
  console.log(`   - Documents: ${documents.length}`)
  console.log(`\n🔗 View the audit at: /clients/${client.id}/training-audits/${audit.id}`)
}

main()
  .catch((e) => {
    console.error('❌ Error seeding:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

