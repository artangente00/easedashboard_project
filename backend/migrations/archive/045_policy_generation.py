"""045 — Policy generation system

Adds policy questions bank, templates registry, client answers,
generation packages, and policy documents tables.

Revision ID: 045
Revises: 044
Create Date: 2026-03-02
"""
from alembic import op

revision = '045'
down_revision = '044'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # ── Policy questions bank ─────────────────────────────────────────────────
    op.execute("""
        CREATE TABLE IF NOT EXISTS policy_questions (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            code VARCHAR(20) NOT NULL UNIQUE,
            question_text TEXT NOT NULL,
            question_type VARCHAR(50) NOT NULL,
            options JSONB,
            scope VARCHAR(50) NOT NULL,
            pool VARCHAR(50) NOT NULL,
            template_ids JSONB,
            display_order INTEGER DEFAULT 0,
            is_required BOOLEAN DEFAULT FALSE,
            help_text TEXT,
            drives_placeholder VARCHAR(255),
            drives_clause_rule TEXT,
            shared_question_ref VARCHAR(20),
            is_active BOOLEAN DEFAULT TRUE,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            deleted_at TIMESTAMPTZ
        )
    """)

    # ── Policy templates registry ─────────────────────────────────────────────
    # Drop and recreate if exists with wrong schema (seed-only table, no user data)
    op.execute("DROP TABLE IF EXISTS policy_templates CASCADE")
    op.execute("""
        CREATE TABLE policy_templates (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            code VARCHAR(20) NOT NULL UNIQUE,
            name VARCHAR(255) NOT NULL,
            pool VARCHAR(50) NOT NULL DEFAULT 'broker',
            s3_key VARCHAR(500) NOT NULL DEFAULT '',
            version INTEGER DEFAULT 1,
            is_active BOOLEAN DEFAULT TRUE,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            deleted_at TIMESTAMPTZ
        )
    """)

    # ── Client questionnaire answers ──────────────────────────────────────────
    op.execute("""
        CREATE TABLE IF NOT EXISTS client_policy_answers (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            question_code VARCHAR(20) NOT NULL,
            answer JSONB NOT NULL,
            updated_at TIMESTAMPTZ DEFAULT NOW(),
            updated_by UUID,
            UNIQUE(client_id, question_code)
        )
    """)

    # ── Generation packages ───────────────────────────────────────────────────
    op.execute("""
        CREATE TABLE IF NOT EXISTS client_policy_packages (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            pool VARCHAR(50) NOT NULL,
            status VARCHAR(50) DEFAULT 'pending',
            policy_codes JSONB DEFAULT '[]',
            generated_at TIMESTAMPTZ,
            generated_by UUID,
            s3_zip_key VARCHAR(500),
            error_message TEXT,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            deleted_at TIMESTAMPTZ
        )
    """)

    # ── Individual policy documents ───────────────────────────────────────────
    op.execute("""
        CREATE TABLE IF NOT EXISTS client_policy_documents (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            package_id UUID NOT NULL REFERENCES client_policy_packages(id) ON DELETE CASCADE,
            client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
            policy_code VARCHAR(20) NOT NULL,
            policy_name VARCHAR(255) NOT NULL,
            status VARCHAR(50) DEFAULT 'draft',
            s3_key VARCHAR(500),
            version INTEGER DEFAULT 1,
            approved_by UUID,
            approved_at TIMESTAMPTZ,
            published_at TIMESTAMPTZ,
            revoked_at TIMESTAMPTZ,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            deleted_at TIMESTAMPTZ
        )
    """)

    # ── Indexes ───────────────────────────────────────────────────────────────
    op.execute("""
        CREATE INDEX IF NOT EXISTS idx_client_policy_answers_client_id
            ON client_policy_answers(client_id)
    """)
    op.execute("""
        CREATE INDEX IF NOT EXISTS idx_client_policy_packages_client_id
            ON client_policy_packages(client_id)
    """)
    op.execute("""
        CREATE INDEX IF NOT EXISTS idx_client_policy_documents_client_id
            ON client_policy_documents(client_id)
    """)
    op.execute("""
        CREATE INDEX IF NOT EXISTS idx_client_policy_documents_package_id
            ON client_policy_documents(package_id)
    """)
    op.execute("""
        CREATE INDEX IF NOT EXISTS idx_client_policy_documents_status
            ON client_policy_documents(status)
    """)

    # ── Seed policy questions ─────────────────────────────────────────────────
    op.execute("""
        INSERT INTO policy_questions
            (code, question_text, question_type, options, scope, pool,
             template_ids, display_order, is_required, help_text,
             drives_placeholder, drives_clause_rule, is_active)
        VALUES
        ('SQ-001', 'What is the name of your Designated Compliance Person?', 'text',
         NULL, 'shared', 'both', NULL, 1, TRUE,
         'This may be your CCO, CEO, or another person designated to oversee compliance. Full legal name as it should appear on policy documents.',
         'compliance_officer_name', NULL, TRUE),

        ('SQ-007A', 'What is the Designated Compliance Person''s title?', 'single_select',
         '["Chief Compliance Officer (CCO)","Chief Executive Officer (CEO)","President","Chief Operating Officer (COO)","Compliance Manager","Compliance Director","Vice President of Compliance","General Counsel","Other"]',
         'shared', 'both', NULL, 2, TRUE,
         'Select the role/title of the person designated to oversee compliance.',
         'compliance_officer_title', NULL, TRUE),

        ('SQ-002', 'What is the Designated Compliance Person''s email address?', 'text',
         NULL, 'shared', 'both', NULL, 3, TRUE,
         'This will appear in policy contact sections.',
         'compliance_officer_email', NULL, TRUE),

        ('SQ-003', 'What is the Designated Compliance Person''s phone number?', 'text',
         NULL, 'shared', 'both', NULL, 4, TRUE,
         'Include area code. Format: (555) 555-5555',
         'compliance_officer_phone', NULL, TRUE),

        ('SQ-008', 'Does your company have branch offices?', 'boolean',
         NULL, 'shared', 'both', NULL, 8, TRUE,
         'Select Yes if you operate from more than one location.',
         NULL, 'Include branch office oversight sections when True.', TRUE),

        ('SQ-009', 'How many branch offices does your company operate?', 'number',
         NULL, 'shared', 'both', NULL, 9, FALSE,
         'Enter 0 if headquarters only.',
         'branch_count', NULL, TRUE),

        ('SQ-010', 'What is your company''s primary line of business?', 'single_select',
         '["Residential Mortgage Lending","Commercial Mortgage Lending","Both Residential and Commercial","Other"]',
         'shared', 'both', NULL, 10, TRUE, NULL,
         'primary_business_line', 'Include commercial clauses when ''Commercial'' or ''Both'' is selected.', TRUE),

        ('SQ-011', 'Which loan products does your company originate?', 'multi_select',
         '["Conventional","FHA","VA","USDA","Jumbo","Non-QM","Reverse Mortgage","Home Equity / HELOC","Construction"]',
         'shared', 'both', NULL, 11, TRUE,
         'Select all that apply.',
         NULL, 'Include product-specific clauses for each selected product.', TRUE),

        ('SQ-012', 'What is your approximate annual loan origination volume?', 'single_select',
         '["Under 100 loans","100-500 loans","501-1,000 loans","1,001-5,000 loans","Over 5,000 loans"]',
         'shared', 'both', NULL, 12, TRUE,
         'Approximate volume for the most recent 12 months.',
         NULL, 'Higher volumes require enhanced QC and BSA procedures.', TRUE),

        ('SQ-013', 'Does your company use a Loan Origination System (LOS)?', 'boolean',
         NULL, 'shared', 'both', NULL, 13, TRUE, NULL, NULL, NULL, TRUE),

        ('SQ-014', 'Which LOS platform do you use?', 'single_select',
         '["Encompass (ICE Mortgage Technology)","Byte Pro / LoanDepot","Calyx Point / Path","Arive","MortgageBot","Manual","Other","N/A"]',
         'shared', 'both', NULL, 14, FALSE, NULL,
         'los_platform', NULL, TRUE),

        ('SQ-015', 'Does your company have a written Information Security Program?', 'boolean',
         NULL, 'shared', 'both', NULL, 15, TRUE,
         'Required by GLBA Safeguards Rule.',
         NULL, 'If No, include recommendation clause for establishing ISP.', TRUE),

        ('SQ-016', 'Does your company conduct annual risk assessments?', 'boolean',
         NULL, 'shared', 'both', NULL, 16, TRUE, NULL,
         NULL, 'If No, include enhanced risk assessment requirements.', TRUE),

        ('SQ-017', 'When was your last regulatory examination?', 'date',
         NULL, 'shared', 'both', NULL, 17, FALSE,
         'Most recent state or federal examination date.',
         'last_exam_date', NULL, TRUE),

        ('SQ-018', 'Were there findings or corrective actions from the last examination?', 'boolean',
         NULL, 'shared', 'both', NULL, 18, FALSE, NULL,
         NULL, 'If Yes, include corrective action monitoring clauses.', TRUE),

        ('SQ-019', 'Does your company use third-party vendors for loan processing?', 'boolean',
         NULL, 'shared', 'both', NULL, 19, TRUE, NULL,
         NULL, 'If Yes, include vendor oversight and due diligence requirements.', TRUE),

        ('SQ-020', 'Does your company have a disaster recovery / business continuity plan?', 'boolean',
         NULL, 'shared', 'both', NULL, 20, TRUE, NULL,
         NULL, 'If No, include enhanced BCP requirements.', TRUE),

        ('SQ-022', 'Does your company originate loans to military service members?', 'boolean',
         NULL, 'shared', 'both', NULL, 22, TRUE,
         'Triggers Military Lending Act requirements.',
         NULL, 'If Yes, include MLA compliance sections.', TRUE),

        ('SQ-023', 'Does your company maintain social media accounts for marketing?', 'boolean',
         NULL, 'shared', 'both', NULL, 23, TRUE, NULL,
         NULL, 'If Yes, include social media compliance sections.', TRUE),

        ('SQ-024', 'Does your company have a written whistleblower/ethics hotline?', 'boolean',
         NULL, 'shared', 'both', NULL, 24, TRUE, NULL,
         NULL, 'If No, include recommendation for establishing reporting channel.', TRUE),

        ('SQ-025', 'What is the effective date for these policies?', 'date',
         NULL, 'shared', 'both', NULL, 25, TRUE,
         'The date from which these policies take effect.',
         'policy_effective_date', NULL, TRUE),

        ('SQ-026', 'Who should be listed as the policy approver / senior officer?', 'text',
         NULL, 'shared', 'both', NULL, 26, TRUE,
         'Usually the CEO, President, or Board Chair.',
         'policy_approver_name', NULL, TRUE),

        ('SQ-027', 'What is the policy approver''s title?', 'text',
         NULL, 'shared', 'both', NULL, 27, TRUE, NULL,
         'policy_approver_title', NULL, TRUE),

        ('SQ-028', 'Does your company operate in any states with specific anti-predatory lending laws?', 'boolean',
         NULL, 'shared', 'both', NULL, 28, TRUE,
         'Examples: NY, NJ, MA, CA, OH have enhanced state requirements.',
         NULL, 'If Yes, include state-specific regulatory compliance sections.', TRUE),

        ('SQ-029', 'Who is responsible for BSA/AML compliance?', 'single_select',
         '["(Same as Designated Compliance Person)","Other — enter name"]',
         'shared', 'both', NULL, 29, TRUE,
         'Select the Designated Compliance Person if they also serve as BSA Officer, or choose Other.',
         'bsa_officer_name', NULL, TRUE),

        ('SQ-030', 'What is the BSA/AML Officer''s title?', 'single_select',
         '["CEO/Owner (dual-hat)","Chief Compliance Officer (CCO)","Chief Operating Officer (COO)","Dedicated BSA Officer","Outsourced (third-party compliance provider)","Other"]',
         'shared', 'both', NULL, 30, TRUE,
         'This determines how BSA oversight sections are worded across all BSA-related policies.',
         'bsa_officer_title', 'Select the clause variant matching the BSA officer''s organizational role.', TRUE),

        ('SQ-031', 'Who is the designated Privacy Officer (GLBA)?', 'single_select',
         '["(Same as Designated Compliance Person)","Other — enter name"]',
         'shared', 'both', NULL, 31, FALSE,
         'If the same person as the Designated Compliance Person, select that option.',
         'privacy_officer_name', NULL, TRUE),

        ('SQ-032', 'Who is responsible for Quality Control oversight?', 'single_select',
         '["(Same as Designated Compliance Person)","CEO/Owner","Other — enter name"]',
         'shared', 'both', NULL, 32, TRUE,
         'Person who oversees the QC audit program.',
         'qc_manager_name', NULL, TRUE),

        ('SQ-033', 'Who coordinates employee training programs?', 'single_select',
         '["(Same as Designated Compliance Person)","HR/Operations Manager","Outsourced","Other — enter name"]',
         'shared', 'both', NULL, 33, FALSE,
         'If different from the Designated Compliance Person.',
         'training_coordinator', NULL, TRUE),

        ('SQ-034', 'Who is responsible for Vendor Oversight?', 'single_select',
         '["(Same as Designated Compliance Person)","CEO/Owner","Department leaders individually","Other — enter name"]',
         'shared', 'both', NULL, 34, FALSE,
         'Person who manages third-party vendor relationships and due diligence.',
         'vendor_manager_name', NULL, TRUE),

        ('SQ-035', 'Who serves as Complaint Coordinator?', 'single_select',
         '["(Same as Designated Compliance Person)","Operations Manager","Other — enter name"]',
         'shared', 'both', NULL, 35, FALSE,
         'Person who receives and tracks consumer complaints.',
         'complaint_coordinator_name', NULL, TRUE),

        ('SQ-036', 'Who is the designated AI Policy Owner?', 'single_select',
         '["(Same as Designated Compliance Person)","CEO/Owner","IT Manager","Other — enter name"]',
         'shared', 'both', NULL, 36, FALSE,
         'Person responsible for AI policy oversight and tool approval.',
         'ai_oversight_name', NULL, TRUE),

        ('SQ-036A', 'What is the AI Policy Owner''s title?', 'single_select',
         '["Broker Owner","Chief Compliance Officer","Chief Executive Officer","IT Director","Other"]',
         'shared', 'both', NULL, 37, FALSE, NULL,
         'ai_oversight_title', NULL, TRUE),

        ('SQ-037', 'Who is the Disaster Recovery Leader?', 'single_select',
         '["CEO/Owner","(Same as Designated Compliance Person)","IT Manager","Other — enter name"]',
         'shared', 'both', NULL, 38, FALSE,
         'Person who leads the disaster recovery / business continuity response.',
         'dr_leader_name', NULL, TRUE),

        ('SQ-038', 'What is your company''s primary operating model?', 'single_select',
         '["Mortgage Broker Only","Correspondent Lender","Direct/Retail Lender","Mini-Correspondent","Hybrid (Broker + Correspondent)","Multi-Channel (Retail + Wholesale + Correspondent)"]',
         'shared', 'both', NULL, 39, TRUE,
         'This is the single most impactful question — it determines how policies are worded.',
         'operating_model', 'Select the clause variant matching the company''s origination model.', TRUE),

        ('SQ-039', 'Does your company service any loans after closing?', 'single_select',
         '["No — all loans sold servicing released","Yes — retains servicing on some or all loans","Yes — interim servicing only (transfers within 60 days)","Not applicable (broker)"]',
         'shared', 'both', NULL, 40, TRUE,
         'Determines servicing-related compliance sections.',
         'servicing_model', 'Include servicing compliance sections when company retains or interim-services loans.', TRUE),

        ('SQ-040', 'What is your company''s staffing model for loan originators?', 'single_select',
         '["W-2 employees only","1099 independent contractors only","Hybrid (both W-2 and 1099)"]',
         'shared', 'both', NULL, 41, TRUE,
         'Determines LO compensation structure and supervision requirements.',
         'staffing_model', 'Include IC-specific supervision and compensation sections when 1099 or Hybrid.', TRUE),

        ('SQ-041', 'What is your company''s QC/audit model?', 'single_select',
         '["In-house QC program","Third-party QC vendor","Hybrid (in-house + third-party)","No formal QC program yet"]',
         'shared', 'both', NULL, 42, TRUE,
         'Determines how Assessment/QC sections are worded across all policies.',
         'qc_audit_model', 'Select appropriate QC/assessment clause based on whether QC is in-house, outsourced, or hybrid.', TRUE),

        ('SQ-042', 'What is your company''s compliance consulting model?', 'single_select',
         '["Internal compliance team only","Third-party compliance consultant","Hybrid (internal + outsourced support)"]',
         'shared', 'both', NULL, 43, TRUE,
         'Determines how the Oversight sections are worded across all policies.',
         'compliance_consulting_model', 'Select appropriate oversight clause based on consulting model.', TRUE),

        ('TQ-028', 'Does your company originate Non-QM loans?', 'boolean',
         NULL, 'template_specific', 'both', '["BR-022"]', 1, TRUE, NULL,
         NULL, 'If Yes, include Non-QM underwriting and documentation standards.', TRUE),

        ('TQ-029', 'What is your maximum DTI ratio for QM loans?', 'single_select',
         '["43%","45%","50%","Per AUS findings"]',
         'template_specific', 'both', '["BR-022"]', 2, TRUE,
         'For General QM, Appendix Q standards no longer apply.',
         'max_dti_ratio', NULL, TRUE)

        ON CONFLICT (code) DO UPDATE SET
            question_text = EXCLUDED.question_text,
            question_type = EXCLUDED.question_type,
            options = EXCLUDED.options,
            scope = EXCLUDED.scope,
            pool = EXCLUDED.pool,
            template_ids = EXCLUDED.template_ids,
            display_order = EXCLUDED.display_order,
            is_required = EXCLUDED.is_required,
            help_text = EXCLUDED.help_text,
            drives_placeholder = EXCLUDED.drives_placeholder,
            drives_clause_rule = EXCLUDED.drives_clause_rule,
            is_active = EXCLUDED.is_active
    """)

    # ── Seed policy templates from S3 ─────────────────────────────────────────
    op.execute("""
        INSERT INTO policy_templates (code, name, pool, s3_key, version, is_active)
        VALUES
        ('BR-001', 'Ability to Repay QM Policy', 'broker', 'templates/BR-001/v4/BR-001_Ability_to_Repay_QM_Policy_TEMPLATE.docx', 4, TRUE),
        ('BR-002', 'Appraisal Independence Policy', 'broker', 'templates/BR-002/v5/BR-002_Appraisal_Independence_Policy_TEMPLATE.docx', 5, TRUE),
        ('BR-003', 'ARM Loan Policy', 'broker', 'templates/BR-003/v4/BR-003_ARM_Loan_Policy_TEMPLATE.docx', 4, TRUE),
        ('BR-004', 'Business Plan', 'broker', 'templates/BR-004/v2/BR-004_Business_Plan_TEMPLATE.docx', 2, TRUE),
        ('BR-006', 'Branch Office Requirement Policy', 'broker', 'templates/BR-006/v3/BR-006_Branch_Office_Requirement_Policy_TEMPLATE.docx', 3, TRUE),
        ('BR-007', 'Clean Desk Policy', 'broker', 'templates/BR-007/v2/BR-007_Clean_Desk_Policy_TEMPLATE.docx', 2, TRUE),
        ('BR-008', 'LO Compensation Policy', 'broker', 'templates/BR-008/v2/BR-008_LO_Compensation_Policy_TEMPLATE.docx', 2, TRUE),
        ('BR-009', 'Complaint Resolution Procedure', 'broker', 'templates/BR-009/v2/BR-009_Complaint_Resolution_Procedure_TEMPLATE.docx', 2, TRUE),
        ('BR-010', 'Compliance Management System Policy', 'broker', 'templates/BR-010/v2/BR-010_Compliance_Management_System_Policy_TEMPLATE.docx', 2, TRUE),
        ('BR-011', 'Disaster Recovery Policy', 'broker', 'templates/BR-011/v2/BR-011_Disaster_Recovery_Policy_TEMPLATE.docx', 2, TRUE),
        ('BR-012', 'ECOA Policy', 'broker', 'templates/BR-012/v2/BR-012_ECOA_Policy_TEMPLATE.docx', 2, TRUE),
        ('BR-013', 'Quality Control Plan', 'broker', 'templates/BR-013/v2/BR-013_Quality_Control_Plan_TEMPLATE.docx', 2, TRUE),
        ('BR-014', 'FCRA Policy', 'broker', 'templates/BR-014/v2/BR-014_FCRA_Policy_TEMPLATE.docx', 2, TRUE),
        ('BR-015', 'Fair Lending Policy', 'broker', 'templates/BR-015/v2/BR-015_Fair_Lending_Policy_TEMPLATE.docx', 2, TRUE),
        ('BR-016', 'GLBA IT Security Privacy Policy', 'broker', 'templates/BR-016/v2/BR-016_GLBA_IT_Security_Privacy_Policy_TEMPLATE.docx', 2, TRUE),
        ('BR-017', 'High-Cost Policy', 'broker', 'templates/BR-017/v2/BR-017_High-Cost_Policy_TEMPLATE.docx', 2, TRUE),
        ('BR-018', 'HPML Policy', 'broker', 'templates/BR-018/v2/BR-018_HPML_Policy_TEMPLATE.docx', 2, TRUE),
        ('BR-019', 'Hiring Policy', 'broker', 'templates/BR-019/v2/BR-019_Hiring_Policy_TEMPLATE.docx', 2, TRUE),
        ('BR-020', 'Homeowners Protection Act Policy', 'broker', 'templates/BR-020/v2/BR-020_Homeowners_Protection_Act_Policy_TEMPLATE.docx', 2, TRUE),
        ('BR-021', 'Marketing Compliance Policy', 'broker', 'templates/BR-021/v2/BR-021_Marketing_Compliance_Policy_TEMPLATE.docx', 2, TRUE),
        ('BR-022', 'ATR QM Policy', 'broker', 'templates/BR-022/v3/BR-001_Ability_to_Repay_QM_Policy_TEMPLATE.docx', 3, TRUE),
        ('BR-023', 'Money Laundering Red Flags', 'broker', 'templates/BR-023/v2/BR-023_Money_Laundering_Red_Flags_TEMPLATE.docx', 2, TRUE),
        ('BR-024', 'MDIA Policy', 'broker', 'templates/BR-024/v2/BR-024_MDIA_Policy_TEMPLATE.docx', 2, TRUE),
        ('BR-025', 'Origination Process', 'broker', 'templates/BR-025/v2/BR-025_Origination_Process_TEMPLATE.docx', 2, TRUE),
        ('BR-026', 'RESPA Policy', 'broker', 'templates/BR-026/v2/BR-026_RESPA_Policy_TEMPLATE.docx', 2, TRUE),
        ('BR-027', 'Record Retention Policy', 'broker', 'templates/BR-027/v2/BR-027_Record_Retention_Policy_TEMPLATE.docx', 2, TRUE),
        ('BR-028', 'SAFE Policy', 'broker', 'templates/BR-028/v2/BR-028_SAFE_Policy_TEMPLATE.docx', 2, TRUE),
        ('BR-029', 'Training Policy', 'broker', 'templates/BR-029/v2/BR-029_Training_Policy_TEMPLATE.docx', 2, TRUE),
        ('BR-030', 'TCPA Compliance Policy', 'broker', 'templates/BR-030/v2/BR-030_TCPA_Compliance_Policy_TEMPLATE.docx', 2, TRUE),
        ('BR-031', 'TRID Policy', 'broker', 'templates/BR-031/v2/BR-031_TRID_Policy_TEMPLATE.docx', 2, TRUE),
        ('BR-032', 'Unsolicited Outreach Policy', 'broker', 'templates/BR-032/v2/BR-032_Unsolicited_Outreach_Policy_TEMPLATE.docx', 2, TRUE),
        ('BR-033', 'Vendor Oversight Policy', 'broker', 'templates/BR-033/v2/BR-033_Vendor_Oversight_Policy_TEMPLATE.docx', 2, TRUE),
        ('BR-034', 'BSA AML Policy', 'broker', 'templates/BR-034/v7/BR-034_BSA_AML_Policy_TEMPLATE.docx', 7, TRUE),
        ('BR-035', 'Artificial Intelligence Policy', 'broker', 'templates/BR-035/v3/BR-035_Artificial_Intelligence_Policy_TEMPLATE.docx', 3, TRUE)

        ON CONFLICT (code) DO UPDATE SET
            name = EXCLUDED.name,
            pool = EXCLUDED.pool,
            s3_key = EXCLUDED.s3_key,
            version = EXCLUDED.version,
            is_active = EXCLUDED.is_active
    """)


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS client_policy_documents CASCADE")
    op.execute("DROP TABLE IF EXISTS client_policy_packages CASCADE")
    op.execute("DROP TABLE IF EXISTS client_policy_answers CASCADE")
    op.execute("DROP TABLE IF EXISTS policy_templates CASCADE")
    op.execute("DROP TABLE IF EXISTS policy_questions CASCADE")
