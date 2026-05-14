/**
 * Seed script for LO Compensation Audit
 * 
 * This script creates example LO Comp Audit data for testing.
 * Run with: npx tsx scripts/seed-lo-comp-audit.ts
 * 
 * Prerequisites:
 * - Database must be migrated (run migrations first)
 * - At least one client must exist in the database
 * - At least one user must exist in the database
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding LO Comp Audit data...')

  // Get first client and user
  const client = await prisma.clients.findFirst()
  const user = await prisma.public_users.findFirst()

  if (!client) {
    console.error('❌ No client found. Please create a client first.')
    process.exit(1)
  }

  if (!user) {
    console.error('❌ No user found. Please create a user first.')
    process.exit(1)
  }

  console.log(`📋 Using client: ${client.name} (${client.id})`)
  console.log(`👤 Using lead auditor: ${user.first_name} ${user.last_name} (${user.id})`)

  // Create audit
  const audit = await prisma.lo_comp_audits.create({
    data: {
      client_id: client.id,
      name: 'Q1 2025 LO Comp Audit - Demo',
      period_start: new Date('2025-01-01'),
      period_end: new Date('2025-03-31'),
      pay_period_label: 'Pay period 01/01/2025 - 03/31/2025',
      objective: 'This audit evaluates compliance with the Loan Originator Compensation Rule (12 CFR 1026.36(d)) to ensure that compensation is based solely on loan amount and not on loan terms or conditions.',
      scope_notes: 'Sampled 10 loans from Q1 2025 pay period. Selected loans represent various product types and LO compensation plans.',
      lead_auditor_id: user.id,
      status: 'FINALIZED',
      risk_rating: 'Moderate',
      risk_score: 65,
      sampled_lo_count: 2,
      sampled_loan_count: 3,
      summary_conclusion: 'Overall, the audit found that the company has generally compliant LO compensation practices. However, several areas require attention to ensure full compliance with the LO Comp Rule.',
      key_recommendations: '1. Implement automated variance detection system\n2. Enhance documentation requirements for all compensation events\n3. Conduct quarterly reviews of compensation plans\n4. Provide additional training on LO Comp Rule requirements',
      internal_notes: 'Client was cooperative throughout the audit process. No major violations found, but documentation gaps were identified.',
      client_summary_notes: 'Thank you for your cooperation during this audit. We identified some areas for improvement that will help ensure ongoing compliance.',
      finalized_at: new Date(),
    },
  })

  console.log(`✅ Created audit: ${audit.id}`)

  // Create sample loans
  const loans = await prisma.lo_comp_audit_loans.createMany({
    data: [
      {
        audit_id: audit.id,
        loan_number: 'LN-2025-001',
        lo_name: 'John Smith',
        plan_name_snapshot: 'Standard 150 bps Plan',
        plan_effective_date: new Date('2025-01-01'),
        expected_comp_amount: 4500.00,
        actual_comp_amount: 4500.00,
        variance_amount: 0.00,
        variance_type: 'NONE',
        variance_reason: null,
        variance_permissible: true,
        documentation_complete: true,
      },
      {
        audit_id: audit.id,
        loan_number: 'LN-2025-002',
        lo_name: 'Jane Doe',
        plan_name_snapshot: 'Standard 150 bps Plan',
        plan_effective_date: new Date('2025-01-01'),
        expected_comp_amount: 3750.00,
        actual_comp_amount: 3500.00,
        variance_amount: -250.00,
        variance_type: 'REDUCTION',
        variance_reason: 'LOA_REDUCTION',
        variance_reason_notes: 'Loan amount reduced due to borrower request for lower loan amount',
        variance_permissible: true,
        documentation_complete: true,
      },
      {
        audit_id: audit.id,
        loan_number: 'LN-2025-003',
        lo_name: 'John Smith',
        plan_name_snapshot: 'Standard 150 bps Plan',
        plan_effective_date: new Date('2025-01-01'),
        expected_comp_amount: 6000.00,
        actual_comp_amount: 6000.00,
        variance_amount: 0.00,
        variance_type: 'NONE',
        variance_reason: null,
        variance_permissible: true,
        documentation_complete: true,
      },
    ],
  })

  console.log(`✅ Created ${loans.count} loan entries`)

  // Get loan IDs for findings
  const createdLoans = await prisma.lo_comp_audit_loans.findMany({
    where: { audit_id: audit.id },
  })

  // Create findings
  const findings = await prisma.lo_comp_audit_findings.createMany({
    data: [
      {
        audit_id: audit.id,
        category: 'DOCUMENTATION_GAP',
        severity: 'MODERATE',
        title: 'Missing Compensation Plan Documentation',
        description: 'One sampled loan (LN-2025-002) did not have the compensation plan document attached to the loan file.',
        reg_citation: '12 CFR 1026.36(d)(1)(i)',
        policy_ref: 'Company LO Comp Policy §3.2',
        control_impact: 'Without proper documentation, it is difficult to verify that compensation was calculated correctly and in compliance with the LO Comp Rule.',
        recommendation: 'Ensure all loan files include a copy of the applicable compensation plan that was in effect at the time of loan origination.',
        loan_audit_loan_id: createdLoans[1]?.id,
        resolved: false,
      },
      {
        audit_id: audit.id,
        category: 'GOVERNANCE_ISSUE',
        severity: 'LOW',
        title: 'Compensation Plan Updates Not Documented',
        description: 'The company updated compensation plans during the audit period, but the effective dates and approval process were not clearly documented.',
        policy_ref: 'Company LO Comp Policy §2.1',
        control_impact: 'Lack of clear documentation makes it difficult to track which compensation plan applied to which loans.',
        recommendation: 'Implement a formal process for documenting compensation plan changes, including effective dates and approval documentation.',
        resolved: false,
      },
    ],
  })

  console.log(`✅ Created ${findings.count} findings`)

  // Create compensation events
  const compEvents = await prisma.lo_comp_comp_events.createMany({
    data: [
      {
        audit_id: audit.id,
        lo_name: 'John Smith',
        event_date: new Date('2025-02-15'),
        payroll_reference: 'Pay Period 02/01/2025 - 02/15/2025',
        description: 'Branch Distribution - Q1 Performance',
        amount: 1500.00,
        event_type: 'BRANCH_DISTRIBUTION',
        variance_reason: 'BRANCH_PROFIT_DISTRIBUTION',
        variance_reason_notes: 'Distribution based on branch profitability, not loan terms',
        variance_permissible: true,
      },
      {
        audit_id: audit.id,
        lo_name: 'Jane Doe',
        event_date: new Date('2025-03-01'),
        payroll_reference: 'Pay Period 03/01/2025 - 03/15/2025',
        description: 'Coaching Program Bonus',
        amount: 500.00,
        event_type: 'COACHING_PROGRAM',
        variance_reason: 'COACHING_PROGRAM_COST',
        variance_reason_notes: 'Bonus for completing required training program',
        variance_permissible: true,
      },
    ],
  })

  console.log(`✅ Created ${compEvents.count} compensation events`)

  // Create documents
  const documents = await prisma.lo_comp_audit_documents.createMany({
    data: [
      {
        audit_id: audit.id,
        type: 'LO_COMP_PLAN',
        label: 'Standard 150 bps Plan - Effective 01/01/2025',
        url: 'https://example.com/documents/comp-plan-2025.pdf',
        notes: 'Primary compensation plan for all LOs',
      },
      {
        audit_id: audit.id,
        type: 'PAYROLL_REGISTER',
        label: 'Q1 2025 Payroll Register',
        url: 'https://example.com/documents/payroll-q1-2025.pdf',
        notes: 'Complete payroll register for Q1 2025',
      },
      {
        audit_id: audit.id,
        type: 'PAY_STATEMENT',
        label: 'John Smith - Pay Statement 02/15/2025',
        url: 'https://example.com/documents/pay-stmt-john-smith-0215.pdf',
        lo_name: 'John Smith',
        notes: 'Sample pay statement showing branch distribution',
      },
    ],
  })

  console.log(`✅ Created ${documents.count} documents`)

  console.log('\n✨ Seed data created successfully!')
  console.log(`\n📊 Audit Summary:`)
  console.log(`   - Audit ID: ${audit.id}`)
  console.log(`   - Client: ${client.name}`)
  console.log(`   - Status: ${audit.status}`)
  console.log(`   - Loans: ${loans.count}`)
  console.log(`   - Findings: ${findings.count}`)
  console.log(`   - Comp Events: ${compEvents.count}`)
  console.log(`   - Documents: ${documents.count}`)
}

main()
  .catch((e) => {
    console.error('❌ Error seeding data:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })





