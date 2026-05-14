-- EASE Dashboard v2 — Two-Phase Schema Migration
-- Phase 1: Create enums + tables (no FKs)
-- Phase 2: Add FK constraints via ALTER TABLE

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

DROP TABLE IF EXISTS "loan_audit_cycle_responses" CASCADE;
DROP TABLE IF EXISTS "i9_audit_corrections" CASCADE;
DROP TABLE IF EXISTS "exam_remediation_documents" CASCADE;
DROP TABLE IF EXISTS "audit_actions_log" CASCADE;
DROP TABLE IF EXISTS "training_audit_records" CASCADE;
DROP TABLE IF EXISTS "training_audit_findings" CASCADE;
DROP TABLE IF EXISTS "suspicious_activity_logs" CASCADE;
DROP TABLE IF EXISTS "suspicious_activity_documents" CASCADE;
DROP TABLE IF EXISTS "state_filing_attachments" CASCADE;
DROP TABLE IF EXISTS "state_filing_activities" CASCADE;
DROP TABLE IF EXISTS "mcr_filing_attachments" CASCADE;
DROP TABLE IF EXISTS "mcr_filing_activities" CASCADE;
DROP TABLE IF EXISTS "loan_audit_findings" CASCADE;
DROP TABLE IF EXISTS "loan_audit_checklist_items" CASCADE;
DROP TABLE IF EXISTS "loan_audit_audit_trail" CASCADE;
DROP TABLE IF EXISTS "loan_audit_attachments" CASCADE;
DROP TABLE IF EXISTS "lo_comp_audit_findings" CASCADE;
DROP TABLE IF EXISTS "i9_audit_issues" CASCADE;
DROP TABLE IF EXISTS "exam_remediations" CASCADE;
DROP TABLE IF EXISTS "consumer_complaint_logs" CASCADE;
DROP TABLE IF EXISTS "consumer_complaint_documents" CASCADE;
DROP TABLE IF EXISTS "complaint_audit_findings" CASCADE;
DROP TABLE IF EXISTS "closed_loans" CASCADE;
DROP TABLE IF EXISTS "client_teams" CASCADE;
DROP TABLE IF EXISTS "client_branding_assets" CASCADE;
DROP TABLE IF EXISTS "audit_run_notes" CASCADE;
DROP TABLE IF EXISTS "audit_run_attachments" CASCADE;
DROP TABLE IF EXISTS "audit_reports" CASCADE;
DROP TABLE IF EXISTS "audit_findings" CASCADE;
DROP TABLE IF EXISTS "training_audit_participants" CASCADE;
DROP TABLE IF EXISTS "training_audit_governance" CASCADE;
DROP TABLE IF EXISTS "training_audit_documents" CASCADE;
DROP TABLE IF EXISTS "ticket_attachments" CASCADE;
DROP TABLE IF EXISTS "suspicious_activity_reports" CASCADE;
DROP TABLE IF EXISTS "state_filings" CASCADE;
DROP TABLE IF EXISTS "regulatory_intelligence_tags" CASCADE;
DROP TABLE IF EXISTS "regulatory_intelligence_documents" CASCADE;
DROP TABLE IF EXISTS "ra_service_documents" CASCADE;
DROP TABLE IF EXISTS "mlo_state_licenses" CASCADE;
DROP TABLE IF EXISTS "mlo_licensing_order_documents" CASCADE;
DROP TABLE IF EXISTS "mlo_licensing_order_activities" CASCADE;
DROP TABLE IF EXISTS "mcr_filings" CASCADE;
DROP TABLE IF EXISTS "loan_audits" CASCADE;
DROP TABLE IF EXISTS "lo_comp_comp_events" CASCADE;
DROP TABLE IF EXISTS "lo_comp_audit_loans" CASCADE;
DROP TABLE IF EXISTS "lo_comp_audit_documents" CASCADE;
DROP TABLE IF EXISTS "i9_audit_items" CASCADE;
DROP TABLE IF EXISTS "i9_audit_governance" CASCADE;
DROP TABLE IF EXISTS "i9_audit_documents" CASCADE;
DROP TABLE IF EXISTS "filing_queue" CASCADE;
DROP TABLE IF EXISTS "exam_milestones" CASCADE;
DROP TABLE IF EXISTS "exam_findings" CASCADE;
DROP TABLE IF EXISTS "exam_attachments" CASCADE;
DROP TABLE IF EXISTS "consumer_complaints" CASCADE;
DROP TABLE IF EXISTS "compliance_huddle_linked_items" CASCADE;
DROP TABLE IF EXISTS "compliance_huddle_attachments" CASCADE;
DROP TABLE IF EXISTS "compliance_huddle_agenda_topics" CASCADE;
DROP TABLE IF EXISTS "compliance_huddle_action_items" CASCADE;
DROP TABLE IF EXISTS "complaint_audit_items" CASCADE;
DROP TABLE IF EXISTS "complaint_audit_governance" CASCADE;
DROP TABLE IF EXISTS "complaint_audit_documents" CASCADE;
DROP TABLE IF EXISTS "company_license_order_documents" CASCADE;
DROP TABLE IF EXISTS "company_license_order_checklist_items" CASCADE;
DROP TABLE IF EXISTS "company_license_order_activities" CASCADE;
DROP TABLE IF EXISTS "company_license_events" CASCADE;
DROP TABLE IF EXISTS "client_documents" CASCADE;
DROP TABLE IF EXISTS "client_dbas" CASCADE;
DROP TABLE IF EXISTS "client_branches" CASCADE;
DROP TABLE IF EXISTS "checklist_items" CASCADE;
DROP TABLE IF EXISTS "bsa_audit_inputs" CASCADE;
DROP TABLE IF EXISTS "bsa_audit_comments" CASCADE;
DROP TABLE IF EXISTS "bsa_audit_attachments" CASCADE;
DROP TABLE IF EXISTS "bond_audit_results" CASCADE;
DROP TABLE IF EXISTS "bond_audit_records" CASCADE;
DROP TABLE IF EXISTS "billing_items" CASCADE;
DROP TABLE IF EXISTS "audit_runs" CASCADE;
DROP TABLE IF EXISTS "audit_entity_risk_score" CASCADE;
DROP TABLE IF EXISTS "audit_entity_notes" CASCADE;
DROP TABLE IF EXISTS "audit_entity_attachments" CASCADE;
DROP TABLE IF EXISTS "audit_compliance_score" CASCADE;
DROP TABLE IF EXISTS "TaskComment" CASCADE;
DROP TABLE IF EXISTS "TaskAuditLog" CASCADE;
DROP TABLE IF EXISTS "TaskAttachment" CASCADE;
DROP TABLE IF EXISTS "user_activity_logs" CASCADE;
DROP TABLE IF EXISTS "training_audits" CASCADE;
DROP TABLE IF EXISTS "time_entries" CASCADE;
DROP TABLE IF EXISTS "ticket_team_members" CASCADE;
DROP TABLE IF EXISTS "ticket_sla" CASCADE;
DROP TABLE IF EXISTS "ticket_related_records" CASCADE;
DROP TABLE IF EXISTS "ticket_messages" CASCADE;
DROP TABLE IF EXISTS "ticket_knowledge_links" CASCADE;
DROP TABLE IF EXISTS "ticket_feed_items" CASCADE;
DROP TABLE IF EXISTS "ticket_events" CASCADE;
DROP TABLE IF EXISTS "ticket_document_anchors" CASCADE;
DROP TABLE IF EXISTS "state_filing_periods" CASCADE;
DROP TABLE IF EXISTS "regulatory_intelligence" CASCADE;
DROP TABLE IF EXISTS "registered_agents" CASCADE;
DROP TABLE IF EXISTS "registered_agent_services" CASCADE;
DROP TABLE IF EXISTS "pto_requests" CASCADE;
DROP TABLE IF EXISTS "pto_balances" CASCADE;
DROP TABLE IF EXISTS "people" CASCADE;
DROP TABLE IF EXISTS "mlo_licensing_orders" CASCADE;
DROP TABLE IF EXISTS "mcr_periods" CASCADE;
DROP TABLE IF EXISTS "loan_audit_cycles" CASCADE;
DROP TABLE IF EXISTS "lo_comp_audits" CASCADE;
DROP TABLE IF EXISTS "lms_training_users" CASCADE;
DROP TABLE IF EXISTS "lms_training_sync_log" CASCADE;
DROP TABLE IF EXISTS "lms_training_progress" CASCADE;
DROP TABLE IF EXISTS "lms_training_metrics" CASCADE;
DROP TABLE IF EXISTS "lms_training_courses" CASCADE;
DROP TABLE IF EXISTS "invoices" CASCADE;
DROP TABLE IF EXISTS "invitations" CASCADE;
DROP TABLE IF EXISTS "i9_audits" CASCADE;
DROP TABLE IF EXISTS "forms_resource_documents" CASCADE;
DROP TABLE IF EXISTS "filing_requests" CASCADE;
DROP TABLE IF EXISTS "examinations" CASCADE;
DROP TABLE IF EXISTS "employee_checklists" CASCADE;
DROP TABLE IF EXISTS "compliance_huddle_meetings" CASCADE;
DROP TABLE IF EXISTS "compliance_feed_items" CASCADE;
DROP TABLE IF EXISTS "complaint_audits" CASCADE;
DROP TABLE IF EXISTS "compensation_history" CASCADE;
DROP TABLE IF EXISTS "company_licenses" CASCADE;
DROP TABLE IF EXISTS "company_license_orders" CASCADE;
DROP TABLE IF EXISTS "client_team_assignments" CASCADE;
DROP TABLE IF EXISTS "client_services" CASCADE;
DROP TABLE IF EXISTS "client_notes" CASCADE;
DROP TABLE IF EXISTS "client_licensing_settings" CASCADE;
DROP TABLE IF EXISTS "client_credentials" CASCADE;
DROP TABLE IF EXISTS "client_contacts" CASCADE;
DROP TABLE IF EXISTS "client_branding" CASCADE;
DROP TABLE IF EXISTS "client_ala_carte_services" CASCADE;
DROP TABLE IF EXISTS "bsa_audits" CASCADE;
DROP TABLE IF EXISTS "bsa_audit_history" CASCADE;
DROP TABLE IF EXISTS "bond_audits" CASCADE;
DROP TABLE IF EXISTS "benefits_enrollments" CASCADE;
DROP TABLE IF EXISTS "audit_entities" CASCADE;
DROP TABLE IF EXISTS "audit_cycles" CASCADE;
DROP TABLE IF EXISTS "VendorOffboarding" CASCADE;
DROP TABLE IF EXISTS "VendorMonitoring" CASCADE;
DROP TABLE IF EXISTS "VendorDueDiligence" CASCADE;
DROP TABLE IF EXISTS "VendorContract" CASCADE;
DROP TABLE IF EXISTS "ProjectTask" CASCADE;
DROP TABLE IF EXISTS "ProjectDocument" CASCADE;
DROP TABLE IF EXISTS "ProjectActivity" CASCADE;
DROP TABLE IF EXISTS "LeadNote" CASCADE;
DROP TABLE IF EXISTS "LeadAttachment" CASCADE;
DROP TABLE IF EXISTS "LeadActivity" CASCADE;
DROP TABLE IF EXISTS "AlertRecipient" CASCADE;
DROP TABLE IF EXISTS "tickets" CASCADE;
DROP TABLE IF EXISTS "ticket_assignment_rules" CASCADE;
DROP TABLE IF EXISTS "public_users" CASCADE;
DROP TABLE IF EXISTS "hr_documents" CASCADE;
DROP TABLE IF EXISTS "fireflies_unmatched_meetings" CASCADE;
DROP TABLE IF EXISTS "employees" CASCADE;
DROP TABLE IF EXISTS "compliance_feed_sources" CASCADE;
DROP TABLE IF EXISTS "clients" CASCADE;
DROP TABLE IF EXISTS "Vendor" CASCADE;
DROP TABLE IF EXISTS "Project" CASCADE;
DROP TABLE IF EXISTS "PipelineActivity" CASCADE;
DROP TABLE IF EXISTS "Lead" CASCADE;
DROP TABLE IF EXISTS "AlertTemplate" CASCADE;
DROP TABLE IF EXISTS "Alert" CASCADE;

DROP TYPE IF EXISTS activitytype CASCADE;
CREATE TYPE activitytype AS ENUM ('NOTE', 'CALL', 'EMAIL', 'MEETING', 'TASK', 'FILE_UPLOAD', 'STATUS_CHANGE');
DROP TYPE IF EXISTS agreementstatus CASCADE;
CREATE TYPE agreementstatus AS ENUM ('ACTIVE', 'EXPIRED', 'TERMINATED', 'PENDING');
DROP TYPE IF EXISTS alacartecategory CASCADE;
CREATE TYPE alacartecategory AS ENUM ('AUDITS_AND_ASSESSMENTS', 'POLICY_AND_TRAINING', 'SUPPORT_SERVICES', 'LICENSING_AND_FILINGS');
DROP TYPE IF EXISTS alacarteservicekey CASCADE;
CREATE TYPE alacarteservicekey AS ENUM ('BSA_AML_OFAC_AUDIT', 'IT_GLBA_AUDIT', 'BOND_AUDIT', 'MARKETING_AUDIT_SOCIAL_MEDIA', 'MARKETING_REVIEW_WEBSITE', 'LOAN_FILE_AUDIT_BUNDLE', 'FOUNDATIONAL_COMPLIANCE_ASSESSMENT', 'POLICIES_AND_PROCEDURES_PACKAGE', 'SUITE_OF_8_TRAININGS', 'COMPLAINT_MANAGEMENT', 'COMPLIANCE_HUDDLE_MONTHLY', 'COMPLIANCE_HUDDLE_BIWEEKLY', 'EXAM_SUPPORT', 'NEW_COMPANY_LICENSING', 'MCR_STATE_FILING');
DROP TYPE IF EXISTS alertdeliverystatus CASCADE;
CREATE TYPE alertdeliverystatus AS ENUM ('PENDING', 'SENT', 'FAILED', 'BOUNCED', 'OPENED', 'CLICKED');
DROP TYPE IF EXISTS alertstatus CASCADE;
CREATE TYPE alertstatus AS ENUM ('DRAFT', 'SCHEDULED', 'SENDING', 'SENT', 'FAILED', 'CANCELLED');
DROP TYPE IF EXISTS alerttype CASCADE;
CREATE TYPE alerttype AS ENUM ('STATE_BASED', 'LICENSE_TYPE_BASED', 'GENERAL');
DROP TYPE IF EXISTS anchortype CASCADE;
CREATE TYPE anchortype AS ENUM ('PRIMARY', 'REFERENCE', 'TEMPLATE');
DROP TYPE IF EXISTS annualloanvolumerange CASCADE;
CREATE TYPE annualloanvolumerange AS ENUM ('UNKNOWN', 'UNDER_50M', 'FIFTY_TO_100M', 'ONEHUNDRED_TO_250M', 'TWO50_TO_500M', 'FIVEHUNDRED_TO_1B', 'OVER_1B');
DROP TYPE IF EXISTS benefittype CASCADE;
CREATE TYPE benefittype AS ENUM ('HEALTH', 'DENTAL', 'VISION', 'LIFE', 'DISABILITY', 'RETIREMENT', 'OTHER');
DROP TYPE IF EXISTS billingitemtype CASCADE;
CREATE TYPE billingitemtype AS ENUM ('FILING', 'RA_ANNUAL', 'OTHER');
DROP TYPE IF EXISTS billingstatus CASCADE;
CREATE TYPE billingstatus AS ENUM ('READY_FOR_BILLING', 'INVOICE_CREATED', 'INVOICE_SENT', 'PAYMENT_PENDING', 'PAID_CLOSED', 'DISPUTED_ADJUSTMENT_NEEDED', 'INTERNAL_REVIEW_HOLD');
DROP TYPE IF EXISTS checklistitemcategory CASCADE;
CREATE TYPE checklistitemcategory AS ENUM ('ACCOUNTS', 'EQUIPMENT', 'TRAINING', 'DOCUMENTS', 'OTHER');
DROP TYPE IF EXISTS checklistitemstatus CASCADE;
CREATE TYPE checklistitemstatus AS ENUM ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'SKIPPED');
DROP TYPE IF EXISTS checkliststatus CASCADE;
CREATE TYPE checkliststatus AS ENUM ('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED');
DROP TYPE IF EXISTS checklisttype CASCADE;
CREATE TYPE checklisttype AS ENUM ('ONBOARDING', 'OFFBOARDING');
DROP TYPE IF EXISTS checkpointstatus CASCADE;
CREATE TYPE checkpointstatus AS ENUM ('WAITING', 'PASS', 'FAIL', 'N_A');
DROP TYPE IF EXISTS clientdocumentcategory CASCADE;
CREATE TYPE clientdocumentcategory AS ENUM ('COMPANY_FORMATION', 'LICENSING', 'OLD_POLICIES_PROCEDURES', 'COMPENSATION_PLANS', 'HR_EMPLOYMENT', 'FINANCIAL', 'CONTRACTS_AGREEMENTS', 'MISCELLANEOUS', 'OPERATING_AGREEMENT_OR_BYLAWS', 'EIN_LETTER_CP575', 'POLICIES_AND_PROCEDURES', 'COMPENSATION_PLAN', 'EMPLOYMENT_AGREEMENT_SAMPLE', 'INDEPENDENT_CONTRACTOR_AGREEMENT_SAMPLE', 'PAST_EXAM_REPORT', 'MCR_FINANCIAL');
DROP TYPE IF EXISTS clientimpact CASCADE;
CREATE TYPE clientimpact AS ENUM ('LOW', 'MEDIUM', 'HIGH');
DROP TYPE IF EXISTS clientstatus CASCADE;
CREATE TYPE clientstatus AS ENUM ('ONBOARDING', 'ACTIVE', 'INACTIVE');
DROP TYPE IF EXISTS clienttier CASCADE;
CREATE TYPE clienttier AS ENUM ('LAUNCH', 'GROW', 'SCALE', 'THRIVE', 'ENTERPRISE', 'ENTERPRISE_PLUS');
DROP TYPE IF EXISTS complaintauditstatus CASCADE;
CREATE TYPE complaintauditstatus AS ENUM ('DRAFT', 'IN_PROGRESS', 'FINAL_REVIEW', 'FINALIZED');
DROP TYPE IF EXISTS complaintchannel CASCADE;
CREATE TYPE complaintchannel AS ENUM ('PHONE', 'EMAIL', 'WEB_PORTAL', 'SOCIAL_MEDIA', 'IN_PERSON', 'LETTER', 'OTHER');
DROP TYPE IF EXISTS complaintdocumenttype CASCADE;
CREATE TYPE complaintdocumenttype AS ENUM ('COMPLAINT_POLICY', 'COMPLAINT_PROCEDURE', 'COMPLAINT_LOG_EXPORT', 'REGULATOR_COMPLAINT_EXPORT', 'CFPB_PORTAL_EXPORT', 'SAMPLE_COMPLAINT_FILES', 'BOARD_REPORT', 'MANAGEMENT_REPORT', 'OTHER_SUPPORT');
DROP TYPE IF EXISTS complaintescalationlevel CASCADE;
CREATE TYPE complaintescalationlevel AS ENUM ('NONE', 'MANAGEMENT', 'COMPLIANCE', 'LEGAL', 'EXECUTIVE');
DROP TYPE IF EXISTS complaintfindingcategory CASCADE;
CREATE TYPE complaintfindingcategory AS ENUM ('DOCUMENTATION_GAP', 'GOVERNANCE_ISSUE', 'ROOT_CAUSE_FAILURE', 'UDAAP_RISK', 'FAIR_LENDING_RISK', 'OPERATIONAL_ISSUE', 'VENDOR_ISSUE', 'OTHER');
DROP TYPE IF EXISTS complaintfindingseverity CASCADE;
CREATE TYPE complaintfindingseverity AS ENUM ('LOW', 'MODERATE', 'HIGH', 'CRITICAL');
DROP TYPE IF EXISTS complaintissuecategory CASCADE;
CREATE TYPE complaintissuecategory AS ENUM ('DISCLOSURES_TRID', 'FEES_CHARGES', 'CLOSING_DELAY', 'RATE_LOCK', 'UNDERWRITING_DECISION', 'APPRAISAL', 'CUSTOMER_SERVICE', 'ADVERTISING_MARKETING', 'LO_CONDUCT', 'SERVICING', 'ESCROW', 'CREDIT_REPORTING', 'FAIR_LENDING', 'UDAAP', 'OTHER');
DROP TYPE IF EXISTS complaintrootcause CASCADE;
CREATE TYPE complaintrootcause AS ENUM ('PROCESS_ERROR', 'TRAINING_GAP', 'SYSTEM_ERROR', 'VENDOR_ERROR', 'LO_BEHAVIOR', 'MISCOMMUNICATION', 'DOCUMENT_DEFICIENCY', 'POLICY_GAP', 'COMPLIANCE_FAILURE', 'PRODUCT_DESIGN', 'OTHER');
DROP TYPE IF EXISTS complaintseverity CASCADE;
CREATE TYPE complaintseverity AS ENUM ('LOW', 'MODERATE', 'HIGH', 'CRITICAL');
DROP TYPE IF EXISTS complaintsource CASCADE;
CREATE TYPE complaintsource AS ENUM ('CFPB', 'NMLS', 'STATE_REGULATOR', 'INTERNAL', 'LENDER_PARTNER', 'INVESTOR', 'SOCIAL_MEDIA', 'EMAIL', 'PHONE', 'WEB_PORTAL', 'LETTER', 'OTHER');
DROP TYPE IF EXISTS complaintstatus CASCADE;
CREATE TYPE complaintstatus AS ENUM ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED_NO_RESPONSE', 'REFERRED', 'WITHDRAWN');
DROP TYPE IF EXISTS componentstatus CASCADE;
CREATE TYPE componentstatus AS ENUM ('NOT_SUBMITTED', 'APP_IN_PROGRESS', 'STATE_CONDITIONS_PENDING', 'SUBMITTED', 'APPROVED', 'OUTSTANDING_ITEMS', 'APPROVED_INACTIVE', 'NOT_ORDERED', 'ORDERED', 'NOT_REQUIRED', 'RECEIVED', 'PENDING', 'REAPPLY_FOR_LENDER', 'NO_ACTION_SAME_LICENSE', 'BROKER_AND_LENDER_REQUIRED', 'ACTION_NEEDED');
DROP TYPE IF EXISTS coveragelevel CASCADE;
CREATE TYPE coveragelevel AS ENUM ('EMPLOYEE_ONLY', 'EMPLOYEE_SPOUSE', 'FAMILY');
DROP TYPE IF EXISTS domesticorforeign CASCADE;
CREATE TYPE domesticorforeign AS ENUM ('DOMESTIC', 'FOREIGN');
DROP TYPE IF EXISTS employmentstatus CASCADE;
CREATE TYPE employmentstatus AS ENUM ('ACTIVE', 'ON_LEAVE', 'TERMINATED', 'INACTIVE');
DROP TYPE IF EXISTS employmenttype CASCADE;
CREATE TYPE employmenttype AS ENUM ('FULL_TIME', 'PART_TIME', 'CONTRACTOR', 'INTERN');
DROP TYPE IF EXISTS estimatedeffort CASCADE;
CREATE TYPE estimatedeffort AS ENUM ('QUICK', 'SHORT', 'MEDIUM', 'LONG', 'EXTENDED');
DROP TYPE IF EXISTS expeditelevel CASCADE;
CREATE TYPE expeditelevel AS ENUM ('STANDARD', 'EXPEDITED', 'SAME_DAY', 'NEXT_DAY', 'TWO_HOUR');
DROP TYPE IF EXISTS feeditemtype CASCADE;
CREATE TYPE feeditemtype AS ENUM ('CREATED', 'STATUS_CHANGED', 'ASSIGNED', 'MESSAGE_ADDED', 'ATTACHMENT_ADDED', 'DOCUMENT_LINKED', 'KNOWLEDGE_LINKED', 'SLA_BREACHED', 'ESCALATED', 'RESOLVED', 'REOPENED');
DROP TYPE IF EXISTS feestructuretype CASCADE;
CREATE TYPE feestructuretype AS ENUM ('SUBSCRIPTION_ONLY', 'SUBSCRIPTION_PLUS_ADDONS', 'ADDONS_ONLY');
DROP TYPE IF EXISTS filingdeliverymethod CASCADE;
CREATE TYPE filingdeliverymethod AS ENUM ('ONLINE', 'PAPER', 'PORTAL', 'MAIL', 'IN_PERSON');
DROP TYPE IF EXISTS filingqueuestatus CASCADE;
CREATE TYPE filingqueuestatus AS ENUM ('PENDING', 'IN_PREPARATION', 'SUBMITTED', 'COMPLETED', 'CANCELLED');
DROP TYPE IF EXISTS filingrequeststatus CASCADE;
CREATE TYPE filingrequeststatus AS ENUM ('DRAFT', 'PENDING_INTERNAL_APPROVAL', 'AWAITING_CLIENT_PAYMENT', 'READY_FOR_FULFILLMENT', 'IN_PREPARATION', 'SUBMITTED_TO_STATE', 'ACCEPTED', 'REJECTED');
DROP TYPE IF EXISTS filingstatus CASCADE;
CREATE TYPE filingstatus AS ENUM ('NOT_REQUIRED', 'NOT_STARTED', 'IN_PROGRESS_DATA', 'INTERNAL_SANITY_CHECK', 'AWAITING_CLIENT_CONFIRMATION', 'READY_TO_FILE', 'FILED_PENDING_ACCEPTANCE', 'ACCEPTED', 'REJECTED_NEEDS_CORRECTION');
DROP TYPE IF EXISTS filingtype CASCADE;
CREATE TYPE filingtype AS ENUM ('STATE_REGISTRATION', 'DBA_TRADE_NAME', 'STATEMENT_OF_CHANGE', 'AMENDMENT', 'CERTIFICATE_OF_AUTHORITY', 'CERTIFICATE_OF_GOOD_STANDING', 'PERIODIC_REPORT', 'CONVERSION', 'REINSTATEMENT', 'STATEMENT_CURING_DELINQUENCY', 'COMPANY_STATUS_REPORT', 'COMPANY_CERTIFIED_COPY', 'AD_HOC');
DROP TYPE IF EXISTS formsresourcecategory CASCADE;
CREATE TYPE formsresourcecategory AS ENUM ('COMPANY_GOVERNANCE', 'LICENSING_NMLS', 'POLICIES_PROCEDURES', 'LOAN_OPERATIONS_DISCLOSURES', 'COMPLIANCE_AUDIT_TOOLS', 'MARKETING_ADVERTISING', 'BSA_AML_FRAUD', 'COMPLAINTS_ESCALATIONS', 'HR_TRAINING_LO_COMP', 'IT_SECURITY_VENDOR_MGMT', 'STATE_SPECIFIC', 'TOOLS_CALCULATORS_JOB_AIDS');
DROP TYPE IF EXISTS formsresourcestatus CASCADE;
CREATE TYPE formsresourcestatus AS ENUM ('DRAFT', 'IN_REVIEW', 'APPROVED', 'ARCHIVED');
DROP TYPE IF EXISTS hrdocumenttype CASCADE;
CREATE TYPE hrdocumenttype AS ENUM ('POLICY', 'EMPLOYMENT_AGREEMENT', 'INDEPENDENT_CONTRACTOR_AGREEMENT', 'FORM', 'ACKNOWLEDGMENT', 'OTHER');
DROP TYPE IF EXISTS internaltasktype CASCADE;
CREATE TYPE internaltasktype AS ENUM ('SOFTWARE_BUILDOUT', 'BUSINESS_DEVELOPMENT', 'TRAINING', 'COMPLIANCE_OPERATIONS', 'HR_ADMIN', 'MARKETING', 'OTHER');
DROP TYPE IF EXISTS invoicestatus CASCADE;
CREATE TYPE invoicestatus AS ENUM ('DRAFT', 'SENT', 'PAID', 'VOID');
DROP TYPE IF EXISTS leadpriority CASCADE;
CREATE TYPE leadpriority AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'HOT');
DROP TYPE IF EXISTS leadsource CASCADE;
CREATE TYPE leadsource AS ENUM ('REFERRAL', 'BROKERX_PROGRAM', 'CONFERENCE_EVENT', 'WEBSITE_INQUIRY', 'EMAIL_CAMPAIGN', 'LINKEDIN', 'UWM_INTRODUCTION', 'EXISTING_CLIENT_EXPANSION', 'OTHER');
DROP TYPE IF EXISTS leadstatus CASCADE;
CREATE TYPE leadstatus AS ENUM ('LEAD_RECEIVED', 'CONTACTED', 'IN_PROGRESS', 'PROPOSAL_SENT', 'NEGOTIATION', 'COLD', 'CONVERTED', 'NOT_INTERESTED');
DROP TYPE IF EXISTS licenseorderoverallstatus CASCADE;
CREATE TYPE licenseorderoverallstatus AS ENUM ('NOT_STARTED', 'IN_PROGRESS', 'DEFICIENCY', 'SUBMITTED', 'APPROVED', 'CLOSED');
DROP TYPE IF EXISTS loanauditattachmentcategory CASCADE;
CREATE TYPE loanauditattachmentcategory AS ENUM ('WORKING_FILE', 'FINAL_OUTPUT');
DROP TYPE IF EXISTS loanauditclientresponsetype CASCADE;
CREATE TYPE loanauditclientresponsetype AS ENUM ('FINDING_RESPONSE', 'CATEGORY_RESPONSE', 'GENERAL_RESPONSE');
DROP TYPE IF EXISTS loanauditcyclestatus CASCADE;
CREATE TYPE loanauditcyclestatus AS ENUM ('PLANNED', 'IN_PROGRESS', 'COMPLETE', 'REPORT_SENT');
DROP TYPE IF EXISTS loanauditfindingseverity CASCADE;
CREATE TYPE loanauditfindingseverity AS ENUM ('LOW', 'MODERATE', 'HIGH', 'CRITICAL');
DROP TYPE IF EXISTS loanauditoverallresult CASCADE;
CREATE TYPE loanauditoverallresult AS ENUM ('PASS', 'PASS_WITH_FINDINGS', 'FAIL');
DROP TYPE IF EXISTS loanauditstatus CASCADE;
CREATE TYPE loanauditstatus AS ENUM ('DRAFT', 'IN_PROGRESS', 'READY_FOR_REVIEW', 'UNDER_REVIEW', 'APPROVED', 'NEEDS_REVISION', 'COMPLETE', 'ON_HOLD');
DROP TYPE IF EXISTS messagedirection CASCADE;
CREATE TYPE messagedirection AS ENUM ('INBOUND', 'OUTBOUND', 'INTERNAL');
DROP TYPE IF EXISTS messagesource CASCADE;
CREATE TYPE messagesource AS ENUM ('PORTAL', 'EMAIL', 'SYSTEM');
DROP TYPE IF EXISTS mloorderoverallstatus CASCADE;
CREATE TYPE mloorderoverallstatus AS ENUM ('NEW', 'IN_PROGRESS', 'AWAITING_LO', 'AWAITING_STATE', 'DEFICIENCY', 'APPROVED', 'CLOSED');
DROP TYPE IF EXISTS payfrequency CASCADE;
CREATE TYPE payfrequency AS ENUM ('WEEKLY', 'BIWEEKLY', 'MONTHLY');
DROP TYPE IF EXISTS paytype CASCADE;
CREATE TYPE paytype AS ENUM ('HOURLY', 'SALARIED');
DROP TYPE IF EXISTS projecthealthstatus CASCADE;
CREATE TYPE projecthealthstatus AS ENUM ('ON_TRACK', 'AT_RISK', 'OFF_TRACK', 'UNKNOWN');
DROP TYPE IF EXISTS projectpriority CASCADE;
CREATE TYPE projectpriority AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');
DROP TYPE IF EXISTS projectrisklevel CASCADE;
CREATE TYPE projectrisklevel AS ENUM ('LOW', 'MEDIUM', 'HIGH');
DROP TYPE IF EXISTS projectstatus CASCADE;
CREATE TYPE projectstatus AS ENUM ('NOT_STARTED', 'IN_PROGRESS', 'BLOCKED', 'ON_HOLD', 'COMPLETED', 'CANCELLED');
DROP TYPE IF EXISTS projecttasktype CASCADE;
CREATE TYPE projecttasktype AS ENUM ('TASK', 'MILESTONE');
DROP TYPE IF EXISTS projecttypeinternal CASCADE;
CREATE TYPE projecttypeinternal AS ENUM ('SOFTWARE_BUILDOUT', 'BSA_AML_AUDIT', 'POLICIES_PROCEDURE', 'MARKETING_BRANDING', 'TRAINING', 'CONFERENCE_EVENT', 'SPECIAL_PROJECTS', 'OTHER');
DROP TYPE IF EXISTS ptorequeststatus CASCADE;
CREATE TYPE ptorequeststatus AS ENUM ('SUBMITTED', 'PENDING_APPROVAL', 'APPROVED', 'DENIED', 'CANCELLED');
DROP TYPE IF EXISTS ptorequesttype CASCADE;
CREATE TYPE ptorequesttype AS ENUM ('PTO', 'SICK', 'UNPAID', 'HOLIDAY');
DROP TYPE IF EXISTS rabillinganchortype CASCADE;
CREATE TYPE rabillinganchortype AS ENUM ('ANNIVERSARY', 'FIXED_MONTH_DAY', 'ANNUAL_REPORT');
DROP TYPE IF EXISTS raservicedocumenttype CASCADE;
CREATE TYPE raservicedocumenttype AS ENUM ('ANNUAL_REPORT', 'TAX_NOTICE', 'SERVICE_OF_PROCESS', 'STATE_CORRESPONDENCE', 'OTHER');
DROP TYPE IF EXISTS raservicestatus CASCADE;
CREATE TYPE raservicestatus AS ENUM ('ACTIVE', 'CANCELLED', 'PENDING', 'SUSPENDED');
DROP TYPE IF EXISTS relationshiptype CASCADE;
CREATE TYPE relationshiptype AS ENUM ('PROSPECT', 'REFERRAL_PARTNER', 'WHOLESALE_PARTNER', 'TECHNOLOGY_PARTNER', 'OTHER');
DROP TYPE IF EXISTS taskauditaction CASCADE;
CREATE TYPE taskauditaction AS ENUM ('CREATED', 'FIELD_UPDATED', 'COMMENT_ADDED', 'COMMENT_DELETED', 'FILE_UPLOADED', 'FILE_DELETED', 'COMPLETED', 'CANCELLED');
DROP TYPE IF EXISTS taskcategory CASCADE;
CREATE TYPE taskcategory AS ENUM ('LICENSING', 'AUDIT', 'POLICIES', 'EXAM', 'INTERNAL_OPS', 'COMPLIANCE', 'TRAINING', 'MARKETING', 'HR', 'OTHER');
DROP TYPE IF EXISTS taskpriority CASCADE;
CREATE TYPE taskpriority AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');
DROP TYPE IF EXISTS taskstatus CASCADE;
CREATE TYPE taskstatus AS ENUM ('NOT_STARTED', 'IN_PROGRESS', 'WAITING', 'DONE', 'CANCELLED', 'READY_FOR_BILLING', 'INVOICE_CREATED', 'INVOICE_SENT', 'PAYMENT_PENDING', 'PAID_CLOSED', 'DISPUTED_ADJUSTMENT_NEEDED', 'INTERNAL_REVIEW_HOLD');
DROP TYPE IF EXISTS ticketeventtype CASCADE;
CREATE TYPE ticketeventtype AS ENUM ('CREATED', 'STATUS_CHANGED', 'ASSIGNED', 'QUEUED', 'REOPENED', 'NOTE_ADDED', 'EMAIL_RECEIVED', 'EMAIL_SENT', 'PRIORITY_CHANGED', 'QUEUE_CHANGED', 'SLA_BREACHED', 'ESCALATED');
DROP TYPE IF EXISTS ticketpriority CASCADE;
CREATE TYPE ticketpriority AS ENUM ('LOW', 'NORMAL', 'HIGH', 'URGENT');
DROP TYPE IF EXISTS ticketstatus CASCADE;
CREATE TYPE ticketstatus AS ENUM ('NEW', 'OPEN', 'PENDING_CLIENT', 'PENDING_INTERNAL', 'ESCALATED', 'RESOLVED', 'CLOSED', 'REOPENED');
DROP TYPE IF EXISTS ticketteamrole CASCADE;
CREATE TYPE ticketteamrole AS ENUM ('OWNER', 'CONTRIBUTOR', 'WATCHER');
DROP TYPE IF EXISTS timeentrystatus CASCADE;
CREATE TYPE timeentrystatus AS ENUM ('DRAFT', 'SUBMITTED', 'APPROVED', 'LOCKED', 'REJECTED');
DROP TYPE IF EXISTS trainingaudience CASCADE;
CREATE TYPE trainingaudience AS ENUM ('ALL_STAFF', 'LO_ONLY', 'OPERATIONS_ONLY', 'COMPLIANCE_ONLY', 'MANAGEMENT_ONLY', 'IT_ONLY', 'OTHER');
DROP TYPE IF EXISTS trainingauditstatus CASCADE;
CREATE TYPE trainingauditstatus AS ENUM ('DRAFT', 'IN_PROGRESS', 'FINAL_REVIEW', 'FINALIZED');
DROP TYPE IF EXISTS trainingcategory CASCADE;
CREATE TYPE trainingcategory AS ENUM ('AML_BSA', 'GLBA_PRIVACY', 'CYBERSECURITY', 'CODE_OF_CONDUCT', 'SAFE_ACT', 'TILA_REG_Z', 'LO_COMP_RULE', 'RESPA_REG_X', 'TRID', 'FAIR_LENDING', 'ECOA_REG_B', 'HMDA', 'UDAAP', 'RED_FLAGS_FRAUD', 'QC_QA', 'STATE_SPECIFIC', 'GENERAL_COMPLIANCE', 'OTHER');
DROP TYPE IF EXISTS trainingcompletionstatus CASCADE;
CREATE TYPE trainingcompletionstatus AS ENUM ('COMPLETE', 'INCOMPLETE', 'OVERDUE', 'EXEMPT', 'NOT_APPLICABLE');
DROP TYPE IF EXISTS trainingdocumenttype CASCADE;
CREATE TYPE trainingdocumenttype AS ENUM ('TRAINING_POLICY', 'ANNUAL_TRAINING_PLAN', 'ROLE_TRAINING_MATRIX', 'LMS_EXPORT', 'SIGN_IN_SHEET', 'TRAINING_CONTENT', 'ATTESTATION_FORM', 'OTHER_SUPPORT');
DROP TYPE IF EXISTS trainingfindingcategory CASCADE;
CREATE TYPE trainingfindingcategory AS ENUM ('DOCUMENTATION_GAP', 'GOVERNANCE_ISSUE', 'NONCOMPLIANCE', 'SYSTEM_ISSUE', 'OTHER');
DROP TYPE IF EXISTS trainingfindingseverity CASCADE;
CREATE TYPE trainingfindingseverity AS ENUM ('LOW', 'MODERATE', 'HIGH', 'CRITICAL');
DROP TYPE IF EXISTS trainingfrequency CASCADE;
CREATE TYPE trainingfrequency AS ENUM ('ONBOARDING', 'ANNUAL', 'BIENNIAL', 'AD_HOC');
DROP TYPE IF EXISTS waitingon CASCADE;
CREATE TYPE waitingon AS ENUM ('NONE', 'CLIENT', 'REGULATOR', 'VENDOR', 'INTERNAL');
DROP TYPE IF EXISTS workerclassification CASCADE;
CREATE TYPE workerclassification AS ENUM ('EMPLOYEE', 'INDEPENDENT_CONTRACTOR');
DROP TYPE IF EXISTS workloadlevel CASCADE;
CREATE TYPE workloadlevel AS ENUM ('LOW', 'MEDIUM', 'HIGH');

-- ========== PHASE 1: CREATE TABLES (no FKs) ==========

CREATE TABLE "Alert" (
	id VARCHAR NOT NULL, 
	type alerttype NOT NULL, 
	status alertstatus DEFAULT 'DRAFT' NOT NULL, 
	"fromAddress" VARCHAR NOT NULL, 
	subject VARCHAR NOT NULL, 
	"bodyHtml" VARCHAR, 
	"bodyText" VARCHAR NOT NULL, 
	filters JSON, 
	"sendAt" TIMESTAMP WITH TIME ZONE, 
	"sentAt" TIMESTAMP WITH TIME ZONE, 
	"createdByUserId" VARCHAR, 
	"createdAt" TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	"updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE "AlertTemplate" (
	id VARCHAR NOT NULL, 
	name VARCHAR NOT NULL, 
	description VARCHAR, 
	subject VARCHAR NOT NULL, 
	"bodyHtml" VARCHAR, 
	"bodyText" VARCHAR NOT NULL, 
	"createdByUserId" VARCHAR, 
	"createdAt" TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	"updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE "Lead" (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	status leadstatus DEFAULT 'LEAD_RECEIVED' NOT NULL, 
	priority leadpriority DEFAULT 'MEDIUM' NOT NULL, 
	lead_owner_id VARCHAR NOT NULL, 
	lead_owner_name VARCHAR, 
	first_name VARCHAR NOT NULL, 
	last_name VARCHAR NOT NULL, 
	full_name VARCHAR NOT NULL, 
	email VARCHAR NOT NULL, 
	cell_phone VARCHAR, 
	business_phone VARCHAR, 
	company_name VARCHAR NOT NULL, 
	company_website VARCHAR, 
	company_nmls_id VARCHAR, 
	relationship_type relationshiptype DEFAULT 'PROSPECT' NOT NULL, 
	lead_source leadsource DEFAULT 'OTHER' NOT NULL, 
	lead_source_detail VARCHAR, 
	interested_in VARCHAR[] DEFAULT '{}' NOT NULL, 
	priority_tags VARCHAR[] DEFAULT '{}' NOT NULL, 
	lead_score INTEGER DEFAULT '0' NOT NULL, 
	company_size_lo_count INTEGER, 
	states_licensed VARCHAR[] DEFAULT '{}' NOT NULL, 
	annual_loan_volume_range annualloanvolumerange DEFAULT 'UNKNOWN', 
	subscribe_compliance_digest BOOLEAN DEFAULT 'true' NOT NULL, 
	how_can_ease_help VARCHAR, 
	details_internal VARCHAR, 
	next_follow_up_at TIMESTAMP WITH TIME ZONE, 
	last_activity_at TIMESTAMP WITH TIME ZONE, 
	converted_client_id UUID, 
	converted_at TIMESTAMP WITH TIME ZONE, 
	watchers VARCHAR[] DEFAULT '{}' NOT NULL, 
	archived BOOLEAN DEFAULT 'false' NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE "PipelineActivity" (
	id VARCHAR NOT NULL, 
	"loanNumber" VARCHAR NOT NULL, 
	"closedLoan" BOOLEAN DEFAULT false NOT NULL, 
	"nonClosed" BOOLEAN DEFAULT false NOT NULL, 
	"updatedFees" BOOLEAN DEFAULT false NOT NULL, 
	"completedBy" VARCHAR NOT NULL, 
	"completedAt" TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	notes TEXT, 
	"createdAt" TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE "Project" (
	id VARCHAR NOT NULL, 
	"createdAt" TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	"updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	name VARCHAR NOT NULL, 
	slug VARCHAR NOT NULL, 
	"projectDetails" TEXT, 
	"projectNotes" TEXT, 
	"clientId" VARCHAR, 
	"clientName" VARCHAR, 
	"projectType" projecttypeinternal DEFAULT 'OTHER' NOT NULL, 
	"isInternal" BOOLEAN DEFAULT false NOT NULL, 
	"serviceOrderId" VARCHAR, 
	"serviceOrderType" VARCHAR, 
	"serviceOrderName" VARCHAR, 
	"projectOwnerId" VARCHAR, 
	"projectOwnerName" VARCHAR, 
	"memberIds" VARCHAR[] DEFAULT '{}' NOT NULL, 
	"memberNames" VARCHAR[] DEFAULT '{}' NOT NULL, 
	status projectstatus DEFAULT 'NOT_STARTED' NOT NULL, 
	priority projectpriority DEFAULT 'MEDIUM' NOT NULL, 
	"healthStatus" projecthealthstatus DEFAULT 'UNKNOWN' NOT NULL, 
	"startDate" TIMESTAMP WITH TIME ZONE, 
	"dueDate" TIMESTAMP WITH TIME ZONE, 
	"completedAt" TIMESTAMP WITH TIME ZONE, 
	"progressPercent" INTEGER DEFAULT 0 NOT NULL, 
	"lastProgressUpdateAt" TIMESTAMP WITH TIME ZONE, 
	"riskLevel" projectrisklevel DEFAULT 'MEDIUM', 
	"riskSummary" TEXT, 
	"createdById" VARCHAR, 
	"createdByName" VARCHAR, 
	"lastModifiedById" VARCHAR, 
	"lastModifiedByName" VARCHAR, 
	"linkedServiceOrderIds" VARCHAR[] DEFAULT '{}' NOT NULL, 
	tags VARCHAR[] DEFAULT '{}' NOT NULL, 
	archived BOOLEAN DEFAULT false NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (slug)
);

CREATE TABLE "Vendor" (
	id VARCHAR NOT NULL, 
	"clientId" VARCHAR NOT NULL, 
	name VARCHAR NOT NULL, 
	category VARCHAR NOT NULL, 
	"riskTier" VARCHAR NOT NULL, 
	description TEXT, 
	"accessPII" BOOLEAN DEFAULT 'false' NOT NULL, 
	"systemAccess" VARCHAR[] DEFAULT '{}' NOT NULL, 
	"ownerId" VARCHAR, 
	"ownerName" VARCHAR, 
	status VARCHAR DEFAULT 'Active' NOT NULL, 
	"nextReviewDate" TIMESTAMP WITH TIME ZONE, 
	notes TEXT, 
	"createdAt" TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	"updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE clients (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	name VARCHAR NOT NULL, 
	nmls_id VARCHAR, 
	logo VARCHAR, 
	is_active BOOLEAN DEFAULT true, 
	status clientstatus DEFAULT 'Active', 
	audit_status VARCHAR DEFAULT 'Pending' NOT NULL, 
	risk_score NUMERIC(5, 2) DEFAULT 0, 
	onboarding_completion_percent INTEGER DEFAULT 0, 
	handles_company_license_renewals BOOLEAN DEFAULT false, 
	handles_registered_agent BOOLEAN DEFAULT false, 
	company_type VARCHAR, 
	entity_type VARCHAR, 
	state_of_formation VARCHAR, 
	address VARCHAR, 
	city VARCHAR, 
	state VARCHAR, 
	zip_code VARCHAR, 
	phone VARCHAR, 
	email VARCHAR, 
	website VARCHAR, 
	los VARCHAR, 
	access_provided_to_los VARCHAR, 
	nmls_access_provided VARCHAR, 
	established_date DATE, 
	engagement_start DATE, 
	tier clienttier, 
	workload workloadlevel, 
	primary_ease_owner_id UUID, 
	fee_structure_type feestructuretype, 
	fee_structure_notes VARCHAR, 
	number_of_employees VARCHAR, 
	primary_contact VARCHAR, 
	primary_contact_email VARCHAR, 
	primary_contact_phone VARCHAR, 
	license_numbers VARCHAR, 
	states_licensed VARCHAR, 
	services VARCHAR, 
	notes VARCHAR, 
	stripe_customer_id VARCHAR, 
	stripe_subscription_id VARCHAR, 
	subscription_status VARCHAR, 
	subscription_current_period_end TIMESTAMP WITH TIME ZONE, 
	billing_email VARCHAR, 
	clerk_org_id VARCHAR, 
	talentlms_branch_id VARCHAR, 
	loan_audit_selection_method VARCHAR, 
	loan_audit_fixed_count INTEGER, 
	loan_audit_percentage NUMERIC(5, 2), 
	loan_audit_auto_create_cycles BOOLEAN DEFAULT false, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id), 
	UNIQUE (stripe_customer_id), 
	UNIQUE (clerk_org_id)
);

CREATE TABLE compliance_feed_sources (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	name VARCHAR NOT NULL, 
	url VARCHAR NOT NULL, 
	source_type VARCHAR NOT NULL, 
	regulator VARCHAR, 
	state_code VARCHAR, 
	apify_actor_id VARCHAR, 
	selector_config JSON DEFAULT '{}'::json, 
	scraping_method VARCHAR DEFAULT 'rss' NOT NULL, 
	is_active BOOLEAN DEFAULT true NOT NULL, 
	last_scraped_at TIMESTAMP WITH TIME ZONE, 
	last_success_at TIMESTAMP WITH TIME ZONE, 
	last_error VARCHAR, 
	error_count INTEGER DEFAULT 0 NOT NULL, 
	success_rate NUMERIC(5, 2), 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE employees (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	user_id UUID, 
	employee_id VARCHAR NOT NULL, 
	first_name VARCHAR NOT NULL, 
	last_name VARCHAR NOT NULL, 
	email VARCHAR NOT NULL, 
	phone VARCHAR, 
	address TEXT, 
	ssn_encrypted VARCHAR, 
	hire_date DATE, 
	termination_date DATE, 
	employment_type employmenttype NOT NULL, 
	employment_status employmentstatus NOT NULL, 
	worker_classification workerclassification NOT NULL, 
	position VARCHAR, 
	department VARCHAR, 
	manager_id UUID, 
	expected_hours_per_week NUMERIC(5, 2), 
	min_hours_per_week NUMERIC(5, 2), 
	max_hours_per_week NUMERIC(5, 2), 
	employment_agreement_document_id UUID, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (user_id), 
	UNIQUE (employee_id), 
	UNIQUE (employment_agreement_document_id)
);

CREATE TABLE fireflies_unmatched_meetings (
	id VARCHAR NOT NULL, 
	fireflies_meeting_id VARCHAR NOT NULL, 
	meeting_title VARCHAR, 
	meeting_date TIMESTAMP WITH TIME ZONE NOT NULL, 
	transcript_summary TEXT NOT NULL, 
	participant_emails VARCHAR[] DEFAULT '{}'::text[], 
	fireflies_meeting_url VARCHAR, 
	raw_webhook_data JSON, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	processed_at TIMESTAMP WITH TIME ZONE, 
	PRIMARY KEY (id), 
	UNIQUE (fireflies_meeting_id)
);

CREATE TABLE hr_documents (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	employee_id UUID, 
	person_id UUID, 
	document_type hrdocumenttype NOT NULL, 
	title VARCHAR NOT NULL, 
	description TEXT, 
	file_path VARCHAR NOT NULL, 
	file_url VARCHAR, 
	requires_signature BOOLEAN NOT NULL, 
	assigned_date TIMESTAMP WITH TIME ZONE, 
	signed_date TIMESTAMP WITH TIME ZONE, 
	signed_by_user_id UUID, 
	version INTEGER NOT NULL, 
	is_active BOOLEAN NOT NULL, 
	agreement_start_date DATE, 
	agreement_end_date DATE, 
	agreement_status agreementstatus, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE public_users (
	id UUID NOT NULL, 
	username TEXT NOT NULL, 
	email TEXT NOT NULL, 
	first_name TEXT, 
	last_name TEXT, 
	role TEXT NOT NULL, 
	client_id UUID, 
	clerk_user_id TEXT, 
	clerk_org_id TEXT, 
	is_ease_team BOOLEAN DEFAULT false, 
	phone TEXT, 
	title TEXT, 
	department TEXT, 
	profile_picture TEXT, 
	billing_access BOOLEAN DEFAULT false, 
	fulfillment_contact BOOLEAN DEFAULT false, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id), 
	UNIQUE (username), 
	UNIQUE (email), 
	UNIQUE (clerk_user_id)
);

CREATE TABLE ticket_assignment_rules (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	name VARCHAR NOT NULL, 
	category VARCHAR NOT NULL, 
	priority ticketpriority, 
	conditions JSONB NOT NULL, 
	assign_to_user_id UUID, 
	assign_to_queue VARCHAR, 
	is_active BOOLEAN DEFAULT true NOT NULL, 
	"order" INTEGER DEFAULT 0 NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE tickets (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	client_id UUID NOT NULL, 
	contact_id VARCHAR, 
	subject VARCHAR NOT NULL, 
	description TEXT, 
	status ticketstatus DEFAULT 'NEW' NOT NULL, 
	priority ticketpriority DEFAULT 'NORMAL' NOT NULL, 
	category VARCHAR NOT NULL, 
	owner_user_id UUID, 
	first_response_at TIMESTAMP WITH TIME ZONE, 
	last_activity_at TIMESTAMP WITH TIME ZONE, 
	related_type VARCHAR, 
	related_id UUID, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE "AlertRecipient" (
	id VARCHAR NOT NULL, 
	"alertId" VARCHAR NOT NULL, 
	"clientId" VARCHAR, 
	"contactId" VARCHAR, 
	email VARCHAR NOT NULL, 
	"stateList" VARCHAR[] DEFAULT '{}' NOT NULL, 
	"licenseTypeList" VARCHAR[] DEFAULT '{}' NOT NULL, 
	"deliveryStatus" alertdeliverystatus DEFAULT 'PENDING' NOT NULL, 
	"deliveryError" VARCHAR, 
	"sentAt" TIMESTAMP WITH TIME ZONE, 
	"openedAt" TIMESTAMP WITH TIME ZONE, 
	"clickedAt" TIMESTAMP WITH TIME ZONE, 
	"createdAt" TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE "LeadActivity" (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	timestamp TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	lead_id UUID NOT NULL, 
	actor_id VARCHAR NOT NULL, 
	actor_name VARCHAR, 
	type activitytype NOT NULL, 
	summary VARCHAR NOT NULL, 
	details TEXT, 
	metadata JSON, 
	PRIMARY KEY (id)
);

CREATE TABLE "LeadAttachment" (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	lead_id UUID NOT NULL, 
	uploaded_by_id VARCHAR NOT NULL, 
	uploaded_by VARCHAR, 
	file_name VARCHAR NOT NULL, 
	file_url VARCHAR NOT NULL, 
	file_type VARCHAR, 
	file_size_bytes INTEGER, 
	PRIMARY KEY (id)
);

CREATE TABLE "LeadNote" (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	lead_id UUID NOT NULL, 
	author_id VARCHAR NOT NULL, 
	author_name VARCHAR, 
	note TEXT NOT NULL, 
	is_internal BOOLEAN DEFAULT 'true' NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE "ProjectActivity" (
	id VARCHAR NOT NULL, 
	"createdAt" TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	"projectId" VARCHAR NOT NULL, 
	"actorId" VARCHAR, 
	"actorName" VARCHAR, 
	type VARCHAR NOT NULL, 
	summary VARCHAR NOT NULL, 
	details TEXT, 
	PRIMARY KEY (id)
);

CREATE TABLE "ProjectDocument" (
	id VARCHAR NOT NULL, 
	"createdAt" TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	"projectId" VARCHAR NOT NULL, 
	"uploadedById" VARCHAR, 
	"uploadedBy" VARCHAR, 
	"fileName" VARCHAR NOT NULL, 
	"fileUrl" VARCHAR NOT NULL, 
	"fileType" VARCHAR, 
	"fileSizeBytes" INTEGER, 
	PRIMARY KEY (id)
);

CREATE TABLE "ProjectTask" (
	id VARCHAR NOT NULL, 
	"createdAt" TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	"updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	"projectId" VARCHAR, 
	"clientId" VARCHAR, 
	"clientName" VARCHAR, 
	"serviceOrderId" VARCHAR, 
	"serviceOrderName" VARCHAR, 
	"isInternal" BOOLEAN DEFAULT false NOT NULL, 
	"internalTaskType" internaltasktype, 
	name VARCHAR NOT NULL, 
	type projecttasktype DEFAULT 'TASK' NOT NULL, 
	status taskstatus DEFAULT 'NOT_STARTED' NOT NULL, 
	priority taskpriority DEFAULT 'MEDIUM' NOT NULL, 
	"isBlocked" BOOLEAN DEFAULT false NOT NULL, 
	details TEXT, 
	"dueDate" TIMESTAMP WITH TIME ZONE, 
	"completedAt" TIMESTAMP WITH TIME ZONE, 
	"assigneeId" VARCHAR, 
	"assigneeName" VARCHAR, 
	"reminderAt" TIMESTAMP WITH TIME ZONE, 
	"requestedBy" VARCHAR, 
	category taskcategory, 
	tags VARCHAR[] DEFAULT '{}' NOT NULL, 
	"clientImpact" clientimpact, 
	"estimatedEffort" estimatedeffort, 
	"requiresReview" BOOLEAN DEFAULT false NOT NULL, 
	"reviewerId" VARCHAR, 
	"reviewerName" VARCHAR, 
	"waitingOn" waitingon DEFAULT 'NONE' NOT NULL, 
	"waitingSince" TIMESTAMP WITH TIME ZONE, 
	"nextStep" TEXT, 
	outcome TEXT, 
	"resolutionLink" VARCHAR, 
	"parentTaskId" VARCHAR, 
	"order" INTEGER DEFAULT 0 NOT NULL, 
	phase VARCHAR, 
	archived BOOLEAN DEFAULT false NOT NULL, 
	"createdById" VARCHAR, 
	"createdByName" VARCHAR, 
	PRIMARY KEY (id)
);

CREATE TABLE "VendorContract" (
	id VARCHAR NOT NULL, 
	"vendorId" VARCHAR NOT NULL, 
	"effectiveDate" TIMESTAMP WITH TIME ZONE NOT NULL, 
	"renewalDate" TIMESTAMP WITH TIME ZONE, 
	"expirationDate" TIMESTAMP WITH TIME ZONE, 
	"autoRenew" BOOLEAN DEFAULT 'false' NOT NULL, 
	value FLOAT, 
	"slaMetrics" JSON, 
	"fileUrl" VARCHAR, 
	"fileName" VARCHAR, 
	"fileSizeBytes" INTEGER, 
	alerts JSON, 
	notes TEXT, 
	"createdAt" TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	"updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE "VendorDueDiligence" (
	id VARCHAR NOT NULL, 
	"vendorId" VARCHAR NOT NULL, 
	type VARCHAR NOT NULL, 
	status VARCHAR DEFAULT 'Missing' NOT NULL, 
	"fileUrl" VARCHAR, 
	"fileName" VARCHAR, 
	"fileSizeBytes" INTEGER, 
	"completedDate" TIMESTAMP WITH TIME ZONE, 
	notes TEXT, 
	"createdAt" TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	"updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE "VendorMonitoring" (
	id VARCHAR NOT NULL, 
	"vendorId" VARCHAR NOT NULL, 
	date TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	type VARCHAR NOT NULL, 
	summary TEXT NOT NULL, 
	"riskImpact" VARCHAR NOT NULL, 
	status VARCHAR DEFAULT 'open' NOT NULL, 
	"fileUrl" VARCHAR, 
	"fileName" VARCHAR, 
	"fileSizeBytes" INTEGER, 
	notes TEXT, 
	"createdById" VARCHAR, 
	"createdByName" VARCHAR, 
	"createdAt" TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	"updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE "VendorOffboarding" (
	id VARCHAR NOT NULL, 
	"vendorId" VARCHAR NOT NULL, 
	date TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	reason TEXT, 
	"dataDestroyed" BOOLEAN DEFAULT 'false' NOT NULL, 
	"dataDestructionCertUrl" VARCHAR, 
	"dataDestructionCertName" VARCHAR, 
	"accessRemoved" BOOLEAN DEFAULT 'false' NOT NULL, 
	"finalInvoicePaid" BOOLEAN DEFAULT 'false' NOT NULL, 
	"replacementVendorId" VARCHAR, 
	"replacementVendorName" VARCHAR, 
	"finalNotes" TEXT, 
	"completedAt" TIMESTAMP WITH TIME ZONE, 
	"createdById" VARCHAR, 
	"createdByName" VARCHAR, 
	"createdAt" TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	"updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE ("vendorId")
);

CREATE TABLE audit_cycles (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	client_id UUID NOT NULL, 
	cycle_period_start DATE NOT NULL, 
	cycle_period_end DATE NOT NULL, 
	cycle_type VARCHAR NOT NULL, 
	label VARCHAR, 
	status VARCHAR DEFAULT 'planned' NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE audit_entities (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	client_id UUID NOT NULL, 
	entity_type VARCHAR NOT NULL, 
	entity_reference_id UUID, 
	name VARCHAR NOT NULL, 
	role_or_title VARCHAR, 
	urls JSONB DEFAULT '[]'::jsonb, 
	primary_urls JSONB DEFAULT '[]'::jsonb, 
	is_active BOOLEAN DEFAULT true NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE benefits_enrollments (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	employee_id UUID NOT NULL, 
	benefit_type benefittype NOT NULL, 
	plan_name VARCHAR NOT NULL, 
	coverage_level coveragelevel NOT NULL, 
	enrollment_date DATE, 
	effective_date DATE NOT NULL, 
	termination_date DATE, 
	employee_contribution NUMERIC(10, 2) NOT NULL, 
	company_contribution NUMERIC(10, 2) NOT NULL, 
	is_active BOOLEAN NOT NULL, 
	enrollment_form_document_id UUID, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE bond_audits (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	client_id UUID NOT NULL, 
	audit_id VARCHAR NOT NULL, 
	is_finalized BOOLEAN DEFAULT false, 
	finalized_at TIMESTAMP WITH TIME ZONE, 
	finalized_by UUID, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id), 
	CONSTRAINT uq_bond_audits_client_audit UNIQUE (client_id, audit_id)
);

CREATE TABLE bsa_audit_history (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	client_id UUID NOT NULL, 
	audit_id VARCHAR NOT NULL, 
	finalized_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	finalized_by UUID, 
	audit_type VARCHAR DEFAULT 'BSA Risk Assessment' NOT NULL, 
	file_name VARCHAR NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id)
);

CREATE TABLE bsa_audits (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	client_id UUID NOT NULL, 
	audit_id VARCHAR NOT NULL, 
	company_name VARCHAR NOT NULL, 
	nmls_id VARCHAR, 
	assessment_period_start DATE, 
	assessment_period_end DATE, 
	reviewer_name VARCHAR, 
	reviewer_role VARCHAR, 
	is_finalized BOOLEAN DEFAULT false, 
	finalized_at TIMESTAMP WITH TIME ZONE, 
	finalized_by UUID, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id), 
	CONSTRAINT uq_bsa_audits_client_audit UNIQUE (client_id, audit_id)
);

CREATE TABLE client_ala_carte_services (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	client_id UUID NOT NULL, 
	service_key alacarteservicekey NOT NULL, 
	category alacartecategory NOT NULL, 
	notes VARCHAR, 
	PRIMARY KEY (id), 
	CONSTRAINT idx_client_ala_carte_services_unique UNIQUE (client_id, service_key)
);

CREATE TABLE client_branding (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	client_id UUID NOT NULL, 
	legal_name VARCHAR, 
	primary_dba VARCHAR, 
	primary_website VARCHAR, 
	primary_logo_url VARCHAR, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT client_branding_client_id_unique UNIQUE (client_id)
);

CREATE TABLE client_contacts (
	id VARCHAR NOT NULL, 
	client_id UUID NOT NULL, 
	name VARCHAR NOT NULL, 
	title VARCHAR, 
	email VARCHAR NOT NULL, 
	phone VARCHAR, 
	roles VARCHAR[], 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE client_credentials (
	id VARCHAR NOT NULL, 
	client_id UUID NOT NULL, 
	service VARCHAR NOT NULL, 
	platform VARCHAR, 
	username VARCHAR, 
	password_encrypted VARCHAR NOT NULL, 
	url VARCHAR, 
	notes TEXT, 
	talentlms_branch_id VARCHAR, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE client_licensing_settings (
	client_id UUID NOT NULL, 
	is_ease_primary_ra BOOLEAN DEFAULT true NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (client_id)
);

CREATE TABLE client_notes (
	id VARCHAR NOT NULL, 
	client_id UUID NOT NULL, 
	content TEXT NOT NULL, 
	author_name VARCHAR NOT NULL, 
	created_by UUID, 
	tags VARCHAR[], 
	associated_service VARCHAR, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE client_services (
	id VARCHAR NOT NULL, 
	client_id UUID NOT NULL, 
	service_id VARCHAR NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT idx_client_services_unique UNIQUE (client_id, service_id)
);

CREATE TABLE client_team_assignments (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	client_id UUID NOT NULL, 
	user_id UUID NOT NULL, 
	role VARCHAR NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id), 
	CONSTRAINT client_team_assignments_client_user_role_unique UNIQUE (client_id, user_id, role)
);

CREATE TABLE company_license_orders (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	client_id UUID NOT NULL, 
	state VARCHAR NOT NULL, 
	license_name VARCHAR NOT NULL, 
	license_type VARCHAR, 
	overall_status licenseorderoverallstatus DEFAULT 'Not_Started' NOT NULL, 
	due_date DATE, 
	ease_owner_id UUID, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	completion_pct INTEGER DEFAULT '0' NOT NULL, 
	mortgage_license componentstatus, 
	nmls_acn componentstatus, 
	sos_name_change componentstatus, 
	non_del_activity componentstatus, 
	qualified_individual componentstatus, 
	foreign_entity componentstatus, 
	surety_bond componentstatus, 
	internal_notes VARCHAR, 
	client_notes VARCHAR, 
	raw_data JSONB, 
	PRIMARY KEY (id), 
	CONSTRAINT company_license_orders_client_state_license_unique UNIQUE (client_id, state, license_name)
);

CREATE TABLE company_licenses (
	id VARCHAR NOT NULL, 
	client_id UUID NOT NULL, 
	state VARCHAR NOT NULL, 
	license_name_type VARCHAR NOT NULL, 
	license_number VARCHAR NOT NULL, 
	status VARCHAR NOT NULL, 
	effective_date VARCHAR, 
	expires_date VARCHAR, 
	ease_ra BOOLEAN DEFAULT false NOT NULL, 
	renewal_status VARCHAR, 
	ra_owner VARCHAR, 
	ra_status VARCHAR, 
	ra_due VARCHAR, 
	dbas INTEGER, 
	next_state_due VARCHAR, 
	risk VARCHAR, 
	raw_data JSON, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	PRIMARY KEY (id)
);

CREATE TABLE compensation_history (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	employee_id UUID NOT NULL, 
	pay_type paytype NOT NULL, 
	pay_rate NUMERIC(10, 2) NOT NULL, 
	pay_frequency payfrequency NOT NULL, 
	effective_date DATE NOT NULL, 
	end_date DATE, 
	notes TEXT, 
	changed_by_user_id UUID, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE complaint_audits (
	id VARCHAR NOT NULL, 
	client_id UUID NOT NULL, 
	name VARCHAR NOT NULL, 
	period_start DATE, 
	period_end DATE, 
	period_label VARCHAR, 
	scope_summary TEXT, 
	objective TEXT, 
	status complaintauditstatus DEFAULT 'DRAFT' NOT NULL, 
	risk_rating VARCHAR, 
	risk_score INTEGER, 
	total_complaints INTEGER, 
	high_risk_complaint_count INTEGER, 
	repeat_actor_complaint_count INTEGER, 
	avg_time_to_resolve_days FLOAT, 
	percent_within_policy_timeline FLOAT, 
	udaap_flag_count INTEGER, 
	fair_lending_flag_count INTEGER, 
	trend_summary TEXT, 
	hotspot_summary TEXT, 
	metrics_notes TEXT, 
	lead_auditor_id UUID, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	finalized_at TIMESTAMP WITH TIME ZONE, 
	summary_conclusion TEXT, 
	key_recommendations TEXT, 
	internal_notes TEXT, 
	client_summary_notes TEXT, 
	PRIMARY KEY (id)
);

CREATE TABLE compliance_feed_items (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	source_id UUID NOT NULL, 
	title VARCHAR NOT NULL, 
	link VARCHAR NOT NULL, 
	summary VARCHAR, 
	posted_date TIMESTAMP WITH TIME ZONE, 
	state_code VARCHAR, 
	regulator VARCHAR, 
	item_type VARCHAR NOT NULL, 
	tags VARCHAR[] DEFAULT '{}'::text[], 
	status VARCHAR DEFAULT 'new' NOT NULL, 
	reviewed_by UUID, 
	reviewed_at TIMESTAMP WITH TIME ZONE, 
	content_hash VARCHAR NOT NULL, 
	raw_data JSON DEFAULT '{}'::json, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (content_hash)
);

CREATE TABLE compliance_huddle_meetings (
	id VARCHAR NOT NULL, 
	client_id UUID NOT NULL, 
	meeting_date TIMESTAMP WITH TIME ZONE NOT NULL, 
	category VARCHAR DEFAULT 'ad_hoc' NOT NULL, 
	notes TEXT, 
	fireflies_meeting_id VARCHAR, 
	fireflies_meeting_url VARCHAR, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (fireflies_meeting_id)
);

CREATE TABLE employee_checklists (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	employee_id UUID NOT NULL, 
	checklist_type checklisttype NOT NULL, 
	status checkliststatus NOT NULL, 
	started_at TIMESTAMP WITH TIME ZONE, 
	completed_at TIMESTAMP WITH TIME ZONE, 
	assigned_to_user_id UUID, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE examinations (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	client_id UUID NOT NULL, 
	name VARCHAR NOT NULL, 
	states VARCHAR[] NOT NULL, 
	regulator VARCHAR NOT NULL, 
	exam_type VARCHAR NOT NULL, 
	status VARCHAR NOT NULL, 
	risk VARCHAR NOT NULL, 
	start_date DATE, 
	target_end_date DATE, 
	next_deadline DATE, 
	next_deadline_description TEXT, 
	ease_owner_id UUID, 
	ease_owner_name VARCHAR, 
	client_contact_name VARCHAR, 
	client_contact_email VARCHAR, 
	client_contact_phone VARCHAR, 
	notes TEXT, 
	findings_count INTEGER DEFAULT 0 NOT NULL, 
	document_requests_count INTEGER DEFAULT 0 NOT NULL, 
	document_uploads_count INTEGER DEFAULT 0 NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE filing_requests (
	filing_request_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	client_id UUID NOT NULL, 
	filing_type filingtype NOT NULL, 
	jurisdiction VARCHAR NOT NULL, 
	entity_name VARCHAR, 
	entity_type VARCHAR, 
	domestic_or_foreign domesticorforeign, 
	expedite_level expeditelevel NOT NULL, 
	delivery_method filingdeliverymethod NOT NULL, 
	additional_parameters JSONB, 
	fee_scenario_key VARCHAR, 
	state_fee NUMERIC(10, 2), 
	elite_margin NUMERIC(10, 2), 
	total_client_charge NUMERIC(10, 2), 
	status filingrequeststatus DEFAULT 'DRAFT' NOT NULL, 
	created_by UUID, 
	assigned_to UUID, 
	submitted_date DATE, 
	accepted_date DATE, 
	rejected_date DATE, 
	rejection_reason TEXT, 
	confirmation_number VARCHAR, 
	notes TEXT, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (filing_request_id)
);

CREATE TABLE forms_resource_documents (
	id VARCHAR NOT NULL, 
	client_id UUID NOT NULL, 
	title VARCHAR NOT NULL, 
	description TEXT, 
	category formsresourcecategory NOT NULL, 
	topic_tags JSON, 
	state_tags JSON, 
	audience_tags JSON, 
	doc_type_tags JSON, 
	service_line_tags JSON, 
	internal_document_tags JSON, 
	status_tag formsresourcestatus DEFAULT 'DRAFT' NOT NULL, 
	is_internal BOOLEAN DEFAULT 'false' NOT NULL, 
	owner VARCHAR, 
	effective_date DATE, 
	next_review_date DATE, 
	file_url VARCHAR NOT NULL, 
	original_file_name VARCHAR, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE i9_audits (
	id VARCHAR NOT NULL, 
	client_id UUID NOT NULL, 
	name VARCHAR NOT NULL, 
	audit_date DATE, 
	scope_summary TEXT, 
	objective TEXT, 
	status VARCHAR DEFAULT 'DRAFT' NOT NULL, 
	lead_auditor_id UUID, 
	total_i9s_reviewed INTEGER, 
	clean_count INTEGER, 
	issues_found_count INTEGER, 
	corrected_count INTEGER, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	finalized_at TIMESTAMP WITH TIME ZONE, 
	summary_conclusion TEXT, 
	key_recommendations TEXT, 
	internal_notes TEXT, 
	client_summary_notes TEXT, 
	PRIMARY KEY (id)
);

CREATE TABLE invitations (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	token TEXT NOT NULL, 
	email TEXT NOT NULL, 
	role TEXT NOT NULL, 
	client_id UUID, 
	is_ease_team BOOLEAN DEFAULT false, 
	invited_by TEXT NOT NULL, 
	status TEXT DEFAULT 'pending' NOT NULL, 
	expires_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	accepted_by TEXT, 
	accepted_at TIMESTAMP WITH TIME ZONE, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id), 
	UNIQUE (token)
);

CREATE TABLE invoices (
	invoice_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	client_id UUID NOT NULL, 
	invoice_number VARCHAR NOT NULL, 
	subtotal NUMERIC(10, 2) NOT NULL, 
	tax NUMERIC(10, 2) DEFAULT '0' NOT NULL, 
	total NUMERIC(10, 2) NOT NULL, 
	status invoicestatus DEFAULT 'DRAFT' NOT NULL, 
	issue_date DATE NOT NULL, 
	due_date DATE NOT NULL, 
	paid_date DATE, 
	notes TEXT, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (invoice_id), 
	UNIQUE (invoice_number)
);

CREATE TABLE lms_training_courses (
	id VARCHAR NOT NULL, 
	client_id UUID NOT NULL, 
	talentlms_course_id VARCHAR NOT NULL, 
	name VARCHAR NOT NULL, 
	code VARCHAR, 
	description VARCHAR, 
	category_id VARCHAR, 
	price NUMERIC(10, 2) DEFAULT '0' NOT NULL, 
	status VARCHAR, 
	created_on TIMESTAMP WITH TIME ZONE, 
	last_updated TIMESTAMP WITH TIME ZONE, 
	synced_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT idx_lms_training_courses_client_talentlms UNIQUE (client_id, talentlms_course_id)
);

CREATE TABLE lms_training_metrics (
	id VARCHAR NOT NULL, 
	client_id UUID NOT NULL, 
	total_users INTEGER DEFAULT '0' NOT NULL, 
	total_courses INTEGER DEFAULT '0' NOT NULL, 
	total_progress_records INTEGER DEFAULT '0' NOT NULL, 
	completed_courses_count INTEGER DEFAULT '0' NOT NULL, 
	in_progress_courses_count INTEGER DEFAULT '0' NOT NULL, 
	overall_completion_rate NUMERIC(5, 2) DEFAULT '0' NOT NULL, 
	average_time_spent INTEGER DEFAULT '0' NOT NULL, 
	users_with_100_percent_completion INTEGER DEFAULT '0' NOT NULL, 
	recent_activity_7_days INTEGER DEFAULT '0' NOT NULL, 
	recent_activity_30_days INTEGER DEFAULT '0' NOT NULL, 
	calculated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT idx_lms_training_metrics_client_unique UNIQUE (client_id), 
	UNIQUE (client_id)
);

CREATE TABLE lms_training_progress (
	id VARCHAR NOT NULL, 
	client_id UUID NOT NULL, 
	talentlms_user_id VARCHAR NOT NULL, 
	talentlms_course_id VARCHAR NOT NULL, 
	course_name VARCHAR NOT NULL, 
	progress_percent INTEGER DEFAULT '0' NOT NULL, 
	completed BOOLEAN DEFAULT 'false' NOT NULL, 
	completed_on TIMESTAMP WITH TIME ZONE, 
	last_accessed TIMESTAMP WITH TIME ZONE, 
	time_spent INTEGER DEFAULT '0' NOT NULL, 
	synced_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT idx_lms_training_progress_unique UNIQUE (client_id, talentlms_user_id, talentlms_course_id)
);

CREATE TABLE lms_training_sync_log (
	id VARCHAR NOT NULL, 
	client_id UUID NOT NULL, 
	sync_status VARCHAR NOT NULL, 
	users_synced INTEGER DEFAULT '0' NOT NULL, 
	courses_synced INTEGER DEFAULT '0' NOT NULL, 
	progress_records_synced INTEGER DEFAULT '0' NOT NULL, 
	error_message VARCHAR, 
	started_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	completed_at TIMESTAMP WITH TIME ZONE, 
	PRIMARY KEY (id)
);

CREATE TABLE lms_training_users (
	id VARCHAR NOT NULL, 
	client_id UUID NOT NULL, 
	talentlms_user_id VARCHAR NOT NULL, 
	login VARCHAR NOT NULL, 
	first_name VARCHAR, 
	last_name VARCHAR, 
	email VARCHAR, 
	status VARCHAR, 
	level VARCHAR, 
	points INTEGER DEFAULT '0' NOT NULL, 
	created_on TIMESTAMP WITH TIME ZONE, 
	last_updated TIMESTAMP WITH TIME ZONE, 
	synced_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT idx_lms_training_users_client_talentlms UNIQUE (client_id, talentlms_user_id)
);

CREATE TABLE lo_comp_audits (
	id VARCHAR NOT NULL, 
	client_id UUID NOT NULL, 
	name VARCHAR NOT NULL, 
	period_start DATE, 
	period_end DATE, 
	pay_period_label VARCHAR, 
	objective TEXT, 
	scope_notes TEXT, 
	status VARCHAR DEFAULT 'DRAFT' NOT NULL, 
	risk_rating VARCHAR, 
	risk_score INTEGER, 
	sampled_lo_count INTEGER, 
	sampled_loan_count INTEGER, 
	lead_auditor_id UUID, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	finalized_at TIMESTAMP WITH TIME ZONE, 
	summary_conclusion TEXT, 
	key_recommendations TEXT, 
	internal_notes TEXT, 
	client_summary_notes TEXT, 
	PRIMARY KEY (id)
);

CREATE TABLE loan_audit_cycles (
	id VARCHAR NOT NULL, 
	client_id UUID NOT NULL, 
	cycle_period_start DATE NOT NULL, 
	cycle_period_end DATE NOT NULL, 
	cycle_label VARCHAR, 
	status loanauditcyclestatus DEFAULT 'PLANNED' NOT NULL, 
	total_loans_audited INTEGER DEFAULT '0' NOT NULL, 
	report_generated_at TIMESTAMP WITH TIME ZONE, 
	report_sent_to_client_at TIMESTAMP WITH TIME ZONE, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE mcr_periods (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	client_id UUID NOT NULL, 
	year INTEGER NOT NULL, 
	quarter VARCHAR NOT NULL, 
	period_start DATE NOT NULL, 
	period_end DATE NOT NULL, 
	due_date DATE NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id), 
	CONSTRAINT mcr_periods_client_year_quarter_unique UNIQUE (client_id, year, quarter)
);

CREATE TABLE mlo_licensing_orders (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	client_id UUID NOT NULL, 
	state_code VARCHAR NOT NULL, 
	state_name VARCHAR NOT NULL, 
	order_type VARCHAR NOT NULL, 
	overall_status mloorderoverallstatus DEFAULT 'New' NOT NULL, 
	due_date DATE, 
	ease_owner_id UUID, 
	completion_pct INTEGER DEFAULT '0' NOT NULL, 
	is_closed BOOLEAN DEFAULT 'false' NOT NULL, 
	loan_officer_name VARCHAR NOT NULL, 
	loan_officer_nmls_id VARCHAR NOT NULL, 
	loan_officer_email VARCHAR, 
	loan_officer_phone VARCHAR, 
	linked_person_id UUID, 
	linked_state_license_id UUID, 
	internal_notes VARCHAR, 
	client_notes VARCHAR, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id)
);

CREATE TABLE people (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	client_id UUID NOT NULL, 
	full_name VARCHAR NOT NULL, 
	email VARCHAR, 
	phone VARCHAR, 
	nmls_id VARCHAR, 
	role VARCHAR, 
	acceptable_variations VARCHAR, 
	is_owner_or_exec BOOLEAN, 
	company_name VARCHAR, 
	dba VARCHAR, 
	is_registered_branch_or_team BOOLEAN, 
	branch_team VARCHAR, 
	worker_classification VARCHAR, 
	is_remote_worker BOOLEAN, 
	employment_status VARCHAR, 
	termination_date DATE, 
	employment_notes VARCHAR, 
	phone_number VARCHAR, 
	address VARCHAR, 
	website_url VARCHAR, 
	linkedin_url VARCHAR, 
	facebook_url VARCHAR, 
	twitter_url VARCHAR, 
	instagram_url VARCHAR, 
	reddit_url VARCHAR, 
	tiktok_url VARCHAR, 
	youtube_url VARCHAR, 
	google_business_url VARCHAR, 
	zillow_url VARCHAR, 
	linktree_url VARCHAR, 
	vimeo_url VARCHAR, 
	yelp_url VARCHAR, 
	alignable_url VARCHAR, 
	mortgage_matchup_url VARCHAR, 
	experience_url VARCHAR, 
	licensed_in_alabama BOOLEAN, 
	licensed_in_alaska BOOLEAN, 
	licensed_in_arizona BOOLEAN, 
	licensed_in_arkansas BOOLEAN, 
	licensed_in_california BOOLEAN, 
	licensed_in_colorado BOOLEAN, 
	licensed_in_connecticut BOOLEAN, 
	licensed_in_delaware BOOLEAN, 
	licensed_in_district_of_columbia BOOLEAN, 
	licensed_in_florida BOOLEAN, 
	licensed_in_georgia BOOLEAN, 
	licensed_in_hawaii BOOLEAN, 
	licensed_in_idaho BOOLEAN, 
	licensed_in_illinois BOOLEAN, 
	licensed_in_indiana BOOLEAN, 
	licensed_in_iowa BOOLEAN, 
	licensed_in_kansas BOOLEAN, 
	licensed_in_kentucky BOOLEAN, 
	licensed_in_louisiana BOOLEAN, 
	licensed_in_maine BOOLEAN, 
	licensed_in_maryland BOOLEAN, 
	licensed_in_massachusetts BOOLEAN, 
	licensed_in_michigan BOOLEAN, 
	licensed_in_minnesota BOOLEAN, 
	licensed_in_mississippi BOOLEAN, 
	licensed_in_missouri BOOLEAN, 
	licensed_in_montana BOOLEAN, 
	licensed_in_nebraska BOOLEAN, 
	licensed_in_nevada BOOLEAN, 
	licensed_in_new_hampshire BOOLEAN, 
	licensed_in_new_jersey BOOLEAN, 
	licensed_in_new_mexico BOOLEAN, 
	licensed_in_new_york BOOLEAN, 
	licensed_in_north_carolina BOOLEAN, 
	licensed_in_north_dakota BOOLEAN, 
	licensed_in_ohio BOOLEAN, 
	licensed_in_oklahoma BOOLEAN, 
	licensed_in_oregon BOOLEAN, 
	licensed_in_pennsylvania BOOLEAN, 
	licensed_in_puerto_rico BOOLEAN, 
	licensed_in_rhode_island BOOLEAN, 
	licensed_in_south_carolina BOOLEAN, 
	licensed_in_south_dakota BOOLEAN, 
	licensed_in_tennessee BOOLEAN, 
	licensed_in_texas BOOLEAN, 
	licensed_in_utah BOOLEAN, 
	licensed_in_vermont BOOLEAN, 
	licensed_in_virginia BOOLEAN, 
	licensed_in_washington BOOLEAN, 
	licensed_in_west_virginia BOOLEAN, 
	licensed_in_wisconsin BOOLEAN, 
	licensed_in_wyoming BOOLEAN, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id)
);

CREATE TABLE pto_balances (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	employee_id UUID NOT NULL, 
	year INTEGER NOT NULL, 
	pto_accrued NUMERIC(5, 2) NOT NULL, 
	pto_used NUMERIC(5, 2) NOT NULL, 
	pto_balance NUMERIC(5, 2) NOT NULL, 
	sick_accrued NUMERIC(5, 2) NOT NULL, 
	sick_used NUMERIC(5, 2) NOT NULL, 
	sick_balance NUMERIC(5, 2) NOT NULL, 
	accrual_settings JSONB, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT idx_pto_balances_employee_year_unique UNIQUE (employee_id, year)
);

CREATE TABLE pto_requests (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	employee_id UUID NOT NULL, 
	request_type ptorequesttype NOT NULL, 
	start_date DATE NOT NULL, 
	end_date DATE NOT NULL, 
	total_days NUMERIC(5, 2) NOT NULL, 
	status ptorequeststatus NOT NULL, 
	submitted_at TIMESTAMP WITH TIME ZONE, 
	approved_at TIMESTAMP WITH TIME ZONE, 
	denied_at TIMESTAMP WITH TIME ZONE, 
	approved_by_user_id UUID, 
	denied_by_user_id UUID, 
	reason TEXT, 
	denial_reason TEXT, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE registered_agent_services (
	ra_service_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	client_id UUID NOT NULL, 
	entity_name VARCHAR NOT NULL, 
	entity_type VARCHAR NOT NULL, 
	jurisdiction VARCHAR NOT NULL, 
	domestic_or_foreign domesticorforeign NOT NULL, 
	provider_cost NUMERIC(10, 2) DEFAULT '45.00' NOT NULL, 
	elite_margin NUMERIC(10, 2) DEFAULT '80.00' NOT NULL, 
	client_annual_fee NUMERIC(10, 2) DEFAULT '125.00' NOT NULL, 
	billing_cycle VARCHAR DEFAULT 'ANNUAL' NOT NULL, 
	started_ra_on DATE NOT NULL, 
	billing_anchor_type rabillinganchortype DEFAULT 'ANNIVERSARY' NOT NULL, 
	billing_anchor_value VARCHAR, 
	next_billing_date DATE NOT NULL, 
	status raservicestatus DEFAULT 'PENDING' NOT NULL, 
	filing_type filingtype DEFAULT 'PERIODIC_REPORT', 
	dba_name VARCHAR, 
	expedite_level expeditelevel DEFAULT 'STANDARD', 
	delivery_method filingdeliverymethod DEFAULT 'ONLINE', 
	notes TEXT, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	task_id UUID, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (ra_service_id)
);

CREATE TABLE registered_agents (
	id VARCHAR NOT NULL, 
	client_id UUID NOT NULL, 
	state VARCHAR NOT NULL, 
	provider VARCHAR NOT NULL, 
	notes VARCHAR, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE regulatory_intelligence (
	id VARCHAR NOT NULL, 
	state VARCHAR NOT NULL, 
	regulator_name VARCHAR NOT NULL, 
	enforcement_type VARCHAR NOT NULL, 
	violation_category VARCHAR, 
	title VARCHAR NOT NULL, 
	respondent_name VARCHAR, 
	case_number VARCHAR, 
	date_issued TIMESTAMP WITH TIME ZONE NOT NULL, 
	source_url VARCHAR, 
	statute_citation VARCHAR, 
	statute_subsections VARCHAR[] DEFAULT '{}'::text[] NOT NULL, 
	federal_citation VARCHAR, 
	summary TEXT NOT NULL, 
	allegations TEXT, 
	specific_example TEXT, 
	outcome_terms TEXT, 
	penalty_amount NUMERIC(12, 2), 
	license_action VARCHAR, 
	is_client_safe BOOLEAN DEFAULT false NOT NULL, 
	internal_notes TEXT, 
	created_by UUID, 
	updated_by UUID, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE state_filing_periods (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	client_id UUID NOT NULL, 
	year INTEGER NOT NULL, 
	period_start DATE NOT NULL, 
	period_end DATE NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id), 
	CONSTRAINT state_filing_periods_client_year_unique UNIQUE (client_id, year)
);

CREATE TABLE ticket_document_anchors (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	ticket_id UUID NOT NULL, 
	document_type VARCHAR NOT NULL, 
	document_id VARCHAR NOT NULL, 
	document_table VARCHAR NOT NULL, 
	anchor_type anchortype NOT NULL, 
	relationship VARCHAR, 
	PRIMARY KEY (id)
);

CREATE TABLE ticket_events (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	ticket_id UUID NOT NULL, 
	event_type ticketeventtype NOT NULL, 
	metadata JSONB, 
	created_by_user_id UUID, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE ticket_feed_items (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	ticket_id UUID NOT NULL, 
	type feeditemtype NOT NULL, 
	actor_id UUID, 
	actor_name VARCHAR, 
	content TEXT, 
	metadata JSONB, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE ticket_knowledge_links (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	ticket_id UUID NOT NULL, 
	knowledge_id VARCHAR NOT NULL, 
	relevance_score FLOAT, 
	suggested_by VARCHAR, 
	PRIMARY KEY (id)
);

CREATE TABLE ticket_messages (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	ticket_id UUID NOT NULL, 
	direction messagedirection NOT NULL, 
	source messagesource NOT NULL, 
	author_user_id UUID, 
	author_contact_id VARCHAR, 
	body_text TEXT NOT NULL, 
	body_html TEXT, 
	is_client_visible BOOLEAN DEFAULT true NOT NULL, 
	email_message_id VARCHAR, 
	email_in_reply_to VARCHAR, 
	email_references VARCHAR, 
	email_raw_headers TEXT, 
	email_parsed_from VARCHAR, 
	email_parsed_to VARCHAR[] DEFAULT '{}' NOT NULL, 
	email_parsed_cc VARCHAR[] DEFAULT '{}' NOT NULL, 
	email_parsed_bcc VARCHAR[] DEFAULT '{}' NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE ticket_related_records (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	ticket_id UUID NOT NULL, 
	related_type VARCHAR NOT NULL, 
	related_id VARCHAR NOT NULL, 
	related_name VARCHAR, 
	relationship_type VARCHAR DEFAULT 'related' NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ticket_related_records_unique UNIQUE (ticket_id, related_type, related_id)
);

CREATE TABLE ticket_sla (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	ticket_id UUID NOT NULL, 
	category VARCHAR NOT NULL, 
	priority ticketpriority NOT NULL, 
	first_response_target INTEGER, 
	resolution_target INTEGER, 
	first_response_at TIMESTAMP WITH TIME ZONE, 
	first_response_elapsed INTEGER, 
	resolution_at TIMESTAMP WITH TIME ZONE, 
	resolution_elapsed INTEGER, 
	is_breached BOOLEAN DEFAULT false NOT NULL, 
	breached_at TIMESTAMP WITH TIME ZONE, 
	escalation_level INTEGER DEFAULT 0 NOT NULL, 
	sla_policy_id UUID, 
	sla_policy_name VARCHAR, 
	first_response_deadline TIMESTAMP WITH TIME ZONE, 
	resolution_deadline TIMESTAMP WITH TIME ZONE, 
	time_remaining_minutes INTEGER, 
	PRIMARY KEY (id), 
	UNIQUE (ticket_id)
);

CREATE TABLE ticket_team_members (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	ticket_id UUID NOT NULL, 
	user_id UUID NOT NULL, 
	role ticketteamrole NOT NULL, 
	added_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT ticket_team_members_unique UNIQUE (ticket_id, user_id)
);

CREATE TABLE time_entries (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	employee_id UUID NOT NULL, 
	week_start_date DATE NOT NULL, 
	week_end_date DATE NOT NULL, 
	total_hours NUMERIC(5, 2) NOT NULL, 
	regular_hours NUMERIC(5, 2), 
	overtime_hours NUMERIC(5, 2), 
	status timeentrystatus NOT NULL, 
	submitted_at TIMESTAMP WITH TIME ZONE, 
	approved_at TIMESTAMP WITH TIME ZONE, 
	approved_by_user_id UUID, 
	notes TEXT, 
	daily_breakdown JSONB, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT idx_time_entries_employee_week_unique UNIQUE (employee_id, week_start_date)
);

CREATE TABLE training_audits (
	id VARCHAR NOT NULL, 
	client_id UUID NOT NULL, 
	name VARCHAR NOT NULL, 
	period_start DATE, 
	period_end DATE, 
	period_label VARCHAR, 
	scope_summary TEXT, 
	objective TEXT, 
	status trainingauditstatus DEFAULT 'DRAFT' NOT NULL, 
	risk_rating VARCHAR, 
	risk_score INTEGER, 
	total_participants INTEGER, 
	total_training_records INTEGER, 
	overall_completion_rate FLOAT, 
	high_risk_exception_count INTEGER, 
	lead_auditor_id UUID, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	finalized_at TIMESTAMP WITH TIME ZONE, 
	summary_conclusion TEXT, 
	key_recommendations TEXT, 
	internal_notes TEXT, 
	client_summary_notes TEXT, 
	PRIMARY KEY (id)
);

CREATE TABLE user_activity_logs (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	timestamp TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	user_id UUID, 
	clerk_user_id TEXT, 
	user_email TEXT DEFAULT '' NOT NULL, 
	user_name TEXT DEFAULT '' NOT NULL, 
	user_role TEXT DEFAULT '' NOT NULL, 
	action_type TEXT NOT NULL, 
	action TEXT DEFAULT '' NOT NULL, 
	description TEXT DEFAULT '' NOT NULL, 
	ip_address TEXT, 
	user_agent TEXT, 
	metadata JSON, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE "TaskAttachment" (
	id VARCHAR NOT NULL, 
	"createdAt" TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	"taskId" VARCHAR NOT NULL, 
	"fileName" VARCHAR NOT NULL, 
	"fileUrl" VARCHAR NOT NULL, 
	"fileSize" INTEGER, 
	"mimeType" VARCHAR, 
	"uploadedById" VARCHAR, 
	"uploadedByName" VARCHAR NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE "TaskAuditLog" (
	id VARCHAR NOT NULL, 
	"createdAt" TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	"taskId" VARCHAR NOT NULL, 
	action taskauditaction NOT NULL, 
	"fieldName" VARCHAR, 
	"oldValue" TEXT, 
	"newValue" TEXT, 
	"actorId" VARCHAR, 
	"actorName" VARCHAR NOT NULL, 
	"commentId" VARCHAR, 
	"attachmentId" VARCHAR, 
	PRIMARY KEY (id)
);

CREATE TABLE "TaskComment" (
	id VARCHAR NOT NULL, 
	"createdAt" TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	"updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	"taskId" VARCHAR NOT NULL, 
	"authorId" VARCHAR, 
	"authorName" VARCHAR NOT NULL, 
	content TEXT NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE audit_compliance_score (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	client_id UUID NOT NULL, 
	entity_id UUID NOT NULL, 
	cycle_id UUID NOT NULL, 
	score INTEGER NOT NULL, 
	trend_direction VARCHAR, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT uq_audit_compliance_score_client_entity_cycle UNIQUE (client_id, entity_id, cycle_id)
);

CREATE TABLE audit_entity_attachments (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	client_id UUID NOT NULL, 
	entity_id UUID NOT NULL, 
	uploaded_by_id UUID NOT NULL, 
	file_name VARCHAR NOT NULL, 
	file_url VARCHAR NOT NULL, 
	file_size INTEGER, 
	file_type VARCHAR, 
	description TEXT, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE audit_entity_notes (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	client_id UUID NOT NULL, 
	entity_id UUID NOT NULL, 
	author_id UUID NOT NULL, 
	body TEXT NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE audit_entity_risk_score (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	client_id UUID NOT NULL, 
	entity_id UUID NOT NULL, 
	cycle_id UUID, 
	score INTEGER NOT NULL, 
	trend VARCHAR, 
	calculated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT uq_audit_entity_risk_score_client_entity_cycle UNIQUE (client_id, entity_id, cycle_id)
);

CREATE TABLE audit_runs (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	client_id UUID NOT NULL, 
	entity_id UUID NOT NULL, 
	cycle_id UUID, 
	run_type VARCHAR NOT NULL, 
	status VARCHAR DEFAULT 'not_started' NOT NULL, 
	run_label VARCHAR NOT NULL, 
	run_date TIMESTAMP WITH TIME ZONE, 
	total_items_reviewed INTEGER, 
	total_findings INTEGER, 
	overdue_finding_count INTEGER, 
	scope_summary TEXT, 
	platforms_covered JSONB, 
	urls_reviewed JSONB, 
	notes TEXT, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE billing_items (
	billing_item_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	client_id UUID NOT NULL, 
	filing_request_id UUID, 
	ra_service_id UUID, 
	invoice_id UUID, 
	description VARCHAR NOT NULL, 
	type billingitemtype NOT NULL, 
	provider_cost NUMERIC(10, 2), 
	state_fee NUMERIC(10, 2), 
	elite_margin NUMERIC(10, 2) NOT NULL, 
	total_amount NUMERIC(10, 2) NOT NULL, 
	billing_status billingstatus DEFAULT 'READY_FOR_BILLING', 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (billing_item_id)
);

CREATE TABLE bond_audit_records (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	audit_id UUID NOT NULL, 
	license_type VARCHAR NOT NULL, 
	current_bond_amount NUMERIC(15, 2) NOT NULL, 
	required_bond_amount NUMERIC(15, 2), 
	difference NUMERIC(15, 2), 
	status VARCHAR, 
	notes VARCHAR, 
	internal_notes VARCHAR, 
	loan_volume_prior_year NUMERIC(15, 2), 
	loan_volume_prior_calendar_year NUMERIC(15, 2), 
	loan_volume_prior_calendar_year_combination NUMERIC(15, 2), 
	loan_volume_prior_calendar_year_banker NUMERIC(15, 2), 
	loan_volume_prior_calendar_year_broker NUMERIC(15, 2), 
	loan_volume_prior_calendar_year_corr_lender NUMERIC(15, 2), 
	loan_volume_prior_calendar_year_lender NUMERIC(15, 2), 
	loan_volume_prior_calendar_year_dual NUMERIC(15, 2), 
	aggregate_loan_volume_prior_calendar_year NUMERIC(15, 2), 
	sponsored_mlo_count_current_licensing_year INTEGER, 
	total_assets_plus_unpaid_loans_prior_fy NUMERIC(15, 2), 
	loan_volume_brokered NUMERIC(15, 2), 
	loan_volume_funded NUMERIC(15, 2), 
	loan_volume_serviced NUMERIC(15, 2), 
	loan_volume NUMERIC(15, 2), 
	number_of_ny_applications INTEGER, 
	number_of_locations INTEGER, 
	metric1_value NUMERIC(15, 2), 
	metric1_as_of_date DATE, 
	additional_metrics JSONB, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id)
);

CREATE TABLE bond_audit_results (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	audit_id UUID NOT NULL, 
	total_licenses INTEGER DEFAULT 0, 
	compliant_licenses INTEGER DEFAULT 0, 
	non_compliant_licenses INTEGER DEFAULT 0, 
	total_required_bond NUMERIC(15, 2) DEFAULT 0, 
	total_current_bond NUMERIC(15, 2) DEFAULT 0, 
	total_deficiency NUMERIC(15, 2) DEFAULT 0, 
	recommendations JSONB, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id), 
	UNIQUE (audit_id)
);

CREATE TABLE bsa_audit_attachments (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	audit_id UUID NOT NULL, 
	risk_factor_id VARCHAR NOT NULL, 
	file_name VARCHAR NOT NULL, 
	file_path VARCHAR NOT NULL, 
	file_size INTEGER, 
	file_type VARCHAR, 
	uploaded_by UUID, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id)
);

CREATE TABLE bsa_audit_comments (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	audit_id UUID NOT NULL, 
	risk_factor_id VARCHAR NOT NULL, 
	comment VARCHAR NOT NULL, 
	created_by UUID, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id)
);

CREATE TABLE bsa_audit_inputs (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	audit_id UUID NOT NULL, 
	risk_factor_id VARCHAR NOT NULL, 
	inherent_risk_definition VARCHAR, 
	control_strength VARCHAR, 
	likelihood_score INTEGER, 
	impact_score INTEGER, 
	residual_risk VARCHAR, 
	residual_score INTEGER, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id), 
	CONSTRAINT uq_bsa_audit_inputs_audit_risk UNIQUE (audit_id, risk_factor_id)
);

CREATE TABLE checklist_items (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	checklist_id UUID NOT NULL, 
	item_text VARCHAR NOT NULL, 
	category checklistitemcategory NOT NULL, 
	status checklistitemstatus NOT NULL, 
	assigned_to_user_id UUID, 
	completed_by_user_id UUID, 
	completed_at TIMESTAMP WITH TIME ZONE, 
	notes TEXT, 
	"order" INTEGER NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE client_branches (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	client_id UUID NOT NULL, 
	name VARCHAR NOT NULL, 
	nmls_branch_id VARCHAR, 
	address VARCHAR, 
	city VARCHAR, 
	state VARCHAR, 
	zip_code VARCHAR, 
	phone VARCHAR, 
	email VARCHAR, 
	website VARCHAR, 
	is_main_office BOOLEAN DEFAULT false NOT NULL, 
	is_active BOOLEAN DEFAULT true NOT NULL, 
	manager_id UUID, 
	notes TEXT, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE client_dbas (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	branding_id UUID NOT NULL, 
	client_id UUID NOT NULL, 
	dba_name VARCHAR NOT NULL, 
	nmls_id VARCHAR, 
	logo_url VARCHAR, 
	state_jurisdictions VARCHAR[] DEFAULT '{}'::text[], 
	is_primary BOOLEAN DEFAULT false NOT NULL, 
	is_active BOOLEAN DEFAULT true NOT NULL, 
	notes TEXT, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE client_documents (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	client_id UUID NOT NULL, 
	category clientdocumentcategory NOT NULL, 
	file_name VARCHAR NOT NULL, 
	file_path VARCHAR NOT NULL, 
	file_size INTEGER, 
	file_type VARCHAR, 
	uploaded_by UUID, 
	mcr_period_id UUID, 
	mcr_year INTEGER, 
	mcr_quarter VARCHAR, 
	document_type VARCHAR, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id)
);

CREATE TABLE company_license_events (
	id VARCHAR NOT NULL, 
	client_id UUID NOT NULL, 
	license_id VARCHAR, 
	entity_name VARCHAR NOT NULL, 
	jurisdiction VARCHAR NOT NULL, 
	registration_number VARCHAR, 
	event_name VARCHAR NOT NULL, 
	event_type VARCHAR NOT NULL, 
	event_due_date DATE NOT NULL, 
	assigned_to_id UUID, 
	filing_fee NUMERIC(10, 2), 
	status VARCHAR DEFAULT 'Incomplete' NOT NULL, 
	notes VARCHAR, 
	completed_date TIMESTAMP WITH TIME ZONE, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE company_license_order_activities (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	order_id UUID NOT NULL, 
	timestamp TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	user_id UUID, 
	event_type VARCHAR NOT NULL, 
	message VARCHAR NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE company_license_order_checklist_items (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	order_id UUID NOT NULL, 
	title VARCHAR NOT NULL, 
	description VARCHAR, 
	completed BOOLEAN DEFAULT 'false' NOT NULL, 
	completed_at TIMESTAMP WITH TIME ZONE, 
	completed_by UUID, 
	item_order INTEGER DEFAULT '0' NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE company_license_order_documents (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	order_id UUID NOT NULL, 
	file_name VARCHAR NOT NULL, 
	file_type VARCHAR, 
	url VARCHAR NOT NULL, 
	uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	uploaded_by UUID, 
	PRIMARY KEY (id)
);

CREATE TABLE complaint_audit_documents (
	id VARCHAR NOT NULL, 
	audit_id VARCHAR NOT NULL, 
	type complaintdocumenttype NOT NULL, 
	label VARCHAR NOT NULL, 
	url VARCHAR NOT NULL, 
	notes TEXT, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id)
);

CREATE TABLE complaint_audit_governance (
	id VARCHAR NOT NULL, 
	audit_id VARCHAR NOT NULL, 
	has_complaint_policy BOOLEAN DEFAULT 'false' NOT NULL, 
	complaint_policy_adequate BOOLEAN, 
	complaint_policy_comments TEXT, 
	has_documented_procedures BOOLEAN DEFAULT 'false' NOT NULL, 
	procedures_adequate BOOLEAN, 
	procedures_comments TEXT, 
	has_centralized_log BOOLEAN DEFAULT 'false' NOT NULL, 
	log_completeness_adequate BOOLEAN, 
	log_comments TEXT, 
	has_multiple_intake_channels BOOLEAN DEFAULT 'false' NOT NULL, 
	intake_channels_comments TEXT, 
	has_defined_response_timelines BOOLEAN DEFAULT 'false' NOT NULL, 
	response_timeline_comments TEXT, 
	has_escalation_process BOOLEAN DEFAULT 'false' NOT NULL, 
	escalation_comments TEXT, 
	mgmt_reporting_in_place BOOLEAN DEFAULT 'false' NOT NULL, 
	board_reporting_in_place BOOLEAN DEFAULT 'false' NOT NULL, 
	reporting_comments TEXT, 
	trend_analysis_performed BOOLEAN DEFAULT 'false' NOT NULL, 
	trend_analysis_comments TEXT, 
	remediation_process_documented BOOLEAN DEFAULT 'false' NOT NULL, 
	remediation_comments TEXT, 
	program_reviewed_annually BOOLEAN DEFAULT 'false' NOT NULL, 
	last_review_date DATE, 
	governance_overall_comments TEXT, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id), 
	UNIQUE (audit_id)
);

CREATE TABLE complaint_audit_items (
	id VARCHAR NOT NULL, 
	audit_id VARCHAR NOT NULL, 
	complaint_log_id VARCHAR, 
	complaint_id VARCHAR, 
	received_date DATE, 
	source complaintsource NOT NULL, 
	channel complaintchannel, 
	consumer_name VARCHAR, 
	loan_id VARCHAR, 
	loan_number VARCHAR, 
	state VARCHAR, 
	product_type VARCHAR, 
	issue_category complaintissuecategory NOT NULL, 
	issue_subcategory VARCHAR, 
	complaint_summary TEXT NOT NULL, 
	investigation_summary TEXT, 
	root_cause_category complaintrootcause, 
	root_cause_notes TEXT, 
	resolution_summary TEXT, 
	resolution_date DATE, 
	time_to_resolve_days FLOAT, 
	within_policy_timeline BOOLEAN, 
	status complaintstatus DEFAULT 'OPEN' NOT NULL, 
	escalation_level complaintescalationlevel DEFAULT 'NONE' NOT NULL, 
	severity complaintseverity DEFAULT 'LOW' NOT NULL, 
	udaap_flag BOOLEAN, 
	fair_lending_flag BOOLEAN, 
	documentation_complete BOOLEAN DEFAULT 'false' NOT NULL, 
	vendor_involved BOOLEAN, 
	vendor_name VARCHAR, 
	lo_id UUID, 
	lo_name VARCHAR, 
	branch_name VARCHAR, 
	notes TEXT, 
	"createdAt" TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	"updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id)
);

CREATE TABLE compliance_huddle_action_items (
	id VARCHAR NOT NULL, 
	meeting_id VARCHAR NOT NULL, 
	description VARCHAR NOT NULL, 
	owner VARCHAR NOT NULL, 
	due_date TIMESTAMP WITH TIME ZONE, 
	completed BOOLEAN DEFAULT false NOT NULL, 
	completed_date TIMESTAMP WITH TIME ZONE, 
	PRIMARY KEY (id)
);

CREATE TABLE compliance_huddle_agenda_topics (
	id VARCHAR NOT NULL, 
	meeting_id VARCHAR NOT NULL, 
	topic VARCHAR NOT NULL, 
	"order" INTEGER DEFAULT 0 NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE compliance_huddle_attachments (
	id VARCHAR NOT NULL, 
	meeting_id VARCHAR NOT NULL, 
	file_name VARCHAR NOT NULL, 
	file_url VARCHAR NOT NULL, 
	uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE compliance_huddle_linked_items (
	id VARCHAR NOT NULL, 
	meeting_id VARCHAR NOT NULL, 
	type VARCHAR NOT NULL, 
	item_id VARCHAR NOT NULL, 
	item_name VARCHAR NOT NULL, 
	item_description TEXT, 
	PRIMARY KEY (id)
);

CREATE TABLE consumer_complaints (
	id VARCHAR NOT NULL, 
	client_id UUID NOT NULL, 
	borrower_name VARCHAR NOT NULL, 
	relationship_to_company VARCHAR, 
	loan_number VARCHAR, 
	channel_received VARCHAR, 
	source_type VARCHAR, 
	date_received TIMESTAMP WITH TIME ZONE NOT NULL, 
	date_acknowledged TIMESTAMP WITH TIME ZONE, 
	date_resolved TIMESTAMP WITH TIME ZONE, 
	ack_deadline TIMESTAMP WITH TIME ZONE, 
	resolution_deadline TIMESTAMP WITH TIME ZONE, 
	product_type VARCHAR, 
	channel_type VARCHAR, 
	property_state VARCHAR, 
	issue_category VARCHAR, 
	issue_subcategory VARCHAR, 
	regulator VARCHAR, 
	cfpb_case_id VARCHAR, 
	assigned_to_id UUID, 
	priority VARCHAR, 
	status VARCHAR DEFAULT 'Open' NOT NULL, 
	monetary_relief_amount NUMERIC(18, 2), 
	non_monetary_relief_description TEXT, 
	complaint_description TEXT, 
	root_cause TEXT, 
	corrective_action TEXT, 
	resolution_summary TEXT, 
	reported_to_management BOOLEAN DEFAULT 'false' NOT NULL, 
	reported_to_board BOOLEAN DEFAULT 'false' NOT NULL, 
	created_by_id UUID NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id)
);

CREATE TABLE exam_attachments (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	exam_id UUID NOT NULL, 
	name VARCHAR NOT NULL, 
	url VARCHAR NOT NULL, 
	uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	uploaded_by UUID, 
	size INTEGER, 
	category VARCHAR, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE exam_findings (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	exam_id UUID NOT NULL, 
	title VARCHAR NOT NULL, 
	description TEXT NOT NULL, 
	severity VARCHAR NOT NULL, 
	status VARCHAR DEFAULT 'open' NOT NULL, 
	identified_date DATE NOT NULL, 
	due_date DATE, 
	remediation_notes TEXT, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE exam_milestones (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	exam_id UUID NOT NULL, 
	name VARCHAR NOT NULL, 
	due_date DATE NOT NULL, 
	completed BOOLEAN DEFAULT false NOT NULL, 
	completed_date DATE, 
	description TEXT, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE filing_queue (
	queue_item_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	ra_service_id UUID NOT NULL, 
	filing_type filingtype DEFAULT 'PERIODIC_REPORT' NOT NULL, 
	jurisdiction VARCHAR NOT NULL, 
	entity_name VARCHAR NOT NULL, 
	entity_type VARCHAR NOT NULL, 
	due_date DATE NOT NULL, 
	earliest_filing_date DATE NOT NULL, 
	status filingqueuestatus DEFAULT 'PENDING' NOT NULL, 
	filing_request_id UUID, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (queue_item_id)
);

CREATE TABLE i9_audit_documents (
	id VARCHAR NOT NULL, 
	audit_id VARCHAR NOT NULL, 
	type VARCHAR NOT NULL, 
	label VARCHAR NOT NULL, 
	url VARCHAR NOT NULL, 
	notes TEXT, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE i9_audit_governance (
	id VARCHAR NOT NULL, 
	audit_id VARCHAR NOT NULL, 
	has_i9_policy BOOLEAN DEFAULT false NOT NULL, 
	i9_policy_adequate BOOLEAN, 
	i9_policy_comments TEXT, 
	has_documented_procedures BOOLEAN DEFAULT false NOT NULL, 
	procedures_adequate BOOLEAN, 
	procedures_comments TEXT, 
	has_designated_i9_administrator BOOLEAN DEFAULT false NOT NULL, 
	administrator_trained BOOLEAN, 
	administrator_comments TEXT, 
	has_training_program BOOLEAN DEFAULT false NOT NULL, 
	training_adequate BOOLEAN, 
	training_comments TEXT, 
	has_retention_procedures BOOLEAN DEFAULT false NOT NULL, 
	retention_procedures_adequate BOOLEAN, 
	retention_procedures_comments TEXT, 
	has_destruction_procedures BOOLEAN DEFAULT false NOT NULL, 
	destruction_procedures_adequate BOOLEAN, 
	destruction_procedures_comments TEXT, 
	everify_procedures_documented BOOLEAN DEFAULT false NOT NULL, 
	everify_procedures_comments TEXT, 
	remote_verification_procedures_documented BOOLEAN DEFAULT false NOT NULL, 
	remote_verification_procedures_comments TEXT, 
	program_reviewed_annually BOOLEAN DEFAULT false NOT NULL, 
	last_review_date DATE, 
	governance_overall_comments TEXT, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (audit_id)
);

CREATE TABLE i9_audit_items (
	id VARCHAR NOT NULL, 
	audit_id VARCHAR NOT NULL, 
	employee_id UUID, 
	employee_name VARCHAR NOT NULL, 
	employee_ssn_last4 VARCHAR, 
	hire_date DATE NOT NULL, 
	termination_date DATE, 
	i9_completion_date DATE, 
	i9_form_version VARCHAR, 
	i9_document_url VARCHAR, 
	i9_location VARCHAR, 
	section1_completed_date DATE, 
	section1_completed_by VARCHAR, 
	section1_timeliness VARCHAR, 
	section2_completed_date DATE, 
	section2_completed_by_user_id UUID, 
	section2_timeliness VARCHAR, 
	section2_remote_verification BOOLEAN DEFAULT false NOT NULL, 
	section2_remote_procedures_notes TEXT, 
	section3_required BOOLEAN DEFAULT false NOT NULL, 
	section3_completed_date DATE, 
	section3_reason VARCHAR, 
	everify_used BOOLEAN DEFAULT false NOT NULL, 
	everify_case_number VARCHAR, 
	everify_result VARCHAR, 
	everify_tnc_resolution TEXT, 
	retention_required_until DATE, 
	can_be_destroyed BOOLEAN DEFAULT false NOT NULL, 
	destruction_eligibility_date DATE, 
	review_status VARCHAR DEFAULT 'NOT_STARTED' NOT NULL, 
	assigned_reviewer_id UUID, 
	review_started_at TIMESTAMP WITH TIME ZONE, 
	review_completed_at TIMESTAMP WITH TIME ZONE, 
	requires_reverification BOOLEAN DEFAULT false NOT NULL, 
	reverification_due_date DATE, 
	notes TEXT, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE lo_comp_audit_documents (
	id VARCHAR NOT NULL, 
	audit_id VARCHAR NOT NULL, 
	type VARCHAR NOT NULL, 
	label VARCHAR NOT NULL, 
	url VARCHAR NOT NULL, 
	lo_id VARCHAR, 
	lo_name VARCHAR, 
	notes TEXT, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE lo_comp_audit_loans (
	id VARCHAR NOT NULL, 
	audit_id VARCHAR NOT NULL, 
	loan_id VARCHAR, 
	loan_number VARCHAR NOT NULL, 
	lo_id VARCHAR, 
	lo_name VARCHAR NOT NULL, 
	plan_name_snapshot VARCHAR, 
	plan_effective_date DATE, 
	expected_comp_amount NUMERIC(10, 2), 
	actual_comp_amount NUMERIC(10, 2), 
	variance_amount NUMERIC(10, 2), 
	variance_type VARCHAR, 
	variance_reason VARCHAR, 
	variance_reason_notes TEXT, 
	variance_permissible BOOLEAN, 
	documentation_complete BOOLEAN DEFAULT false NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE lo_comp_comp_events (
	id VARCHAR NOT NULL, 
	audit_id VARCHAR NOT NULL, 
	lo_id VARCHAR, 
	lo_name VARCHAR NOT NULL, 
	event_date DATE, 
	payroll_reference VARCHAR, 
	description VARCHAR NOT NULL, 
	amount NUMERIC(10, 2) NOT NULL, 
	event_type VARCHAR NOT NULL, 
	variance_reason VARCHAR, 
	variance_reason_notes TEXT, 
	variance_permissible BOOLEAN, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE loan_audits (
	id VARCHAR NOT NULL, 
	cycle_id VARCHAR NOT NULL, 
	loan_number VARCHAR NOT NULL, 
	status loanauditstatus DEFAULT 'DRAFT' NOT NULL, 
	assigned_user_id UUID, 
	audit_completion_date DATE, 
	due_date DATE, 
	overall_result loanauditoverallresult, 
	risk_score INTEGER, 
	compliance_score INTEGER, 
	application_date DATE, 
	closing_date DATE, 
	borrower_names VARCHAR, 
	occupancy VARCHAR, 
	broker_name VARCHAR, 
	broker_nmls_id VARCHAR, 
	lender VARCHAR, 
	loan_officer_id UUID, 
	property_address VARCHAR, 
	reviewed_by_am BOOLEAN DEFAULT 'false' NOT NULL, 
	audits_completed_from_service_orders INTEGER, 
	internal_comments TEXT, 
	reviewed_by_user_id UUID, 
	reviewed_at TIMESTAMP WITH TIME ZONE, 
	review_notes TEXT, 
	approved_at TIMESTAMP WITH TIME ZONE, 
	revision_requested_at TIMESTAMP WITH TIME ZONE, 
	revision_notes TEXT, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE mcr_filings (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	period_id UUID NOT NULL, 
	client_id UUID NOT NULL, 
	state_code VARCHAR NOT NULL, 
	license_id VARCHAR, 
	license_type VARCHAR NOT NULL, 
	filing_type VARCHAR DEFAULT 'Standard MCR' NOT NULL, 
	status filingstatus DEFAULT 'not_started' NOT NULL, 
	due_date DATE NOT NULL, 
	filed_date DATE, 
	is_late BOOLEAN DEFAULT 'false' NOT NULL, 
	confirmation_number VARCHAR, 
	owner_user_id UUID, 
	client_email_sent_at TIMESTAMP WITH TIME ZONE, 
	notes VARCHAR, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id), 
	CONSTRAINT mcr_filings_period_state_license_unique UNIQUE (period_id, state_code, license_id)
);

CREATE TABLE mlo_licensing_order_activities (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	order_id UUID NOT NULL, 
	timestamp TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	user_id UUID, 
	event_type VARCHAR NOT NULL, 
	message VARCHAR NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE mlo_licensing_order_documents (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	order_id UUID NOT NULL, 
	file_name VARCHAR NOT NULL, 
	file_type VARCHAR, 
	url VARCHAR NOT NULL, 
	uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	uploaded_by UUID, 
	PRIMARY KEY (id)
);

CREATE TABLE mlo_state_licenses (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	person_id UUID NOT NULL, 
	client_id UUID NOT NULL, 
	state_code VARCHAR NOT NULL, 
	license_type VARCHAR DEFAULT 'MLO State License' NOT NULL, 
	status VARCHAR NOT NULL, 
	effective_on DATE, 
	expires_on DATE, 
	nmls_license_id VARCHAR, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id), 
	CONSTRAINT mlo_state_licenses_person_state_unique UNIQUE (person_id, state_code)
);

CREATE TABLE ra_service_documents (
	document_id UUID DEFAULT gen_random_uuid() NOT NULL, 
	ra_service_id UUID NOT NULL, 
	document_type raservicedocumenttype NOT NULL, 
	file_name VARCHAR NOT NULL, 
	file_path VARCHAR NOT NULL, 
	file_url VARCHAR NOT NULL, 
	file_size INTEGER NOT NULL, 
	mime_type VARCHAR NOT NULL, 
	received_date DATE NOT NULL, 
	description TEXT, 
	uploaded_by UUID, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (document_id)
);

CREATE TABLE regulatory_intelligence_documents (
	id VARCHAR NOT NULL, 
	intelligence_id VARCHAR NOT NULL, 
	file_name VARCHAR NOT NULL, 
	file_url VARCHAR NOT NULL, 
	file_size INTEGER, 
	file_type VARCHAR, 
	uploaded_by UUID, 
	uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE regulatory_intelligence_tags (
	id VARCHAR NOT NULL, 
	intelligence_id VARCHAR NOT NULL, 
	tag VARCHAR NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT idx_regulatory_intelligence_tags_unique UNIQUE (intelligence_id, tag)
);

CREATE TABLE state_filings (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	period_id UUID NOT NULL, 
	client_id UUID NOT NULL, 
	license_name VARCHAR NOT NULL, 
	license_order_id UUID, 
	report_name VARCHAR NOT NULL, 
	report_due_date DATE NOT NULL, 
	status filingstatus DEFAULT 'not_started' NOT NULL, 
	filed_date DATE, 
	is_late BOOLEAN DEFAULT 'false' NOT NULL, 
	confirmation_number VARCHAR, 
	owner_user_id UUID, 
	client_email_sent_at TIMESTAMP WITH TIME ZONE, 
	notes VARCHAR, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id), 
	CONSTRAINT state_filings_period_license_unique UNIQUE (period_id, license_name)
);

CREATE TABLE suspicious_activity_reports (
	id VARCHAR NOT NULL, 
	client_id UUID NOT NULL, 
	loan_number VARCHAR, 
	date_of_suspicious_activity TIMESTAMP WITH TIME ZONE NOT NULL, 
	suspect_names VARCHAR, 
	property_state VARCHAR, 
	reported_by_id UUID, 
	type_of_activity VARCHAR[], 
	amount_involved NUMERIC(18, 2), 
	narrative_summary TEXT NOT NULL, 
	sar_filed BOOLEAN DEFAULT 'false' NOT NULL, 
	sar_required BOOLEAN, 
	date_sar_filed TIMESTAMP WITH TIME ZONE, 
	sar_id_number VARCHAR, 
	sar_filing_confirmation_number VARCHAR, 
	sar_deadline TIMESTAMP WITH TIME ZONE NOT NULL, 
	sar_status VARCHAR NOT NULL, 
	created_by_id UUID, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id)
);

CREATE TABLE ticket_attachments (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	ticket_id UUID NOT NULL, 
	message_id UUID, 
	storage_path VARCHAR NOT NULL, 
	filename VARCHAR NOT NULL, 
	mime_type VARCHAR, 
	size_bytes INTEGER, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE training_audit_documents (
	id VARCHAR NOT NULL, 
	audit_id VARCHAR NOT NULL, 
	type trainingdocumenttype NOT NULL, 
	label VARCHAR NOT NULL, 
	url VARCHAR NOT NULL, 
	notes TEXT, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE training_audit_governance (
	id VARCHAR NOT NULL, 
	audit_id VARCHAR NOT NULL, 
	has_training_policy BOOLEAN DEFAULT 'false' NOT NULL, 
	training_policy_adequate BOOLEAN, 
	training_policy_comments TEXT, 
	has_annual_training_plan BOOLEAN DEFAULT 'false' NOT NULL, 
	plan_covers_reg_requirements BOOLEAN, 
	annual_plan_comments TEXT, 
	has_role_based_matrix BOOLEAN DEFAULT 'false' NOT NULL, 
	role_matrix_comments TEXT, 
	uses_lms_or_tracking_system BOOLEAN DEFAULT 'false' NOT NULL, 
	tracking_system_comments TEXT, 
	has_escalation_process BOOLEAN DEFAULT 'false' NOT NULL, 
	escalation_comments TEXT, 
	program_reviewed_annually BOOLEAN DEFAULT 'false' NOT NULL, 
	last_review_date DATE, 
	governance_overall_comments TEXT, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (audit_id)
);

CREATE TABLE training_audit_participants (
	id VARCHAR NOT NULL, 
	audit_id VARCHAR NOT NULL, 
	person_id VARCHAR, 
	name VARCHAR NOT NULL, 
	role VARCHAR NOT NULL, 
	department VARCHAR, 
	location VARCHAR, 
	states_covered VARCHAR, 
	start_date DATE, 
	active_during_period BOOLEAN DEFAULT 'true' NOT NULL, 
	required_training_count INTEGER, 
	completed_training_count INTEGER, 
	completion_rate FLOAT, 
	has_high_risk_gaps BOOLEAN, 
	notes TEXT, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE audit_findings (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	client_id UUID NOT NULL, 
	cycle_id UUID, 
	entity_id UUID NOT NULL, 
	run_id UUID, 
	severity VARCHAR NOT NULL, 
	category VARCHAR NOT NULL, 
	finding_type VARCHAR, 
	type VARCHAR, 
	description TEXT NOT NULL, 
	platform VARCHAR, 
	content_url VARCHAR, 
	evidence_urls JSONB DEFAULT '[]'::jsonb, 
	screenshot_urls JSONB DEFAULT '[]'::jsonb, 
	status VARCHAR DEFAULT 'open' NOT NULL, 
	remediation_due_date DATE, 
	remediation_completed_at TIMESTAMP WITH TIME ZONE, 
	remediation_evidence_urls JSONB DEFAULT '[]'::jsonb, 
	remediation_evidence JSONB, 
	remediation_notes TEXT, 
	assigned_to_user_id UUID, 
	validated_by_user_id UUID, 
	validated_at TIMESTAMP WITH TIME ZONE, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE audit_reports (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	client_id UUID NOT NULL, 
	cycle_id UUID, 
	entity_id UUID, 
	run_id UUID, 
	report_type VARCHAR NOT NULL, 
	title VARCHAR NOT NULL, 
	file_url VARCHAR NOT NULL, 
	notes TEXT, 
	uploaded_by_user_id UUID NOT NULL, 
	uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE audit_run_attachments (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	client_id UUID NOT NULL, 
	run_id UUID NOT NULL, 
	uploaded_by_id UUID NOT NULL, 
	file_name VARCHAR NOT NULL, 
	file_url VARCHAR NOT NULL, 
	file_size INTEGER, 
	file_type VARCHAR, 
	description TEXT, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE audit_run_notes (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	client_id UUID NOT NULL, 
	run_id UUID NOT NULL, 
	author_id UUID NOT NULL, 
	body TEXT NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE client_branding_assets (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	dba_id UUID NOT NULL, 
	style_guide_url VARCHAR, 
	letterhead_url VARCHAR, 
	brand_folder_url VARCHAR, 
	notes TEXT, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (dba_id)
);

CREATE TABLE client_teams (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	client_id UUID NOT NULL, 
	name VARCHAR NOT NULL, 
	team_type VARCHAR NOT NULL, 
	branch_id UUID, 
	dba_id UUID, 
	manager_id UUID, 
	description TEXT, 
	is_active BOOLEAN DEFAULT true NOT NULL, 
	notes TEXT, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE closed_loans (
	id VARCHAR NOT NULL, 
	client_id UUID NOT NULL, 
	loan_number VARCHAR NOT NULL, 
	closing_date DATE NOT NULL, 
	application_date DATE, 
	borrower_names VARCHAR, 
	property_address VARCHAR, 
	occupancy VARCHAR, 
	broker_name VARCHAR, 
	broker_nmls_id VARCHAR, 
	lender VARCHAR, 
	loan_amount NUMERIC(15, 2), 
	audited BOOLEAN DEFAULT 'false' NOT NULL, 
	audit_cycle_id VARCHAR, 
	audit_id VARCHAR, 
	imported_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	imported_by UUID, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT closed_loans_client_loan_unique UNIQUE (client_id, loan_number), 
	UNIQUE (audit_id)
);

CREATE TABLE complaint_audit_findings (
	id VARCHAR NOT NULL, 
	audit_id VARCHAR NOT NULL, 
	category complaintfindingcategory NOT NULL, 
	severity complaintfindingseverity NOT NULL, 
	title VARCHAR NOT NULL, 
	description TEXT NOT NULL, 
	reg_citation VARCHAR, 
	policy_ref VARCHAR, 
	control_impact TEXT, 
	recommendation TEXT NOT NULL, 
	management_response TEXT, 
	complaint_audit_item_id VARCHAR, 
	resolved BOOLEAN DEFAULT 'false' NOT NULL, 
	resolved_at TIMESTAMP WITH TIME ZONE, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id)
);

CREATE TABLE consumer_complaint_documents (
	id VARCHAR NOT NULL, 
	complaint_id VARCHAR NOT NULL, 
	file_name VARCHAR NOT NULL, 
	file_url VARCHAR NOT NULL, 
	document_type VARCHAR, 
	uploaded_by_id UUID NOT NULL, 
	uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id)
);

CREATE TABLE consumer_complaint_logs (
	id VARCHAR NOT NULL, 
	complaint_id VARCHAR NOT NULL, 
	timestamp TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	user_id UUID NOT NULL, 
	action_type VARCHAR NOT NULL, 
	details TEXT, 
	PRIMARY KEY (id)
);

CREATE TABLE exam_remediations (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	exam_id UUID NOT NULL, 
	finding_id UUID, 
	title VARCHAR NOT NULL, 
	description TEXT NOT NULL, 
	status VARCHAR DEFAULT 'pending' NOT NULL, 
	due_date DATE, 
	completed_date DATE, 
	assigned_to VARCHAR, 
	notes TEXT, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE i9_audit_issues (
	id VARCHAR NOT NULL, 
	item_id VARCHAR NOT NULL, 
	category VARCHAR NOT NULL, 
	severity VARCHAR NOT NULL, 
	issue_code VARCHAR NOT NULL, 
	section VARCHAR NOT NULL, 
	title VARCHAR NOT NULL, 
	description TEXT NOT NULL, 
	resolved BOOLEAN DEFAULT false NOT NULL, 
	resolved_at TIMESTAMP WITH TIME ZONE, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE lo_comp_audit_findings (
	id VARCHAR NOT NULL, 
	audit_id VARCHAR NOT NULL, 
	category VARCHAR NOT NULL, 
	severity VARCHAR NOT NULL, 
	title VARCHAR NOT NULL, 
	description TEXT NOT NULL, 
	reg_citation VARCHAR, 
	policy_ref VARCHAR, 
	control_impact TEXT, 
	recommendation TEXT NOT NULL, 
	management_response TEXT, 
	loan_audit_loan_id VARCHAR, 
	resolved BOOLEAN DEFAULT false NOT NULL, 
	resolved_at TIMESTAMP WITH TIME ZONE, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE loan_audit_attachments (
	id VARCHAR NOT NULL, 
	audit_id VARCHAR NOT NULL, 
	file_name VARCHAR NOT NULL, 
	file_url VARCHAR NOT NULL, 
	file_type VARCHAR, 
	category loanauditattachmentcategory DEFAULT 'WORKING_FILE' NOT NULL, 
	uploaded_by UUID, 
	uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE loan_audit_audit_trail (
	id VARCHAR NOT NULL, 
	audit_id VARCHAR NOT NULL, 
	user_id UUID NOT NULL, 
	action VARCHAR NOT NULL, 
	field_name VARCHAR, 
	old_value JSONB, 
	new_value JSONB, 
	old_status VARCHAR, 
	new_status VARCHAR, 
	assignment_changes JSONB, 
	notes TEXT, 
	timestamp TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE loan_audit_checklist_items (
	id VARCHAR NOT NULL, 
	audit_id VARCHAR NOT NULL, 
	checkpoint_id VARCHAR NOT NULL, 
	category VARCHAR NOT NULL, 
	status checkpointstatus DEFAULT 'WAITING' NOT NULL, 
	document_verification JSONB, 
	timing_compliance JSONB, 
	notes TEXT, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE loan_audit_findings (
	id VARCHAR NOT NULL, 
	audit_id VARCHAR NOT NULL, 
	related_checkpoint_ids VARCHAR[] DEFAULT '{}' NOT NULL, 
	issue_summary VARCHAR NOT NULL, 
	explanation TEXT, 
	recommendation VARCHAR NOT NULL, 
	severity loanauditfindingseverity DEFAULT 'LOW' NOT NULL, 
	internal_notes TEXT, 
	evidence_files VARCHAR[] DEFAULT '{}' NOT NULL, 
	regulatory_citation VARCHAR, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE mcr_filing_activities (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	filing_id UUID NOT NULL, 
	user_id UUID, 
	action VARCHAR NOT NULL, 
	details VARCHAR, 
	timestamp TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id)
);

CREATE TABLE mcr_filing_attachments (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	filing_id UUID NOT NULL, 
	type VARCHAR NOT NULL, 
	file_name VARCHAR NOT NULL, 
	file_path VARCHAR NOT NULL, 
	file_size INTEGER, 
	file_type VARCHAR, 
	uploaded_by UUID, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id)
);

CREATE TABLE state_filing_activities (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	filing_id UUID NOT NULL, 
	user_id UUID, 
	action VARCHAR NOT NULL, 
	details VARCHAR, 
	timestamp TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id)
);

CREATE TABLE state_filing_attachments (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	filing_id UUID NOT NULL, 
	type VARCHAR NOT NULL, 
	file_name VARCHAR NOT NULL, 
	file_path VARCHAR NOT NULL, 
	file_size INTEGER, 
	file_type VARCHAR, 
	uploaded_by UUID, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id)
);

CREATE TABLE suspicious_activity_documents (
	id VARCHAR NOT NULL, 
	report_id VARCHAR NOT NULL, 
	file_name VARCHAR NOT NULL, 
	file_url VARCHAR NOT NULL, 
	document_type VARCHAR, 
	uploaded_by_id UUID, 
	uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	PRIMARY KEY (id)
);

CREATE TABLE suspicious_activity_logs (
	id VARCHAR NOT NULL, 
	report_id VARCHAR NOT NULL, 
	timestamp TIMESTAMP WITH TIME ZONE DEFAULT now(), 
	user_id UUID NOT NULL, 
	action_type VARCHAR NOT NULL, 
	details TEXT, 
	PRIMARY KEY (id)
);

CREATE TABLE training_audit_findings (
	id VARCHAR NOT NULL, 
	audit_id VARCHAR NOT NULL, 
	category trainingfindingcategory NOT NULL, 
	severity trainingfindingseverity NOT NULL, 
	title VARCHAR NOT NULL, 
	description TEXT NOT NULL, 
	reg_citation VARCHAR, 
	policy_ref VARCHAR, 
	control_impact TEXT, 
	recommendation TEXT NOT NULL, 
	management_response TEXT, 
	participant_id VARCHAR, 
	resolved BOOLEAN DEFAULT 'false' NOT NULL, 
	resolved_at TIMESTAMP WITH TIME ZONE, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE training_audit_records (
	id VARCHAR NOT NULL, 
	audit_id VARCHAR NOT NULL, 
	participant_id VARCHAR NOT NULL, 
	training_name VARCHAR NOT NULL, 
	training_category trainingcategory NOT NULL, 
	required_audience trainingaudience, 
	required_frequency trainingfrequency NOT NULL, 
	is_required BOOLEAN DEFAULT 'true' NOT NULL, 
	assigned_date DATE, 
	due_date DATE, 
	completed_date DATE, 
	status trainingcompletionstatus DEFAULT 'INCOMPLETE' NOT NULL, 
	score FLOAT, 
	version_label VARCHAR, 
	proof_url VARCHAR, 
	exception_flag BOOLEAN DEFAULT 'false' NOT NULL, 
	exception_reason TEXT, 
	remediation_date DATE, 
	notes TEXT, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE audit_actions_log (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	client_id UUID NOT NULL, 
	entity_id UUID, 
	finding_id UUID, 
	report_id UUID, 
	run_id UUID, 
	performed_by_user_id UUID NOT NULL, 
	action_type VARCHAR NOT NULL, 
	metadata_json JSONB, 
	metadata JSONB, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE exam_remediation_documents (
	id UUID DEFAULT gen_random_uuid() NOT NULL, 
	remediation_id UUID NOT NULL, 
	name VARCHAR NOT NULL, 
	url VARCHAR NOT NULL, 
	uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	uploaded_by UUID, 
	size INTEGER, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);

CREATE TABLE i9_audit_corrections (
	id VARCHAR NOT NULL, 
	issue_id VARCHAR NOT NULL, 
	correction_type VARCHAR NOT NULL, 
	correction_date DATE NOT NULL, 
	corrected_by_user_id UUID, 
	description TEXT NOT NULL, 
	document_url VARCHAR, 
	approved BOOLEAN DEFAULT false NOT NULL, 
	approved_by_user_id UUID, 
	approved_at TIMESTAMP WITH TIME ZONE, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id), 
	UNIQUE (issue_id)
);

CREATE TABLE loan_audit_cycle_responses (
	id VARCHAR NOT NULL, 
	cycle_id VARCHAR NOT NULL, 
	finding_id VARCHAR, 
	category VARCHAR, 
	response_type loanauditclientresponsetype NOT NULL, 
	response_text VARCHAR NOT NULL, 
	remediation_plan TEXT, 
	target_date DATE, 
	acknowledged_by UUID, 
	acknowledged_at TIMESTAMP WITH TIME ZONE, 
	verified_by UUID, 
	verified_at TIMESTAMP WITH TIME ZONE, 
	verification_notes TEXT, 
	created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL, 
	PRIMARY KEY (id)
);


-- ========== PHASE 2: ADD FK CONSTRAINTS ==========

ALTER TABLE "clients" ADD FOREIGN KEY(primary_ease_owner_id) REFERENCES public_users (id) ON UPDATE NO ACTION;
ALTER TABLE "employees" ADD FOREIGN KEY(user_id) REFERENCES public_users (id) ON DELETE SET NULL;
ALTER TABLE "employees" ADD FOREIGN KEY(manager_id) REFERENCES employees (id) ON DELETE SET NULL;
ALTER TABLE "employees" ADD FOREIGN KEY(employment_agreement_document_id) REFERENCES hr_documents (id) ON DELETE SET NULL;
ALTER TABLE "hr_documents" ADD FOREIGN KEY(employee_id) REFERENCES employees (id) ON DELETE CASCADE;
ALTER TABLE "hr_documents" ADD FOREIGN KEY(person_id) REFERENCES people (id) ON DELETE CASCADE;
ALTER TABLE "hr_documents" ADD FOREIGN KEY(signed_by_user_id) REFERENCES public_users (id);
ALTER TABLE "public_users" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON UPDATE NO ACTION;
ALTER TABLE "AlertRecipient" ADD FOREIGN KEY("alertId") REFERENCES "Alert" (id) ON DELETE CASCADE;
ALTER TABLE "LeadActivity" ADD FOREIGN KEY(lead_id) REFERENCES "Lead" (id) ON DELETE CASCADE;
ALTER TABLE "LeadAttachment" ADD FOREIGN KEY(lead_id) REFERENCES "Lead" (id) ON DELETE CASCADE;
ALTER TABLE "LeadNote" ADD FOREIGN KEY(lead_id) REFERENCES "Lead" (id) ON DELETE CASCADE;
ALTER TABLE "ProjectActivity" ADD FOREIGN KEY("projectId") REFERENCES "Project" (id) ON DELETE CASCADE;
ALTER TABLE "ProjectDocument" ADD FOREIGN KEY("projectId") REFERENCES "Project" (id) ON DELETE CASCADE;
ALTER TABLE "ProjectTask" ADD FOREIGN KEY("projectId") REFERENCES "Project" (id) ON DELETE CASCADE;
ALTER TABLE "ProjectTask" ADD FOREIGN KEY("parentTaskId") REFERENCES "ProjectTask" (id) ON DELETE CASCADE;
ALTER TABLE "VendorContract" ADD FOREIGN KEY("vendorId") REFERENCES "Vendor" (id) ON DELETE CASCADE;
ALTER TABLE "VendorDueDiligence" ADD FOREIGN KEY("vendorId") REFERENCES "Vendor" (id) ON DELETE CASCADE;
ALTER TABLE "VendorMonitoring" ADD FOREIGN KEY("vendorId") REFERENCES "Vendor" (id) ON DELETE CASCADE;
ALTER TABLE "VendorOffboarding" ADD FOREIGN KEY("vendorId") REFERENCES "Vendor" (id) ON DELETE CASCADE;
ALTER TABLE "audit_cycles" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "audit_entities" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "benefits_enrollments" ADD FOREIGN KEY(employee_id) REFERENCES employees (id) ON DELETE CASCADE;
ALTER TABLE "bond_audits" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "bond_audits" ADD FOREIGN KEY(finalized_by) REFERENCES public_users (id) ON UPDATE NO ACTION;
ALTER TABLE "bsa_audit_history" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "bsa_audit_history" ADD FOREIGN KEY(finalized_by) REFERENCES public_users (id) ON UPDATE NO ACTION;
ALTER TABLE "bsa_audits" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "bsa_audits" ADD FOREIGN KEY(finalized_by) REFERENCES public_users (id) ON UPDATE NO ACTION;
ALTER TABLE "client_ala_carte_services" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "client_branding" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "client_contacts" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "client_credentials" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "client_licensing_settings" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "client_notes" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "client_notes" ADD FOREIGN KEY(created_by) REFERENCES public_users (id) ON UPDATE NO ACTION;
ALTER TABLE "client_services" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "client_team_assignments" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "client_team_assignments" ADD FOREIGN KEY(user_id) REFERENCES public_users (id) ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "company_license_orders" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "company_license_orders" ADD FOREIGN KEY(ease_owner_id) REFERENCES public_users (id) ON UPDATE NO ACTION;
ALTER TABLE "company_licenses" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "compensation_history" ADD FOREIGN KEY(employee_id) REFERENCES employees (id) ON DELETE CASCADE;
ALTER TABLE "compensation_history" ADD FOREIGN KEY(changed_by_user_id) REFERENCES public_users (id);
ALTER TABLE "complaint_audits" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "complaint_audits" ADD FOREIGN KEY(lead_auditor_id) REFERENCES public_users (id) ON UPDATE NO ACTION;
ALTER TABLE "compliance_feed_items" ADD FOREIGN KEY(source_id) REFERENCES compliance_feed_sources (id) ON DELETE CASCADE;
ALTER TABLE "compliance_feed_items" ADD FOREIGN KEY(reviewed_by) REFERENCES public_users (id);
ALTER TABLE "compliance_huddle_meetings" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "employee_checklists" ADD FOREIGN KEY(employee_id) REFERENCES employees (id) ON DELETE CASCADE;
ALTER TABLE "employee_checklists" ADD FOREIGN KEY(assigned_to_user_id) REFERENCES public_users (id);
ALTER TABLE "examinations" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "filing_requests" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "filing_requests" ADD FOREIGN KEY(created_by) REFERENCES public_users (id) ON DELETE SET NULL;
ALTER TABLE "filing_requests" ADD FOREIGN KEY(assigned_to) REFERENCES public_users (id) ON DELETE SET NULL;
ALTER TABLE "forms_resource_documents" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "i9_audits" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "i9_audits" ADD FOREIGN KEY(lead_auditor_id) REFERENCES public_users (id) ON UPDATE NO ACTION;
ALTER TABLE "invitations" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "invoices" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "lms_training_courses" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "lms_training_metrics" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "lms_training_progress" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "lms_training_sync_log" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "lms_training_users" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "lo_comp_audits" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "lo_comp_audits" ADD FOREIGN KEY(lead_auditor_id) REFERENCES public_users (id) ON UPDATE NO ACTION;
ALTER TABLE "loan_audit_cycles" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "mcr_periods" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "mlo_licensing_orders" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "mlo_licensing_orders" ADD FOREIGN KEY(ease_owner_id) REFERENCES public_users (id) ON UPDATE NO ACTION;
ALTER TABLE "people" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "pto_balances" ADD FOREIGN KEY(employee_id) REFERENCES employees (id) ON DELETE CASCADE;
ALTER TABLE "pto_requests" ADD FOREIGN KEY(employee_id) REFERENCES employees (id) ON DELETE CASCADE;
ALTER TABLE "pto_requests" ADD FOREIGN KEY(approved_by_user_id) REFERENCES public_users (id);
ALTER TABLE "pto_requests" ADD FOREIGN KEY(denied_by_user_id) REFERENCES public_users (id);
ALTER TABLE "registered_agent_services" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "registered_agents" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "regulatory_intelligence" ADD FOREIGN KEY(created_by) REFERENCES public_users (id);
ALTER TABLE "regulatory_intelligence" ADD FOREIGN KEY(updated_by) REFERENCES public_users (id);
ALTER TABLE "state_filing_periods" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "ticket_document_anchors" ADD FOREIGN KEY(ticket_id) REFERENCES tickets (id) ON DELETE CASCADE;
ALTER TABLE "ticket_events" ADD FOREIGN KEY(ticket_id) REFERENCES tickets (id) ON DELETE CASCADE;
ALTER TABLE "ticket_feed_items" ADD FOREIGN KEY(ticket_id) REFERENCES tickets (id) ON DELETE CASCADE;
ALTER TABLE "ticket_knowledge_links" ADD FOREIGN KEY(ticket_id) REFERENCES tickets (id) ON DELETE CASCADE;
ALTER TABLE "ticket_messages" ADD FOREIGN KEY(ticket_id) REFERENCES tickets (id) ON DELETE CASCADE;
ALTER TABLE "ticket_related_records" ADD FOREIGN KEY(ticket_id) REFERENCES tickets (id) ON DELETE CASCADE;
ALTER TABLE "ticket_sla" ADD FOREIGN KEY(ticket_id) REFERENCES tickets (id) ON DELETE CASCADE;
ALTER TABLE "ticket_team_members" ADD FOREIGN KEY(ticket_id) REFERENCES tickets (id) ON DELETE CASCADE;
ALTER TABLE "time_entries" ADD FOREIGN KEY(employee_id) REFERENCES employees (id) ON DELETE CASCADE;
ALTER TABLE "time_entries" ADD FOREIGN KEY(approved_by_user_id) REFERENCES public_users (id);
ALTER TABLE "training_audits" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "training_audits" ADD FOREIGN KEY(lead_auditor_id) REFERENCES public_users (id);
ALTER TABLE "user_activity_logs" ADD FOREIGN KEY(user_id) REFERENCES public_users (id) ON DELETE SET NULL ON UPDATE NO ACTION;
ALTER TABLE "TaskAttachment" ADD FOREIGN KEY("taskId") REFERENCES "ProjectTask" (id) ON DELETE CASCADE;
ALTER TABLE "TaskAuditLog" ADD FOREIGN KEY("taskId") REFERENCES "ProjectTask" (id) ON DELETE CASCADE;
ALTER TABLE "TaskComment" ADD FOREIGN KEY("taskId") REFERENCES "ProjectTask" (id) ON DELETE CASCADE;
ALTER TABLE "audit_compliance_score" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "audit_compliance_score" ADD FOREIGN KEY(entity_id) REFERENCES audit_entities (id) ON DELETE CASCADE;
ALTER TABLE "audit_compliance_score" ADD FOREIGN KEY(cycle_id) REFERENCES audit_cycles (id) ON DELETE CASCADE;
ALTER TABLE "audit_entity_attachments" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "audit_entity_attachments" ADD FOREIGN KEY(entity_id) REFERENCES audit_entities (id) ON DELETE CASCADE;
ALTER TABLE "audit_entity_attachments" ADD FOREIGN KEY(uploaded_by_id) REFERENCES public_users (id) ON DELETE RESTRICT;
ALTER TABLE "audit_entity_notes" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "audit_entity_notes" ADD FOREIGN KEY(entity_id) REFERENCES audit_entities (id) ON DELETE CASCADE;
ALTER TABLE "audit_entity_notes" ADD FOREIGN KEY(author_id) REFERENCES public_users (id) ON DELETE RESTRICT;
ALTER TABLE "audit_entity_risk_score" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "audit_entity_risk_score" ADD FOREIGN KEY(entity_id) REFERENCES audit_entities (id) ON DELETE CASCADE;
ALTER TABLE "audit_entity_risk_score" ADD FOREIGN KEY(cycle_id) REFERENCES audit_cycles (id) ON DELETE SET NULL;
ALTER TABLE "audit_runs" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "audit_runs" ADD FOREIGN KEY(entity_id) REFERENCES audit_entities (id) ON DELETE CASCADE;
ALTER TABLE "audit_runs" ADD FOREIGN KEY(cycle_id) REFERENCES audit_cycles (id) ON DELETE SET NULL;
ALTER TABLE "billing_items" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "billing_items" ADD FOREIGN KEY(filing_request_id) REFERENCES filing_requests (filing_request_id) ON DELETE SET NULL;
ALTER TABLE "billing_items" ADD FOREIGN KEY(ra_service_id) REFERENCES registered_agent_services (ra_service_id) ON DELETE SET NULL;
ALTER TABLE "billing_items" ADD FOREIGN KEY(invoice_id) REFERENCES invoices (invoice_id) ON DELETE SET NULL;
ALTER TABLE "bond_audit_records" ADD FOREIGN KEY(audit_id) REFERENCES bond_audits (id) ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "bond_audit_results" ADD FOREIGN KEY(audit_id) REFERENCES bond_audits (id) ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "bsa_audit_attachments" ADD FOREIGN KEY(audit_id) REFERENCES bsa_audits (id) ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "bsa_audit_attachments" ADD FOREIGN KEY(uploaded_by) REFERENCES public_users (id) ON UPDATE NO ACTION;
ALTER TABLE "bsa_audit_comments" ADD FOREIGN KEY(audit_id) REFERENCES bsa_audits (id) ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "bsa_audit_comments" ADD FOREIGN KEY(created_by) REFERENCES public_users (id) ON UPDATE NO ACTION;
ALTER TABLE "bsa_audit_inputs" ADD FOREIGN KEY(audit_id) REFERENCES bsa_audits (id) ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "checklist_items" ADD FOREIGN KEY(checklist_id) REFERENCES employee_checklists (id) ON DELETE CASCADE;
ALTER TABLE "checklist_items" ADD FOREIGN KEY(assigned_to_user_id) REFERENCES public_users (id);
ALTER TABLE "checklist_items" ADD FOREIGN KEY(completed_by_user_id) REFERENCES public_users (id);
ALTER TABLE "client_branches" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "client_branches" ADD FOREIGN KEY(manager_id) REFERENCES people (id) ON DELETE SET NULL;
ALTER TABLE "client_dbas" ADD FOREIGN KEY(branding_id) REFERENCES client_branding (id) ON DELETE CASCADE;
ALTER TABLE "client_dbas" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "client_documents" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "client_documents" ADD FOREIGN KEY(uploaded_by) REFERENCES public_users (id) ON UPDATE NO ACTION;
ALTER TABLE "client_documents" ADD FOREIGN KEY(mcr_period_id) REFERENCES mcr_periods (id) ON DELETE SET NULL ON UPDATE NO ACTION;
ALTER TABLE "company_license_events" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "company_license_events" ADD FOREIGN KEY(license_id) REFERENCES company_licenses (id) ON DELETE SET NULL;
ALTER TABLE "company_license_events" ADD FOREIGN KEY(assigned_to_id) REFERENCES public_users (id) ON DELETE SET NULL;
ALTER TABLE "company_license_order_activities" ADD FOREIGN KEY(order_id) REFERENCES company_license_orders (id) ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "company_license_order_activities" ADD FOREIGN KEY(user_id) REFERENCES public_users (id) ON UPDATE NO ACTION;
ALTER TABLE "company_license_order_checklist_items" ADD FOREIGN KEY(order_id) REFERENCES company_license_orders (id) ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "company_license_order_checklist_items" ADD FOREIGN KEY(completed_by) REFERENCES public_users (id) ON UPDATE NO ACTION;
ALTER TABLE "company_license_order_documents" ADD FOREIGN KEY(order_id) REFERENCES company_license_orders (id) ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "company_license_order_documents" ADD FOREIGN KEY(uploaded_by) REFERENCES public_users (id) ON UPDATE NO ACTION;
ALTER TABLE "complaint_audit_documents" ADD FOREIGN KEY(audit_id) REFERENCES complaint_audits (id) ON DELETE CASCADE;
ALTER TABLE "complaint_audit_governance" ADD FOREIGN KEY(audit_id) REFERENCES complaint_audits (id) ON DELETE CASCADE;
ALTER TABLE "complaint_audit_items" ADD FOREIGN KEY(audit_id) REFERENCES complaint_audits (id) ON DELETE CASCADE;
ALTER TABLE "complaint_audit_items" ADD FOREIGN KEY(lo_id) REFERENCES people (id) ON UPDATE NO ACTION;
ALTER TABLE "compliance_huddle_action_items" ADD FOREIGN KEY(meeting_id) REFERENCES compliance_huddle_meetings (id) ON DELETE CASCADE;
ALTER TABLE "compliance_huddle_agenda_topics" ADD FOREIGN KEY(meeting_id) REFERENCES compliance_huddle_meetings (id) ON DELETE CASCADE;
ALTER TABLE "compliance_huddle_attachments" ADD FOREIGN KEY(meeting_id) REFERENCES compliance_huddle_meetings (id) ON DELETE CASCADE;
ALTER TABLE "compliance_huddle_linked_items" ADD FOREIGN KEY(meeting_id) REFERENCES compliance_huddle_meetings (id) ON DELETE CASCADE;
ALTER TABLE "consumer_complaints" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "consumer_complaints" ADD FOREIGN KEY(assigned_to_id) REFERENCES people (id) ON UPDATE NO ACTION;
ALTER TABLE "consumer_complaints" ADD FOREIGN KEY(created_by_id) REFERENCES public_users (id) ON UPDATE NO ACTION;
ALTER TABLE "exam_attachments" ADD FOREIGN KEY(exam_id) REFERENCES examinations (id) ON DELETE CASCADE;
ALTER TABLE "exam_findings" ADD FOREIGN KEY(exam_id) REFERENCES examinations (id) ON DELETE CASCADE;
ALTER TABLE "exam_milestones" ADD FOREIGN KEY(exam_id) REFERENCES examinations (id) ON DELETE CASCADE;
ALTER TABLE "filing_queue" ADD FOREIGN KEY(ra_service_id) REFERENCES registered_agent_services (ra_service_id) ON DELETE CASCADE;
ALTER TABLE "filing_queue" ADD FOREIGN KEY(filing_request_id) REFERENCES filing_requests (filing_request_id) ON DELETE SET NULL;
ALTER TABLE "i9_audit_documents" ADD FOREIGN KEY(audit_id) REFERENCES i9_audits (id) ON DELETE CASCADE;
ALTER TABLE "i9_audit_governance" ADD FOREIGN KEY(audit_id) REFERENCES i9_audits (id) ON DELETE CASCADE;
ALTER TABLE "i9_audit_items" ADD FOREIGN KEY(audit_id) REFERENCES i9_audits (id) ON DELETE CASCADE;
ALTER TABLE "i9_audit_items" ADD FOREIGN KEY(employee_id) REFERENCES people (id) ON UPDATE NO ACTION;
ALTER TABLE "i9_audit_items" ADD FOREIGN KEY(section2_completed_by_user_id) REFERENCES public_users (id) ON UPDATE NO ACTION;
ALTER TABLE "i9_audit_items" ADD FOREIGN KEY(assigned_reviewer_id) REFERENCES public_users (id) ON UPDATE NO ACTION;
ALTER TABLE "lo_comp_audit_documents" ADD FOREIGN KEY(audit_id) REFERENCES lo_comp_audits (id) ON DELETE CASCADE;
ALTER TABLE "lo_comp_audit_loans" ADD FOREIGN KEY(audit_id) REFERENCES lo_comp_audits (id) ON DELETE CASCADE;
ALTER TABLE "lo_comp_comp_events" ADD FOREIGN KEY(audit_id) REFERENCES lo_comp_audits (id) ON DELETE CASCADE;
ALTER TABLE "loan_audits" ADD FOREIGN KEY(cycle_id) REFERENCES loan_audit_cycles (id) ON DELETE CASCADE;
ALTER TABLE "loan_audits" ADD FOREIGN KEY(assigned_user_id) REFERENCES public_users (id);
ALTER TABLE "loan_audits" ADD FOREIGN KEY(loan_officer_id) REFERENCES people (id) ON DELETE SET NULL;
ALTER TABLE "loan_audits" ADD FOREIGN KEY(reviewed_by_user_id) REFERENCES public_users (id);
ALTER TABLE "mcr_filings" ADD FOREIGN KEY(period_id) REFERENCES mcr_periods (id) ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "mcr_filings" ADD FOREIGN KEY(owner_user_id) REFERENCES public_users (id) ON UPDATE NO ACTION;
ALTER TABLE "mlo_licensing_order_activities" ADD FOREIGN KEY(order_id) REFERENCES mlo_licensing_orders (id) ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "mlo_licensing_order_activities" ADD FOREIGN KEY(user_id) REFERENCES public_users (id) ON UPDATE NO ACTION;
ALTER TABLE "mlo_licensing_order_documents" ADD FOREIGN KEY(order_id) REFERENCES mlo_licensing_orders (id) ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "mlo_licensing_order_documents" ADD FOREIGN KEY(uploaded_by) REFERENCES public_users (id) ON UPDATE NO ACTION;
ALTER TABLE "mlo_state_licenses" ADD FOREIGN KEY(person_id) REFERENCES people (id) ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "ra_service_documents" ADD FOREIGN KEY(ra_service_id) REFERENCES registered_agent_services (ra_service_id) ON DELETE CASCADE;
ALTER TABLE "ra_service_documents" ADD FOREIGN KEY(uploaded_by) REFERENCES public_users (id) ON DELETE SET NULL;
ALTER TABLE "regulatory_intelligence_documents" ADD FOREIGN KEY(intelligence_id) REFERENCES regulatory_intelligence (id) ON DELETE CASCADE;
ALTER TABLE "regulatory_intelligence_documents" ADD FOREIGN KEY(uploaded_by) REFERENCES public_users (id);
ALTER TABLE "regulatory_intelligence_tags" ADD FOREIGN KEY(intelligence_id) REFERENCES regulatory_intelligence (id) ON DELETE CASCADE;
ALTER TABLE "state_filings" ADD FOREIGN KEY(period_id) REFERENCES state_filing_periods (id) ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "state_filings" ADD FOREIGN KEY(license_order_id) REFERENCES company_license_orders (id) ON DELETE SET NULL ON UPDATE NO ACTION;
ALTER TABLE "state_filings" ADD FOREIGN KEY(owner_user_id) REFERENCES public_users (id) ON UPDATE NO ACTION;
ALTER TABLE "suspicious_activity_reports" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "suspicious_activity_reports" ADD FOREIGN KEY(reported_by_id) REFERENCES people (id) ON UPDATE NO ACTION;
ALTER TABLE "suspicious_activity_reports" ADD FOREIGN KEY(created_by_id) REFERENCES public_users (id) ON UPDATE NO ACTION;
ALTER TABLE "ticket_attachments" ADD FOREIGN KEY(ticket_id) REFERENCES tickets (id) ON DELETE CASCADE;
ALTER TABLE "ticket_attachments" ADD FOREIGN KEY(message_id) REFERENCES ticket_messages (id) ON DELETE CASCADE;
ALTER TABLE "training_audit_documents" ADD FOREIGN KEY(audit_id) REFERENCES training_audits (id) ON DELETE CASCADE;
ALTER TABLE "training_audit_governance" ADD FOREIGN KEY(audit_id) REFERENCES training_audits (id) ON DELETE CASCADE;
ALTER TABLE "training_audit_participants" ADD FOREIGN KEY(audit_id) REFERENCES training_audits (id) ON DELETE CASCADE;
ALTER TABLE "audit_findings" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "audit_findings" ADD FOREIGN KEY(cycle_id) REFERENCES audit_cycles (id) ON DELETE SET NULL;
ALTER TABLE "audit_findings" ADD FOREIGN KEY(entity_id) REFERENCES audit_entities (id) ON DELETE CASCADE;
ALTER TABLE "audit_findings" ADD FOREIGN KEY(run_id) REFERENCES audit_runs (id) ON DELETE SET NULL;
ALTER TABLE "audit_findings" ADD FOREIGN KEY(assigned_to_user_id) REFERENCES public_users (id) ON DELETE SET NULL;
ALTER TABLE "audit_findings" ADD FOREIGN KEY(validated_by_user_id) REFERENCES public_users (id) ON DELETE SET NULL;
ALTER TABLE "audit_reports" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "audit_reports" ADD FOREIGN KEY(cycle_id) REFERENCES audit_cycles (id) ON DELETE SET NULL;
ALTER TABLE "audit_reports" ADD FOREIGN KEY(entity_id) REFERENCES audit_entities (id) ON DELETE SET NULL;
ALTER TABLE "audit_reports" ADD FOREIGN KEY(run_id) REFERENCES audit_runs (id) ON DELETE SET NULL;
ALTER TABLE "audit_reports" ADD FOREIGN KEY(uploaded_by_user_id) REFERENCES public_users (id) ON DELETE RESTRICT;
ALTER TABLE "audit_run_attachments" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "audit_run_attachments" ADD FOREIGN KEY(run_id) REFERENCES audit_runs (id) ON DELETE CASCADE;
ALTER TABLE "audit_run_attachments" ADD FOREIGN KEY(uploaded_by_id) REFERENCES public_users (id) ON DELETE RESTRICT;
ALTER TABLE "audit_run_notes" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "audit_run_notes" ADD FOREIGN KEY(run_id) REFERENCES audit_runs (id) ON DELETE CASCADE;
ALTER TABLE "audit_run_notes" ADD FOREIGN KEY(author_id) REFERENCES public_users (id) ON DELETE RESTRICT;
ALTER TABLE "client_branding_assets" ADD FOREIGN KEY(dba_id) REFERENCES client_dbas (id) ON DELETE CASCADE;
ALTER TABLE "client_teams" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "client_teams" ADD FOREIGN KEY(branch_id) REFERENCES client_branches (id) ON DELETE SET NULL;
ALTER TABLE "client_teams" ADD FOREIGN KEY(dba_id) REFERENCES client_dbas (id) ON DELETE SET NULL;
ALTER TABLE "client_teams" ADD FOREIGN KEY(manager_id) REFERENCES people (id) ON DELETE SET NULL;
ALTER TABLE "closed_loans" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "closed_loans" ADD FOREIGN KEY(audit_cycle_id) REFERENCES loan_audit_cycles (id) ON DELETE SET NULL;
ALTER TABLE "closed_loans" ADD FOREIGN KEY(audit_id) REFERENCES loan_audits (id) ON DELETE SET NULL;
ALTER TABLE "closed_loans" ADD FOREIGN KEY(imported_by) REFERENCES public_users (id);
ALTER TABLE "complaint_audit_findings" ADD FOREIGN KEY(audit_id) REFERENCES complaint_audits (id) ON DELETE CASCADE;
ALTER TABLE "complaint_audit_findings" ADD FOREIGN KEY(complaint_audit_item_id) REFERENCES complaint_audit_items (id) ON DELETE SET NULL;
ALTER TABLE "consumer_complaint_documents" ADD FOREIGN KEY(complaint_id) REFERENCES consumer_complaints (id) ON DELETE CASCADE;
ALTER TABLE "consumer_complaint_documents" ADD FOREIGN KEY(uploaded_by_id) REFERENCES public_users (id) ON UPDATE NO ACTION;
ALTER TABLE "consumer_complaint_logs" ADD FOREIGN KEY(complaint_id) REFERENCES consumer_complaints (id) ON DELETE CASCADE;
ALTER TABLE "consumer_complaint_logs" ADD FOREIGN KEY(user_id) REFERENCES public_users (id) ON UPDATE NO ACTION;
ALTER TABLE "exam_remediations" ADD FOREIGN KEY(exam_id) REFERENCES examinations (id) ON DELETE CASCADE;
ALTER TABLE "exam_remediations" ADD FOREIGN KEY(finding_id) REFERENCES exam_findings (id) ON DELETE SET NULL;
ALTER TABLE "i9_audit_issues" ADD FOREIGN KEY(item_id) REFERENCES i9_audit_items (id) ON DELETE CASCADE;
ALTER TABLE "lo_comp_audit_findings" ADD FOREIGN KEY(audit_id) REFERENCES lo_comp_audits (id) ON DELETE CASCADE;
ALTER TABLE "lo_comp_audit_findings" ADD FOREIGN KEY(loan_audit_loan_id) REFERENCES lo_comp_audit_loans (id) ON DELETE SET NULL;
ALTER TABLE "loan_audit_attachments" ADD FOREIGN KEY(audit_id) REFERENCES loan_audits (id) ON DELETE CASCADE;
ALTER TABLE "loan_audit_attachments" ADD FOREIGN KEY(uploaded_by) REFERENCES public_users (id);
ALTER TABLE "loan_audit_audit_trail" ADD FOREIGN KEY(audit_id) REFERENCES loan_audits (id) ON DELETE CASCADE;
ALTER TABLE "loan_audit_audit_trail" ADD FOREIGN KEY(user_id) REFERENCES public_users (id) ON DELETE CASCADE;
ALTER TABLE "loan_audit_checklist_items" ADD FOREIGN KEY(audit_id) REFERENCES loan_audits (id) ON DELETE CASCADE;
ALTER TABLE "loan_audit_findings" ADD FOREIGN KEY(audit_id) REFERENCES loan_audits (id) ON DELETE CASCADE;
ALTER TABLE "mcr_filing_activities" ADD FOREIGN KEY(filing_id) REFERENCES mcr_filings (id) ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "mcr_filing_activities" ADD FOREIGN KEY(user_id) REFERENCES public_users (id) ON UPDATE NO ACTION;
ALTER TABLE "mcr_filing_attachments" ADD FOREIGN KEY(filing_id) REFERENCES mcr_filings (id) ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "mcr_filing_attachments" ADD FOREIGN KEY(uploaded_by) REFERENCES public_users (id) ON UPDATE NO ACTION;
ALTER TABLE "state_filing_activities" ADD FOREIGN KEY(filing_id) REFERENCES state_filings (id) ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "state_filing_activities" ADD FOREIGN KEY(user_id) REFERENCES public_users (id) ON UPDATE NO ACTION;
ALTER TABLE "state_filing_attachments" ADD FOREIGN KEY(filing_id) REFERENCES state_filings (id) ON DELETE CASCADE ON UPDATE NO ACTION;
ALTER TABLE "state_filing_attachments" ADD FOREIGN KEY(uploaded_by) REFERENCES public_users (id) ON UPDATE NO ACTION;
ALTER TABLE "suspicious_activity_documents" ADD FOREIGN KEY(report_id) REFERENCES suspicious_activity_reports (id) ON DELETE CASCADE;
ALTER TABLE "suspicious_activity_documents" ADD FOREIGN KEY(uploaded_by_id) REFERENCES public_users (id) ON UPDATE NO ACTION;
ALTER TABLE "suspicious_activity_logs" ADD FOREIGN KEY(report_id) REFERENCES suspicious_activity_reports (id) ON DELETE CASCADE;
ALTER TABLE "suspicious_activity_logs" ADD FOREIGN KEY(user_id) REFERENCES public_users (id) ON UPDATE NO ACTION;
ALTER TABLE "training_audit_findings" ADD FOREIGN KEY(audit_id) REFERENCES training_audits (id) ON DELETE CASCADE;
ALTER TABLE "training_audit_findings" ADD FOREIGN KEY(participant_id) REFERENCES training_audit_participants (id) ON DELETE SET NULL;
ALTER TABLE "training_audit_records" ADD FOREIGN KEY(audit_id) REFERENCES training_audits (id) ON DELETE CASCADE;
ALTER TABLE "training_audit_records" ADD FOREIGN KEY(participant_id) REFERENCES training_audit_participants (id) ON DELETE CASCADE;
ALTER TABLE "audit_actions_log" ADD FOREIGN KEY(client_id) REFERENCES clients (id) ON DELETE CASCADE;
ALTER TABLE "audit_actions_log" ADD FOREIGN KEY(entity_id) REFERENCES audit_entities (id) ON DELETE CASCADE;
ALTER TABLE "audit_actions_log" ADD FOREIGN KEY(finding_id) REFERENCES audit_findings (id) ON DELETE CASCADE;
ALTER TABLE "audit_actions_log" ADD FOREIGN KEY(report_id) REFERENCES audit_reports (id) ON DELETE CASCADE;
ALTER TABLE "audit_actions_log" ADD FOREIGN KEY(run_id) REFERENCES audit_runs (id) ON DELETE CASCADE;
ALTER TABLE "audit_actions_log" ADD FOREIGN KEY(performed_by_user_id) REFERENCES public_users (id) ON DELETE RESTRICT;
ALTER TABLE "exam_remediation_documents" ADD FOREIGN KEY(remediation_id) REFERENCES exam_remediations (id) ON DELETE CASCADE;
ALTER TABLE "i9_audit_corrections" ADD FOREIGN KEY(issue_id) REFERENCES i9_audit_issues (id) ON DELETE CASCADE;
ALTER TABLE "i9_audit_corrections" ADD FOREIGN KEY(corrected_by_user_id) REFERENCES public_users (id) ON UPDATE NO ACTION;
ALTER TABLE "i9_audit_corrections" ADD FOREIGN KEY(approved_by_user_id) REFERENCES public_users (id) ON UPDATE NO ACTION;
ALTER TABLE "loan_audit_cycle_responses" ADD FOREIGN KEY(cycle_id) REFERENCES loan_audit_cycles (id) ON DELETE CASCADE;
ALTER TABLE "loan_audit_cycle_responses" ADD FOREIGN KEY(finding_id) REFERENCES loan_audit_findings (id) ON DELETE SET NULL;
ALTER TABLE "loan_audit_cycle_responses" ADD FOREIGN KEY(acknowledged_by) REFERENCES public_users (id);
ALTER TABLE "loan_audit_cycle_responses" ADD FOREIGN KEY(verified_by) REFERENCES public_users (id);
