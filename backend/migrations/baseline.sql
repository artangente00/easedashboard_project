--
-- PostgreSQL database dump
--
\restrict 4TDBpoYp3kcnehX1Vj7j9EqMRazfgF5KGpcFjfgQjytH3YONzi6bxcYImTgGVBF
-- Dumped from database version 17.6
-- Dumped by pg_dump version 17.9
SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;
--
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -
--
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;
--
-- Name: EXTENSION pgcrypto; Type: COMMENT; Schema: -; Owner: -
--
COMMENT ON EXTENSION pgcrypto IS 'cryptographic functions';
--
-- Name: activitytype; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.activitytype AS ENUM (
    'NOTE',
    'CALL',
    'EMAIL',
    'MEETING',
    'TASK',
    'FILE_UPLOAD',
    'STATUS_CHANGE'
);
--
-- Name: agreementstatus; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.agreementstatus AS ENUM (
    'ACTIVE',
    'EXPIRED',
    'TERMINATED',
    'PENDING'
);
--
-- Name: alacartecategory; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.alacartecategory AS ENUM (
    'AUDITS_AND_ASSESSMENTS',
    'POLICY_AND_TRAINING',
    'SUPPORT_SERVICES',
    'LICENSING_AND_FILINGS'
);
--
-- Name: alacarteservicekey; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.alacarteservicekey AS ENUM (
    'BSA_AML_OFAC_AUDIT',
    'IT_GLBA_AUDIT',
    'BOND_AUDIT',
    'MARKETING_AUDIT_SOCIAL_MEDIA',
    'MARKETING_REVIEW_WEBSITE',
    'LOAN_FILE_AUDIT_BUNDLE',
    'FOUNDATIONAL_COMPLIANCE_ASSESSMENT',
    'POLICIES_AND_PROCEDURES_PACKAGE',
    'SUITE_OF_8_TRAININGS',
    'COMPLAINT_MANAGEMENT',
    'COMPLIANCE_HUDDLE_MONTHLY',
    'COMPLIANCE_HUDDLE_BIWEEKLY',
    'EXAM_SUPPORT',
    'NEW_COMPANY_LICENSING',
    'MCR_STATE_FILING'
);
--
-- Name: alertdeliverystatus; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.alertdeliverystatus AS ENUM (
    'PENDING',
    'SENT',
    'FAILED',
    'BOUNCED',
    'OPENED',
    'CLICKED'
);
--
-- Name: alertstatus; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.alertstatus AS ENUM (
    'DRAFT',
    'SCHEDULED',
    'SENDING',
    'SENT',
    'FAILED',
    'CANCELLED'
);
--
-- Name: alerttype; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.alerttype AS ENUM (
    'STATE_BASED',
    'LICENSE_TYPE_BASED',
    'GENERAL'
);
--
-- Name: anchortype; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.anchortype AS ENUM (
    'PRIMARY',
    'REFERENCE',
    'TEMPLATE'
);
--
-- Name: annualloanvolumerange; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.annualloanvolumerange AS ENUM (
    'UNKNOWN',
    'UNDER_50M',
    'FIFTY_TO_100M',
    'ONEHUNDRED_TO_250M',
    'TWO50_TO_500M',
    'FIVEHUNDRED_TO_1B',
    'OVER_1B'
);
--
-- Name: benefittype; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.benefittype AS ENUM (
    'HEALTH',
    'DENTAL',
    'VISION',
    'LIFE',
    'DISABILITY',
    'RETIREMENT',
    'OTHER'
);
--
-- Name: billingitemtype; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.billingitemtype AS ENUM (
    'FILING',
    'RA_ANNUAL',
    'OTHER'
);
--
-- Name: billingstatus; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.billingstatus AS ENUM (
    'READY_FOR_BILLING',
    'INVOICE_CREATED',
    'INVOICE_SENT',
    'PAYMENT_PENDING',
    'PAID_CLOSED',
    'DISPUTED_ADJUSTMENT_NEEDED',
    'INTERNAL_REVIEW_HOLD'
);
--
-- Name: checklistitemcategory; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.checklistitemcategory AS ENUM (
    'ACCOUNTS',
    'EQUIPMENT',
    'TRAINING',
    'DOCUMENTS',
    'OTHER'
);
--
-- Name: checklistitemstatus; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.checklistitemstatus AS ENUM (
    'PENDING',
    'IN_PROGRESS',
    'COMPLETED',
    'SKIPPED'
);
--
-- Name: checkliststatus; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.checkliststatus AS ENUM (
    'NOT_STARTED',
    'IN_PROGRESS',
    'COMPLETED'
);
--
-- Name: checklisttype; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.checklisttype AS ENUM (
    'ONBOARDING',
    'OFFBOARDING'
);
--
-- Name: checkpointstatus; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.checkpointstatus AS ENUM (
    'WAITING',
    'PASS',
    'FAIL',
    'N_A'
);
--
-- Name: clientdocumentcategory; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.clientdocumentcategory AS ENUM (
    'COMPANY_FORMATION',
    'LICENSING',
    'OLD_POLICIES_PROCEDURES',
    'COMPENSATION_PLANS',
    'HR_EMPLOYMENT',
    'FINANCIAL',
    'CONTRACTS_AGREEMENTS',
    'MISCELLANEOUS',
    'OPERATING_AGREEMENT_OR_BYLAWS',
    'EIN_LETTER_CP575',
    'POLICIES_AND_PROCEDURES',
    'COMPENSATION_PLAN',
    'EMPLOYMENT_AGREEMENT_SAMPLE',
    'INDEPENDENT_CONTRACTOR_AGREEMENT_SAMPLE',
    'PAST_EXAM_REPORT',
    'MCR_FINANCIAL'
);
--
-- Name: clientimpact; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.clientimpact AS ENUM (
    'LOW',
    'MEDIUM',
    'HIGH'
);
--
-- Name: clientstatus; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.clientstatus AS ENUM (
    'ONBOARDING',
    'ACTIVE',
    'INACTIVE'
);
--
-- Name: clienttier; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.clienttier AS ENUM (
    'LAUNCH',
    'GROW',
    'SCALE',
    'THRIVE',
    'ENTERPRISE',
    'ENTERPRISE_PLUS'
);
--
-- Name: complaintauditstatus; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.complaintauditstatus AS ENUM (
    'DRAFT',
    'IN_PROGRESS',
    'FINAL_REVIEW',
    'FINALIZED'
);
--
-- Name: complaintchannel; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.complaintchannel AS ENUM (
    'PHONE',
    'EMAIL',
    'WEB_PORTAL',
    'SOCIAL_MEDIA',
    'IN_PERSON',
    'LETTER',
    'OTHER'
);
--
-- Name: complaintdocumenttype; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.complaintdocumenttype AS ENUM (
    'COMPLAINT_POLICY',
    'COMPLAINT_PROCEDURE',
    'COMPLAINT_LOG_EXPORT',
    'REGULATOR_COMPLAINT_EXPORT',
    'CFPB_PORTAL_EXPORT',
    'SAMPLE_COMPLAINT_FILES',
    'BOARD_REPORT',
    'MANAGEMENT_REPORT',
    'OTHER_SUPPORT'
);
--
-- Name: complaintescalationlevel; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.complaintescalationlevel AS ENUM (
    'NONE',
    'MANAGEMENT',
    'COMPLIANCE',
    'LEGAL',
    'EXECUTIVE'
);
--
-- Name: complaintfindingcategory; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.complaintfindingcategory AS ENUM (
    'DOCUMENTATION_GAP',
    'GOVERNANCE_ISSUE',
    'ROOT_CAUSE_FAILURE',
    'UDAAP_RISK',
    'FAIR_LENDING_RISK',
    'OPERATIONAL_ISSUE',
    'VENDOR_ISSUE',
    'OTHER'
);
--
-- Name: complaintfindingseverity; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.complaintfindingseverity AS ENUM (
    'LOW',
    'MODERATE',
    'HIGH',
    'CRITICAL'
);
--
-- Name: complaintissuecategory; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.complaintissuecategory AS ENUM (
    'DISCLOSURES_TRID',
    'FEES_CHARGES',
    'CLOSING_DELAY',
    'RATE_LOCK',
    'UNDERWRITING_DECISION',
    'APPRAISAL',
    'CUSTOMER_SERVICE',
    'ADVERTISING_MARKETING',
    'LO_CONDUCT',
    'SERVICING',
    'ESCROW',
    'CREDIT_REPORTING',
    'FAIR_LENDING',
    'UDAAP',
    'OTHER'
);
--
-- Name: complaintrootcause; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.complaintrootcause AS ENUM (
    'PROCESS_ERROR',
    'TRAINING_GAP',
    'SYSTEM_ERROR',
    'VENDOR_ERROR',
    'LO_BEHAVIOR',
    'MISCOMMUNICATION',
    'DOCUMENT_DEFICIENCY',
    'POLICY_GAP',
    'COMPLIANCE_FAILURE',
    'PRODUCT_DESIGN',
    'OTHER'
);
--
-- Name: complaintseverity; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.complaintseverity AS ENUM (
    'LOW',
    'MODERATE',
    'HIGH',
    'CRITICAL'
);
--
-- Name: complaintsource; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.complaintsource AS ENUM (
    'CFPB',
    'NMLS',
    'STATE_REGULATOR',
    'INTERNAL',
    'LENDER_PARTNER',
    'INVESTOR',
    'SOCIAL_MEDIA',
    'EMAIL',
    'PHONE',
    'WEB_PORTAL',
    'LETTER',
    'OTHER'
);
--
-- Name: complaintstatus; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.complaintstatus AS ENUM (
    'OPEN',
    'IN_PROGRESS',
    'RESOLVED',
    'CLOSED_NO_RESPONSE',
    'REFERRED',
    'WITHDRAWN'
);
--
-- Name: componentstatus; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.componentstatus AS ENUM (
    'NOT_SUBMITTED',
    'APP_IN_PROGRESS',
    'STATE_CONDITIONS_PENDING',
    'SUBMITTED',
    'APPROVED',
    'OUTSTANDING_ITEMS',
    'APPROVED_INACTIVE',
    'NOT_ORDERED',
    'ORDERED',
    'NOT_REQUIRED',
    'RECEIVED',
    'PENDING',
    'REAPPLY_FOR_LENDER',
    'NO_ACTION_SAME_LICENSE',
    'BROKER_AND_LENDER_REQUIRED',
    'ACTION_NEEDED'
);
--
-- Name: coveragelevel; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.coveragelevel AS ENUM (
    'EMPLOYEE_ONLY',
    'EMPLOYEE_SPOUSE',
    'FAMILY'
);
--
-- Name: domesticorforeign; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.domesticorforeign AS ENUM (
    'DOMESTIC',
    'FOREIGN'
);
--
-- Name: employmentstatus; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.employmentstatus AS ENUM (
    'ACTIVE',
    'ON_LEAVE',
    'TERMINATED',
    'INACTIVE'
);
--
-- Name: employmenttype; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.employmenttype AS ENUM (
    'FULL_TIME',
    'PART_TIME',
    'CONTRACTOR',
    'INTERN'
);
--
-- Name: estimatedeffort; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.estimatedeffort AS ENUM (
    'QUICK',
    'SHORT',
    'MEDIUM',
    'LONG',
    'EXTENDED'
);
--
-- Name: expeditelevel; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.expeditelevel AS ENUM (
    'STANDARD',
    'EXPEDITED',
    'SAME_DAY',
    'NEXT_DAY',
    'TWO_HOUR'
);
--
-- Name: feeditemtype; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.feeditemtype AS ENUM (
    'CREATED',
    'STATUS_CHANGED',
    'ASSIGNED',
    'MESSAGE_ADDED',
    'ATTACHMENT_ADDED',
    'DOCUMENT_LINKED',
    'KNOWLEDGE_LINKED',
    'SLA_BREACHED',
    'ESCALATED',
    'RESOLVED',
    'REOPENED'
);
--
-- Name: feestructuretype; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.feestructuretype AS ENUM (
    'SUBSCRIPTION_ONLY',
    'SUBSCRIPTION_PLUS_ADDONS',
    'ADDONS_ONLY'
);
--
-- Name: filingdeliverymethod; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.filingdeliverymethod AS ENUM (
    'ONLINE',
    'PAPER',
    'PORTAL',
    'MAIL',
    'IN_PERSON'
);
--
-- Name: filingqueuestatus; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.filingqueuestatus AS ENUM (
    'PENDING',
    'IN_PREPARATION',
    'SUBMITTED',
    'COMPLETED',
    'CANCELLED'
);
--
-- Name: filingrequeststatus; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.filingrequeststatus AS ENUM (
    'DRAFT',
    'PENDING_INTERNAL_APPROVAL',
    'AWAITING_CLIENT_PAYMENT',
    'READY_FOR_FULFILLMENT',
    'IN_PREPARATION',
    'SUBMITTED_TO_STATE',
    'ACCEPTED',
    'REJECTED'
);
--
-- Name: filingstatus; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.filingstatus AS ENUM (
    'NOT_REQUIRED',
    'NOT_STARTED',
    'IN_PROGRESS_DATA',
    'INTERNAL_SANITY_CHECK',
    'AWAITING_CLIENT_CONFIRMATION',
    'READY_TO_FILE',
    'FILED_PENDING_ACCEPTANCE',
    'ACCEPTED',
    'REJECTED_NEEDS_CORRECTION'
);
--
-- Name: filingtype; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.filingtype AS ENUM (
    'STATE_REGISTRATION',
    'DBA_TRADE_NAME',
    'STATEMENT_OF_CHANGE',
    'AMENDMENT',
    'CERTIFICATE_OF_AUTHORITY',
    'CERTIFICATE_OF_GOOD_STANDING',
    'PERIODIC_REPORT',
    'CONVERSION',
    'REINSTATEMENT',
    'STATEMENT_CURING_DELINQUENCY',
    'COMPANY_STATUS_REPORT',
    'COMPANY_CERTIFIED_COPY',
    'AD_HOC',
    'CHANGE_OF_AGENT',
    'DISSOLUTION',
    'WITHDRAWAL',
    'ANNUAL_REPORT'
);
--
-- Name: formsresourcecategory; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.formsresourcecategory AS ENUM (
    'COMPANY_GOVERNANCE',
    'LICENSING_NMLS',
    'POLICIES_PROCEDURES',
    'LOAN_OPERATIONS_DISCLOSURES',
    'COMPLIANCE_AUDIT_TOOLS',
    'MARKETING_ADVERTISING',
    'BSA_AML_FRAUD',
    'COMPLAINTS_ESCALATIONS',
    'HR_TRAINING_LO_COMP',
    'IT_SECURITY_VENDOR_MGMT',
    'STATE_SPECIFIC',
    'TOOLS_CALCULATORS_JOB_AIDS'
);
--
-- Name: formsresourcestatus; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.formsresourcestatus AS ENUM (
    'DRAFT',
    'IN_REVIEW',
    'APPROVED',
    'ARCHIVED'
);
--
-- Name: hrdocumenttype; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.hrdocumenttype AS ENUM (
    'POLICY',
    'EMPLOYMENT_AGREEMENT',
    'INDEPENDENT_CONTRACTOR_AGREEMENT',
    'FORM',
    'ACKNOWLEDGMENT',
    'OTHER'
);
--
-- Name: internaltasktype; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.internaltasktype AS ENUM (
    'SOFTWARE_BUILDOUT',
    'BUSINESS_DEVELOPMENT',
    'TRAINING',
    'COMPLIANCE_OPERATIONS',
    'HR_ADMIN',
    'MARKETING',
    'OTHER'
);
--
-- Name: invoicestatus; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.invoicestatus AS ENUM (
    'DRAFT',
    'SENT',
    'PAID',
    'VOID'
);
--
-- Name: leadpriority; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.leadpriority AS ENUM (
    'LOW',
    'MEDIUM',
    'HIGH',
    'HOT'
);
--
-- Name: leadsource; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.leadsource AS ENUM (
    'REFERRAL',
    'BROKERX_PROGRAM',
    'CONFERENCE_EVENT',
    'WEBSITE_INQUIRY',
    'EMAIL_CAMPAIGN',
    'LINKEDIN',
    'UWM_INTRODUCTION',
    'EXISTING_CLIENT_EXPANSION',
    'OTHER'
);
--
-- Name: leadstatus; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.leadstatus AS ENUM (
    'LEAD_RECEIVED',
    'CONTACTED',
    'IN_PROGRESS',
    'PROPOSAL_SENT',
    'NEGOTIATION',
    'COLD',
    'CONVERTED',
    'NOT_INTERESTED'
);
--
-- Name: licenseorderoverallstatus; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.licenseorderoverallstatus AS ENUM (
    'NOT_STARTED',
    'IN_PROGRESS',
    'DEFICIENCY',
    'SUBMITTED',
    'APPROVED',
    'CLOSED'
);
--
-- Name: loanauditattachmentcategory; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.loanauditattachmentcategory AS ENUM (
    'WORKING_FILE',
    'FINAL_OUTPUT'
);
--
-- Name: loanauditclientresponsetype; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.loanauditclientresponsetype AS ENUM (
    'FINDING_RESPONSE',
    'CATEGORY_RESPONSE',
    'GENERAL_RESPONSE'
);
--
-- Name: loanauditcyclestatus; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.loanauditcyclestatus AS ENUM (
    'PLANNED',
    'IN_PROGRESS',
    'COMPLETE',
    'REPORT_SENT'
);
--
-- Name: loanauditfindingseverity; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.loanauditfindingseverity AS ENUM (
    'LOW',
    'MODERATE',
    'HIGH',
    'CRITICAL'
);
--
-- Name: loanauditoverallresult; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.loanauditoverallresult AS ENUM (
    'PASS',
    'PASS_WITH_FINDINGS',
    'FAIL'
);
--
-- Name: loanauditstatus; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.loanauditstatus AS ENUM (
    'DRAFT',
    'IN_PROGRESS',
    'READY_FOR_REVIEW',
    'UNDER_REVIEW',
    'APPROVED',
    'NEEDS_REVISION',
    'COMPLETE',
    'ON_HOLD'
);
--
-- Name: messagedirection; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.messagedirection AS ENUM (
    'INBOUND',
    'OUTBOUND',
    'INTERNAL'
);
--
-- Name: messagesource; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.messagesource AS ENUM (
    'PORTAL',
    'EMAIL',
    'SYSTEM'
);
--
-- Name: mloorderoverallstatus; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.mloorderoverallstatus AS ENUM (
    'NEW',
    'IN_PROGRESS',
    'AWAITING_LO',
    'AWAITING_STATE',
    'DEFICIENCY',
    'APPROVED',
    'CLOSED'
);
--
-- Name: payfrequency; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.payfrequency AS ENUM (
    'WEEKLY',
    'BIWEEKLY',
    'MONTHLY'
);
--
-- Name: paytype; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.paytype AS ENUM (
    'HOURLY',
    'SALARIED'
);
--
-- Name: projecthealthstatus; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.projecthealthstatus AS ENUM (
    'ON_TRACK',
    'AT_RISK',
    'OFF_TRACK',
    'UNKNOWN'
);
--
-- Name: projectpriority; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.projectpriority AS ENUM (
    'LOW',
    'MEDIUM',
    'HIGH',
    'CRITICAL'
);
--
-- Name: projectrisklevel; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.projectrisklevel AS ENUM (
    'LOW',
    'MEDIUM',
    'HIGH'
);
--
-- Name: projectstatus; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.projectstatus AS ENUM (
    'NOT_STARTED',
    'IN_PROGRESS',
    'BLOCKED',
    'ON_HOLD',
    'COMPLETED',
    'CANCELLED'
);
--
-- Name: projecttasktype; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.projecttasktype AS ENUM (
    'TASK',
    'MILESTONE'
);
--
-- Name: projecttypeinternal; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.projecttypeinternal AS ENUM (
    'SOFTWARE_BUILDOUT',
    'BSA_AML_AUDIT',
    'POLICIES_PROCEDURE',
    'MARKETING_BRANDING',
    'TRAINING',
    'CONFERENCE_EVENT',
    'SPECIAL_PROJECTS',
    'OTHER'
);
--
-- Name: ptorequeststatus; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.ptorequeststatus AS ENUM (
    'SUBMITTED',
    'PENDING_APPROVAL',
    'APPROVED',
    'DENIED',
    'CANCELLED'
);
--
-- Name: ptorequesttype; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.ptorequesttype AS ENUM (
    'PTO',
    'SICK',
    'UNPAID',
    'HOLIDAY'
);
--
-- Name: ra_provider_type; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.ra_provider_type AS ENUM (
    'EASE',
    'THIRD_PARTY'
);
--
-- Name: rabillinganchortype; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.rabillinganchortype AS ENUM (
    'ANNIVERSARY',
    'FIXED_MONTH_DAY',
    'ANNUAL_REPORT'
);
--
-- Name: raservicedocumenttype; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.raservicedocumenttype AS ENUM (
    'ANNUAL_REPORT',
    'TAX_NOTICE',
    'SERVICE_OF_PROCESS',
    'STATE_CORRESPONDENCE',
    'OTHER'
);
--
-- Name: raservicestatus; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.raservicestatus AS ENUM (
    'ACTIVE',
    'CANCELLED',
    'PENDING',
    'SUSPENDED'
);
--
-- Name: relationshiptype; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.relationshiptype AS ENUM (
    'PROSPECT',
    'REFERRAL_PARTNER',
    'WHOLESALE_PARTNER',
    'TECHNOLOGY_PARTNER',
    'OTHER'
);
--
-- Name: taskauditaction; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.taskauditaction AS ENUM (
    'CREATED',
    'FIELD_UPDATED',
    'COMMENT_ADDED',
    'COMMENT_DELETED',
    'FILE_UPLOADED',
    'FILE_DELETED',
    'COMPLETED',
    'CANCELLED'
);
--
-- Name: taskcategory; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.taskcategory AS ENUM (
    'LICENSING',
    'AUDIT',
    'POLICIES',
    'EXAM',
    'INTERNAL_OPS',
    'COMPLIANCE',
    'TRAINING',
    'MARKETING',
    'HR',
    'OTHER'
);
--
-- Name: taskpriority; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.taskpriority AS ENUM (
    'LOW',
    'MEDIUM',
    'HIGH',
    'CRITICAL'
);
--
-- Name: taskstatus; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.taskstatus AS ENUM (
    'NOT_STARTED',
    'IN_PROGRESS',
    'WAITING',
    'DONE',
    'CANCELLED',
    'READY_FOR_BILLING',
    'INVOICE_CREATED',
    'INVOICE_SENT',
    'PAYMENT_PENDING',
    'PAID_CLOSED',
    'DISPUTED_ADJUSTMENT_NEEDED',
    'INTERNAL_REVIEW_HOLD'
);
--
-- Name: ticketeventtype; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.ticketeventtype AS ENUM (
    'CREATED',
    'STATUS_CHANGED',
    'ASSIGNED',
    'QUEUED',
    'REOPENED',
    'NOTE_ADDED',
    'EMAIL_RECEIVED',
    'EMAIL_SENT',
    'PRIORITY_CHANGED',
    'QUEUE_CHANGED',
    'SLA_BREACHED',
    'ESCALATED'
);
--
-- Name: ticketpriority; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.ticketpriority AS ENUM (
    'LOW',
    'NORMAL',
    'HIGH',
    'URGENT'
);
--
-- Name: ticketstatus; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.ticketstatus AS ENUM (
    'NEW',
    'OPEN',
    'PENDING_CLIENT',
    'PENDING_INTERNAL',
    'ESCALATED',
    'RESOLVED',
    'CLOSED',
    'REOPENED'
);
--
-- Name: ticketteamrole; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.ticketteamrole AS ENUM (
    'OWNER',
    'CONTRIBUTOR',
    'WATCHER'
);
--
-- Name: timeentrystatus; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.timeentrystatus AS ENUM (
    'DRAFT',
    'SUBMITTED',
    'APPROVED',
    'LOCKED',
    'REJECTED'
);
--
-- Name: trainingaudience; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.trainingaudience AS ENUM (
    'ALL_STAFF',
    'LO_ONLY',
    'OPERATIONS_ONLY',
    'COMPLIANCE_ONLY',
    'MANAGEMENT_ONLY',
    'IT_ONLY',
    'OTHER'
);
--
-- Name: trainingauditstatus; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.trainingauditstatus AS ENUM (
    'DRAFT',
    'IN_PROGRESS',
    'FINAL_REVIEW',
    'FINALIZED'
);
--
-- Name: trainingcategory; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.trainingcategory AS ENUM (
    'AML_BSA',
    'GLBA_PRIVACY',
    'CYBERSECURITY',
    'CODE_OF_CONDUCT',
    'SAFE_ACT',
    'TILA_REG_Z',
    'LO_COMP_RULE',
    'RESPA_REG_X',
    'TRID',
    'FAIR_LENDING',
    'ECOA_REG_B',
    'HMDA',
    'UDAAP',
    'RED_FLAGS_FRAUD',
    'QC_QA',
    'STATE_SPECIFIC',
    'GENERAL_COMPLIANCE',
    'OTHER'
);
--
-- Name: trainingcompletionstatus; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.trainingcompletionstatus AS ENUM (
    'COMPLETE',
    'INCOMPLETE',
    'OVERDUE',
    'EXEMPT',
    'NOT_APPLICABLE'
);
--
-- Name: trainingdocumenttype; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.trainingdocumenttype AS ENUM (
    'TRAINING_POLICY',
    'ANNUAL_TRAINING_PLAN',
    'ROLE_TRAINING_MATRIX',
    'LMS_EXPORT',
    'SIGN_IN_SHEET',
    'TRAINING_CONTENT',
    'ATTESTATION_FORM',
    'OTHER_SUPPORT'
);
--
-- Name: trainingfindingcategory; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.trainingfindingcategory AS ENUM (
    'DOCUMENTATION_GAP',
    'GOVERNANCE_ISSUE',
    'NONCOMPLIANCE',
    'SYSTEM_ISSUE',
    'OTHER'
);
--
-- Name: trainingfindingseverity; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.trainingfindingseverity AS ENUM (
    'LOW',
    'MODERATE',
    'HIGH',
    'CRITICAL'
);
--
-- Name: trainingfrequency; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.trainingfrequency AS ENUM (
    'ONBOARDING',
    'ANNUAL',
    'BIENNIAL',
    'AD_HOC'
);
--
-- Name: waitingon; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.waitingon AS ENUM (
    'NONE',
    'CLIENT',
    'REGULATOR',
    'VENDOR',
    'INTERNAL'
);
--
-- Name: workerclassification; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.workerclassification AS ENUM (
    'EMPLOYEE',
    'INDEPENDENT_CONTRACTOR'
);
--
-- Name: workloadlevel; Type: TYPE; Schema: public; Owner: -
--
CREATE TYPE public.workloadlevel AS ENUM (
    'LOW',
    'MEDIUM',
    'HIGH'
);
--
-- Name: bump_version(); Type: FUNCTION; Schema: public; Owner: -
--
CREATE FUNCTION public.bump_version() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
        BEGIN
            NEW.version := OLD.version + 1;
            RETURN NEW;
        END;
        $$;
--
-- Name: create_contract_for_client(); Type: FUNCTION; Schema: public; Owner: -
--
CREATE FUNCTION public.create_contract_for_client() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
        BEGIN
            INSERT INTO contracts (client_id, num_states, client_status)
            VALUES (NEW.id, 0, 'Active')
            ON CONFLICT (client_id) DO NOTHING;
            RETURN NEW;
        END;
        $$;
--
-- Name: evaluate_recommended_tier(integer, integer); Type: FUNCTION; Schema: public; Owner: -
--
CREATE FUNCTION public.evaluate_recommended_tier(num_states integer, num_los integer) RETURNS character varying
    LANGUAGE plpgsql IMMUTABLE
    AS $$
        BEGIN
            IF num_states = 0 THEN RETURN 'Launch';
            ELSIF num_states BETWEEN 1 AND 5 THEN RETURN 'Grow';
            ELSIF num_states BETWEEN 6 AND 12 THEN RETURN 'Scale';
            ELSIF num_states BETWEEN 13 AND 34 THEN RETURN 'Thrive';
            ELSIF num_los IS NOT NULL AND num_los > 100 THEN RETURN 'Enterprise Plus';
            ELSE RETURN 'Enterprise';
            END IF;
        END;
        $$;
--
-- Name: seed_client_service_levels(); Type: FUNCTION; Schema: public; Owner: -
--
CREATE FUNCTION public.seed_client_service_levels() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
        BEGIN
            INSERT INTO client_service_levels
                (id, client_id, service_name, service_category,
                 is_contracted, is_performing, billing_frequency, unit_price, quantity)
            SELECT
                gen_random_uuid(),
                NEW.id,
                sv.service_name,
                sv.service_category,
                FALSE, FALSE,
                COALESCE(ap.billing_frequency, 'monthly'),
                0, 1
            FROM (VALUES
                ('Compliance Huddle',          'Compliance'),
                ('Policies & Procedures',      'Compliance'),
                ('Exam Support',               'Compliance'),
                ('Compliance Trainings',       'Training'),
                ('Reporting',                  'Compliance'),
                ('Company Licensing',          'Licensing'),
                ('LO Licensing',               'Licensing'),
                ('Loan Audits',                'Audits'),
                ('Marketing Review',           'Compliance'),
                ('LO Social Media',            'Compliance'),
                ('Pipeline Management',        'Operations'),
                ('BSA/AML & OFAC Audit',       'Audits'),
                ('IT/GLBA Audit',              'Audits'),
                ('Bond Audit',                 'Audits'),
                ('Fndl. Compliance Assessment','Assessments'),
                ('Complaint Management',       'Compliance'),
                ('Elite Registered Agent',     'Operations'),
                ('New Company Licensing',      'Licensing'),
                ('MCR / State Filings',        'Licensing'),
                ('Loan File Audit Bundle',     'Audits'),
                ('Compliance Huddle Biweekly', 'Compliance'),
                ('SAR Tracker',                'Compliance')
            ) AS sv(service_name, service_category)
            LEFT JOIN alacarte_pricing ap ON ap.service_name = sv.service_name
            ON CONFLICT (client_id, service_name) DO NOTHING;
            RETURN NEW;
        END;
        $$;
SET default_tablespace = '';
SET default_table_access_method = heap;
--
-- Name: Alert; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public."Alert" (
    id character varying NOT NULL,
    type public.alerttype NOT NULL,
    status public.alertstatus DEFAULT 'DRAFT'::public.alertstatus NOT NULL,
    "fromAddress" character varying NOT NULL,
    subject character varying NOT NULL,
    "bodyHtml" character varying,
    "bodyText" character varying NOT NULL,
    filters json,
    "sendAt" timestamp with time zone,
    "sentAt" timestamp with time zone,
    "createdByUserId" character varying,
    "createdAt" timestamp with time zone DEFAULT now() NOT NULL,
    "updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--
-- Name: AlertRecipient; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public."AlertRecipient" (
    id character varying NOT NULL,
    "alertId" character varying NOT NULL,
    "clientId" character varying,
    "contactId" character varying,
    email character varying NOT NULL,
    "stateList" character varying[] DEFAULT '{}'::character varying[] NOT NULL,
    "licenseTypeList" character varying[] DEFAULT '{}'::character varying[] NOT NULL,
    "deliveryStatus" public.alertdeliverystatus DEFAULT 'PENDING'::public.alertdeliverystatus NOT NULL,
    "deliveryError" character varying,
    "sentAt" timestamp with time zone,
    "openedAt" timestamp with time zone,
    "clickedAt" timestamp with time zone,
    "createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--
-- Name: AlertTemplate; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public."AlertTemplate" (
    id character varying NOT NULL,
    name character varying NOT NULL,
    description character varying,
    subject character varying NOT NULL,
    "bodyHtml" character varying,
    "bodyText" character varying NOT NULL,
    "createdByUserId" character varying,
    "createdAt" timestamp with time zone DEFAULT now() NOT NULL,
    "updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--
-- Name: Lead; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public."Lead" (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    status public.leadstatus DEFAULT 'LEAD_RECEIVED'::public.leadstatus NOT NULL,
    priority public.leadpriority DEFAULT 'MEDIUM'::public.leadpriority NOT NULL,
    lead_owner_id character varying NOT NULL,
    lead_owner_name character varying,
    first_name character varying NOT NULL,
    last_name character varying NOT NULL,
    full_name character varying NOT NULL,
    email character varying NOT NULL,
    cell_phone character varying,
    business_phone character varying,
    company_name character varying NOT NULL,
    company_website character varying,
    company_nmls_id character varying,
    relationship_type public.relationshiptype DEFAULT 'PROSPECT'::public.relationshiptype NOT NULL,
    lead_source public.leadsource DEFAULT 'OTHER'::public.leadsource NOT NULL,
    lead_source_detail character varying,
    interested_in character varying[] DEFAULT '{}'::character varying[] NOT NULL,
    priority_tags character varying[] DEFAULT '{}'::character varying[] NOT NULL,
    lead_score integer DEFAULT 0 NOT NULL,
    company_size_lo_count integer,
    states_licensed character varying[] DEFAULT '{}'::character varying[] NOT NULL,
    annual_loan_volume_range public.annualloanvolumerange DEFAULT 'UNKNOWN'::public.annualloanvolumerange,
    subscribe_compliance_digest boolean DEFAULT true NOT NULL,
    how_can_ease_help character varying,
    details_internal character varying,
    next_follow_up_at timestamp with time zone,
    last_activity_at timestamp with time zone,
    converted_client_id uuid,
    converted_at timestamp with time zone,
    watchers character varying[] DEFAULT '{}'::character varying[] NOT NULL,
    archived boolean DEFAULT false NOT NULL
);
--
-- Name: LeadActivity; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public."LeadActivity" (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    "timestamp" timestamp with time zone DEFAULT now() NOT NULL,
    lead_id uuid NOT NULL,
    actor_id character varying NOT NULL,
    actor_name character varying,
    type public.activitytype NOT NULL,
    summary character varying NOT NULL,
    details text,
    metadata json
);
--
-- Name: LeadAttachment; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public."LeadAttachment" (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    lead_id uuid NOT NULL,
    uploaded_by_id character varying NOT NULL,
    uploaded_by character varying,
    file_name character varying NOT NULL,
    file_url character varying NOT NULL,
    file_type character varying,
    file_size_bytes integer
);
--
-- Name: LeadNote; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public."LeadNote" (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    lead_id uuid NOT NULL,
    author_id character varying NOT NULL,
    author_name character varying,
    note text NOT NULL,
    is_internal boolean DEFAULT true NOT NULL
);
--
-- Name: PipelineActivity; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public."PipelineActivity" (
    id character varying NOT NULL,
    "loanNumber" character varying NOT NULL,
    "closedLoan" boolean DEFAULT false NOT NULL,
    "nonClosed" boolean DEFAULT false NOT NULL,
    "updatedFees" boolean DEFAULT false NOT NULL,
    "completedBy" character varying NOT NULL,
    "completedAt" timestamp with time zone DEFAULT now() NOT NULL,
    notes text,
    "createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--
-- Name: Project; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public."Project" (
    id character varying NOT NULL,
    "createdAt" timestamp with time zone DEFAULT now() NOT NULL,
    "updatedAt" timestamp with time zone DEFAULT now() NOT NULL,
    name character varying NOT NULL,
    slug character varying NOT NULL,
    "projectDetails" text,
    "projectNotes" text,
    "clientId" character varying,
    "clientName" character varying,
    "projectType" public.projecttypeinternal DEFAULT 'OTHER'::public.projecttypeinternal NOT NULL,
    "isInternal" boolean DEFAULT false NOT NULL,
    "serviceOrderId" character varying,
    "serviceOrderType" character varying,
    "serviceOrderName" character varying,
    "projectOwnerId" character varying,
    "projectOwnerName" character varying,
    "memberIds" character varying[] DEFAULT '{}'::character varying[] NOT NULL,
    "memberNames" character varying[] DEFAULT '{}'::character varying[] NOT NULL,
    status public.projectstatus DEFAULT 'NOT_STARTED'::public.projectstatus NOT NULL,
    priority public.projectpriority DEFAULT 'MEDIUM'::public.projectpriority NOT NULL,
    "healthStatus" public.projecthealthstatus DEFAULT 'UNKNOWN'::public.projecthealthstatus NOT NULL,
    "startDate" timestamp with time zone,
    "dueDate" timestamp with time zone,
    "completedAt" timestamp with time zone,
    "progressPercent" integer DEFAULT 0 NOT NULL,
    "lastProgressUpdateAt" timestamp with time zone,
    "riskLevel" public.projectrisklevel DEFAULT 'MEDIUM'::public.projectrisklevel,
    "riskSummary" text,
    "createdById" character varying,
    "createdByName" character varying,
    "lastModifiedById" character varying,
    "lastModifiedByName" character varying,
    "linkedServiceOrderIds" character varying[] DEFAULT '{}'::character varying[] NOT NULL,
    tags character varying[] DEFAULT '{}'::character varying[] NOT NULL,
    archived boolean DEFAULT false NOT NULL
);
--
-- Name: ProjectActivity; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public."ProjectActivity" (
    id character varying NOT NULL,
    "createdAt" timestamp with time zone DEFAULT now() NOT NULL,
    "projectId" character varying NOT NULL,
    "actorId" character varying,
    "actorName" character varying,
    type character varying NOT NULL,
    summary character varying NOT NULL,
    details text
);
--
-- Name: ProjectDocument; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public."ProjectDocument" (
    id character varying NOT NULL,
    "createdAt" timestamp with time zone DEFAULT now() NOT NULL,
    "projectId" character varying NOT NULL,
    "uploadedById" character varying,
    "uploadedBy" character varying,
    "fileName" character varying NOT NULL,
    "fileUrl" character varying NOT NULL,
    "fileType" character varying,
    "fileSizeBytes" integer
);
--
-- Name: ProjectTask; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public."ProjectTask" (
    id character varying NOT NULL,
    "createdAt" timestamp with time zone DEFAULT now() NOT NULL,
    "updatedAt" timestamp with time zone DEFAULT now() NOT NULL,
    "projectId" character varying,
    "clientId" character varying,
    "clientName" character varying,
    "serviceOrderId" character varying,
    "serviceOrderName" character varying,
    "isInternal" boolean DEFAULT false NOT NULL,
    "internalTaskType" public.internaltasktype,
    name character varying NOT NULL,
    type public.projecttasktype DEFAULT 'TASK'::public.projecttasktype NOT NULL,
    status public.taskstatus DEFAULT 'NOT_STARTED'::public.taskstatus NOT NULL,
    priority public.taskpriority DEFAULT 'MEDIUM'::public.taskpriority NOT NULL,
    "isBlocked" boolean DEFAULT false NOT NULL,
    details text,
    "dueDate" timestamp with time zone,
    "completedAt" timestamp with time zone,
    "assigneeId" character varying,
    "assigneeName" character varying,
    "reminderAt" timestamp with time zone,
    "requestedBy" character varying,
    category public.taskcategory,
    tags character varying[] DEFAULT '{}'::character varying[] NOT NULL,
    "clientImpact" public.clientimpact,
    "estimatedEffort" public.estimatedeffort,
    "requiresReview" boolean DEFAULT false NOT NULL,
    "reviewerId" character varying,
    "reviewerName" character varying,
    "waitingOn" public.waitingon DEFAULT 'NONE'::public.waitingon NOT NULL,
    "waitingSince" timestamp with time zone,
    "nextStep" text,
    outcome text,
    "resolutionLink" character varying,
    "parentTaskId" character varying,
    "order" integer DEFAULT 0 NOT NULL,
    phase character varying,
    archived boolean DEFAULT false NOT NULL,
    "createdById" character varying,
    "createdByName" character varying
);
--
-- Name: TaskAttachment; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public."TaskAttachment" (
    id character varying NOT NULL,
    "createdAt" timestamp with time zone DEFAULT now() NOT NULL,
    "taskId" character varying NOT NULL,
    "fileName" character varying NOT NULL,
    "fileUrl" character varying NOT NULL,
    "fileSize" integer,
    "mimeType" character varying,
    "uploadedById" character varying,
    "uploadedByName" character varying NOT NULL
);
--
-- Name: TaskAuditLog; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public."TaskAuditLog" (
    id character varying NOT NULL,
    "createdAt" timestamp with time zone DEFAULT now() NOT NULL,
    "taskId" character varying NOT NULL,
    action public.taskauditaction NOT NULL,
    "fieldName" character varying,
    "oldValue" text,
    "newValue" text,
    "actorId" character varying,
    "actorName" character varying NOT NULL,
    "commentId" character varying,
    "attachmentId" character varying
);
--
-- Name: TaskComment; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public."TaskComment" (
    id character varying NOT NULL,
    "createdAt" timestamp with time zone DEFAULT now() NOT NULL,
    "updatedAt" timestamp with time zone DEFAULT now() NOT NULL,
    "taskId" character varying NOT NULL,
    "authorId" character varying,
    "authorName" character varying NOT NULL,
    content text NOT NULL
);
--
-- Name: Vendor; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public."Vendor" (
    id character varying NOT NULL,
    "clientId" character varying NOT NULL,
    name character varying NOT NULL,
    category character varying NOT NULL,
    "riskTier" character varying NOT NULL,
    description text,
    "accessPII" boolean DEFAULT false NOT NULL,
    "systemAccess" character varying[] DEFAULT '{}'::character varying[] NOT NULL,
    "ownerId" character varying,
    "ownerName" character varying,
    status character varying DEFAULT 'Active'::character varying NOT NULL,
    "nextReviewDate" timestamp with time zone,
    notes text,
    "createdAt" timestamp with time zone DEFAULT now() NOT NULL,
    "updatedAt" timestamp with time zone DEFAULT now() NOT NULL,
    website text,
    primary_contact_name text,
    primary_contact_email text,
    primary_contact_phone text,
    address text,
    ein_fein text,
    business_type text,
    data_types_shared text[] DEFAULT '{}'::text[],
    sub_processors text,
    regulatory_licenses text,
    date_onboarded date,
    inherent_risk_score integer,
    residual_risk_score integer,
    risk_score_rationale text,
    annual_review_due_date date,
    annual_review_completed_date date,
    board_reported boolean DEFAULT false,
    board_report_period text,
    deleted_at timestamp with time zone,
    CONSTRAINT "Vendor_inherent_risk_score_check" CHECK (((inherent_risk_score >= 1) AND (inherent_risk_score <= 10))),
    CONSTRAINT "Vendor_residual_risk_score_check" CHECK (((residual_risk_score >= 1) AND (residual_risk_score <= 10)))
);
--
-- Name: VendorContract; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public."VendorContract" (
    id character varying NOT NULL,
    "vendorId" character varying NOT NULL,
    "effectiveDate" timestamp with time zone NOT NULL,
    "renewalDate" timestamp with time zone,
    "expirationDate" timestamp with time zone,
    "autoRenew" boolean DEFAULT false NOT NULL,
    value double precision,
    "slaMetrics" json,
    "fileUrl" character varying,
    "fileName" character varying,
    "fileSizeBytes" integer,
    alerts json,
    notes text,
    "createdAt" timestamp with time zone DEFAULT now() NOT NULL,
    "updatedAt" timestamp with time zone DEFAULT now() NOT NULL,
    contract_type text DEFAULT 'MSA'::text,
    compliance_provisions jsonb DEFAULT '{}'::jsonb,
    right_to_audit boolean DEFAULT false,
    breach_notification_required boolean DEFAULT false,
    governing_law_state text,
    data_return_terms text,
    termination_notice_days integer
);
--
-- Name: VendorDueDiligence; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public."VendorDueDiligence" (
    id character varying NOT NULL,
    "vendorId" character varying NOT NULL,
    type character varying NOT NULL,
    status character varying DEFAULT 'Missing'::character varying NOT NULL,
    "fileUrl" character varying,
    "fileName" character varying,
    "fileSizeBytes" integer,
    "completedDate" timestamp with time zone,
    notes text,
    "createdAt" timestamp with time zone DEFAULT now() NOT NULL,
    "updatedAt" timestamp with time zone DEFAULT now() NOT NULL,
    expiry_date date,
    requested_date date,
    reviewer text
);
--
-- Name: VendorIncident; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public."VendorIncident" (
    id text NOT NULL,
    "vendorId" text NOT NULL,
    date_reported timestamp with time zone DEFAULT now() NOT NULL,
    incident_type text NOT NULL,
    description text NOT NULL,
    consumer_impact boolean DEFAULT false,
    consumers_affected_count integer,
    notified_regulators boolean DEFAULT false,
    regulator_notified text,
    notification_date timestamp with time zone,
    resolution_date timestamp with time zone,
    root_cause text,
    corrective_action text,
    status text DEFAULT 'open'::text,
    severity text DEFAULT 'Medium'::text,
    created_by_id text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);
--
-- Name: VendorMonitoring; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public."VendorMonitoring" (
    id character varying NOT NULL,
    "vendorId" character varying NOT NULL,
    date timestamp with time zone DEFAULT now() NOT NULL,
    type character varying NOT NULL,
    summary text NOT NULL,
    "riskImpact" character varying NOT NULL,
    status character varying DEFAULT 'open'::character varying NOT NULL,
    "fileUrl" character varying,
    "fileName" character varying,
    "fileSizeBytes" integer,
    notes text,
    "createdById" character varying,
    "createdByName" character varying,
    "createdAt" timestamp with time zone DEFAULT now() NOT NULL,
    "updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--
-- Name: VendorOffboarding; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public."VendorOffboarding" (
    id character varying NOT NULL,
    "vendorId" character varying NOT NULL,
    date timestamp with time zone DEFAULT now() NOT NULL,
    reason text,
    "dataDestroyed" boolean DEFAULT false NOT NULL,
    "dataDestructionCertUrl" character varying,
    "dataDestructionCertName" character varying,
    "accessRemoved" boolean DEFAULT false NOT NULL,
    "finalInvoicePaid" boolean DEFAULT false NOT NULL,
    "replacementVendorId" character varying,
    "replacementVendorName" character varying,
    "finalNotes" text,
    "completedAt" timestamp with time zone,
    "createdById" character varying,
    "createdByName" character varying,
    "createdAt" timestamp with time zone DEFAULT now() NOT NULL,
    "updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--
-- Name: additional_service_rules; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.additional_service_rules (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    state_code character varying(2) NOT NULL,
    service_type character varying(30) NOT NULL,
    entity_type character varying(10) NOT NULL,
    domestic_foreign character varying(10) NOT NULL,
    standard_fee numeric(10,2),
    expedited_fee numeric(10,2),
    same_day_fee numeric(10,2),
    standard_days integer,
    expedited_days integer,
    same_day_available boolean DEFAULT false,
    online_available boolean DEFAULT false,
    paper_available boolean DEFAULT true,
    raw_fee_details text,
    fee_last_verified timestamp with time zone,
    notes text,
    created_at timestamp with time zone DEFAULT now()
);
--
-- Name: agreement_line_items; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.agreement_line_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    agreement_id uuid NOT NULL,
    client_id uuid NOT NULL,
    service_name text NOT NULL,
    service_code text,
    billing_type text DEFAULT 'Subscription'::text NOT NULL,
    unit_price numeric(10,2) DEFAULT 0 NOT NULL,
    quantity numeric(8,2) DEFAULT 1 NOT NULL,
    frequency text DEFAULT 'Monthly'::text NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    start_date date,
    end_date date,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.agreement_line_items FORCE ROW LEVEL SECURITY;
--
-- Name: alacarte_pricing; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.alacarte_pricing (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    service_name character varying(100) NOT NULL,
    service_category character varying(50),
    billing_frequency character varying(20) DEFAULT 'monthly'::character varying NOT NULL,
    price_launch_grow numeric(10,2),
    price_scale numeric(10,2),
    price_thrive_ent numeric(10,2),
    price_flat numeric(10,2),
    notes text
);
ALTER TABLE ONLY public.alacarte_pricing FORCE ROW LEVEL SECURITY;
--
-- Name: alert_rules; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.alert_rules (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid,
    name text NOT NULL,
    description text,
    rule_type text DEFAULT 'plain_english'::text,
    condition_text text,
    entity_type text,
    severity text DEFAULT 'medium'::text,
    channels jsonb DEFAULT '["in_app"]'::jsonb,
    is_active boolean DEFAULT true,
    is_global boolean DEFAULT false,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);
ALTER TABLE ONLY public.alert_rules FORCE ROW LEVEL SECURITY;
--
-- Name: alerts; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.alerts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    rule_id uuid,
    entity_type text,
    entity_id text,
    title text NOT NULL,
    message text,
    severity text DEFAULT 'medium'::text,
    status text DEFAULT 'open'::text,
    acknowledged_by uuid,
    acknowledged_at timestamp with time zone,
    resolved_at timestamp with time zone,
    is_internal boolean DEFAULT false,
    channels_sent jsonb DEFAULT '[]'::jsonb,
    metadata jsonb DEFAULT '{}'::jsonb,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    deleted_at timestamp with time zone
);
ALTER TABLE ONLY public.alerts FORCE ROW LEVEL SECURITY;
--
-- Name: assessment_findings; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.assessment_findings (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    assessment_id uuid NOT NULL,
    client_id uuid NOT NULL,
    finding_code text,
    finding_text text NOT NULL,
    severity text DEFAULT 'Minor'::text NOT NULL,
    status text DEFAULT 'Open'::text NOT NULL,
    due_date date,
    resolved_date date,
    corrective_action_id uuid,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.assessment_findings FORCE ROW LEVEL SECURITY;
--
-- Name: assessments; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.assessments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    assessment_type text NOT NULL,
    assessment_name text NOT NULL,
    status text DEFAULT 'Scheduled'::text NOT NULL,
    scheduled_date date,
    start_date date,
    completion_date date,
    next_due_date date,
    frequency text DEFAULT 'Annual'::text NOT NULL,
    assigned_analyst_id uuid,
    overall_result text,
    risk_rating text,
    finding_count integer DEFAULT 0 NOT NULL,
    open_findings integer DEFAULT 0 NOT NULL,
    obligation_id uuid,
    detail_table text,
    detail_id uuid,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone
);
ALTER TABLE ONLY public.assessments FORCE ROW LEVEL SECURITY;
--
-- Name: TABLE assessments; Type: COMMENT; Schema: public; Owner: -
--
COMMENT ON TABLE public.assessments IS 'Unified top-level view for all 8 assessment types. The Health Score and obligation engine query this table. detail_table/detail_id links to the granular legacy audit tables.';
--
-- Name: audit_actions_log; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.audit_actions_log (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    entity_id uuid,
    finding_id uuid,
    report_id uuid,
    run_id uuid,
    performed_by_user_id uuid NOT NULL,
    action_type character varying NOT NULL,
    metadata_json jsonb,
    metadata jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.audit_actions_log FORCE ROW LEVEL SECURITY;
--
-- Name: audit_compliance_score; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.audit_compliance_score (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    entity_id uuid NOT NULL,
    cycle_id uuid NOT NULL,
    score integer NOT NULL,
    trend_direction character varying,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.audit_compliance_score FORCE ROW LEVEL SECURITY;
--
-- Name: audit_cycles; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.audit_cycles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    cycle_period_start date NOT NULL,
    cycle_period_end date NOT NULL,
    cycle_type character varying NOT NULL,
    label character varying,
    status character varying DEFAULT 'planned'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.audit_cycles FORCE ROW LEVEL SECURITY;
--
-- Name: audit_entities; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.audit_entities (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    entity_type character varying NOT NULL,
    entity_reference_id uuid,
    name character varying NOT NULL,
    role_or_title character varying,
    urls jsonb DEFAULT '[]'::jsonb,
    primary_urls jsonb DEFAULT '[]'::jsonb,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.audit_entities FORCE ROW LEVEL SECURITY;
--
-- Name: audit_entity_attachments; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.audit_entity_attachments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    entity_id uuid NOT NULL,
    uploaded_by_id uuid NOT NULL,
    file_name character varying NOT NULL,
    file_url character varying NOT NULL,
    file_size integer,
    file_type character varying,
    description text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.audit_entity_attachments FORCE ROW LEVEL SECURITY;
--
-- Name: audit_entity_notes; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.audit_entity_notes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    entity_id uuid NOT NULL,
    author_id uuid NOT NULL,
    body text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.audit_entity_notes FORCE ROW LEVEL SECURITY;
--
-- Name: audit_entity_risk_score; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.audit_entity_risk_score (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    entity_id uuid NOT NULL,
    cycle_id uuid,
    score integer NOT NULL,
    trend character varying,
    calculated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.audit_entity_risk_score FORCE ROW LEVEL SECURITY;
--
-- Name: audit_findings; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.audit_findings (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    cycle_id uuid,
    entity_id uuid NOT NULL,
    run_id uuid,
    severity character varying NOT NULL,
    category character varying NOT NULL,
    finding_type character varying,
    type character varying,
    description text NOT NULL,
    platform character varying,
    content_url character varying,
    evidence_urls jsonb DEFAULT '[]'::jsonb,
    screenshot_urls jsonb DEFAULT '[]'::jsonb,
    status character varying DEFAULT 'open'::character varying NOT NULL,
    remediation_due_date date,
    remediation_completed_at timestamp with time zone,
    remediation_evidence_urls jsonb DEFAULT '[]'::jsonb,
    remediation_evidence jsonb,
    remediation_notes text,
    assigned_to_user_id uuid,
    validated_by_user_id uuid,
    validated_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.audit_findings FORCE ROW LEVEL SECURITY;
--
-- Name: audit_log_entries; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.audit_log_entries (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    action text NOT NULL,
    entity_type text NOT NULL,
    entity_id text,
    user_id text,
    user_name text,
    user_email text,
    organization_id text,
    client_id text,
    client_name text,
    ip_address text,
    user_agent text,
    details jsonb,
    created_at timestamp with time zone DEFAULT now()
);
--
-- Name: audit_reports; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.audit_reports (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    cycle_id uuid,
    entity_id uuid,
    run_id uuid,
    report_type character varying NOT NULL,
    title character varying NOT NULL,
    file_url character varying NOT NULL,
    notes text,
    uploaded_by_user_id uuid NOT NULL,
    uploaded_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.audit_reports FORCE ROW LEVEL SECURITY;
--
-- Name: audit_run_attachments; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.audit_run_attachments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    run_id uuid NOT NULL,
    uploaded_by_id uuid NOT NULL,
    file_name character varying NOT NULL,
    file_url character varying NOT NULL,
    file_size integer,
    file_type character varying,
    description text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.audit_run_attachments FORCE ROW LEVEL SECURITY;
--
-- Name: audit_run_notes; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.audit_run_notes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    run_id uuid NOT NULL,
    author_id uuid NOT NULL,
    body text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.audit_run_notes FORCE ROW LEVEL SECURITY;
--
-- Name: audit_runs; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.audit_runs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    entity_id uuid NOT NULL,
    cycle_id uuid,
    run_type character varying NOT NULL,
    status character varying DEFAULT 'not_started'::character varying NOT NULL,
    run_label character varying NOT NULL,
    run_date timestamp with time zone,
    total_items_reviewed integer,
    total_findings integer,
    overdue_finding_count integer,
    scope_summary text,
    platforms_covered jsonb,
    urls_reviewed jsonb,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.audit_runs FORCE ROW LEVEL SECURITY;
--
-- Name: automation_rules; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.automation_rules (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    description text,
    trigger_event text NOT NULL,
    trigger_conditions jsonb DEFAULT '{}'::jsonb,
    action_type text NOT NULL,
    action_params jsonb DEFAULT '{}'::jsonb,
    is_active boolean DEFAULT true,
    run_count integer DEFAULT 0,
    last_run_at timestamp with time zone,
    created_by_id text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);
--
-- Name: benefits_enrollments; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.benefits_enrollments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    employee_id uuid NOT NULL,
    benefit_type public.benefittype NOT NULL,
    plan_name character varying NOT NULL,
    coverage_level public.coveragelevel NOT NULL,
    enrollment_date date,
    effective_date date NOT NULL,
    termination_date date,
    employee_contribution numeric(10,2) NOT NULL,
    company_contribution numeric(10,2) NOT NULL,
    is_active boolean NOT NULL,
    enrollment_form_document_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.benefits_enrollments FORCE ROW LEVEL SECURITY;
--
-- Name: billing_cycles; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.billing_cycles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    agreement_id uuid NOT NULL,
    cycle_period text NOT NULL,
    period_start date NOT NULL,
    period_end date NOT NULL,
    base_fee numeric(10,2) DEFAULT 0 NOT NULL,
    lo_band_fee numeric(10,2) DEFAULT 0 NOT NULL,
    lo_count_start integer DEFAULT 0 NOT NULL,
    lo_count_end integer DEFAULT 0 NOT NULL,
    lo_count_peak integer DEFAULT 0 NOT NULL,
    hourly_hours_logged numeric(8,2) DEFAULT 0 NOT NULL,
    hourly_amount numeric(10,2) DEFAULT 0 NOT NULL,
    prepaid_amount numeric(10,2) DEFAULT 0 NOT NULL,
    subtotal numeric(10,2) DEFAULT 0 NOT NULL,
    adjustments numeric(10,2) DEFAULT 0 NOT NULL,
    total_due numeric(10,2) DEFAULT 0 NOT NULL,
    status text DEFAULT 'Open'::text NOT NULL,
    invoiced_at timestamp with time zone,
    due_date date,
    paid_at timestamp with time zone,
    payment_method text,
    invoice_doc_id uuid,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.billing_cycles FORCE ROW LEVEL SECURITY;
--
-- Name: TABLE billing_cycles; Type: COMMENT; Schema: public; Owner: -
--
COMMENT ON TABLE public.billing_cycles IS 'Monthly billing records. LO band is evaluated at peak count per cycle. 60 days unpaid = material breach per MSA — auto-flag in triage. Hourly work logged separately, billed monthly in arrears.';
--
-- Name: billing_items; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.billing_items (
    billing_item_id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    filing_request_id uuid,
    ra_service_id uuid,
    invoice_id uuid,
    description character varying NOT NULL,
    type public.billingitemtype NOT NULL,
    provider_cost numeric(10,2),
    state_fee numeric(10,2),
    elite_margin numeric(10,2) NOT NULL,
    total_amount numeric(10,2) NOT NULL,
    billing_status public.billingstatus DEFAULT 'READY_FOR_BILLING'::public.billingstatus,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    stripe_invoice_id text,
    stripe_invoice_url text,
    stripe_payment_status text DEFAULT 'unpaid'::text
);
ALTER TABLE ONLY public.billing_items FORCE ROW LEVEL SECURITY;
--
-- Name: bond_audit_records; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.bond_audit_records (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    audit_id uuid NOT NULL,
    license_type character varying NOT NULL,
    current_bond_amount numeric(15,2) NOT NULL,
    required_bond_amount numeric(15,2),
    difference numeric(15,2),
    status character varying,
    notes character varying,
    internal_notes character varying,
    loan_volume_prior_year numeric(15,2),
    loan_volume_prior_calendar_year numeric(15,2),
    loan_volume_prior_calendar_year_combination numeric(15,2),
    loan_volume_prior_calendar_year_banker numeric(15,2),
    loan_volume_prior_calendar_year_broker numeric(15,2),
    loan_volume_prior_calendar_year_corr_lender numeric(15,2),
    loan_volume_prior_calendar_year_lender numeric(15,2),
    loan_volume_prior_calendar_year_dual numeric(15,2),
    aggregate_loan_volume_prior_calendar_year numeric(15,2),
    sponsored_mlo_count_current_licensing_year integer,
    total_assets_plus_unpaid_loans_prior_fy numeric(15,2),
    loan_volume_brokered numeric(15,2),
    loan_volume_funded numeric(15,2),
    loan_volume_serviced numeric(15,2),
    loan_volume numeric(15,2),
    number_of_ny_applications integer,
    number_of_locations integer,
    metric1_value numeric(15,2),
    metric1_as_of_date date,
    additional_metrics jsonb,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);
ALTER TABLE ONLY public.bond_audit_records FORCE ROW LEVEL SECURITY;
--
-- Name: bond_audit_results; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.bond_audit_results (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    audit_id uuid NOT NULL,
    total_licenses integer DEFAULT 0,
    compliant_licenses integer DEFAULT 0,
    non_compliant_licenses integer DEFAULT 0,
    total_required_bond numeric(15,2) DEFAULT 0,
    total_current_bond numeric(15,2) DEFAULT 0,
    total_deficiency numeric(15,2) DEFAULT 0,
    recommendations jsonb,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);
ALTER TABLE ONLY public.bond_audit_results FORCE ROW LEVEL SECURITY;
--
-- Name: bond_audits; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.bond_audits (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    audit_id character varying NOT NULL,
    is_finalized boolean DEFAULT false,
    finalized_at timestamp with time zone,
    finalized_by uuid,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);
ALTER TABLE ONLY public.bond_audits FORCE ROW LEVEL SECURITY;
--
-- Name: bond_requirements_config; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.bond_requirements_config (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    state_name text NOT NULL,
    license_name text NOT NULL,
    applies_to text,
    requirement_type text,
    required_bond_amount numeric(14,2),
    tier_metric_name text,
    tier_metric_definition text,
    tier_metric_period text,
    tier_condition text,
    filing_method text,
    renewal_cycle text,
    statute_citation text,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    updated_by uuid
);
--
-- Name: bsa_audit_attachments; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.bsa_audit_attachments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    audit_id uuid NOT NULL,
    risk_factor_id character varying NOT NULL,
    file_name character varying NOT NULL,
    file_path character varying NOT NULL,
    file_size integer,
    file_type character varying,
    uploaded_by uuid,
    created_at timestamp with time zone DEFAULT now()
);
ALTER TABLE ONLY public.bsa_audit_attachments FORCE ROW LEVEL SECURITY;
--
-- Name: bsa_audit_comments; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.bsa_audit_comments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    audit_id uuid NOT NULL,
    risk_factor_id character varying NOT NULL,
    comment character varying NOT NULL,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);
ALTER TABLE ONLY public.bsa_audit_comments FORCE ROW LEVEL SECURITY;
--
-- Name: bsa_audit_history; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.bsa_audit_history (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    audit_id character varying NOT NULL,
    finalized_at timestamp with time zone NOT NULL,
    finalized_by uuid,
    audit_type character varying DEFAULT 'BSA Risk Assessment'::character varying NOT NULL,
    file_name character varying NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);
ALTER TABLE ONLY public.bsa_audit_history FORCE ROW LEVEL SECURITY;
--
-- Name: bsa_audit_inputs; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.bsa_audit_inputs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    audit_id uuid NOT NULL,
    risk_factor_id character varying NOT NULL,
    inherent_risk_definition character varying,
    control_strength character varying,
    likelihood_score integer,
    impact_score integer,
    residual_risk character varying,
    residual_score integer,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);
ALTER TABLE ONLY public.bsa_audit_inputs FORCE ROW LEVEL SECURITY;
--
-- Name: bsa_audits; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.bsa_audits (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    audit_id character varying NOT NULL,
    company_name character varying NOT NULL,
    nmls_id character varying,
    assessment_period_start date,
    assessment_period_end date,
    reviewer_name character varying,
    reviewer_role character varying,
    is_finalized boolean DEFAULT false,
    finalized_at timestamp with time zone,
    finalized_by uuid,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);
ALTER TABLE ONLY public.bsa_audits FORCE ROW LEVEL SECURITY;
--
-- Name: calendar_events; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.calendar_events (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    tenant_id uuid,
    client_id uuid,
    title text NOT NULL,
    description text,
    event_type text DEFAULT 'custom'::text NOT NULL,
    start_date date NOT NULL,
    end_date date,
    start_time time without time zone,
    end_time time without time zone,
    all_day boolean DEFAULT true NOT NULL,
    source text DEFAULT 'manual'::text NOT NULL,
    source_entity_type text,
    source_entity_id text,
    microsoft_event_id text,
    state text,
    color text,
    location text,
    attendees jsonb,
    online_meeting_url text,
    created_by text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone
);
--
-- Name: cascade_trigger_log; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.cascade_trigger_log (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    rule_id uuid NOT NULL,
    rule_name text NOT NULL,
    entity_type text NOT NULL,
    entity_id uuid NOT NULL,
    client_id uuid,
    triggered_by text DEFAULT 'system'::text NOT NULL,
    from_state text,
    to_state text,
    action_type text NOT NULL,
    outcome text DEFAULT 'success'::text NOT NULL,
    outcome_detail text,
    created_entity_ids uuid[] DEFAULT '{}'::uuid[] NOT NULL,
    fired_at timestamp with time zone DEFAULT now() NOT NULL,
    duration_ms integer
);
ALTER TABLE ONLY public.cascade_trigger_log FORCE ROW LEVEL SECURITY;
--
-- Name: TABLE cascade_trigger_log; Type: COMMENT; Schema: public; Owner: -
--
COMMENT ON TABLE public.cascade_trigger_log IS 'Immutable audit trail of every cascade trigger execution. Never delete rows. Used for debugging, SOC 2 audit trails, and detecting when run_once_per_entity rules have already fired.';
--
-- Name: cascade_trigger_rules; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.cascade_trigger_rules (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    entity_type text NOT NULL,
    trigger_on text NOT NULL,
    from_state text,
    to_state text,
    field_name text,
    threshold_days integer,
    threshold_direction text DEFAULT 'before'::text,
    action_type text NOT NULL,
    action_config jsonb DEFAULT '{}'::jsonb NOT NULL,
    rule_name text NOT NULL,
    description text,
    is_active boolean DEFAULT true NOT NULL,
    run_once_per_entity boolean DEFAULT false NOT NULL,
    priority integer DEFAULT 50 NOT NULL,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.cascade_trigger_rules FORCE ROW LEVEL SECURITY;
--
-- Name: TABLE cascade_trigger_rules; Type: COMMENT; Schema: public; Owner: -
--
COMMENT ON TABLE public.cascade_trigger_rules IS 'DB-driven trigger rule registry. No code deploy needed to add rules. Evaluated by cascade_engine.py on every entity state change. run_once_per_entity prevents duplicate onboarding steps / playbooks.';
--
-- Name: checklist_items; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.checklist_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    checklist_id uuid NOT NULL,
    item_text character varying NOT NULL,
    category public.checklistitemcategory NOT NULL,
    status public.checklistitemstatus NOT NULL,
    assigned_to_user_id uuid,
    completed_by_user_id uuid,
    completed_at timestamp with time zone,
    notes text,
    "order" integer NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.checklist_items FORCE ROW LEVEL SECURITY;
--
-- Name: client_ala_carte_services; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.client_ala_carte_services (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    service_key public.alacarteservicekey NOT NULL,
    category public.alacartecategory NOT NULL,
    notes character varying
);
ALTER TABLE ONLY public.client_ala_carte_services FORCE ROW LEVEL SECURITY;
--
-- Name: client_branches; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.client_branches (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    name character varying NOT NULL,
    nmls_branch_id character varying,
    address character varying,
    city character varying,
    state character varying,
    zip_code character varying,
    phone character varying,
    email character varying,
    website character varying,
    is_main_office boolean DEFAULT false NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    manager_id uuid,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.client_branches FORCE ROW LEVEL SECURITY;
--
-- Name: client_branding; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.client_branding (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    legal_name character varying,
    primary_dba character varying,
    primary_website character varying,
    primary_logo_url character varying,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.client_branding FORCE ROW LEVEL SECURITY;
--
-- Name: client_branding_assets; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.client_branding_assets (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    dba_id uuid NOT NULL,
    style_guide_url character varying,
    letterhead_url character varying,
    brand_folder_url character varying,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.client_branding_assets FORCE ROW LEVEL SECURITY;
--
-- Name: client_contacts; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.client_contacts (
    id character varying NOT NULL,
    client_id uuid NOT NULL,
    name character varying NOT NULL,
    title character varying,
    email character varying NOT NULL,
    phone character varying,
    roles character varying[],
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.client_contacts FORCE ROW LEVEL SECURITY;
--
-- Name: client_credentials; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.client_credentials (
    id character varying NOT NULL,
    client_id uuid NOT NULL,
    service character varying NOT NULL,
    platform character varying,
    username character varying,
    password_encrypted character varying NOT NULL,
    url character varying,
    notes text,
    talentlms_branch_id character varying,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.client_credentials FORCE ROW LEVEL SECURITY;
--
-- Name: client_dbas; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.client_dbas (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    branding_id uuid NOT NULL,
    client_id uuid NOT NULL,
    dba_name character varying NOT NULL,
    nmls_id character varying,
    logo_url character varying,
    state_jurisdictions character varying[] DEFAULT '{}'::text[],
    is_primary boolean DEFAULT false NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    notes text,
    deleted_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.client_dbas FORCE ROW LEVEL SECURITY;
--
-- Name: client_documents; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.client_documents (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    category public.clientdocumentcategory NOT NULL,
    file_name character varying NOT NULL,
    file_path character varying NOT NULL,
    file_size integer,
    file_type character varying,
    uploaded_by uuid,
    mcr_period_id uuid,
    mcr_year integer,
    mcr_quarter character varying,
    document_type character varying,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    deleted_at timestamp with time zone
);
ALTER TABLE ONLY public.client_documents FORCE ROW LEVEL SECURITY;
--
-- Name: client_invitations; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.client_invitations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    invited_by uuid,
    email text NOT NULL,
    role text DEFAULT 'client_viewer'::text NOT NULL,
    token text NOT NULL,
    status text DEFAULT 'pending'::text,
    expires_at timestamp with time zone DEFAULT (now() + '7 days'::interval) NOT NULL,
    accepted_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now()
);
ALTER TABLE ONLY public.client_invitations FORCE ROW LEVEL SECURITY;
--
-- Name: client_licensing_settings; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.client_licensing_settings (
    client_id uuid NOT NULL,
    is_ease_primary_ra boolean DEFAULT true NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
--
-- Name: client_lifecycle_events; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.client_lifecycle_events (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    event_type text NOT NULL,
    from_stage text,
    to_stage text,
    from_tier text,
    to_tier text,
    reason text,
    recorded_by uuid,
    event_date date DEFAULT CURRENT_DATE NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.client_lifecycle_events FORCE ROW LEVEL SECURITY;
--
-- Name: TABLE client_lifecycle_events; Type: COMMENT; Schema: public; Owner: -
--
COMMENT ON TABLE public.client_lifecycle_events IS 'Immutable CRM event log. Full audit trail of every stage and tier change. State machine: Prospect → Onboarding → Active → At Risk → Churned. Churned is terminal — use Reactivation event to restart.';
--
-- Name: client_notes; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.client_notes (
    id character varying NOT NULL,
    client_id uuid NOT NULL,
    content text NOT NULL,
    author_name character varying NOT NULL,
    created_by uuid,
    tags character varying[],
    associated_service character varying,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.client_notes FORCE ROW LEVEL SECURITY;
--
-- Name: client_onboarding_steps; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.client_onboarding_steps (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    step_name text NOT NULL,
    step_category text DEFAULT 'Setup'::text NOT NULL,
    description text,
    display_order integer DEFAULT 0 NOT NULL,
    status text DEFAULT 'Pending'::text NOT NULL,
    assigned_to uuid,
    due_date date,
    completed_date date,
    completed_by uuid,
    is_required boolean DEFAULT true NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.client_onboarding_steps FORCE ROW LEVEL SECURITY;
--
-- Name: TABLE client_onboarding_steps; Type: COMMENT; Schema: public; Owner: -
--
COMMENT ON TABLE public.client_onboarding_steps IS 'Structured onboarding checklist per client. Auto-seeded with standard steps when client is created. Drives the Onboarding Queue work items.';
--
-- Name: client_policy_answers; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.client_policy_answers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    question_code character varying(20) NOT NULL,
    answer jsonb NOT NULL,
    updated_at timestamp with time zone DEFAULT now(),
    updated_by uuid
);
--
-- Name: client_policy_documents; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.client_policy_documents (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    package_id uuid NOT NULL,
    client_id uuid NOT NULL,
    policy_code character varying(20) NOT NULL,
    policy_name character varying(255) NOT NULL,
    status character varying(50) DEFAULT 'draft'::character varying,
    s3_key character varying(500),
    version integer DEFAULT 1,
    approved_by uuid,
    approved_at timestamp with time zone,
    published_at timestamp with time zone,
    revoked_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now(),
    deleted_at timestamp with time zone
);
--
-- Name: client_policy_packages; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.client_policy_packages (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    pool character varying(50) NOT NULL,
    status character varying(50) DEFAULT 'pending'::character varying,
    policy_codes jsonb DEFAULT '[]'::jsonb,
    generated_at timestamp with time zone,
    generated_by uuid,
    s3_zip_key character varying(500),
    error_message text,
    created_at timestamp with time zone DEFAULT now(),
    deleted_at timestamp with time zone
);
--
-- Name: client_service_levels; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.client_service_levels (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    service_name character varying(100) NOT NULL,
    service_category character varying(50),
    is_contracted boolean DEFAULT false NOT NULL,
    is_performing boolean DEFAULT false NOT NULL,
    contracted_date date,
    billing_frequency character varying(20) DEFAULT 'monthly'::character varying,
    pricing_tier_group character varying(20),
    unit_price numeric(10,2) DEFAULT 0,
    quantity integer DEFAULT 1,
    line_total numeric(10,2) GENERATED ALWAYS AS ((unit_price * (quantity)::numeric)) STORED,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
--
-- Name: client_services; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.client_services (
    id character varying NOT NULL,
    client_id uuid NOT NULL,
    service_id character varying NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.client_services FORCE ROW LEVEL SECURITY;
--
-- Name: client_team_assignments; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.client_team_assignments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    user_id uuid NOT NULL,
    role character varying NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);
ALTER TABLE ONLY public.client_team_assignments FORCE ROW LEVEL SECURITY;
--
-- Name: client_teams; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.client_teams (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    name character varying NOT NULL,
    team_type character varying NOT NULL,
    branch_id uuid,
    dba_id uuid,
    manager_id uuid,
    description text,
    is_active boolean DEFAULT true NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.client_teams FORCE ROW LEVEL SECURITY;
--
-- Name: client_vendors; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.client_vendors (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    vendor_name text NOT NULL,
    vendor_type text DEFAULT 'Technology'::text NOT NULL,
    services_provided text,
    primary_contact jsonb,
    contract_start_date date,
    contract_end_date date,
    contract_value numeric(12,2),
    renewal_notice_days integer DEFAULT 30 NOT NULL,
    due_diligence_status text DEFAULT 'Pending'::text NOT NULL,
    last_review_date date,
    next_review_date date,
    risk_rating text DEFAULT 'Low'::text NOT NULL,
    is_critical_vendor boolean DEFAULT false NOT NULL,
    status text DEFAULT 'Active'::text NOT NULL,
    obligation_id uuid,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone
);
ALTER TABLE ONLY public.client_vendors FORCE ROW LEVEL SECURITY;
--
-- Name: TABLE client_vendors; Type: COMMENT; Schema: public; Owner: -
--
COMMENT ON TABLE public.client_vendors IS 'Vendor management with proper RLS. GLBA/FTC Safeguards requires vendor due diligence programs. Critical vendors get annual review obligations.';
--
-- Name: clients; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.clients (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying NOT NULL,
    nmls_id character varying,
    logo character varying,
    is_active boolean DEFAULT true,
    status public.clientstatus DEFAULT 'ACTIVE'::public.clientstatus,
    audit_status character varying DEFAULT 'Pending'::character varying NOT NULL,
    risk_score numeric(5,2) DEFAULT 0,
    onboarding_completion_percent integer DEFAULT 0,
    handles_company_license_renewals boolean DEFAULT false,
    handles_registered_agent boolean DEFAULT false,
    company_type character varying,
    entity_type character varying,
    state_of_formation character varying,
    address character varying,
    city character varying,
    state character varying,
    zip_code character varying,
    phone character varying,
    email character varying,
    website character varying,
    los character varying,
    access_provided_to_los character varying,
    nmls_access_provided character varying,
    established_date date,
    engagement_start date,
    tier public.clienttier,
    workload public.workloadlevel,
    primary_ease_owner_id uuid,
    fee_structure_type public.feestructuretype,
    fee_structure_notes character varying,
    number_of_employees character varying,
    primary_contact character varying,
    primary_contact_email character varying,
    primary_contact_phone character varying,
    license_numbers character varying,
    states_licensed character varying,
    services character varying,
    notes character varying,
    stripe_customer_id character varying,
    stripe_subscription_id character varying,
    subscription_status character varying,
    subscription_current_period_end timestamp with time zone,
    billing_email character varying,
    clerk_org_id character varying,
    talentlms_branch_id character varying,
    loan_audit_selection_method character varying,
    loan_audit_fixed_count integer,
    loan_audit_percentage numeric(5,2),
    loan_audit_auto_create_cycles boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    company_name character varying,
    nmls_number character varying,
    ein character varying,
    primary_email character varying,
    primary_phone character varying,
    address_line1 character varying,
    address_line2 character varying,
    deleted_at timestamp with time zone,
    organization_id uuid,
    version integer DEFAULT 0 NOT NULL,
    talentlms_branch_name character varying(255),
    talentlms_synced_at timestamp with time zone,
    relationship_owner character varying(100),
    client_type character varying(50) DEFAULT 'broker_shop'::character varying,
    service_tier character varying(50),
    tier_status character varying(50),
    contract_start_date date,
    contract_end_date character varying(50) DEFAULT 'Auto Renew'::character varying,
    monthly_subscription numeric(12,2) DEFAULT 0,
    monthly_alacarte numeric(12,2) DEFAULT 0,
    one_time_fees numeric(12,2) DEFAULT 0,
    hourly_rate numeric(8,2) DEFAULT 0,
    total_monthly_revenue numeric(12,2) DEFAULT 0,
    annual_value numeric(12,2) DEFAULT 0,
    num_los integer DEFAULT 0,
    num_states_licensed integer DEFAULT 0,
    billing_type character varying(50),
    pricing_model character varying(50),
    is_aged_client boolean DEFAULT false,
    discount_pct numeric(5,2) DEFAULT 0,
    discount_months integer DEFAULT 0,
    discount_expiry date,
    discount_status character varying(50),
    num_svc_contracted integer DEFAULT 0,
    num_svc_performing integer DEFAULT 0,
    services_contracted jsonb DEFAULT '{}'::jsonb,
    services_performing jsonb DEFAULT '{}'::jsonb,
    internal_notes text,
    contact_name character varying(255),
    contact_finalized boolean DEFAULT false,
    contract_in_airtable boolean DEFAULT false,
    auto_renew boolean DEFAULT true,
    discount_expires date,
    billing_status character varying(50) DEFAULT 'active'::character varying,
    lo_band integer,
    lo_band_fee numeric(8,2) DEFAULT 0,
    preferred_partner_credit numeric(8,2) DEFAULT 0,
    is_legacy_contract boolean DEFAULT false,
    dba_name character varying(255),
    watchlist boolean DEFAULT false NOT NULL,
    last_nmls_check timestamp with time zone,
    health_score integer DEFAULT 0,
    slug text,
    fiscal_year_end_month integer,
    elite_ra_stripe_customer_id text,
    relationship_owner_id uuid,
    CONSTRAINT clients_fiscal_year_end_month_check CHECK (((fiscal_year_end_month >= 1) AND (fiscal_year_end_month <= 12)))
);
ALTER TABLE ONLY public.clients FORCE ROW LEVEL SECURITY;
--
-- Name: COLUMN clients.fiscal_year_end_month; Type: COMMENT; Schema: public; Owner: -
--
COMMENT ON COLUMN public.clients.fiscal_year_end_month IS 'Month number (1-12) of fiscal year end. Used for deadline calculation in NC, SC, TN, VT, NM and similar states.';
--
-- Name: closed_loans; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.closed_loans (
    id character varying NOT NULL,
    client_id uuid NOT NULL,
    loan_number character varying NOT NULL,
    closing_date date NOT NULL,
    application_date date,
    borrower_names character varying,
    property_address character varying,
    occupancy character varying,
    broker_name character varying,
    broker_nmls_id character varying,
    lender character varying,
    loan_amount numeric(15,2),
    audited boolean DEFAULT false NOT NULL,
    audit_cycle_id character varying,
    audit_id character varying,
    imported_at timestamp with time zone DEFAULT now() NOT NULL,
    imported_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.closed_loans FORCE ROW LEVEL SECURITY;
--
-- Name: cms_index; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.cms_index (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    policy_name text NOT NULL,
    template_code text,
    category text DEFAULT 'General'::text NOT NULL,
    status text DEFAULT 'Current'::text NOT NULL,
    current_version integer DEFAULT 1 NOT NULL,
    effective_date date,
    next_review_date date,
    review_frequency text DEFAULT 'Annual'::text NOT NULL,
    policy_owner text,
    company_policy_id uuid,
    s3_path text,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone
);
ALTER TABLE ONLY public.cms_index FORCE ROW LEVEL SECURITY;
--
-- Name: TABLE cms_index; Type: COMMENT; Schema: public; Owner: -
--
COMMENT ON TABLE public.cms_index IS 'Per-client policy library — the CMS module backbone. One row per active policy. Drives review cycle obligations and the compliance health score policy component.';
--
-- Name: cogs_rules; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.cogs_rules (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    state_code character varying(2) NOT NULL,
    document_name character varying(100) NOT NULL,
    standard_fee numeric(10,2),
    expedited_fee numeric(10,2),
    online_available boolean DEFAULT false,
    portal_url text,
    standard_processing character varying(50),
    expedited_processing character varying(50),
    created_at timestamp with time zone DEFAULT now()
);
--
-- Name: company_license_events; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.company_license_events (
    id character varying NOT NULL,
    client_id uuid NOT NULL,
    license_id character varying,
    entity_name character varying NOT NULL,
    jurisdiction character varying NOT NULL,
    registration_number character varying,
    event_name character varying NOT NULL,
    event_type character varying NOT NULL,
    event_due_date date NOT NULL,
    assigned_to_id uuid,
    filing_fee numeric(10,2),
    status character varying DEFAULT 'Incomplete'::character varying NOT NULL,
    notes character varying,
    completed_date timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    filing_category character varying(50),
    cascade_source text
);
ALTER TABLE ONLY public.company_license_events FORCE ROW LEVEL SECURITY;
--
-- Name: company_license_order_activities; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.company_license_order_activities (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    order_id uuid NOT NULL,
    "timestamp" timestamp with time zone DEFAULT now(),
    user_id uuid,
    event_type character varying NOT NULL,
    message character varying NOT NULL
);
ALTER TABLE ONLY public.company_license_order_activities FORCE ROW LEVEL SECURITY;
--
-- Name: company_license_order_checklist_items; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.company_license_order_checklist_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    order_id uuid NOT NULL,
    title character varying NOT NULL,
    description character varying,
    completed boolean DEFAULT false NOT NULL,
    completed_at timestamp with time zone,
    completed_by uuid,
    item_order integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.company_license_order_checklist_items FORCE ROW LEVEL SECURITY;
--
-- Name: company_license_order_documents; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.company_license_order_documents (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    order_id uuid NOT NULL,
    file_name character varying NOT NULL,
    file_type character varying,
    url character varying NOT NULL,
    uploaded_at timestamp with time zone DEFAULT now(),
    uploaded_by uuid
);
ALTER TABLE ONLY public.company_license_order_documents FORCE ROW LEVEL SECURITY;
--
-- Name: company_license_orders; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.company_license_orders (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    state character varying NOT NULL,
    license_name character varying NOT NULL,
    license_type character varying,
    overall_status public.licenseorderoverallstatus DEFAULT 'NOT_STARTED'::public.licenseorderoverallstatus NOT NULL,
    due_date date,
    ease_owner_id uuid,
    updated_at timestamp with time zone DEFAULT now(),
    created_at timestamp with time zone DEFAULT now(),
    deleted_at timestamp with time zone,
    completion_pct integer DEFAULT 0 NOT NULL,
    mortgage_license public.componentstatus,
    nmls_acn public.componentstatus,
    sos_name_change public.componentstatus,
    non_del_activity public.componentstatus,
    qualified_individual public.componentstatus,
    foreign_entity public.componentstatus,
    surety_bond public.componentstatus,
    internal_notes character varying,
    client_notes character varying,
    raw_data jsonb,
    program_id uuid,
    playbook_id uuid,
    entity_level text DEFAULT 'Company'::text NOT NULL,
    scope_description text,
    estimated_cost numeric(10,2),
    actual_cost numeric(10,2),
    estimated_timeline_days integer,
    submitted_date date,
    approved_date date
);
ALTER TABLE ONLY public.company_license_orders FORCE ROW LEVEL SECURITY;
--
-- Name: company_licenses; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.company_licenses (
    id character varying NOT NULL,
    client_id uuid NOT NULL,
    state character varying NOT NULL,
    license_name_type character varying NOT NULL,
    license_number character varying NOT NULL,
    status character varying NOT NULL,
    effective_date character varying,
    expires_date character varying,
    ease_ra boolean DEFAULT false NOT NULL,
    renewal_status character varying,
    ra_owner character varying,
    ra_status character varying,
    ra_due character varying,
    dbas integer,
    next_state_due character varying,
    risk character varying,
    raw_data json,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    license_type character varying,
    issue_date date,
    expiration_date date,
    notes character varying,
    nmls_license_id text,
    entity_type text DEFAULT 'Company'::text NOT NULL,
    entity_id uuid,
    original_issue_date date,
    surety_bond_amount numeric(12,2),
    net_worth_req numeric(12,2),
    last_checked timestamp with time zone,
    version integer DEFAULT 0 NOT NULL,
    registered_agent_name character varying(200),
    registered_agent_state character varying(2),
    surety_bond_expiry date,
    surety_bond_company character varying(200),
    assigned_to uuid,
    renewal_fee numeric(10,2),
    application_date date,
    approved_date date,
    nmls_company_id character varying(20),
    branch_id_nmls character varying(20),
    contact_person_name text,
    contact_email text,
    contact_phone text,
    fiscal_year_end character varying(5),
    last_import_log_id uuid,
    last_import_date timestamp with time zone,
    company_name character varying(255),
    street character varying(255),
    city character varying(100),
    address_state character varying(10),
    country character varying(10) DEFAULT 'USA'::character varying,
    postal_code character varying(20),
    company_contact_name character varying(255),
    company_contact_phone character varying(50),
    company_contact_email character varying(255),
    complaint_contact_name character varying(255),
    complaint_contact_phone character varying(50),
    complaint_contact_email character varying(255),
    industry_type character varying(255),
    license_status_date date,
    original_license_date date,
    renewed_through_year integer,
    report_as_of_date date,
    report_generated_at timestamp with time zone,
    import_log_id uuid,
    last_import_at timestamp with time zone,
    first_seen_in_report_at timestamp with time zone,
    last_seen_in_report_at timestamp with time zone,
    active_in_last_report boolean DEFAULT false,
    last_import_id uuid
);
ALTER TABLE ONLY public.company_licenses FORCE ROW LEVEL SECURITY;
--
-- Name: company_policies; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.company_policies (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    revision_number integer NOT NULL,
    profile_snapshot jsonb DEFAULT '{}'::jsonb NOT NULL,
    questionnaire_snapshot jsonb DEFAULT '{}'::jsonb NOT NULL,
    warning_rules_snapshot jsonb DEFAULT '[]'::jsonb NOT NULL,
    template_versions_used jsonb DEFAULT '[]'::jsonb NOT NULL,
    file_manifest jsonb DEFAULT '[]'::jsonb NOT NULL,
    warnings_raised jsonb DEFAULT '[]'::jsonb NOT NULL,
    clause_decisions_snapshot jsonb DEFAULT '[]'::jsonb NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    triggered_by uuid,
    approved_by uuid,
    approved_at timestamp with time zone,
    next_review_date date,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.company_policies FORCE ROW LEVEL SECURITY;
--
-- Name: TABLE company_policies; Type: COMMENT; Schema: public; Owner: -
--
COMMENT ON TABLE public.company_policies IS 'Immutable policy generation records. Each row = one generation run. file_manifest has S3 paths to generated .docx files. warnings_raised is the Claude evaluation result snapshot.';
--
-- Name: compensation_history; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.compensation_history (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    employee_id uuid NOT NULL,
    pay_type public.paytype NOT NULL,
    pay_rate numeric(10,2) NOT NULL,
    pay_frequency public.payfrequency NOT NULL,
    effective_date date NOT NULL,
    end_date date,
    notes text,
    changed_by_user_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.compensation_history FORCE ROW LEVEL SECURITY;
--
-- Name: complaint_audit_documents; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.complaint_audit_documents (
    id character varying NOT NULL,
    audit_id character varying NOT NULL,
    type public.complaintdocumenttype NOT NULL,
    label character varying NOT NULL,
    url character varying NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);
ALTER TABLE ONLY public.complaint_audit_documents FORCE ROW LEVEL SECURITY;
--
-- Name: complaint_audit_findings; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.complaint_audit_findings (
    id character varying NOT NULL,
    audit_id character varying NOT NULL,
    category public.complaintfindingcategory NOT NULL,
    severity public.complaintfindingseverity NOT NULL,
    title character varying NOT NULL,
    description text NOT NULL,
    reg_citation character varying,
    policy_ref character varying,
    control_impact text,
    recommendation text NOT NULL,
    management_response text,
    complaint_audit_item_id character varying,
    resolved boolean DEFAULT false NOT NULL,
    resolved_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);
ALTER TABLE ONLY public.complaint_audit_findings FORCE ROW LEVEL SECURITY;
--
-- Name: complaint_audit_governance; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.complaint_audit_governance (
    id character varying NOT NULL,
    audit_id character varying NOT NULL,
    has_complaint_policy boolean DEFAULT false NOT NULL,
    complaint_policy_adequate boolean,
    complaint_policy_comments text,
    has_documented_procedures boolean DEFAULT false NOT NULL,
    procedures_adequate boolean,
    procedures_comments text,
    has_centralized_log boolean DEFAULT false NOT NULL,
    log_completeness_adequate boolean,
    log_comments text,
    has_multiple_intake_channels boolean DEFAULT false NOT NULL,
    intake_channels_comments text,
    has_defined_response_timelines boolean DEFAULT false NOT NULL,
    response_timeline_comments text,
    has_escalation_process boolean DEFAULT false NOT NULL,
    escalation_comments text,
    mgmt_reporting_in_place boolean DEFAULT false NOT NULL,
    board_reporting_in_place boolean DEFAULT false NOT NULL,
    reporting_comments text,
    trend_analysis_performed boolean DEFAULT false NOT NULL,
    trend_analysis_comments text,
    remediation_process_documented boolean DEFAULT false NOT NULL,
    remediation_comments text,
    program_reviewed_annually boolean DEFAULT false NOT NULL,
    last_review_date date,
    governance_overall_comments text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);
ALTER TABLE ONLY public.complaint_audit_governance FORCE ROW LEVEL SECURITY;
--
-- Name: complaint_audit_items; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.complaint_audit_items (
    id character varying NOT NULL,
    audit_id character varying NOT NULL,
    complaint_log_id character varying,
    complaint_id character varying,
    received_date date,
    source public.complaintsource NOT NULL,
    channel public.complaintchannel,
    consumer_name character varying,
    loan_id character varying,
    loan_number character varying,
    state character varying,
    product_type character varying,
    issue_category public.complaintissuecategory NOT NULL,
    issue_subcategory character varying,
    complaint_summary text NOT NULL,
    investigation_summary text,
    root_cause_category public.complaintrootcause,
    root_cause_notes text,
    resolution_summary text,
    resolution_date date,
    time_to_resolve_days double precision,
    within_policy_timeline boolean,
    status public.complaintstatus DEFAULT 'OPEN'::public.complaintstatus NOT NULL,
    escalation_level public.complaintescalationlevel DEFAULT 'NONE'::public.complaintescalationlevel NOT NULL,
    severity public.complaintseverity DEFAULT 'LOW'::public.complaintseverity NOT NULL,
    udaap_flag boolean,
    fair_lending_flag boolean,
    documentation_complete boolean DEFAULT false NOT NULL,
    vendor_involved boolean,
    vendor_name character varying,
    lo_id uuid,
    lo_name character varying,
    branch_name character varying,
    notes text,
    "createdAt" timestamp with time zone DEFAULT now(),
    "updatedAt" timestamp with time zone DEFAULT now()
);
ALTER TABLE ONLY public.complaint_audit_items FORCE ROW LEVEL SECURITY;
--
-- Name: complaint_audits; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.complaint_audits (
    id character varying NOT NULL,
    client_id uuid NOT NULL,
    name character varying NOT NULL,
    period_start date,
    period_end date,
    period_label character varying,
    scope_summary text,
    objective text,
    status public.complaintauditstatus DEFAULT 'DRAFT'::public.complaintauditstatus NOT NULL,
    risk_rating character varying,
    risk_score integer,
    total_complaints integer,
    high_risk_complaint_count integer,
    repeat_actor_complaint_count integer,
    avg_time_to_resolve_days double precision,
    percent_within_policy_timeline double precision,
    udaap_flag_count integer,
    fair_lending_flag_count integer,
    trend_summary text,
    hotspot_summary text,
    metrics_notes text,
    lead_auditor_id uuid,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    finalized_at timestamp with time zone,
    summary_conclusion text,
    key_recommendations text,
    internal_notes text,
    client_summary_notes text
);
ALTER TABLE ONLY public.complaint_audits FORCE ROW LEVEL SECURITY;
--
-- Name: compliance_alert_recipients; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.compliance_alert_recipients (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    alert_id uuid,
    client_id uuid,
    email_address text,
    client_name text,
    primary_contact_name text,
    delivery_status character varying(20) DEFAULT 'pending'::character varying,
    mailgun_message_id text,
    delivered_at timestamp with time zone,
    opened_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now(),
    CONSTRAINT compliance_alert_recipients_delivery_status_check CHECK (((delivery_status)::text = ANY ((ARRAY['pending'::character varying, 'delivered'::character varying, 'opened'::character varying, 'clicked'::character varying, 'bounced'::character varying, 'failed'::character varying])::text[])))
);
ALTER TABLE ONLY public.compliance_alert_recipients FORCE ROW LEVEL SECURITY;
--
-- Name: compliance_alert_templates; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.compliance_alert_templates (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    alert_type character varying(30),
    subject text,
    body text,
    usage_count integer DEFAULT 0,
    last_used_at timestamp with time zone,
    deleted_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);
ALTER TABLE ONLY public.compliance_alert_templates FORCE ROW LEVEL SECURITY;
--
-- Name: compliance_alerts; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.compliance_alerts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    alert_type character varying(30) NOT NULL,
    subject text NOT NULL,
    body text NOT NULL,
    from_address character varying(255) DEFAULT 'compliance@easeca.com'::character varying,
    states_filter jsonb DEFAULT '[]'::jsonb,
    license_type_filter text,
    audience_summary text,
    recipient_count integer DEFAULT 0,
    status character varying(20) DEFAULT 'draft'::character varying,
    send_timing character varying(10) DEFAULT 'now'::character varying,
    scheduled_at timestamp with time zone,
    sent_at timestamp with time zone,
    cc_internal jsonb DEFAULT '[]'::jsonb,
    compliance_confirmed boolean DEFAULT false,
    created_by uuid,
    open_count integer DEFAULT 0,
    delivered_count integer DEFAULT 0,
    failed_count integer DEFAULT 0,
    mailgun_message_id text,
    deleted_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT compliance_alerts_alert_type_check CHECK (((alert_type)::text = ANY ((ARRAY['state_based'::character varying, 'license_type_based'::character varying, 'general'::character varying])::text[]))),
    CONSTRAINT compliance_alerts_status_check CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'scheduled'::character varying, 'sending'::character varying, 'sent'::character varying, 'failed'::character varying, 'cancelled'::character varying])::text[])))
);
ALTER TABLE ONLY public.compliance_alerts FORCE ROW LEVEL SECURITY;
--
-- Name: compliance_feed_items; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.compliance_feed_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    source_id uuid NOT NULL,
    title character varying NOT NULL,
    link character varying NOT NULL,
    summary character varying,
    posted_date timestamp with time zone,
    state_code character varying,
    regulator character varying,
    item_type character varying NOT NULL,
    tags character varying[] DEFAULT '{}'::text[],
    status character varying DEFAULT 'new'::character varying NOT NULL,
    reviewed_by uuid,
    reviewed_at timestamp with time zone,
    content_hash character varying NOT NULL,
    raw_data json DEFAULT '{}'::json,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.compliance_feed_items FORCE ROW LEVEL SECURITY;
--
-- Name: compliance_feed_sources; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.compliance_feed_sources (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying NOT NULL,
    url character varying NOT NULL,
    source_type character varying NOT NULL,
    regulator character varying,
    state_code character varying,
    apify_actor_id character varying,
    selector_config json DEFAULT '{}'::json,
    scraping_method character varying DEFAULT 'rss'::character varying NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    last_scraped_at timestamp with time zone,
    last_success_at timestamp with time zone,
    last_error character varying,
    error_count integer DEFAULT 0 NOT NULL,
    success_rate numeric(5,2),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.compliance_feed_sources FORCE ROW LEVEL SECURITY;
--
-- Name: compliance_huddle_action_items; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.compliance_huddle_action_items (
    id character varying NOT NULL,
    meeting_id character varying NOT NULL,
    description character varying NOT NULL,
    owner character varying NOT NULL,
    due_date timestamp with time zone,
    completed boolean DEFAULT false NOT NULL,
    completed_date timestamp with time zone
);
ALTER TABLE ONLY public.compliance_huddle_action_items FORCE ROW LEVEL SECURITY;
--
-- Name: compliance_huddle_agenda_topics; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.compliance_huddle_agenda_topics (
    id character varying NOT NULL,
    meeting_id character varying NOT NULL,
    topic character varying NOT NULL,
    "order" integer DEFAULT 0 NOT NULL
);
ALTER TABLE ONLY public.compliance_huddle_agenda_topics FORCE ROW LEVEL SECURITY;
--
-- Name: compliance_huddle_attachments; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.compliance_huddle_attachments (
    id character varying NOT NULL,
    meeting_id character varying NOT NULL,
    file_name character varying NOT NULL,
    file_url character varying NOT NULL,
    uploaded_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.compliance_huddle_attachments FORCE ROW LEVEL SECURITY;
--
-- Name: compliance_huddle_linked_items; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.compliance_huddle_linked_items (
    id character varying NOT NULL,
    meeting_id character varying NOT NULL,
    type character varying NOT NULL,
    item_id character varying NOT NULL,
    item_name character varying NOT NULL,
    item_description text
);
ALTER TABLE ONLY public.compliance_huddle_linked_items FORCE ROW LEVEL SECURITY;
--
-- Name: compliance_huddle_meetings; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.compliance_huddle_meetings (
    id character varying NOT NULL,
    client_id uuid NOT NULL,
    meeting_date timestamp with time zone NOT NULL,
    category character varying DEFAULT 'ad_hoc'::character varying NOT NULL,
    notes text,
    fireflies_meeting_id character varying,
    fireflies_meeting_url character varying,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    obligation_id uuid,
    meeting_type text DEFAULT 'Huddle'::text NOT NULL,
    title character varying,
    duration_minutes integer,
    attendees jsonb DEFAULT '[]'::jsonb,
    summary_overview text,
    summary_action_items jsonb DEFAULT '[]'::jsonb,
    summary_bullets text,
    participants_matched jsonb DEFAULT '[]'::jsonb,
    source character varying DEFAULT 'manual'::character varying,
    deleted_at timestamp with time zone
);
ALTER TABLE ONLY public.compliance_huddle_meetings FORCE ROW LEVEL SECURITY;
--
-- Name: consumer_complaint_documents; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.consumer_complaint_documents (
    id character varying NOT NULL,
    complaint_id character varying NOT NULL,
    file_name character varying NOT NULL,
    file_url character varying NOT NULL,
    document_type character varying,
    uploaded_by_id uuid NOT NULL,
    uploaded_at timestamp with time zone DEFAULT now()
);
ALTER TABLE ONLY public.consumer_complaint_documents FORCE ROW LEVEL SECURITY;
--
-- Name: consumer_complaint_logs; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.consumer_complaint_logs (
    id character varying NOT NULL,
    complaint_id character varying NOT NULL,
    "timestamp" timestamp with time zone DEFAULT now(),
    user_id uuid NOT NULL,
    action_type character varying NOT NULL,
    details text
);
ALTER TABLE ONLY public.consumer_complaint_logs FORCE ROW LEVEL SECURITY;
--
-- Name: consumer_complaints; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.consumer_complaints (
    id character varying NOT NULL,
    client_id uuid NOT NULL,
    borrower_name character varying NOT NULL,
    relationship_to_company character varying,
    loan_number character varying,
    channel_received character varying,
    source_type character varying,
    date_received timestamp with time zone NOT NULL,
    date_acknowledged timestamp with time zone,
    date_resolved timestamp with time zone,
    ack_deadline timestamp with time zone,
    resolution_deadline timestamp with time zone,
    product_type character varying,
    channel_type character varying,
    property_state character varying,
    issue_category character varying,
    issue_subcategory character varying,
    regulator character varying,
    cfpb_case_id character varying,
    assigned_to_id uuid,
    priority character varying,
    status character varying DEFAULT 'Open'::character varying NOT NULL,
    monetary_relief_amount numeric(18,2),
    non_monetary_relief_description text,
    complaint_description text,
    root_cause text,
    corrective_action text,
    resolution_summary text,
    reported_to_management boolean DEFAULT false NOT NULL,
    reported_to_board boolean DEFAULT false NOT NULL,
    created_by_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    borrower_address text,
    response_sent_date timestamp with time zone,
    timeliness_met boolean DEFAULT false,
    timeliness_ack_met boolean DEFAULT false,
    consumer_harm_indicator boolean DEFAULT false,
    udaap_risk_flag boolean DEFAULT false,
    fair_lending_flag boolean DEFAULT false,
    escalated_to_regulator boolean DEFAULT false,
    escalation_date timestamp with time zone,
    repeat_issue_flag boolean DEFAULT false,
    related_prior_complaint_id text,
    inherent_risk text,
    impact_type text,
    department text,
    resolution_category text,
    corrective_action_type text,
    preventive_action_summary text,
    evidence_location text,
    validation_required boolean DEFAULT false,
    validation_owner text,
    validation_date timestamp with time zone,
    board_reporting_period text,
    board_visibility boolean DEFAULT false,
    regulation_citation text,
    master_tracker_item_id text,
    deadline_type text DEFAULT 'Direct'::text,
    deleted_at timestamp with time zone
);
ALTER TABLE ONLY public.consumer_complaints FORCE ROW LEVEL SECURITY;
--
-- Name: contracts; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.contracts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    client_type character varying(50) DEFAULT 'broker_shop'::character varying,
    monthly_subscription numeric(12,2) DEFAULT 0,
    a_la_carte_monthly numeric(12,2) DEFAULT 0,
    one_time_fees numeric(12,2) DEFAULT 0,
    hourly_rate numeric(10,2) DEFAULT 0,
    total_monthly_revenue numeric(12,2) GENERATED ALWAYS AS ((monthly_subscription + a_la_carte_monthly)) STORED,
    annual_value numeric(14,2) DEFAULT 0,
    contract_start date,
    contract_end character varying(50),
    service_tier character varying(100) DEFAULT 'Legacy'::character varying,
    recommended_tier character varying(100),
    tier_status character varying(50),
    tier_mismatch boolean DEFAULT false,
    billing_type character varying(50),
    pricing_model character varying(50),
    relationship_owner character varying(100),
    client_status character varying(50) DEFAULT 'Active'::character varying,
    num_states integer DEFAULT 0,
    num_los integer DEFAULT 0,
    services_contracted integer DEFAULT 0,
    services_performing integer DEFAULT 0,
    discount_percent numeric(5,2) DEFAULT 0,
    notes text,
    services jsonb DEFAULT '{}'::jsonb,
    arr_goal numeric(14,2) DEFAULT 1750000,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    deleted_at timestamp with time zone
);
ALTER TABLE ONLY public.contracts FORCE ROW LEVEL SECURITY;
--
-- Name: control_persons; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.control_persons (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    person_name text NOT NULL,
    nmls_id text,
    title text,
    ownership_pct numeric(5,2),
    role_type text DEFAULT 'Officer'::text NOT NULL,
    background_check_status text DEFAULT 'Pending'::text NOT NULL,
    credit_report_date date,
    status text DEFAULT 'Active'::text NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    mu2_filing_status text DEFAULT 'not_filed'::text,
    mu2_last_filed date,
    mu2_next_due date,
    background_check_date date
);
ALTER TABLE ONLY public.control_persons FORCE ROW LEVEL SECURITY;
--
-- Name: corrective_actions; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.corrective_actions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    source_type text NOT NULL,
    source_entity_id uuid,
    title text NOT NULL,
    description text,
    priority text DEFAULT 'Medium'::text NOT NULL,
    status text DEFAULT 'Open'::text NOT NULL,
    assigned_to uuid,
    due_date date,
    completed_date date,
    evidence_required boolean DEFAULT true NOT NULL,
    evidence_doc_id uuid,
    verified_by uuid,
    verified_at timestamp with time zone,
    obligation_id uuid,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone
);
ALTER TABLE ONLY public.corrective_actions FORCE ROW LEVEL SECURITY;
--
-- Name: TABLE corrective_actions; Type: COMMENT; Schema: public; Owner: -
--
COMMENT ON TABLE public.corrective_actions IS 'Cross-cutting remediation items. Sources: QC findings (Major), exam findings, regulatory actions, manual. Open CAs impact the Health Score exam_readiness component (5pct weight).';
--
-- Name: dba_registration_records; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.dba_registration_records (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    dba_team_id uuid NOT NULL,
    client_id uuid NOT NULL,
    state character(2) NOT NULL,
    dba_name_as_registered text,
    registration_status text DEFAULT 'Not Registered'::text NOT NULL,
    registration_date date,
    expiration_date date,
    registration_number text,
    registered_agent_required boolean DEFAULT false NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone
);
ALTER TABLE ONLY public.dba_registration_records FORCE ROW LEVEL SECURITY;
--
-- Name: dba_registrations; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.dba_registrations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    dba_name character varying(255) NOT NULL,
    state character(2) NOT NULL,
    county character varying(100),
    entity_type character varying(50),
    domestic_or_foreign character varying(20),
    filing_date date,
    expiration_date date,
    renewal_date date,
    state_fee numeric(10,2),
    service_fee numeric(10,2) DEFAULT 100.00,
    total_cost numeric(10,2),
    status character varying(30) DEFAULT 'ACTIVE'::character varying,
    publication_required boolean DEFAULT false,
    publication_completed boolean DEFAULT false,
    filing_request_id uuid,
    notes text,
    deleted_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    entity_name text,
    registration_name text,
    assigned_to_id uuid,
    filing_office_name text,
    filing_office_url text,
    nmls_mu1_reference text,
    renewal_requirements text,
    effective_date date
);
--
-- Name: dba_teams; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.dba_teams (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    team_name text NOT NULL,
    dba_name text NOT NULL,
    address jsonb,
    is_physical_location boolean DEFAULT false NOT NULL,
    mlo_count integer DEFAULT 0 NOT NULL,
    states_required text[] DEFAULT '{}'::text[] NOT NULL,
    states_registered text[] DEFAULT '{}'::text[] NOT NULL,
    states_gap text[] DEFAULT '{}'::text[] NOT NULL,
    registration_health text DEFAULT 'Unknown'::text NOT NULL,
    status text DEFAULT 'Active'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone
);
ALTER TABLE ONLY public.dba_teams FORCE ROW LEVEL SECURITY;
--
-- Name: elite_pricing; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.elite_pricing (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    tenant_id uuid NOT NULL,
    service_type character varying(50) NOT NULL,
    service_label character varying(100),
    fee_amount numeric(10,2) NOT NULL,
    fee_frequency character varying(20),
    is_active boolean DEFAULT true,
    notes text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    deleted_at timestamp with time zone
);
--
-- Name: email_messages; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.email_messages (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    thread_id uuid NOT NULL,
    client_id uuid NOT NULL,
    sender_id uuid,
    sender_type text DEFAULT 'ease_team'::text,
    body text NOT NULL,
    attachments jsonb DEFAULT '[]'::jsonb,
    is_read boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now(),
    deleted_at timestamp with time zone
);
ALTER TABLE ONLY public.email_messages FORCE ROW LEVEL SECURITY;
--
-- Name: email_threads; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.email_threads (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    subject text NOT NULL,
    thread_type text DEFAULT 'general'::text,
    status text DEFAULT 'open'::text,
    created_by uuid,
    assigned_to uuid,
    last_message_at timestamp with time zone,
    is_internal boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    deleted_at timestamp with time zone
);
ALTER TABLE ONLY public.email_threads FORCE ROW LEVEL SECURITY;
--
-- Name: employee_checklists; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.employee_checklists (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    employee_id uuid NOT NULL,
    checklist_type public.checklisttype NOT NULL,
    status public.checkliststatus NOT NULL,
    started_at timestamp with time zone,
    completed_at timestamp with time zone,
    assigned_to_user_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.employee_checklists FORCE ROW LEVEL SECURITY;
--
-- Name: employees; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.employees (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid,
    employee_id character varying NOT NULL,
    first_name character varying NOT NULL,
    last_name character varying NOT NULL,
    email character varying NOT NULL,
    phone character varying,
    address text,
    ssn_encrypted character varying,
    hire_date date,
    termination_date date,
    employment_type public.employmenttype NOT NULL,
    employment_status public.employmentstatus NOT NULL,
    worker_classification public.workerclassification NOT NULL,
    "position" character varying,
    department character varying,
    manager_id uuid,
    expected_hours_per_week numeric(5,2),
    min_hours_per_week numeric(5,2),
    max_hours_per_week numeric(5,2),
    employment_agreement_document_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.employees FORCE ROW LEVEL SECURITY;
--
-- Name: exam_attachments; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.exam_attachments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    exam_id uuid NOT NULL,
    name character varying NOT NULL,
    url character varying NOT NULL,
    uploaded_at timestamp with time zone DEFAULT now() NOT NULL,
    uploaded_by uuid,
    size integer,
    category character varying,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.exam_attachments FORCE ROW LEVEL SECURITY;
--
-- Name: exam_findings; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.exam_findings (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    exam_id uuid NOT NULL,
    title character varying NOT NULL,
    description text NOT NULL,
    severity character varying NOT NULL,
    status character varying DEFAULT 'open'::character varying NOT NULL,
    identified_date date NOT NULL,
    due_date date,
    remediation_notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.exam_findings FORCE ROW LEVEL SECURITY;
--
-- Name: exam_milestones; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.exam_milestones (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    exam_id uuid NOT NULL,
    name character varying NOT NULL,
    due_date date NOT NULL,
    completed boolean DEFAULT false NOT NULL,
    completed_date date,
    description text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.exam_milestones FORCE ROW LEVEL SECURITY;
--
-- Name: exam_remediation_documents; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.exam_remediation_documents (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    remediation_id uuid NOT NULL,
    name character varying NOT NULL,
    url character varying NOT NULL,
    uploaded_at timestamp with time zone DEFAULT now() NOT NULL,
    uploaded_by uuid,
    size integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.exam_remediation_documents FORCE ROW LEVEL SECURITY;
--
-- Name: exam_remediations; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.exam_remediations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    exam_id uuid NOT NULL,
    finding_id uuid,
    title character varying NOT NULL,
    description text NOT NULL,
    status character varying DEFAULT 'pending'::character varying NOT NULL,
    due_date date,
    completed_date date,
    assigned_to character varying,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.exam_remediations FORCE ROW LEVEL SECURITY;
--
-- Name: examinations; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.examinations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    name character varying NOT NULL,
    states character varying[] NOT NULL,
    regulator character varying NOT NULL,
    exam_type character varying NOT NULL,
    status character varying NOT NULL,
    risk character varying NOT NULL,
    start_date date,
    target_end_date date,
    next_deadline date,
    next_deadline_description text,
    ease_owner_id uuid,
    ease_owner_name character varying,
    client_contact_name character varying,
    client_contact_email character varying,
    client_contact_phone character varying,
    notes text,
    findings_count integer DEFAULT 0 NOT NULL,
    document_requests_count integer DEFAULT 0 NOT NULL,
    document_uploads_count integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    obligation_id uuid,
    meeting_type text DEFAULT 'Examination'::text NOT NULL
);
ALTER TABLE ONLY public.examinations FORCE ROW LEVEL SECURITY;
--
-- Name: filing_queue; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.filing_queue (
    queue_item_id uuid DEFAULT gen_random_uuid() NOT NULL,
    ra_service_id uuid NOT NULL,
    filing_type public.filingtype DEFAULT 'PERIODIC_REPORT'::public.filingtype NOT NULL,
    jurisdiction character varying NOT NULL,
    entity_name character varying NOT NULL,
    entity_type character varying NOT NULL,
    due_date date NOT NULL,
    earliest_filing_date date NOT NULL,
    status public.filingqueuestatus DEFAULT 'PENDING'::public.filingqueuestatus NOT NULL,
    filing_request_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.filing_queue FORCE ROW LEVEL SECURITY;
--
-- Name: filing_requests; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.filing_requests (
    filing_request_id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    filing_type public.filingtype NOT NULL,
    jurisdiction character varying NOT NULL,
    entity_name character varying,
    entity_type character varying,
    domestic_or_foreign public.domesticorforeign,
    expedite_level public.expeditelevel NOT NULL,
    delivery_method public.filingdeliverymethod NOT NULL,
    additional_parameters jsonb,
    fee_scenario_key character varying,
    state_fee numeric(10,2),
    elite_margin numeric(10,2),
    total_client_charge numeric(10,2),
    status public.filingrequeststatus DEFAULT 'DRAFT'::public.filingrequeststatus NOT NULL,
    created_by uuid,
    assigned_to uuid,
    submitted_date date,
    accepted_date date,
    rejected_date date,
    rejection_reason text,
    confirmation_number character varying,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.filing_requests FORCE ROW LEVEL SECURITY;
--
-- Name: fireflies_unmatched_meetings; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.fireflies_unmatched_meetings (
    id character varying NOT NULL,
    fireflies_meeting_id character varying NOT NULL,
    meeting_title character varying,
    meeting_date timestamp with time zone NOT NULL,
    transcript_summary text NOT NULL,
    participant_emails character varying[] DEFAULT '{}'::text[],
    fireflies_meeting_url character varying,
    raw_webhook_data json,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    processed_at timestamp with time zone,
    duration_minutes integer,
    summary_overview text,
    summary_action_items jsonb DEFAULT '[]'::jsonb
);
ALTER TABLE ONLY public.fireflies_unmatched_meetings FORCE ROW LEVEL SECURITY;
--
-- Name: forms_resource_documents; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.forms_resource_documents (
    id character varying NOT NULL,
    client_id uuid NOT NULL,
    title character varying NOT NULL,
    description text,
    category public.formsresourcecategory NOT NULL,
    topic_tags json,
    state_tags json,
    audience_tags json,
    doc_type_tags json,
    service_line_tags json,
    internal_document_tags json,
    status_tag public.formsresourcestatus DEFAULT 'DRAFT'::public.formsresourcestatus NOT NULL,
    is_internal boolean DEFAULT false NOT NULL,
    owner character varying,
    effective_date date,
    next_review_date date,
    file_url character varying NOT NULL,
    original_file_name character varying,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.forms_resource_documents FORCE ROW LEVEL SECURITY;
--
-- Name: health_score_snapshots; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.health_score_snapshots (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    snapshot_date date NOT NULL,
    overall_score integer NOT NULL,
    license_score integer DEFAULT 0 NOT NULL,
    filings_score integer DEFAULT 0 NOT NULL,
    audit_score integer DEFAULT 0 NOT NULL,
    issues_score integer DEFAULT 0 NOT NULL,
    training_score integer DEFAULT 0 NOT NULL,
    exam_score integer DEFAULT 0 NOT NULL,
    open_obligations integer DEFAULT 0 NOT NULL,
    open_deficiencies integer DEFAULT 0 NOT NULL,
    active_licenses integer DEFAULT 0 NOT NULL,
    overdue_filings integer DEFAULT 0 NOT NULL,
    detail jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT health_score_snapshots_overall_score_check CHECK (((overall_score >= 0) AND (overall_score <= 100)))
);
ALTER TABLE ONLY public.health_score_snapshots FORCE ROW LEVEL SECURITY;
--
-- Name: hr_benefits_enrollments; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.hr_benefits_enrollments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    employee_id uuid NOT NULL,
    benefit_type text NOT NULL,
    plan_name text,
    provider text,
    coverage_level text,
    employee_contribution numeric(10,2),
    employer_contribution numeric(10,2),
    effective_date date,
    end_date date,
    status text DEFAULT 'ACTIVE'::text,
    notes text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);
--
-- Name: hr_checklist_items; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.hr_checklist_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    checklist_id uuid NOT NULL,
    title text NOT NULL,
    description text,
    completed boolean DEFAULT false,
    completed_by_id text,
    completed_by_name text,
    completed_at timestamp with time zone,
    due_date date,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now()
);
--
-- Name: hr_checklists; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.hr_checklists (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    employee_id uuid NOT NULL,
    checklist_type text DEFAULT 'ONBOARDING'::text NOT NULL,
    title text NOT NULL,
    status text DEFAULT 'IN_PROGRESS'::text,
    due_date date,
    completed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);
--
-- Name: hr_compensation; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.hr_compensation (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    employee_id uuid NOT NULL,
    effective_date date NOT NULL,
    compensation_type text NOT NULL,
    amount numeric(10,2),
    currency text DEFAULT 'USD'::text,
    pay_frequency text,
    notes text,
    created_at timestamp with time zone DEFAULT now()
);
--
-- Name: hr_documents; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.hr_documents (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    employee_id uuid,
    person_id uuid,
    document_type public.hrdocumenttype NOT NULL,
    title character varying NOT NULL,
    description text,
    file_path character varying NOT NULL,
    file_url character varying,
    requires_signature boolean NOT NULL,
    assigned_date timestamp with time zone,
    signed_date timestamp with time zone,
    signed_by_user_id uuid,
    version integer NOT NULL,
    is_active boolean NOT NULL,
    agreement_start_date date,
    agreement_end_date date,
    agreement_status public.agreementstatus,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.hr_documents FORCE ROW LEVEL SECURITY;
--
-- Name: hr_employees; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.hr_employees (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    employee_id text,
    user_id text,
    first_name text NOT NULL,
    last_name text NOT NULL,
    full_name text,
    email text,
    work_phone text,
    cell_phone text,
    job_title text,
    department text,
    reports_to_id uuid,
    reports_to_name text,
    employment_type text DEFAULT 'FULL_TIME'::text,
    classification text DEFAULT 'EMPLOYEE'::text,
    status text DEFAULT 'ACTIVE'::text,
    start_date date,
    end_date date,
    address text,
    city text,
    state text,
    zip text,
    nmls_id text,
    professional_licenses text[] DEFAULT '{}'::text[],
    ce_credits_required integer DEFAULT 0,
    ce_credits_completed integer DEFAULT 0,
    profile_picture_url text,
    bio text,
    emergency_contact_name text,
    emergency_contact_phone text,
    notes text,
    deleted_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);
--
-- Name: hr_pto_balances; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.hr_pto_balances (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    employee_id uuid NOT NULL,
    pto_type text DEFAULT 'VACATION'::text NOT NULL,
    balance_days numeric(5,2) DEFAULT 0,
    used_days numeric(5,2) DEFAULT 0,
    accrual_rate_per_year numeric(5,2),
    year integer DEFAULT (EXTRACT(year FROM now()))::integer NOT NULL
);
--
-- Name: hr_pto_requests; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.hr_pto_requests (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    employee_id uuid NOT NULL,
    pto_type text DEFAULT 'VACATION'::text NOT NULL,
    start_date date NOT NULL,
    end_date date NOT NULL,
    days_requested numeric(5,2) NOT NULL,
    status text DEFAULT 'PENDING'::text,
    reason text,
    approved_by_id uuid,
    approved_by_name text,
    approved_at timestamp with time zone,
    denial_reason text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);
--
-- Name: hr_time_entries; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.hr_time_entries (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    employee_id uuid NOT NULL,
    work_date date NOT NULL,
    hours_worked numeric(5,2) NOT NULL,
    project text,
    client_id text,
    description text,
    status text DEFAULT 'DRAFT'::text,
    submitted_at timestamp with time zone,
    approved_by_id uuid,
    approved_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);
--
-- Name: i9_audit_corrections; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.i9_audit_corrections (
    id character varying NOT NULL,
    issue_id character varying NOT NULL,
    correction_type character varying NOT NULL,
    correction_date date NOT NULL,
    corrected_by_user_id uuid,
    description text NOT NULL,
    document_url character varying,
    approved boolean DEFAULT false NOT NULL,
    approved_by_user_id uuid,
    approved_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.i9_audit_corrections FORCE ROW LEVEL SECURITY;
--
-- Name: i9_audit_documents; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.i9_audit_documents (
    id character varying NOT NULL,
    audit_id character varying NOT NULL,
    type character varying NOT NULL,
    label character varying NOT NULL,
    url character varying NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.i9_audit_documents FORCE ROW LEVEL SECURITY;
--
-- Name: i9_audit_governance; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.i9_audit_governance (
    id character varying NOT NULL,
    audit_id character varying NOT NULL,
    has_i9_policy boolean DEFAULT false NOT NULL,
    i9_policy_adequate boolean,
    i9_policy_comments text,
    has_documented_procedures boolean DEFAULT false NOT NULL,
    procedures_adequate boolean,
    procedures_comments text,
    has_designated_i9_administrator boolean DEFAULT false NOT NULL,
    administrator_trained boolean,
    administrator_comments text,
    has_training_program boolean DEFAULT false NOT NULL,
    training_adequate boolean,
    training_comments text,
    has_retention_procedures boolean DEFAULT false NOT NULL,
    retention_procedures_adequate boolean,
    retention_procedures_comments text,
    has_destruction_procedures boolean DEFAULT false NOT NULL,
    destruction_procedures_adequate boolean,
    destruction_procedures_comments text,
    everify_procedures_documented boolean DEFAULT false NOT NULL,
    everify_procedures_comments text,
    remote_verification_procedures_documented boolean DEFAULT false NOT NULL,
    remote_verification_procedures_comments text,
    program_reviewed_annually boolean DEFAULT false NOT NULL,
    last_review_date date,
    governance_overall_comments text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.i9_audit_governance FORCE ROW LEVEL SECURITY;
--
-- Name: i9_audit_issues; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.i9_audit_issues (
    id character varying NOT NULL,
    item_id character varying NOT NULL,
    category character varying NOT NULL,
    severity character varying NOT NULL,
    issue_code character varying NOT NULL,
    section character varying NOT NULL,
    title character varying NOT NULL,
    description text NOT NULL,
    resolved boolean DEFAULT false NOT NULL,
    resolved_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.i9_audit_issues FORCE ROW LEVEL SECURITY;
--
-- Name: i9_audit_items; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.i9_audit_items (
    id character varying NOT NULL,
    audit_id character varying NOT NULL,
    employee_id uuid,
    employee_name character varying NOT NULL,
    employee_ssn_last4 character varying,
    hire_date date NOT NULL,
    termination_date date,
    i9_completion_date date,
    i9_form_version character varying,
    i9_document_url character varying,
    i9_location character varying,
    section1_completed_date date,
    section1_completed_by character varying,
    section1_timeliness character varying,
    section2_completed_date date,
    section2_completed_by_user_id uuid,
    section2_timeliness character varying,
    section2_remote_verification boolean DEFAULT false NOT NULL,
    section2_remote_procedures_notes text,
    section3_required boolean DEFAULT false NOT NULL,
    section3_completed_date date,
    section3_reason character varying,
    everify_used boolean DEFAULT false NOT NULL,
    everify_case_number character varying,
    everify_result character varying,
    everify_tnc_resolution text,
    retention_required_until date,
    can_be_destroyed boolean DEFAULT false NOT NULL,
    destruction_eligibility_date date,
    review_status character varying DEFAULT 'NOT_STARTED'::character varying NOT NULL,
    assigned_reviewer_id uuid,
    review_started_at timestamp with time zone,
    review_completed_at timestamp with time zone,
    requires_reverification boolean DEFAULT false NOT NULL,
    reverification_due_date date,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.i9_audit_items FORCE ROW LEVEL SECURITY;
--
-- Name: i9_audits; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.i9_audits (
    id character varying NOT NULL,
    client_id uuid NOT NULL,
    name character varying NOT NULL,
    audit_date date,
    scope_summary text,
    objective text,
    status character varying DEFAULT 'DRAFT'::character varying NOT NULL,
    lead_auditor_id uuid,
    total_i9s_reviewed integer,
    clean_count integer,
    issues_found_count integer,
    corrected_count integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    finalized_at timestamp with time zone,
    summary_conclusion text,
    key_recommendations text,
    internal_notes text,
    client_summary_notes text
);
ALTER TABLE ONLY public.i9_audits FORCE ROW LEVEL SECURITY;
--
-- Name: invitations; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.invitations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    token text NOT NULL,
    email text NOT NULL,
    role text NOT NULL,
    client_id uuid,
    is_ease_team boolean DEFAULT false,
    invited_by text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    accepted_by text,
    accepted_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);
--
-- Name: invoices; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.invoices (
    invoice_id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    invoice_number character varying NOT NULL,
    subtotal numeric(10,2) NOT NULL,
    tax numeric(10,2) DEFAULT '0'::numeric NOT NULL,
    total numeric(10,2) NOT NULL,
    status public.invoicestatus DEFAULT 'DRAFT'::public.invoicestatus NOT NULL,
    issue_date date NOT NULL,
    due_date date NOT NULL,
    paid_date date,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.invoices FORCE ROW LEVEL SECURITY;
--
-- Name: jwks_cache; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.jwks_cache (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    pool_id text NOT NULL,
    jwks_json jsonb NOT NULL,
    fetched_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone NOT NULL
);
ALTER TABLE ONLY public.jwks_cache FORCE ROW LEVEL SECURITY;
--
-- Name: lead_activities; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.lead_activities (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    lead_id uuid NOT NULL,
    actor_id text,
    actor_name text,
    type text NOT NULL,
    summary text NOT NULL,
    details text,
    "timestamp" timestamp with time zone DEFAULT now()
);
--
-- Name: lead_attachments; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.lead_attachments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    lead_id uuid NOT NULL,
    file_name text NOT NULL,
    file_url text NOT NULL,
    file_type text,
    file_size integer,
    uploaded_by_id text,
    uploaded_by_name text,
    created_at timestamp with time zone DEFAULT now()
);
--
-- Name: lead_meetings; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.lead_meetings (
    id text NOT NULL,
    lead_id uuid NOT NULL,
    fireflies_meeting_id text,
    title text,
    meeting_date timestamp(6) with time zone,
    duration_minutes integer,
    summary_overview text,
    summary_action_items jsonb,
    attendees jsonb,
    fireflies_meeting_url text,
    created_at timestamp(6) with time zone DEFAULT now()
);
--
-- Name: lead_notes; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.lead_notes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    lead_id uuid NOT NULL,
    author_id text,
    author_name text,
    content text NOT NULL,
    is_pinned boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);
--
-- Name: lead_research_cache; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.lead_research_cache (
    id text NOT NULL,
    lead_id uuid NOT NULL,
    research_data jsonb NOT NULL,
    sources jsonb,
    generated_at timestamp(6) with time zone DEFAULT now(),
    expires_at timestamp(6) with time zone DEFAULT (now() + '7 days'::interval)
);
--
-- Name: leads; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.leads (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    status text DEFAULT 'LEAD_RECEIVED'::text NOT NULL,
    priority text DEFAULT 'MEDIUM'::text NOT NULL,
    lead_owner_id text,
    lead_owner_name text,
    first_name text,
    last_name text,
    full_name text,
    email text,
    cell_phone text,
    business_phone text,
    company_name text,
    company_website text,
    company_nmls_id text,
    relationship_type text DEFAULT 'PROSPECT'::text,
    lead_source text DEFAULT 'OTHER'::text,
    lead_source_detail text,
    interested_in text[] DEFAULT '{}'::text[],
    priority_tags text[] DEFAULT '{}'::text[],
    lead_score integer DEFAULT 0,
    company_size_lo_count integer,
    states_licensed text[] DEFAULT '{}'::text[],
    annual_loan_volume_range text DEFAULT 'UNKNOWN'::text,
    subscribe_compliance_digest boolean DEFAULT true,
    how_can_ease_help text,
    details_internal text,
    next_follow_up_at timestamp with time zone,
    last_activity_at timestamp with time zone DEFAULT now(),
    converted_client_id text,
    converted_at timestamp with time zone,
    watchers text[] DEFAULT '{}'::text[],
    archived boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    proposed_mrr numeric(10,2),
    conversion_reason text,
    loss_reason text
);
--
-- Name: license_item_title_pattern; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.license_item_title_pattern (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    license_item_type_id uuid NOT NULL,
    pattern_type character varying(20) DEFAULT 'keyword'::character varying NOT NULL,
    pattern text NOT NULL,
    priority_override character varying(10),
    sla_override integer,
    task_title_override text,
    match_count integer DEFAULT 0 NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_by text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.license_item_title_pattern FORCE ROW LEVEL SECURITY;
--
-- Name: license_item_type_config; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.license_item_type_config (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    item_type text NOT NULL,
    display_name text NOT NULL,
    category character varying(50) NOT NULL,
    priority character varying(10) DEFAULT 'P3'::character varying NOT NULL,
    auto_create_task boolean DEFAULT true NOT NULL,
    task_title_template text,
    sla_days integer,
    requires_title_triage boolean DEFAULT false NOT NULL,
    maps_to_obligation_type text,
    creates_alert boolean DEFAULT false NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    is_auto_created boolean DEFAULT false NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.license_item_type_config FORCE ROW LEVEL SECURITY;
--
-- Name: license_notes; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.license_notes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    license_id character varying(100) NOT NULL,
    client_id uuid NOT NULL,
    user_id uuid NOT NULL,
    note text NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);
--
-- Name: license_requirements; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.license_requirements (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    state character varying(100) NOT NULL,
    license_name character varying(500) NOT NULL,
    license_type character varying(200) NOT NULL,
    total_cost double precision NOT NULL,
    bond_amount character varying(200) DEFAULT ''::character varying NOT NULL,
    bond_cost character varying(100) DEFAULT 'N/A'::character varying NOT NULL,
    net_worth character varying(200) DEFAULT 'Not Required'::character varying NOT NULL,
    bg_check boolean DEFAULT false NOT NULL,
    experience character varying(200) DEFAULT 'No'::character varying NOT NULL,
    num_requirements integer DEFAULT 0 NOT NULL,
    review_time integer DEFAULT 0 NOT NULL,
    ease_score double precision DEFAULT 0 NOT NULL,
    first_wave boolean DEFAULT false NOT NULL,
    notes text,
    updated_at timestamp with time zone DEFAULT now()
);
--
-- Name: licensing_programs; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.licensing_programs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    target_states text[] DEFAULT '{}'::text[] NOT NULL,
    active_states text[] DEFAULT '{}'::text[] NOT NULL,
    pending_states text[] DEFAULT '{}'::text[] NOT NULL,
    program_status text DEFAULT 'Onboarding'::text NOT NULL,
    service_tier text,
    licensing_health integer DEFAULT 0 NOT NULL,
    total_licenses integer DEFAULT 0 NOT NULL,
    open_obligations integer DEFAULT 0 NOT NULL,
    next_critical_deadline date,
    renewal_window_open boolean DEFAULT false NOT NULL,
    last_program_review date,
    assigned_analyst_id uuid,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT licensing_programs_licensing_health_check CHECK (((licensing_health >= 0) AND (licensing_health <= 100)))
);
ALTER TABLE ONLY public.licensing_programs FORCE ROW LEVEL SECURITY;
--
-- Name: lms_training_courses; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.lms_training_courses (
    id character varying NOT NULL,
    client_id uuid NOT NULL,
    talentlms_course_id character varying NOT NULL,
    name character varying NOT NULL,
    code character varying,
    description character varying,
    category_id character varying,
    price numeric(10,2) DEFAULT '0'::numeric NOT NULL,
    status character varying,
    created_on timestamp with time zone,
    last_updated timestamp with time zone,
    synced_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.lms_training_courses FORCE ROW LEVEL SECURITY;
--
-- Name: lms_training_metrics; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.lms_training_metrics (
    id character varying NOT NULL,
    client_id uuid NOT NULL,
    total_users integer DEFAULT 0 NOT NULL,
    total_courses integer DEFAULT 0 NOT NULL,
    total_progress_records integer DEFAULT 0 NOT NULL,
    completed_courses_count integer DEFAULT 0 NOT NULL,
    in_progress_courses_count integer DEFAULT 0 NOT NULL,
    overall_completion_rate numeric(5,2) DEFAULT '0'::numeric NOT NULL,
    average_time_spent integer DEFAULT 0 NOT NULL,
    users_with_100_percent_completion integer DEFAULT 0 NOT NULL,
    recent_activity_7_days integer DEFAULT 0 NOT NULL,
    recent_activity_30_days integer DEFAULT 0 NOT NULL,
    calculated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.lms_training_metrics FORCE ROW LEVEL SECURITY;
--
-- Name: lms_training_progress; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.lms_training_progress (
    id character varying NOT NULL,
    client_id uuid NOT NULL,
    talentlms_user_id character varying NOT NULL,
    talentlms_course_id character varying NOT NULL,
    course_name character varying NOT NULL,
    progress_percent integer DEFAULT 0 NOT NULL,
    completed boolean DEFAULT false NOT NULL,
    completed_on timestamp with time zone,
    last_accessed timestamp with time zone,
    time_spent integer DEFAULT 0 NOT NULL,
    synced_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.lms_training_progress FORCE ROW LEVEL SECURITY;
--
-- Name: lms_training_sync_log; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.lms_training_sync_log (
    id character varying NOT NULL,
    client_id uuid NOT NULL,
    sync_status character varying NOT NULL,
    users_synced integer DEFAULT 0 NOT NULL,
    courses_synced integer DEFAULT 0 NOT NULL,
    progress_records_synced integer DEFAULT 0 NOT NULL,
    error_message character varying,
    started_at timestamp with time zone DEFAULT now() NOT NULL,
    completed_at timestamp with time zone
);
ALTER TABLE ONLY public.lms_training_sync_log FORCE ROW LEVEL SECURITY;
--
-- Name: lms_training_users; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.lms_training_users (
    id character varying NOT NULL,
    client_id uuid NOT NULL,
    talentlms_user_id character varying NOT NULL,
    login character varying NOT NULL,
    first_name character varying,
    last_name character varying,
    email character varying,
    status character varying,
    level character varying,
    points integer DEFAULT 0 NOT NULL,
    created_on timestamp with time zone,
    last_updated timestamp with time zone,
    synced_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.lms_training_users FORCE ROW LEVEL SECURITY;
--
-- Name: lo_band_pricing; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.lo_band_pricing (
    band integer NOT NULL,
    label character varying(50) NOT NULL,
    lo_min integer NOT NULL,
    lo_max integer,
    monthly_fee numeric(8,2) NOT NULL
);
ALTER TABLE ONLY public.lo_band_pricing FORCE ROW LEVEL SECURITY;
--
-- Name: lo_comp_audit_documents; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.lo_comp_audit_documents (
    id character varying NOT NULL,
    audit_id character varying NOT NULL,
    type character varying NOT NULL,
    label character varying NOT NULL,
    url character varying NOT NULL,
    lo_id character varying,
    lo_name character varying,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.lo_comp_audit_documents FORCE ROW LEVEL SECURITY;
--
-- Name: lo_comp_audit_findings; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.lo_comp_audit_findings (
    id character varying NOT NULL,
    audit_id character varying NOT NULL,
    category character varying NOT NULL,
    severity character varying NOT NULL,
    title character varying NOT NULL,
    description text NOT NULL,
    reg_citation character varying,
    policy_ref character varying,
    control_impact text,
    recommendation text NOT NULL,
    management_response text,
    loan_audit_loan_id character varying,
    resolved boolean DEFAULT false NOT NULL,
    resolved_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.lo_comp_audit_findings FORCE ROW LEVEL SECURITY;
--
-- Name: lo_comp_audit_loans; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.lo_comp_audit_loans (
    id character varying NOT NULL,
    audit_id character varying NOT NULL,
    loan_id character varying,
    loan_number character varying NOT NULL,
    lo_id character varying,
    lo_name character varying NOT NULL,
    plan_name_snapshot character varying,
    plan_effective_date date,
    expected_comp_amount numeric(10,2),
    actual_comp_amount numeric(10,2),
    variance_amount numeric(10,2),
    variance_type character varying,
    variance_reason character varying,
    variance_reason_notes text,
    variance_permissible boolean,
    documentation_complete boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.lo_comp_audit_loans FORCE ROW LEVEL SECURITY;
--
-- Name: lo_comp_audits; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.lo_comp_audits (
    id character varying NOT NULL,
    client_id uuid NOT NULL,
    name character varying NOT NULL,
    period_start date,
    period_end date,
    pay_period_label character varying,
    objective text,
    scope_notes text,
    status character varying DEFAULT 'DRAFT'::character varying NOT NULL,
    risk_rating character varying,
    risk_score integer,
    sampled_lo_count integer,
    sampled_loan_count integer,
    lead_auditor_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    finalized_at timestamp with time zone,
    summary_conclusion text,
    key_recommendations text,
    internal_notes text,
    client_summary_notes text
);
ALTER TABLE ONLY public.lo_comp_audits FORCE ROW LEVEL SECURITY;
--
-- Name: lo_comp_comp_events; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.lo_comp_comp_events (
    id character varying NOT NULL,
    audit_id character varying NOT NULL,
    lo_id character varying,
    lo_name character varying NOT NULL,
    event_date date,
    payroll_reference character varying,
    description character varying NOT NULL,
    amount numeric(10,2) NOT NULL,
    event_type character varying NOT NULL,
    variance_reason character varying,
    variance_reason_notes text,
    variance_permissible boolean,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.lo_comp_comp_events FORCE ROW LEVEL SECURITY;
--
-- Name: loan_audit_attachments; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.loan_audit_attachments (
    id character varying NOT NULL,
    audit_id character varying NOT NULL,
    file_name character varying NOT NULL,
    file_url character varying NOT NULL,
    file_type character varying,
    category public.loanauditattachmentcategory DEFAULT 'WORKING_FILE'::public.loanauditattachmentcategory NOT NULL,
    uploaded_by uuid,
    uploaded_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.loan_audit_attachments FORCE ROW LEVEL SECURITY;
--
-- Name: loan_audit_audit_trail; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.loan_audit_audit_trail (
    id character varying NOT NULL,
    audit_id character varying NOT NULL,
    user_id uuid NOT NULL,
    action character varying NOT NULL,
    field_name character varying,
    old_value jsonb,
    new_value jsonb,
    old_status character varying,
    new_status character varying,
    assignment_changes jsonb,
    notes text,
    "timestamp" timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.loan_audit_audit_trail FORCE ROW LEVEL SECURITY;
--
-- Name: loan_audit_checklist_items; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.loan_audit_checklist_items (
    id character varying NOT NULL,
    audit_id character varying NOT NULL,
    checkpoint_id character varying NOT NULL,
    category character varying NOT NULL,
    status public.checkpointstatus DEFAULT 'WAITING'::public.checkpointstatus NOT NULL,
    document_verification jsonb,
    timing_compliance jsonb,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.loan_audit_checklist_items FORCE ROW LEVEL SECURITY;
--
-- Name: loan_audit_cycle_responses; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.loan_audit_cycle_responses (
    id character varying NOT NULL,
    cycle_id character varying NOT NULL,
    finding_id character varying,
    category character varying,
    response_type public.loanauditclientresponsetype NOT NULL,
    response_text character varying NOT NULL,
    remediation_plan text,
    target_date date,
    acknowledged_by uuid,
    acknowledged_at timestamp with time zone,
    verified_by uuid,
    verified_at timestamp with time zone,
    verification_notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.loan_audit_cycle_responses FORCE ROW LEVEL SECURITY;
--
-- Name: loan_audit_cycles; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.loan_audit_cycles (
    id character varying NOT NULL,
    client_id uuid NOT NULL,
    cycle_period_start date NOT NULL,
    cycle_period_end date NOT NULL,
    cycle_label character varying,
    status public.loanauditcyclestatus DEFAULT 'PLANNED'::public.loanauditcyclestatus NOT NULL,
    total_loans_audited integer DEFAULT 0 NOT NULL,
    report_generated_at timestamp with time zone,
    report_sent_to_client_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    qc_plan_id uuid,
    obligation_id uuid
);
ALTER TABLE ONLY public.loan_audit_cycles FORCE ROW LEVEL SECURITY;
--
-- Name: loan_audit_findings; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.loan_audit_findings (
    id character varying NOT NULL,
    audit_id character varying NOT NULL,
    related_checkpoint_ids character varying[] DEFAULT '{}'::character varying[] NOT NULL,
    issue_summary character varying NOT NULL,
    explanation text,
    recommendation character varying NOT NULL,
    severity public.loanauditfindingseverity DEFAULT 'LOW'::public.loanauditfindingseverity NOT NULL,
    internal_notes text,
    evidence_files character varying[] DEFAULT '{}'::character varying[] NOT NULL,
    regulatory_citation character varying,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.loan_audit_findings FORCE ROW LEVEL SECURITY;
--
-- Name: loan_audits; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.loan_audits (
    id character varying NOT NULL,
    cycle_id character varying NOT NULL,
    loan_number character varying NOT NULL,
    status public.loanauditstatus DEFAULT 'DRAFT'::public.loanauditstatus NOT NULL,
    assigned_user_id uuid,
    audit_completion_date date,
    due_date date,
    overall_result public.loanauditoverallresult,
    risk_score integer,
    compliance_score integer,
    application_date date,
    closing_date date,
    borrower_names character varying,
    occupancy character varying,
    broker_name character varying,
    broker_nmls_id character varying,
    lender character varying,
    loan_officer_id uuid,
    property_address character varying,
    reviewed_by_am boolean DEFAULT false NOT NULL,
    audits_completed_from_service_orders integer,
    internal_comments text,
    reviewed_by_user_id uuid,
    reviewed_at timestamp with time zone,
    review_notes text,
    approved_at timestamp with time zone,
    revision_requested_at timestamp with time zone,
    revision_notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    auditor_name text,
    mlo_name text,
    mlo_person_id uuid,
    audit_compliance_date date,
    report_file_url text,
    report_file_name text,
    upload_date timestamp with time zone DEFAULT now(),
    findings_summary text
);
ALTER TABLE ONLY public.loan_audits FORCE ROW LEVEL SECURITY;
--
-- Name: mcr_filing_activities; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.mcr_filing_activities (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    filing_id uuid NOT NULL,
    user_id uuid,
    action character varying NOT NULL,
    details character varying,
    "timestamp" timestamp with time zone DEFAULT now()
);
ALTER TABLE ONLY public.mcr_filing_activities FORCE ROW LEVEL SECURITY;
--
-- Name: mcr_filing_attachments; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.mcr_filing_attachments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    filing_id uuid NOT NULL,
    type character varying NOT NULL,
    file_name character varying NOT NULL,
    file_path character varying NOT NULL,
    file_size integer,
    file_type character varying,
    uploaded_by uuid,
    created_at timestamp with time zone DEFAULT now()
);
ALTER TABLE ONLY public.mcr_filing_attachments FORCE ROW LEVEL SECURITY;
--
-- Name: mcr_filings; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.mcr_filings (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    period_id uuid NOT NULL,
    client_id uuid NOT NULL,
    state_code character varying NOT NULL,
    license_id character varying,
    license_type character varying NOT NULL,
    filing_type character varying DEFAULT 'Standard MCR'::character varying NOT NULL,
    status public.filingstatus DEFAULT 'NOT_STARTED'::public.filingstatus NOT NULL,
    due_date date NOT NULL,
    filed_date date,
    is_late boolean DEFAULT false NOT NULL,
    confirmation_number character varying,
    owner_user_id uuid,
    client_email_sent_at timestamp with time zone,
    notes character varying,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);
ALTER TABLE ONLY public.mcr_filings FORCE ROW LEVEL SECURITY;
--
-- Name: mcr_periods; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.mcr_periods (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    year integer NOT NULL,
    quarter character varying NOT NULL,
    period_start date NOT NULL,
    period_end date NOT NULL,
    due_date date NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);
ALTER TABLE ONLY public.mcr_periods FORCE ROW LEVEL SECURITY;
--
-- Name: mcr_state_filing_config; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.mcr_state_filing_config (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    state_code character varying(2) NOT NULL,
    state_name text,
    license_name text NOT NULL,
    filing_type text NOT NULL,
    filing_name text,
    frequency text,
    due_dates text,
    filing_method text,
    filing_url text,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    updated_by uuid
);
--
-- Name: microsoft_oauth_tokens; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.microsoft_oauth_tokens (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    tenant_id uuid NOT NULL,
    user_id text NOT NULL,
    access_token text NOT NULL,
    refresh_token text NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    scope text,
    microsoft_user_id text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
--
-- Name: misc_filing_rules; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.misc_filing_rules (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    category character varying(50),
    filing_type character varying(100) NOT NULL,
    description text,
    common_states text,
    state_fee_range text,
    service_fee numeric(10,2),
    handling_instructions text,
    requires_pre_approval boolean DEFAULT false,
    turnaround_time character varying(50),
    created_at timestamp with time zone DEFAULT now()
);
--
-- Name: mlo_costs; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.mlo_costs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    state character varying(100) NOT NULL,
    app_fee double precision DEFAULT 0 NOT NULL,
    lic_fee double precision DEFAULT 0 NOT NULL,
    nmls_fee double precision DEFAULT 0 NOT NULL,
    sponsor_nmls double precision DEFAULT 0 NOT NULL,
    sponsor_fee double precision DEFAULT 0 NOT NULL,
    credit_cost double precision DEFAULT 0 NOT NULL,
    bg_cost double precision DEFAULT 0 NOT NULL,
    total_initial double precision DEFAULT 0 NOT NULL,
    total_all_in double precision DEFAULT 0 NOT NULL,
    notes text,
    updated_at timestamp with time zone DEFAULT now()
);
--
-- Name: mlo_licensing_order_activities; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.mlo_licensing_order_activities (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    order_id uuid NOT NULL,
    "timestamp" timestamp with time zone DEFAULT now(),
    user_id uuid,
    event_type character varying NOT NULL,
    message character varying NOT NULL
);
ALTER TABLE ONLY public.mlo_licensing_order_activities FORCE ROW LEVEL SECURITY;
--
-- Name: mlo_licensing_order_documents; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.mlo_licensing_order_documents (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    order_id uuid NOT NULL,
    file_name character varying NOT NULL,
    file_type character varying,
    url character varying NOT NULL,
    uploaded_at timestamp with time zone DEFAULT now(),
    uploaded_by uuid
);
ALTER TABLE ONLY public.mlo_licensing_order_documents FORCE ROW LEVEL SECURITY;
--
-- Name: mlo_licensing_orders; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.mlo_licensing_orders (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    state_code character varying NOT NULL,
    state_name character varying NOT NULL,
    order_type character varying NOT NULL,
    overall_status public.mloorderoverallstatus DEFAULT 'NEW'::public.mloorderoverallstatus NOT NULL,
    due_date date,
    ease_owner_id uuid,
    completion_pct integer DEFAULT 0 NOT NULL,
    is_closed boolean DEFAULT false NOT NULL,
    loan_officer_name character varying NOT NULL,
    loan_officer_nmls_id character varying NOT NULL,
    loan_officer_email character varying,
    loan_officer_phone character varying,
    linked_person_id uuid,
    linked_state_license_id uuid,
    internal_notes character varying,
    client_notes character varying,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);
ALTER TABLE ONLY public.mlo_licensing_orders FORCE ROW LEVEL SECURITY;
--
-- Name: mlo_persons; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.mlo_persons (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    branch_id uuid,
    dba_team_id uuid,
    first_name text NOT NULL,
    last_name text NOT NULL,
    nmls_id text,
    email text,
    phone text,
    employment_type text DEFAULT 'w2'::text,
    employment_status text DEFAULT 'active'::text,
    employment_start_date date,
    employment_end_date date,
    termination_reason text,
    licensed_states text[] DEFAULT '{}'::text[],
    total_licenses integer DEFAULT 0,
    open_alerts integer DEFAULT 0,
    ce_status text DEFAULT 'unknown'::text,
    ce_hours_completed integer DEFAULT 0,
    last_nmls_check timestamp with time zone,
    version integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    deleted_at timestamp with time zone,
    talentlms_user_id integer,
    individual_id character varying(20),
    sponsorship_status character varying(50),
    sponsorship_status_date date,
    worker_classification character varying(50),
    classification_begin_date date,
    relationship_effective_date date,
    remote_classification text,
    last_import_log_id uuid,
    last_import_date timestamp with time zone,
    suffix character varying(20),
    first_seen_in_report_at timestamp with time zone,
    last_seen_in_report_at timestamp with time zone,
    active_in_last_report boolean DEFAULT false,
    last_import_id uuid
);
ALTER TABLE ONLY public.mlo_persons FORCE ROW LEVEL SECURITY;
--
-- Name: mlo_state_licenses; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.mlo_state_licenses (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    person_id uuid NOT NULL,
    client_id uuid NOT NULL,
    state_code character varying NOT NULL,
    license_type character varying DEFAULT 'MLO State License'::character varying NOT NULL,
    status character varying NOT NULL,
    effective_on date,
    expires_on date,
    nmls_license_id character varying,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    mlo_person_id uuid,
    renewed_through_year character varying(4),
    prevent_renewal boolean DEFAULT false,
    original_license_date date,
    last_import_log_id uuid,
    last_import_date timestamp with time zone,
    individual_nmls_id character varying(20),
    license_name character varying(255),
    industry_type character varying(255),
    original_license_date_v2 date,
    sponsorship_status character varying(50),
    sponsorship_status_date date,
    report_as_of_date date,
    report_generated_at timestamp with time zone,
    import_log_id uuid,
    first_seen_in_report_at timestamp with time zone,
    last_seen_in_report_at timestamp with time zone,
    active_in_last_report boolean DEFAULT false,
    ease_priority character varying(5),
    needs_triage boolean DEFAULT false,
    deleted_at timestamp with time zone,
    last_import_id uuid,
    classification_risk boolean DEFAULT false,
    license_status_date date
);
ALTER TABLE ONLY public.mlo_state_licenses FORCE ROW LEVEL SECURITY;
--
-- Name: mlo_training_records; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.mlo_training_records (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    mlo_id text NOT NULL,
    mlo_name text NOT NULL,
    nmls_id text,
    training_year integer NOT NULL,
    ce_hours_required numeric(4,1) DEFAULT 8.0 NOT NULL,
    ce_hours_completed numeric(4,1) DEFAULT 0.0 NOT NULL,
    ce_deadline date,
    ce_status text DEFAULT 'Not Started'::text NOT NULL,
    provider text,
    completion_date date,
    certificate_doc_id uuid,
    obligation_id uuid,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.mlo_training_records FORCE ROW LEVEL SECURITY;
--
-- Name: TABLE mlo_training_records; Type: COMMENT; Schema: public; Owner: -
--
COMMENT ON TABLE public.mlo_training_records IS 'Per-MLO CE records. SAFE Act requires 8hrs/year. Critical window Oct-Dec — drives CE Follow-Up work queue. Deficient MLOs cannot originate until CE complete.';
--
-- Name: nmls_cascade_pending; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.nmls_cascade_pending (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    import_log_id uuid,
    entity_type character varying(50) NOT NULL,
    entity_id character varying(100) NOT NULL,
    client_id uuid NOT NULL,
    old_state character varying(100),
    new_state character varying(100),
    extra_context jsonb,
    processed boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now()
);
--
-- Name: nmls_company_license_items; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.nmls_company_license_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    import_log_id uuid,
    nmls_company_id character varying(20),
    company_branch_name character varying(255),
    branch_id_nmls character varying(20),
    street character varying(255),
    contact_person_name character varying(255),
    contact_email character varying(255),
    contact_phone character varying(50),
    fiscal_year_end character varying(10),
    license_number character varying(100),
    license_name character varying(255),
    industry_type character varying(255),
    license_status character varying(100),
    license_status_date date,
    renewed_through_year integer,
    license_item_type character varying(100),
    license_item_title character varying(255),
    license_item_category character varying(50),
    mu2_entity_id character varying(100),
    mu2_entity_name character varying(255),
    item_created_date date,
    item_created_by character varying(100),
    report_as_of_date date,
    report_generated_at timestamp with time zone,
    ease_priority character varying(5),
    needs_triage boolean DEFAULT true,
    first_seen_in_report_at timestamp with time zone DEFAULT now(),
    last_seen_in_report_at timestamp with time zone DEFAULT now(),
    active_in_last_report boolean DEFAULT true,
    last_import_id uuid,
    resolved_at timestamp with time zone,
    resolution_notes text,
    deleted_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    sla_due_date date,
    license_id text
);
ALTER TABLE ONLY public.nmls_company_license_items FORCE ROW LEVEL SECURITY;
--
-- Name: nmls_import_log; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.nmls_import_log (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    report_type character varying(50) NOT NULL,
    file_name text NOT NULL,
    file_hash character varying(64) NOT NULL,
    file_size_bytes integer,
    as_of_date date,
    nmls_company_id character varying(20),
    status character varying(20) DEFAULT 'queued'::character varying NOT NULL,
    total_rows integer DEFAULT 0,
    new_count integer DEFAULT 0,
    changed_count integer DEFAULT 0,
    removed_count integer DEFAULT 0,
    unchanged_count integer DEFAULT 0,
    error_message text,
    processing_started_at timestamp with time zone,
    processing_completed_at timestamp with time zone,
    uploaded_by text,
    s3_key text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    processing_duration_seconds double precision
);
ALTER TABLE ONLY public.nmls_import_log FORCE ROW LEVEL SECURITY;
--
-- Name: nmls_import_snapshot; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.nmls_import_snapshot (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    import_log_id uuid NOT NULL,
    client_id uuid NOT NULL,
    report_type character varying(50) NOT NULL,
    composite_key text NOT NULL,
    row_data jsonb NOT NULL,
    row_hash character varying(64) NOT NULL,
    status character varying(20) DEFAULT 'active'::character varying NOT NULL,
    change_type character varying(20),
    previous_snapshot_id uuid,
    first_seen_import_id uuid,
    last_seen_import_id uuid,
    needs_triage boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone
);
ALTER TABLE ONLY public.nmls_import_snapshot FORCE ROW LEVEL SECURITY;
--
-- Name: nmls_individual_license_items; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.nmls_individual_license_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    import_log_id uuid,
    individual_nmls_id character varying(20),
    last_name character varying(100),
    first_name character varying(100),
    middle_name character varying(100),
    suffix character varying(20),
    email character varying(255),
    license_number character varying(100),
    license_name character varying(255),
    industry_type character varying(255),
    license_status character varying(100),
    license_status_date date,
    renewed_through_year integer,
    license_item_type character varying(100),
    license_item_title character varying(255),
    license_item_category character varying(50),
    item_created_date date,
    item_created_by character varying(100),
    report_as_of_date date,
    report_generated_at timestamp with time zone,
    ease_priority character varying(5),
    needs_triage boolean DEFAULT true,
    first_seen_in_report_at timestamp with time zone DEFAULT now(),
    last_seen_in_report_at timestamp with time zone DEFAULT now(),
    active_in_last_report boolean DEFAULT true,
    last_import_id uuid,
    resolved_at timestamp with time zone,
    resolution_notes text,
    deleted_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    sla_due_date date,
    license_id text
);
ALTER TABLE ONLY public.nmls_individual_license_items FORCE ROW LEVEL SECURITY;
--
-- Name: nmls_license_items; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.nmls_license_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    import_log_id uuid,
    snapshot_id uuid,
    company_license_id text,
    mlo_person_id uuid,
    mlo_state_license_id uuid,
    nmls_entity_id character varying(20),
    license_number character varying(50),
    license_name text,
    license_status character varying(50),
    item_type text,
    item_title text,
    item_category character varying(50),
    mu2_entity_id character varying(20),
    mu2_entity_name text,
    item_created_date date,
    item_created_by text,
    report_current_as_of date,
    entity_type character varying(20) NOT NULL,
    license_item_type_config_id uuid,
    pattern_id uuid,
    ease_priority character varying(10) DEFAULT 'P3'::character varying NOT NULL,
    needs_triage boolean DEFAULT false NOT NULL,
    task_id uuid,
    task_created_at timestamp with time zone,
    item_status character varying(20) DEFAULT 'open'::character varying NOT NULL,
    first_detected_at timestamp with time zone DEFAULT now() NOT NULL,
    resolved_at timestamp with time zone,
    resolved_import_log_id uuid,
    resolution_type character varying(30),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone
);
ALTER TABLE ONLY public.nmls_license_items FORCE ROW LEVEL SECURITY;
--
-- Name: nmls_status_history; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.nmls_status_history (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    record_type character varying(50) NOT NULL,
    record_id character varying(255) NOT NULL,
    entity_name character varying(255),
    prior_status character varying(100),
    new_status character varying(100),
    changed_at timestamp with time zone DEFAULT now(),
    import_log_id uuid,
    detected_at timestamp with time zone DEFAULT now()
);
ALTER TABLE ONLY public.nmls_status_history FORCE ROW LEVEL SECURITY;
--
-- Name: nmls_status_mapping; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.nmls_status_mapping (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    nmls_status_raw text NOT NULL,
    ease_status character varying(50) NOT NULL,
    triggers_obligation boolean DEFAULT false NOT NULL,
    obligation_trigger_type character varying(50),
    priority character varying(10) DEFAULT 'P3'::character varying NOT NULL,
    creates_alert boolean DEFAULT false NOT NULL,
    alert_message_template text,
    is_active_status boolean DEFAULT false NOT NULL,
    is_terminal_status boolean DEFAULT false NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.nmls_status_mapping FORCE ROW LEVEL SECURITY;
--
-- Name: no_charge_rules; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.no_charge_rules (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid NOT NULL,
    billing_code character varying(30) NOT NULL,
    scenario_name character varying(100),
    description text,
    waiver_type character varying(20),
    max_amount numeric(10,2),
    frequency_limit character varying(50),
    approval_required boolean DEFAULT false,
    approver_role character varying(30),
    auto_apply_condition text,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    deleted_at timestamp with time zone
);
--
-- Name: notification_preferences; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.notification_preferences (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    alert_category text NOT NULL,
    email_enabled boolean DEFAULT true NOT NULL,
    email_recipients text[] DEFAULT '{}'::text[] NOT NULL,
    sms_enabled boolean DEFAULT false NOT NULL,
    sms_recipients text[] DEFAULT '{}'::text[] NOT NULL,
    in_app_enabled boolean DEFAULT true NOT NULL,
    slack_enabled boolean DEFAULT false NOT NULL,
    slack_webhook text,
    notify_critical boolean DEFAULT true NOT NULL,
    notify_high boolean DEFAULT true NOT NULL,
    notify_medium boolean DEFAULT true NOT NULL,
    notify_low boolean DEFAULT false NOT NULL,
    advance_days integer DEFAULT 30 NOT NULL,
    digest_mode boolean DEFAULT false NOT NULL,
    digest_hour integer DEFAULT 8,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT notification_preferences_digest_hour_check CHECK (((digest_hour >= 0) AND (digest_hour <= 23)))
);
ALTER TABLE ONLY public.notification_preferences FORCE ROW LEVEL SECURITY;
--
-- Name: TABLE notification_preferences; Type: COMMENT; Schema: public; Owner: -
--
COMMENT ON TABLE public.notification_preferences IS 'Per-client per-category alert routing. Compliance managers configure this during onboarding. Drives the alert delivery pipeline (SQS DELIVER stage).';
--
-- Name: notifications; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.notifications (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    tenant_id uuid,
    user_id text,
    type text DEFAULT 'FOLLOW_UP_REMINDER'::text NOT NULL,
    title text NOT NULL,
    body text,
    link text,
    read boolean DEFAULT false NOT NULL,
    dismissed boolean DEFAULT false NOT NULL,
    entity_type text,
    entity_id text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    data jsonb DEFAULT '{}'::jsonb
);
--
-- Name: obligation_engine_log; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.obligation_engine_log (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    license_id text NOT NULL,
    template_id uuid,
    obligation_id uuid,
    trigger_event character varying(100) NOT NULL,
    obligations_generated integer DEFAULT 0 NOT NULL,
    status character varying(50) DEFAULT 'success'::character varying NOT NULL,
    error_detail text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.obligation_engine_log FORCE ROW LEVEL SECURITY;
--
-- Name: obligation_evidence; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.obligation_evidence (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    obligation_id uuid NOT NULL,
    client_id uuid NOT NULL,
    file_name text NOT NULL,
    file_url text NOT NULL,
    file_size bigint,
    mime_type text,
    uploaded_by_id uuid,
    uploaded_by_name text,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone
);
--
-- Name: obligation_fulfillments; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.obligation_fulfillments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    obligation_id uuid NOT NULL,
    client_id uuid NOT NULL,
    fulfillment_date date NOT NULL,
    fulfilled_by uuid,
    evidence_doc_id uuid,
    notes text,
    period text,
    next_due_date date,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.obligation_fulfillments FORCE ROW LEVEL SECURITY;
--
-- Name: obligation_playbook_map; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.obligation_playbook_map (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    rule_id uuid NOT NULL,
    state_code text,
    license_type text,
    playbook_id uuid,
    playbook_name text,
    obligation_count integer DEFAULT 0 NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.obligation_playbook_map FORCE ROW LEVEL SECURITY;
--
-- Name: TABLE obligation_playbook_map; Type: COMMENT; Schema: public; Owner: -
--
COMMENT ON TABLE public.obligation_playbook_map IS 'Maps state+license_type combinations to playbook templates. Used by the seed_playbook cascade action to find the right playbook when a license is approved in a given state.';
--
-- Name: obligation_status_history; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.obligation_status_history (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    obligation_id uuid NOT NULL,
    client_id uuid NOT NULL,
    previous_status text,
    new_status text NOT NULL,
    changed_by_id uuid,
    changed_by_name text,
    reason text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);
--
-- Name: obligation_templates; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.obligation_templates (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    state character varying(2) NOT NULL,
    license_type character varying(100) NOT NULL,
    obligation_name character varying(200) NOT NULL,
    obligation_type character varying(50) NOT NULL,
    frequency character varying(50) DEFAULT 'Annual'::character varying NOT NULL,
    due_month integer,
    due_day integer,
    days_before_due_reminder integer DEFAULT 60 NOT NULL,
    responsible_party character varying(100) DEFAULT 'EASE Team'::character varying NOT NULL,
    default_assignee_role character varying(50),
    surety_bond_amount numeric(12,2),
    filing_fee numeric(10,2),
    notes text,
    agency_name character varying(200),
    agency_url text,
    active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    workflow character varying(50) DEFAULT 'New Application'::character varying,
    trigger_type character varying(100),
    description text,
    required_documents text,
    filing_method character varying(100),
    priority character varying(5) DEFAULT 'P1'::character varying,
    depends_on text,
    deleted_at timestamp with time zone,
    updated_by uuid
);
ALTER TABLE ONLY public.obligation_templates FORCE ROW LEVEL SECURITY;
--
-- Name: obligations; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.obligations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    license_id text,
    licensing_order_id text,
    state character(2),
    obligation_type text NOT NULL,
    obligation_name text NOT NULL,
    description text,
    frequency text DEFAULT 'Annual'::text NOT NULL,
    due_date date,
    due_date_rule text,
    advance_warning_days integer DEFAULT 30 NOT NULL,
    cost numeric(10,2),
    responsible_party text DEFAULT 'EASE'::text NOT NULL,
    evidence_required boolean DEFAULT false NOT NULL,
    compliance_status text DEFAULT 'Not Started'::text NOT NULL,
    last_fulfilled_date date,
    next_action_date date,
    auto_generate_tasks boolean DEFAULT true NOT NULL,
    trigger_type text DEFAULT 'Calendar'::text NOT NULL,
    source text DEFAULT 'Manual'::text NOT NULL,
    entity_type text,
    entity_id uuid,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    source_entity_type text,
    source_entity_id uuid,
    playbook_id uuid,
    version integer DEFAULT 0 NOT NULL
);
ALTER TABLE ONLY public.obligations FORCE ROW LEVEL SECURITY;
--
-- Name: onboarding_templates; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.onboarding_templates (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    template_name text NOT NULL,
    steps jsonb DEFAULT '[]'::jsonb NOT NULL,
    applies_to_tier text[] DEFAULT '{}'::text[] NOT NULL,
    is_default boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.onboarding_templates FORCE ROW LEVEL SECURITY;
--
-- Name: organizations; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.organizations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    slug text NOT NULL,
    plan text DEFAULT 'enterprise'::text NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone
);
--
-- Name: people; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.people (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    full_name character varying NOT NULL,
    email character varying,
    phone character varying,
    nmls_id character varying,
    role character varying,
    acceptable_variations character varying,
    is_owner_or_exec boolean,
    company_name character varying,
    dba character varying,
    is_registered_branch_or_team boolean,
    branch_team character varying,
    worker_classification character varying,
    is_remote_worker boolean,
    employment_status character varying,
    termination_date date,
    employment_notes character varying,
    phone_number character varying,
    address character varying,
    website_url character varying,
    linkedin_url character varying,
    facebook_url character varying,
    twitter_url character varying,
    instagram_url character varying,
    reddit_url character varying,
    tiktok_url character varying,
    youtube_url character varying,
    google_business_url character varying,
    zillow_url character varying,
    linktree_url character varying,
    vimeo_url character varying,
    yelp_url character varying,
    alignable_url character varying,
    mortgage_matchup_url character varying,
    experience_url character varying,
    licensed_in_alabama boolean,
    licensed_in_alaska boolean,
    licensed_in_arizona boolean,
    licensed_in_arkansas boolean,
    licensed_in_california boolean,
    licensed_in_colorado boolean,
    licensed_in_connecticut boolean,
    licensed_in_delaware boolean,
    licensed_in_district_of_columbia boolean,
    licensed_in_florida boolean,
    licensed_in_georgia boolean,
    licensed_in_hawaii boolean,
    licensed_in_idaho boolean,
    licensed_in_illinois boolean,
    licensed_in_indiana boolean,
    licensed_in_iowa boolean,
    licensed_in_kansas boolean,
    licensed_in_kentucky boolean,
    licensed_in_louisiana boolean,
    licensed_in_maine boolean,
    licensed_in_maryland boolean,
    licensed_in_massachusetts boolean,
    licensed_in_michigan boolean,
    licensed_in_minnesota boolean,
    licensed_in_mississippi boolean,
    licensed_in_missouri boolean,
    licensed_in_montana boolean,
    licensed_in_nebraska boolean,
    licensed_in_nevada boolean,
    licensed_in_new_hampshire boolean,
    licensed_in_new_jersey boolean,
    licensed_in_new_mexico boolean,
    licensed_in_new_york boolean,
    licensed_in_north_carolina boolean,
    licensed_in_north_dakota boolean,
    licensed_in_ohio boolean,
    licensed_in_oklahoma boolean,
    licensed_in_oregon boolean,
    licensed_in_pennsylvania boolean,
    licensed_in_puerto_rico boolean,
    licensed_in_rhode_island boolean,
    licensed_in_south_carolina boolean,
    licensed_in_south_dakota boolean,
    licensed_in_tennessee boolean,
    licensed_in_texas boolean,
    licensed_in_utah boolean,
    licensed_in_vermont boolean,
    licensed_in_virginia boolean,
    licensed_in_washington boolean,
    licensed_in_west_virginia boolean,
    licensed_in_wisconsin boolean,
    licensed_in_wyoming boolean,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    ce_status text,
    ce_hours_completed numeric(5,1),
    ce_hours_required numeric(5,1),
    ce_due_date date
);
ALTER TABLE ONLY public.people FORCE ROW LEVEL SECURITY;
--
-- Name: policy_questions; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.policy_questions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    code character varying(20) NOT NULL,
    question_text text NOT NULL,
    question_type character varying(50) NOT NULL,
    options jsonb,
    scope character varying(50) NOT NULL,
    pool character varying(50) NOT NULL,
    template_ids jsonb,
    display_order integer DEFAULT 0,
    is_required boolean DEFAULT false,
    help_text text,
    drives_placeholder character varying(255),
    drives_clause_rule text,
    shared_question_ref character varying(20),
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now(),
    deleted_at timestamp with time zone
);
--
-- Name: policy_template_versions; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.policy_template_versions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    template_id uuid NOT NULL,
    version_number integer NOT NULL,
    s3_path text NOT NULL,
    placeholder_map jsonb DEFAULT '{}'::jsonb NOT NULL,
    conditional_clauses jsonb DEFAULT '[]'::jsonb NOT NULL,
    linked_questions jsonb DEFAULT '[]'::jsonb NOT NULL,
    release_notes text,
    status text DEFAULT 'draft'::text NOT NULL,
    uploaded_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.policy_template_versions FORCE ROW LEVEL SECURITY;
--
-- Name: TABLE policy_template_versions; Type: COMMENT; Schema: public; Owner: -
--
COMMENT ON TABLE public.policy_template_versions IS 'Immutable version records for each template. s3_path = .docx Jinja2 template. Never delete — archive only.';
--
-- Name: policy_templates; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.policy_templates (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    code character varying(20) NOT NULL,
    name character varying(255) NOT NULL,
    pool character varying(50) DEFAULT 'broker'::character varying NOT NULL,
    s3_key character varying(500) DEFAULT ''::character varying NOT NULL,
    version integer DEFAULT 1,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now(),
    deleted_at timestamp with time zone
);
--
-- Name: policy_warning_instances; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.policy_warning_instances (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    company_policy_id uuid NOT NULL,
    client_id uuid NOT NULL,
    rule_id uuid,
    rule_name text NOT NULL,
    severity text NOT NULL,
    message text NOT NULL,
    triggered boolean NOT NULL,
    reasoning text,
    confidence numeric(3,2),
    acknowledged_by uuid,
    acknowledged_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.policy_warning_instances FORCE ROW LEVEL SECURITY;
--
-- Name: TABLE policy_warning_instances; Type: COMMENT; Schema: public; Owner: -
--
COMMENT ON TABLE public.policy_warning_instances IS 'Per-generation Claude evaluation results. Audit trail: "why was this policy flagged?" triggered=true means the rule condition was met and the warning fired.';
--
-- Name: policy_warning_rules; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.policy_warning_rules (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    rule_name text NOT NULL,
    plain_english_rule text NOT NULL,
    severity text DEFAULT 'warning'::text NOT NULL,
    applicable_templates jsonb DEFAULT '[]'::jsonb NOT NULL,
    message text NOT NULL,
    is_active boolean DEFAULT false NOT NULL,
    version integer DEFAULT 1 NOT NULL,
    created_by uuid,
    updated_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.policy_warning_rules FORCE ROW LEVEL SECURITY;
--
-- Name: TABLE policy_warning_rules; Type: COMMENT; Schema: public; Owner: -
--
COMMENT ON TABLE public.policy_warning_rules IS '205 freeform compliance guardrails evaluated by Claude at generation time. No deployment needed to add/edit rules — toggle is_active to enable. Cache evaluation results: (rule_id, questionnaire_hash) in Redis.';
--
-- Name: project_milestones; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.project_milestones (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    project_id uuid NOT NULL,
    client_id uuid,
    title text NOT NULL,
    target_date date NOT NULL,
    achieved_at timestamp with time zone,
    description text,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);
--
-- Name: project_templates; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.project_templates (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    description text,
    project_type text,
    category text,
    estimated_days integer,
    is_system boolean DEFAULT true,
    created_by_id text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);
--
-- Name: projects; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.projects (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    description text,
    client_id uuid,
    project_type text,
    status text DEFAULT 'NOT_STARTED'::text,
    start_date date,
    due_date date,
    owner_id text,
    template_id uuid,
    computed_health text,
    total_estimated_hours numeric(8,2) DEFAULT 0,
    total_actual_hours numeric(8,2) DEFAULT 0,
    milestone_count integer DEFAULT 0,
    deleted_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);
--
-- Name: proof_of_value_reports; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.proof_of_value_reports (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    report_period text NOT NULL,
    period_start date NOT NULL,
    period_end date NOT NULL,
    status text DEFAULT 'Draft'::text NOT NULL,
    licenses_obtained integer DEFAULT 0 NOT NULL,
    licenses_renewed integer DEFAULT 0 NOT NULL,
    filings_submitted integer DEFAULT 0 NOT NULL,
    tasks_completed integer DEFAULT 0 NOT NULL,
    tickets_resolved integer DEFAULT 0 NOT NULL,
    obligations_fulfilled integer DEFAULT 0 NOT NULL,
    assessments_completed integer DEFAULT 0 NOT NULL,
    deficiencies_resolved integer DEFAULT 0 NOT NULL,
    health_score_start integer,
    health_score_end integer,
    health_score_delta integer,
    executive_summary text,
    highlights jsonb DEFAULT '[]'::jsonb NOT NULL,
    upcoming_deadlines jsonb DEFAULT '[]'::jsonb NOT NULL,
    prepared_by uuid,
    reviewed_by uuid,
    delivered_at timestamp with time zone,
    delivered_to text[] DEFAULT '{}'::text[] NOT NULL,
    s3_path text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.proof_of_value_reports FORCE ROW LEVEL SECURITY;
--
-- Name: TABLE proof_of_value_reports; Type: COMMENT; Schema: public; Owner: -
--
COMMENT ON TABLE public.proof_of_value_reports IS 'Monthly value reporting. Auto-generated, reviewed, delivered to client. "What did EASE do for you this month?" — critical for retention. health_score_delta shows improvement trend over the period.';
--
-- Name: pto_balances; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.pto_balances (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    employee_id uuid NOT NULL,
    year integer NOT NULL,
    pto_accrued numeric(5,2) NOT NULL,
    pto_used numeric(5,2) NOT NULL,
    pto_balance numeric(5,2) NOT NULL,
    sick_accrued numeric(5,2) NOT NULL,
    sick_used numeric(5,2) NOT NULL,
    sick_balance numeric(5,2) NOT NULL,
    accrual_settings jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.pto_balances FORCE ROW LEVEL SECURITY;
--
-- Name: pto_requests; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.pto_requests (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    employee_id uuid NOT NULL,
    request_type public.ptorequesttype NOT NULL,
    start_date date NOT NULL,
    end_date date NOT NULL,
    total_days numeric(5,2) NOT NULL,
    status public.ptorequeststatus NOT NULL,
    submitted_at timestamp with time zone,
    approved_at timestamp with time zone,
    denied_at timestamp with time zone,
    approved_by_user_id uuid,
    denied_by_user_id uuid,
    reason text,
    denial_reason text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.pto_requests FORCE ROW LEVEL SECURITY;
--
-- Name: public_users; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.public_users (
    id uuid NOT NULL,
    username text NOT NULL,
    email text NOT NULL,
    first_name text,
    last_name text,
    role text NOT NULL,
    client_id uuid,
    cognito_sub text,
    clerk_org_id text,
    is_ease_team boolean DEFAULT false,
    phone text,
    title text,
    department text,
    profile_picture text,
    billing_access boolean DEFAULT false,
    fulfillment_contact boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    portal_tier text DEFAULT 'none'::text,
    invited_by uuid,
    last_login_at timestamp with time zone,
    invitation_token text,
    invitation_sent_at timestamp with time zone,
    invitation_accepted_at timestamp with time zone
);
ALTER TABLE ONLY public.public_users FORCE ROW LEVEL SECURITY;
--
-- Name: qc_plans; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.qc_plans (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    plan_status text DEFAULT 'Draft'::text NOT NULL,
    cycle_frequency text DEFAULT 'Quarterly'::text NOT NULL,
    target_sample_rate numeric(5,2) DEFAULT 10.00 NOT NULL,
    min_sample_size integer DEFAULT 10 NOT NULL,
    loan_types_in_scope text[] DEFAULT '{}'::text[] NOT NULL,
    reviewer_name text,
    plan_effective_date date,
    plan_expiration_date date,
    last_updated_by uuid,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.qc_plans FORCE ROW LEVEL SECURITY;
--
-- Name: TABLE qc_plans; Type: COMMENT; Schema: public; Owner: -
--
COMMENT ON TABLE public.qc_plans IS 'QC program configuration per client. One per client. Scale+ tier clients require a formal written QC Plan. Drives qc_audit_cycles scheduling.';
--
-- Name: questionnaire_questions; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.questionnaire_questions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    question_text text NOT NULL,
    question_type text DEFAULT 'text'::text NOT NULL,
    options jsonb,
    scope text DEFAULT 'template_specific'::text NOT NULL,
    pool text DEFAULT 'both'::text NOT NULL,
    template_ids jsonb,
    display_order integer DEFAULT 0 NOT NULL,
    is_required boolean DEFAULT false NOT NULL,
    help_text text,
    drives_placeholder text,
    drives_clause_rule text,
    shared_question_ref text,
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.questionnaire_questions FORCE ROW LEVEL SECURITY;
--
-- Name: TABLE questionnaire_questions; Type: COMMENT; Schema: public; Owner: -
--
COMMENT ON TABLE public.questionnaire_questions IS 'Questionnaire that drives policy generation. drives_placeholder maps answers to .docx template variables. drives_clause_rule controls conditional clause inclusion.';
--
-- Name: questionnaire_responses; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.questionnaire_responses (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    question_id uuid NOT NULL,
    answer jsonb NOT NULL,
    answered_by uuid,
    answered_at timestamp with time zone DEFAULT now() NOT NULL,
    is_current boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.questionnaire_responses FORCE ROW LEVEL SECURITY;
--
-- Name: TABLE questionnaire_responses; Type: COMMENT; Schema: public; Owner: -
--
COMMENT ON TABLE public.questionnaire_responses IS 'Per-client questionnaire answers. Replaces JSONB blob. Queryable: "which clients answered X this way?" Historical: is_current=false when superseded.';
--
-- Name: ra_service_documents; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.ra_service_documents (
    document_id uuid DEFAULT gen_random_uuid() NOT NULL,
    ra_service_id uuid NOT NULL,
    document_type public.raservicedocumenttype NOT NULL,
    file_name character varying NOT NULL,
    file_path character varying NOT NULL,
    file_url character varying NOT NULL,
    file_size integer NOT NULL,
    mime_type character varying NOT NULL,
    received_date date NOT NULL,
    description text,
    uploaded_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.ra_service_documents FORCE ROW LEVEL SECURITY;
--
-- Name: registered_agent_services; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.registered_agent_services (
    ra_service_id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    entity_name character varying NOT NULL,
    entity_type character varying NOT NULL,
    jurisdiction character varying NOT NULL,
    domestic_or_foreign public.domesticorforeign NOT NULL,
    provider_cost numeric(10,2) DEFAULT 45.00 NOT NULL,
    elite_margin numeric(10,2) DEFAULT 80.00 NOT NULL,
    client_annual_fee numeric(10,2) DEFAULT 125.00 NOT NULL,
    billing_cycle character varying DEFAULT 'ANNUAL'::character varying NOT NULL,
    started_ra_on date NOT NULL,
    billing_anchor_type public.rabillinganchortype DEFAULT 'ANNIVERSARY'::public.rabillinganchortype NOT NULL,
    billing_anchor_value character varying,
    next_billing_date date NOT NULL,
    status public.raservicestatus DEFAULT 'PENDING'::public.raservicestatus NOT NULL,
    filing_type public.filingtype DEFAULT 'PERIODIC_REPORT'::public.filingtype,
    dba_name character varying,
    expedite_level public.expeditelevel DEFAULT 'STANDARD'::public.expeditelevel,
    delivery_method public.filingdeliverymethod DEFAULT 'ONLINE'::public.filingdeliverymethod,
    notes text,
    deleted_at timestamp with time zone,
    task_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.registered_agent_services FORCE ROW LEVEL SECURITY;
--
-- Name: registered_agents; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.registered_agents (
    id character varying NOT NULL,
    client_id uuid NOT NULL,
    state character varying NOT NULL,
    provider character varying NOT NULL,
    notes character varying,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    agent_name text,
    agent_address text,
    agent_phone text,
    agent_email text,
    registration_number text,
    effective_date date,
    status text DEFAULT 'Good Standing'::text,
    is_elite_ra boolean DEFAULT false,
    annual_fee numeric(10,2),
    renewal_date date,
    renewal_status text,
    next_annual_report_due date,
    next_annual_report_assignee_id uuid,
    filing_office text,
    sos_website text,
    entity_type text,
    entity_status text,
    domestic_or_foreign text,
    sos_entity_id text,
    formation_date date,
    registration_date date,
    deleted_at timestamp with time zone,
    cascade_source text,
    provider_type public.ra_provider_type DEFAULT 'THIRD_PARTY'::public.ra_provider_type NOT NULL,
    service_id uuid
);
ALTER TABLE ONLY public.registered_agents FORCE ROW LEVEL SECURITY;
--
-- Name: regulatory_actions; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.regulatory_actions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    action_type text NOT NULL,
    issuing_agency text NOT NULL,
    state character(2),
    action_date date NOT NULL,
    effective_date date,
    resolution_date date,
    status text DEFAULT 'Active'::text NOT NULL,
    description text NOT NULL,
    fine_amount numeric(12,2),
    fine_paid_date date,
    public_record boolean DEFAULT false NOT NULL,
    nmls_case_number text,
    response_due_date date,
    corrective_actions_count integer DEFAULT 0 NOT NULL,
    open_ca_count integer DEFAULT 0 NOT NULL,
    obligation_id uuid,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone
);
ALTER TABLE ONLY public.regulatory_actions FORCE ROW LEVEL SECURITY;
--
-- Name: TABLE regulatory_actions; Type: COMMENT; Schema: public; Owner: -
--
COMMENT ON TABLE public.regulatory_actions IS 'Regulatory enforcement actions. Each spawns corrective_actions records. Active regulatory actions are a P1 Health Score impact (open_issues 15pct).';
--
-- Name: regulatory_intelligence; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.regulatory_intelligence (
    id character varying NOT NULL,
    state character varying NOT NULL,
    regulator_name character varying NOT NULL,
    enforcement_type character varying NOT NULL,
    violation_category character varying,
    title character varying NOT NULL,
    respondent_name character varying,
    case_number character varying,
    date_issued timestamp with time zone NOT NULL,
    source_url character varying,
    statute_citation character varying,
    statute_subsections character varying[] DEFAULT '{}'::text[] NOT NULL,
    federal_citation character varying,
    summary text NOT NULL,
    allegations text,
    specific_example text,
    outcome_terms text,
    penalty_amount numeric(12,2),
    license_action character varying,
    is_client_safe boolean DEFAULT false NOT NULL,
    internal_notes text,
    created_by uuid,
    updated_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.regulatory_intelligence FORCE ROW LEVEL SECURITY;
--
-- Name: regulatory_intelligence_documents; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.regulatory_intelligence_documents (
    id character varying NOT NULL,
    intelligence_id character varying NOT NULL,
    file_name character varying NOT NULL,
    file_url character varying NOT NULL,
    file_size integer,
    file_type character varying,
    uploaded_by uuid,
    uploaded_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.regulatory_intelligence_documents FORCE ROW LEVEL SECURITY;
--
-- Name: regulatory_intelligence_tags; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.regulatory_intelligence_tags (
    id character varying NOT NULL,
    intelligence_id character varying NOT NULL,
    tag character varying NOT NULL
);
ALTER TABLE ONLY public.regulatory_intelligence_tags FORCE ROW LEVEL SECURITY;
--
-- Name: saved_views; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.saved_views (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id text NOT NULL,
    name text NOT NULL,
    view_type text NOT NULL,
    filters jsonb DEFAULT '{}'::jsonb,
    sort_config jsonb DEFAULT '{}'::jsonb,
    is_default boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now()
);
--
-- Name: service_agreements; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.service_agreements (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    tier text DEFAULT 'Grow'::text NOT NULL,
    payment_model text DEFAULT 'Subscription'::text NOT NULL,
    monthly_base_fee numeric(10,2) DEFAULT 0 NOT NULL,
    hourly_rate numeric(8,2),
    lo_band text,
    lo_band_monthly_fee numeric(10,2),
    current_lo_count integer DEFAULT 0 NOT NULL,
    agreement_start_date date NOT NULL,
    initial_term_months integer DEFAULT 12 NOT NULL,
    auto_renews boolean DEFAULT true NOT NULL,
    renewal_notice_days integer DEFAULT 90 NOT NULL,
    next_renewal_date date,
    termination_date date,
    billing_day_of_month integer DEFAULT 1 NOT NULL,
    net_payment_days integer DEFAULT 30 NOT NULL,
    late_fee_pct numeric(4,2) DEFAULT 1.5 NOT NULL,
    last_tier_review date,
    next_tier_review date,
    status text DEFAULT 'Active'::text NOT NULL,
    signed_by_client text,
    signed_date date,
    contract_doc_id uuid,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT service_agreements_billing_day_of_month_check CHECK (((billing_day_of_month >= 1) AND (billing_day_of_month <= 28)))
);
ALTER TABLE ONLY public.service_agreements FORCE ROW LEVEL SECURITY;
--
-- Name: TABLE service_agreements; Type: COMMENT; Schema: public; Owner: -
--
COMMENT ON TABLE public.service_agreements IS 'MSA and service arrangement per client. One active row per client. Tier controls module availability across the platform. Late payment: 1.5pct/month. 60 days unpaid = material breach.';
--
-- Name: service_order; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.service_order (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    service_type character varying(50) NOT NULL,
    entity_type character varying(10),
    state_code character varying(2),
    filing_type character varying(100),
    domestic_foreign character varying(10) DEFAULT 'DOMESTIC'::character varying,
    speed_tier character varying(15) DEFAULT 'STANDARD'::character varying,
    state_fee numeric(10,2),
    service_fee numeric(10,2),
    total_fee numeric(10,2),
    billing_code character varying(30),
    pre_approval_required boolean DEFAULT false,
    pre_approval_status character varying(20) DEFAULT 'not_required'::character varying,
    pre_approval_notes text,
    notes text,
    status character varying(30) DEFAULT 'DRAFT'::character varying,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);
--
-- Name: service_order_activity_log; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.service_order_activity_log (
    id uuid NOT NULL,
    service_order_id uuid NOT NULL,
    event_type character varying(50) NOT NULL,
    description text NOT NULL,
    performed_by character varying(255),
    metadata jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    tenant_id uuid NOT NULL,
    deleted_at timestamp with time zone
);
--
-- Name: service_order_notes; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.service_order_notes (
    id uuid NOT NULL,
    service_order_id uuid NOT NULL,
    content text NOT NULL,
    is_internal boolean DEFAULT true NOT NULL,
    created_by character varying(255),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    tenant_id uuid NOT NULL,
    deleted_at timestamp with time zone
);
--
-- Name: service_orders; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.service_orders (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    tenant_id uuid NOT NULL,
    client_id uuid NOT NULL,
    filing_type character varying(50) NOT NULL,
    jurisdiction_code character varying(2) NOT NULL,
    jurisdiction_name character varying(100),
    county_or_locality character varying(100),
    entity_type character varying(50),
    entity_name character varying(255),
    domestic_foreign character varying(10),
    speed_tier character varying(15) DEFAULT 'standard'::character varying,
    dba_name character varying(255),
    confirmation_number character varying(100),
    state_fee numeric(10,2),
    elite_fee numeric(10,2),
    discount_amount numeric(10,2) DEFAULT 0,
    discount_type character varying(10),
    discount_billing_code character varying(30),
    total_amount numeric(10,2),
    status character varying(30) DEFAULT 'pending_invoice'::character varying NOT NULL,
    assigned_to uuid,
    priority character varying(10) DEFAULT 'normal'::character varying,
    due_date date,
    requires_approval boolean DEFAULT false,
    stripe_invoice_id character varying(255),
    stripe_payment_intent_id character varying(255),
    stripe_subscription_id character varying(255),
    documents jsonb DEFAULT '[]'::jsonb,
    notes text,
    internal_notes text,
    completed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    created_by uuid,
    parent_order_id uuid,
    next_order_id uuid,
    task_id uuid,
    deleted_at timestamp with time zone,
    CONSTRAINT chk_service_orders_priority CHECK (((priority)::text = ANY ((ARRAY['normal'::character varying, 'high'::character varying, 'urgent'::character varying])::text[]))),
    CONSTRAINT chk_service_orders_speed_tier CHECK (((speed_tier)::text = ANY ((ARRAY['standard'::character varying, 'expedited'::character varying, 'same_day'::character varying])::text[]))),
    CONSTRAINT chk_service_orders_status CHECK (((status)::text = ANY ((ARRAY['pending_invoice'::character varying, 'invoice_sent'::character varying, 'paid'::character varying, 'ready_to_file'::character varying, 'assigned'::character varying, 'in_progress'::character varying, 'submitted_to_state'::character varying, 'completed'::character varying, 'on_hold'::character varying, 'overdue'::character varying, 'pending_approval'::character varying])::text[])))
);
--
-- Name: sos_filings; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.sos_filings (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    tenant_id uuid NOT NULL,
    state_code character varying(2) NOT NULL,
    state_name character varying(100) NOT NULL,
    county_or_locality character varying(100),
    filing_type character varying(50) NOT NULL,
    entity_type_applicability character varying(20) NOT NULL,
    domestic_foreign character varying(10) NOT NULL,
    display_name character varying(255),
    fee_standard numeric(10,2),
    fee_expedited numeric(10,2),
    fee_same_day numeric(10,2),
    fee_online numeric(10,2),
    fee_notes text,
    processing_days_standard integer,
    processing_days_expedited integer,
    processing_days_same_day integer,
    same_day_available boolean DEFAULT false,
    filing_method_online boolean DEFAULT false,
    filing_method_paper boolean DEFAULT true,
    filing_method_fax boolean DEFAULT false,
    filing_frequency character varying(20),
    filing_pattern character varying(30),
    fixed_month integer,
    fixed_day integer,
    biennial_parity character varying(4),
    grace_period_days integer DEFAULT 0,
    no_filing_required boolean DEFAULT false,
    required_forms text,
    filing_agency character varying(200) DEFAULT 'Secretary of State'::character varying,
    agency_url character varying(500),
    notes text,
    publication_required boolean DEFAULT false,
    is_active boolean DEFAULT true,
    fee_last_verified timestamp with time zone,
    verification_source character varying(255),
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    deleted_at timestamp with time zone,
    CONSTRAINT chk_sos_filings_domestic_foreign CHECK (((domestic_foreign)::text = ANY ((ARRAY['domestic'::character varying, 'foreign'::character varying, 'both'::character varying])::text[]))),
    CONSTRAINT chk_sos_filings_filing_type CHECK (((filing_type)::text = ANY ((ARRAY['registered_agent'::character varying, 'corp_annual_report'::character varying, 'llc_annual_report'::character varying, 'dba_trade_name'::character varying, 'amendment'::character varying, 'change_of_agent'::character varying, 'dissolution'::character varying, 'withdrawal'::character varying, 'foreign_qualification'::character varying, 'conversion'::character varying, 'reinstatement'::character varying, 'certificate_of_good_standing'::character varying, 'miscellaneous'::character varying, 'other'::character varying])::text[])))
);
--
-- Name: TABLE sos_filings; Type: COMMENT; Schema: public; Owner: -
--
COMMENT ON TABLE public.sos_filings IS 'Unified SoS filing requirements. One row per (state, filing_type, entity_type, domestic_foreign). Replaces state_rules.';
--
-- Name: COLUMN sos_filings.tenant_id; Type: COMMENT; Schema: public; Owner: -
--
COMMENT ON COLUMN public.sos_filings.tenant_id IS 'Nullable until tenants table is created. RLS provides tenant isolation today.';
--
-- Name: state_agency_directory; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.state_agency_directory (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    state_code character varying(2) NOT NULL,
    primary_regulatory_agency text,
    agency_division text,
    agency_phone text,
    agency_email text,
    agency_website text,
    nmls_state_page_url text,
    online_filing_url text,
    secretary_of_state_website text,
    sos_business_filing_url text,
    registered_agent_filing_office text,
    dba_trade_name_filing_office text,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    updated_by uuid
);
--
-- Name: state_brick_mortar_requirements; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.state_brick_mortar_requirements (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    state_name character varying(100) NOT NULL,
    requirement character varying(200),
    full_text text,
    created_at timestamp with time zone DEFAULT now()
);
--
-- Name: state_filing_activities; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.state_filing_activities (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    filing_id uuid NOT NULL,
    user_id uuid,
    action character varying NOT NULL,
    details character varying,
    "timestamp" timestamp with time zone DEFAULT now()
);
ALTER TABLE ONLY public.state_filing_activities FORCE ROW LEVEL SECURITY;
--
-- Name: state_filing_attachments; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.state_filing_attachments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    filing_id uuid NOT NULL,
    type character varying NOT NULL,
    file_name character varying NOT NULL,
    file_path character varying NOT NULL,
    file_size integer,
    file_type character varying,
    uploaded_by uuid,
    created_at timestamp with time zone DEFAULT now()
);
ALTER TABLE ONLY public.state_filing_attachments FORCE ROW LEVEL SECURITY;
--
-- Name: state_filing_periods; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.state_filing_periods (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    year integer NOT NULL,
    period_start date NOT NULL,
    period_end date NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);
ALTER TABLE ONLY public.state_filing_periods FORCE ROW LEVEL SECURITY;
--
-- Name: state_filings; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.state_filings (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    period_id uuid NOT NULL,
    client_id uuid NOT NULL,
    license_name character varying NOT NULL,
    license_order_id uuid,
    report_name character varying NOT NULL,
    report_due_date date NOT NULL,
    status public.filingstatus DEFAULT 'NOT_STARTED'::public.filingstatus NOT NULL,
    filed_date date,
    is_late boolean DEFAULT false NOT NULL,
    confirmation_number character varying,
    owner_user_id uuid,
    client_email_sent_at timestamp with time zone,
    notes character varying,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now()
);
ALTER TABLE ONLY public.state_filings FORCE ROW LEVEL SECURITY;
--
-- Name: state_financial_obligations; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.state_financial_obligations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    state_code character varying(2),
    license_type character varying(200),
    workflow character varying(50),
    description text,
    trigger character varying(100),
    due_date_rule character varying(100),
    required_documents text,
    created_at timestamp with time zone DEFAULT now()
);
--
-- Name: state_license_requirements; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.state_license_requirements (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    state_code character varying(2) NOT NULL,
    license_category character varying(100),
    license_name character varying(200) NOT NULL,
    state_agency character varying(200),
    application_fee character varying(50),
    license_fee character varying(50),
    nmls_fee character varying(50),
    total_estimated_cost numeric(10,2),
    net_worth_requirement text,
    new_app_financial_statement character varying(200),
    annual_financial_statement character varying(200),
    financial_statement_guidance text,
    mu2_personal_financial_stmt character varying(10),
    surety_bond_required character varying(10),
    surety_bond_min_amount character varying(50),
    mcr_required character varying(10),
    published_processing_days integer,
    ease_score integer,
    first_wave_candidate character varying(10),
    notes text,
    last_verified timestamp with time zone,
    created_at timestamp with time zone DEFAULT now()
);
--
-- Name: state_licensing_playbooks; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.state_licensing_playbooks (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    state character(2) NOT NULL,
    license_type text NOT NULL,
    entity_level text DEFAULT 'Company'::text NOT NULL,
    order_type text DEFAULT 'New Application'::text NOT NULL,
    playbook_name text NOT NULL,
    steps jsonb DEFAULT '[]'::jsonb NOT NULL,
    obligations_template jsonb DEFAULT '[]'::jsonb NOT NULL,
    estimated_total_days integer,
    estimated_total_cost numeric(10,2),
    prerequisites text[] DEFAULT '{}'::text[] NOT NULL,
    version integer DEFAULT 1 NOT NULL,
    status text DEFAULT 'Active'::text NOT NULL,
    notes text,
    last_updated date,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.state_licensing_playbooks FORCE ROW LEVEL SECURITY;
--
-- Name: state_rules; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.state_rules (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    state character varying(100) NOT NULL,
    state_abbrev character(2) NOT NULL,
    llc_no_report boolean DEFAULT false NOT NULL,
    llc_due_date_pattern character varying(50),
    llc_frequency character varying(20),
    llc_fixed_month integer,
    llc_fixed_day integer,
    llc_biennial_parity character varying(20),
    llc_dom_fee numeric(10,2),
    llc_for_fee numeric(10,2),
    corp_no_report boolean DEFAULT false NOT NULL,
    corp_due_date_pattern character varying(50),
    corp_frequency character varying(20),
    corp_fixed_month integer,
    corp_fixed_day integer,
    corp_biennial_parity character varying(20),
    corp_dom_fee numeric(10,2),
    corp_for_fee numeric(10,2),
    deadline_notes text,
    fiscal_year_months_after integer DEFAULT 4,
    fiscal_year_fixed_day integer DEFAULT 15,
    grace_period_days integer DEFAULT 0,
    revenue_based_fee boolean DEFAULT false,
    dba_allowed boolean DEFAULT true,
    dba_filing_level character varying(20),
    dba_fee numeric(10,2),
    dba_fee_raw character varying(100),
    dba_form_name character varying(255),
    dba_publication_required boolean DEFAULT false,
    dba_renewal_years integer,
    dba_notes text,
    amendment_llc_domestic_text text,
    amendment_llc_foreign_text text,
    amendment_corp_domestic_text text,
    amendment_corp_foreign_text text,
    change_of_agent_llc_domestic_text text,
    change_of_agent_llc_foreign_text text,
    change_of_agent_corp_domestic_text text,
    change_of_agent_corp_foreign_text text,
    dissolution_llc_text text,
    dissolution_corp_text text,
    withdrawal_llc_text text,
    withdrawal_corp_text text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    deleted_at timestamp with time zone,
    updated_by uuid
);
--
-- Name: TABLE state_rules; Type: COMMENT; Schema: public; Owner: -
--
COMMENT ON TABLE public.state_rules IS 'DEPRECATED — replaced by sos_filings (migration 092). Retained for backwards compatibility. Do not add new data here. All new reads should use sos_filings instead.';
--
-- Name: state_setup_costs; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.state_setup_costs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    state character varying(100) NOT NULL,
    dba_fee double precision,
    dba_total double precision,
    llc_dom double precision,
    llc_for double precision,
    llc_dom_annual double precision,
    llc_for_annual double precision,
    corp_dom double precision,
    corp_for double precision,
    corp_dom_annual double precision,
    corp_for_annual double precision,
    llc_dom_total double precision,
    llc_for_total double precision,
    corp_dom_total double precision,
    corp_for_total double precision,
    updated_at timestamp with time zone DEFAULT now()
);
--
-- Name: stripe_processed_events; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.stripe_processed_events (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    stripe_event_id text NOT NULL,
    event_type text NOT NULL,
    processed_at timestamp with time zone DEFAULT now() NOT NULL,
    result_summary text
);
--
-- Name: support_ticket_comments; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.support_ticket_comments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    ticket_id uuid NOT NULL,
    author_id uuid,
    author_type text DEFAULT 'ease_team'::text,
    body text NOT NULL,
    is_internal boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now(),
    deleted_at timestamp with time zone
);
ALTER TABLE ONLY public.support_ticket_comments FORCE ROW LEVEL SECURITY;
--
-- Name: support_ticket_related_records; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.support_ticket_related_records (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    ticket_id uuid NOT NULL,
    related_type text NOT NULL,
    related_id text NOT NULL,
    related_name text,
    relationship_type text DEFAULT 'related'::text,
    created_at timestamp with time zone DEFAULT now()
);
--
-- Name: support_tickets; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.support_tickets (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid,
    submitted_by uuid,
    assigned_to uuid,
    title text NOT NULL,
    description text,
    category text DEFAULT 'general'::text,
    priority text DEFAULT 'medium'::text,
    status text DEFAULT 'open'::text,
    sla_hours integer DEFAULT 24,
    sla_due_at timestamp with time zone,
    resolved_at timestamp with time zone,
    client_visible boolean DEFAULT true,
    internal_notes text,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    deleted_at timestamp with time zone,
    source text DEFAULT 'portal'::text,
    sender_email text,
    sender_name text,
    reply_to text,
    mailgun_message_id text,
    email_subject text,
    email_body_text text,
    inbox_address text,
    in_reply_to_message_id text,
    thread_root_ticket_id uuid,
    unassigned_sender_email text
);
ALTER TABLE ONLY public.support_tickets FORCE ROW LEVEL SECURITY;
--
-- Name: surety_bonds; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.surety_bonds (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    state text NOT NULL,
    required_amount numeric(14,2),
    current_amount numeric(14,2),
    bond_provider text,
    bond_number text,
    effective_date date,
    expiration_date date,
    premium_amount numeric(10,2),
    status text DEFAULT 'active'::text NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    license_id text,
    license_name text,
    renewal_status text,
    esb_status text,
    provider_contact_name text,
    provider_contact_phone text,
    provider_contact_email text,
    cascade_source text
);
--
-- Name: suspicious_activity_documents; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.suspicious_activity_documents (
    id character varying NOT NULL,
    report_id character varying NOT NULL,
    file_name character varying NOT NULL,
    file_url character varying NOT NULL,
    document_type character varying,
    uploaded_by_id uuid,
    uploaded_at timestamp with time zone DEFAULT now()
);
ALTER TABLE ONLY public.suspicious_activity_documents FORCE ROW LEVEL SECURITY;
--
-- Name: suspicious_activity_logs; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.suspicious_activity_logs (
    id character varying NOT NULL,
    report_id character varying NOT NULL,
    "timestamp" timestamp with time zone DEFAULT now(),
    user_id uuid NOT NULL,
    action_type character varying NOT NULL,
    details text
);
ALTER TABLE ONLY public.suspicious_activity_logs FORCE ROW LEVEL SECURITY;
--
-- Name: suspicious_activity_reports; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.suspicious_activity_reports (
    id character varying NOT NULL,
    client_id uuid NOT NULL,
    loan_number character varying,
    date_of_suspicious_activity timestamp with time zone NOT NULL,
    suspect_names character varying,
    property_state character varying,
    reported_by_id uuid,
    type_of_activity character varying[],
    amount_involved numeric(18,2),
    narrative_summary text NOT NULL,
    sar_filed boolean DEFAULT false NOT NULL,
    sar_required boolean,
    date_sar_filed timestamp with time zone,
    sar_id_number character varying,
    sar_filing_confirmation_number character varying,
    sar_deadline timestamp with time zone NOT NULL,
    sar_status character varying NOT NULL,
    created_by_id uuid,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    channel text,
    detection_source text,
    risk_rating text,
    sar_category text,
    red_flags text[],
    investigator_id uuid,
    investigation_status text DEFAULT 'open'::text,
    no_filing_rationale text,
    co_review_date timestamp with time zone,
    co_reviewer_id uuid,
    second_level_review boolean DEFAULT false,
    second_level_reviewer_id uuid,
    second_level_review_date timestamp with time zone,
    delay_justification text,
    narrative_quality_check boolean DEFAULT false,
    five_ws_confirmed boolean DEFAULT false,
    confidentiality_acknowledged boolean DEFAULT false,
    management_notified boolean DEFAULT false,
    management_notified_date timestamp with time zone,
    board_reporting_period text,
    repeat_actor_flag boolean DEFAULT false,
    is_continuing_activity boolean DEFAULT false,
    parent_sar_id text,
    continuing_activity_period_start date,
    continuing_activity_period_end date,
    fincen_bsa_id text,
    three14a_tie_in boolean DEFAULT false,
    three14a_reference text,
    broker_lo_name text,
    detection_date timestamp with time zone,
    suspect_address text,
    suspect_lat double precision,
    suspect_lng double precision
);
ALTER TABLE ONLY public.suspicious_activity_reports FORCE ROW LEVEL SECURITY;
--
-- Name: task_checklist_items; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.task_checklist_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    task_id uuid NOT NULL,
    title text NOT NULL,
    completed boolean DEFAULT false,
    completed_at timestamp with time zone,
    completed_by_name text,
    sort_order integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now()
);
--
-- Name: task_comments; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.task_comments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    task_id uuid NOT NULL,
    author_id text NOT NULL,
    author_name text,
    content text NOT NULL,
    mentions text[] DEFAULT '{}'::text[],
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    deleted_at timestamp with time zone
);
--
-- Name: task_watchers; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.task_watchers (
    task_id uuid NOT NULL,
    user_id text NOT NULL,
    user_name text,
    added_at timestamp with time zone DEFAULT now()
);
--
-- Name: tasks; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.tasks (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    project_id uuid,
    title character varying NOT NULL,
    description text,
    status character varying DEFAULT 'pending'::character varying,
    priority character varying DEFAULT 'medium'::character varying,
    due_date date,
    assigned_to_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deleted_at timestamp with time zone,
    work_queue_id uuid,
    trigger_type text DEFAULT 'Manual'::text NOT NULL,
    module text,
    obligation_id uuid,
    related_entity_type text,
    related_entity_id uuid,
    created_by_cascade boolean DEFAULT false NOT NULL,
    version integer DEFAULT 0 NOT NULL,
    is_recurring boolean DEFAULT false,
    recurrence_pattern text,
    recurrence_interval integer DEFAULT 1,
    recurrence_days_of_week text[],
    recurrence_day_of_month integer,
    recurrence_end_date date,
    recurrence_end_after_occurrences integer,
    recurrence_parent_id uuid,
    recurrence_instance_date date,
    next_occurrence_date date,
    parent_task_id uuid,
    depends_on_task_id uuid,
    waiting_on text DEFAULT 'EASE'::text,
    is_client_visible boolean DEFAULT false,
    estimated_hours numeric(6,2),
    actual_hours numeric(6,2),
    effort_score integer DEFAULT 1,
    sort_order integer DEFAULT 0,
    milestone_id uuid,
    service_order_id uuid
);
ALTER TABLE ONLY public.tasks FORCE ROW LEVEL SECURITY;
--
-- Name: template_tasks; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.template_tasks (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    template_id uuid NOT NULL,
    title text NOT NULL,
    description text,
    category text,
    priority text DEFAULT 'MEDIUM'::text,
    sort_order integer DEFAULT 0,
    day_offset integer DEFAULT 0,
    estimated_hours numeric(6,2),
    depends_on_index integer,
    waiting_on text DEFAULT 'EASE'::text,
    is_client_visible boolean DEFAULT false,
    checklist_items text[] DEFAULT '{}'::text[]
);
--
-- Name: tenant_settings; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.tenant_settings (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    key text NOT NULL,
    value text DEFAULT 'true'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    tenant_id uuid NOT NULL,
    deleted_at timestamp with time zone
);
--
-- Name: ticket_assignment_rules; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.ticket_assignment_rules (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name character varying NOT NULL,
    category character varying NOT NULL,
    priority public.ticketpriority,
    conditions jsonb NOT NULL,
    assign_to_user_id uuid,
    assign_to_queue character varying,
    is_active boolean DEFAULT true NOT NULL,
    "order" integer DEFAULT 0 NOT NULL
);
ALTER TABLE ONLY public.ticket_assignment_rules FORCE ROW LEVEL SECURITY;
--
-- Name: ticket_attachments; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.ticket_attachments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    ticket_id uuid NOT NULL,
    message_id uuid,
    storage_path character varying NOT NULL,
    filename character varying NOT NULL,
    mime_type character varying,
    size_bytes integer,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.ticket_attachments FORCE ROW LEVEL SECURITY;
--
-- Name: ticket_document_anchors; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.ticket_document_anchors (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    ticket_id uuid NOT NULL,
    document_type character varying NOT NULL,
    document_id character varying NOT NULL,
    document_table character varying NOT NULL,
    anchor_type public.anchortype NOT NULL,
    relationship character varying
);
ALTER TABLE ONLY public.ticket_document_anchors FORCE ROW LEVEL SECURITY;
--
-- Name: ticket_events; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.ticket_events (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    ticket_id uuid NOT NULL,
    event_type public.ticketeventtype NOT NULL,
    metadata jsonb,
    created_by_user_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.ticket_events FORCE ROW LEVEL SECURITY;
--
-- Name: ticket_feed_items; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.ticket_feed_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    ticket_id uuid NOT NULL,
    type public.feeditemtype NOT NULL,
    actor_id uuid,
    actor_name character varying,
    content text,
    metadata jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.ticket_feed_items FORCE ROW LEVEL SECURITY;
--
-- Name: ticket_knowledge_links; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.ticket_knowledge_links (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    ticket_id uuid NOT NULL,
    knowledge_id character varying NOT NULL,
    relevance_score double precision,
    suggested_by character varying
);
ALTER TABLE ONLY public.ticket_knowledge_links FORCE ROW LEVEL SECURITY;
--
-- Name: ticket_messages; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.ticket_messages (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    ticket_id uuid NOT NULL,
    direction public.messagedirection NOT NULL,
    source public.messagesource NOT NULL,
    author_user_id uuid,
    author_contact_id character varying,
    body_text text NOT NULL,
    body_html text,
    is_client_visible boolean DEFAULT true NOT NULL,
    email_message_id character varying,
    email_in_reply_to character varying,
    email_references character varying,
    email_raw_headers text,
    email_parsed_from character varying,
    email_parsed_to character varying[] DEFAULT '{}'::character varying[] NOT NULL,
    email_parsed_cc character varying[] DEFAULT '{}'::character varying[] NOT NULL,
    email_parsed_bcc character varying[] DEFAULT '{}'::character varying[] NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.ticket_messages FORCE ROW LEVEL SECURITY;
--
-- Name: ticket_related_records; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.ticket_related_records (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    ticket_id uuid NOT NULL,
    related_type character varying NOT NULL,
    related_id character varying NOT NULL,
    related_name character varying,
    relationship_type character varying DEFAULT 'related'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.ticket_related_records FORCE ROW LEVEL SECURITY;
--
-- Name: ticket_sla; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.ticket_sla (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    ticket_id uuid NOT NULL,
    category character varying NOT NULL,
    priority public.ticketpriority NOT NULL,
    first_response_target integer,
    resolution_target integer,
    first_response_at timestamp with time zone,
    first_response_elapsed integer,
    resolution_at timestamp with time zone,
    resolution_elapsed integer,
    is_breached boolean DEFAULT false NOT NULL,
    breached_at timestamp with time zone,
    escalation_level integer DEFAULT 0 NOT NULL,
    sla_policy_id uuid,
    sla_policy_name character varying,
    first_response_deadline timestamp with time zone,
    resolution_deadline timestamp with time zone,
    time_remaining_minutes integer
);
ALTER TABLE ONLY public.ticket_sla FORCE ROW LEVEL SECURITY;
--
-- Name: ticket_team_members; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.ticket_team_members (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    ticket_id uuid NOT NULL,
    user_id uuid NOT NULL,
    role public.ticketteamrole NOT NULL,
    added_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.ticket_team_members FORCE ROW LEVEL SECURITY;
--
-- Name: tickets; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.tickets (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    contact_id character varying,
    subject character varying NOT NULL,
    description text,
    status public.ticketstatus DEFAULT 'NEW'::public.ticketstatus NOT NULL,
    priority public.ticketpriority DEFAULT 'NORMAL'::public.ticketpriority NOT NULL,
    category character varying NOT NULL,
    owner_user_id uuid,
    first_response_at timestamp with time zone,
    last_activity_at timestamp with time zone,
    related_type character varying,
    related_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    assigned_to_id uuid,
    deleted_at timestamp with time zone
);
ALTER TABLE ONLY public.tickets FORCE ROW LEVEL SECURITY;
--
-- Name: tier_included_services; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.tier_included_services (
    tier character varying(50) NOT NULL,
    service_name character varying(100) NOT NULL
);
ALTER TABLE ONLY public.tier_included_services FORCE ROW LEVEL SECURITY;
--
-- Name: time_entries; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.time_entries (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    employee_id uuid NOT NULL,
    week_start_date date NOT NULL,
    week_end_date date NOT NULL,
    total_hours numeric(5,2) NOT NULL,
    regular_hours numeric(5,2),
    overtime_hours numeric(5,2),
    status public.timeentrystatus NOT NULL,
    submitted_at timestamp with time zone,
    approved_at timestamp with time zone,
    approved_by_user_id uuid,
    notes text,
    daily_breakdown jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.time_entries FORCE ROW LEVEL SECURITY;
--
-- Name: training_audit_documents; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.training_audit_documents (
    id character varying NOT NULL,
    audit_id character varying NOT NULL,
    type public.trainingdocumenttype NOT NULL,
    label character varying NOT NULL,
    url character varying NOT NULL,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.training_audit_documents FORCE ROW LEVEL SECURITY;
--
-- Name: training_audit_findings; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.training_audit_findings (
    id character varying NOT NULL,
    audit_id character varying NOT NULL,
    category public.trainingfindingcategory NOT NULL,
    severity public.trainingfindingseverity NOT NULL,
    title character varying NOT NULL,
    description text NOT NULL,
    reg_citation character varying,
    policy_ref character varying,
    control_impact text,
    recommendation text NOT NULL,
    management_response text,
    participant_id character varying,
    resolved boolean DEFAULT false NOT NULL,
    resolved_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.training_audit_findings FORCE ROW LEVEL SECURITY;
--
-- Name: training_audit_governance; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.training_audit_governance (
    id character varying NOT NULL,
    audit_id character varying NOT NULL,
    has_training_policy boolean DEFAULT false NOT NULL,
    training_policy_adequate boolean,
    training_policy_comments text,
    has_annual_training_plan boolean DEFAULT false NOT NULL,
    plan_covers_reg_requirements boolean,
    annual_plan_comments text,
    has_role_based_matrix boolean DEFAULT false NOT NULL,
    role_matrix_comments text,
    uses_lms_or_tracking_system boolean DEFAULT false NOT NULL,
    tracking_system_comments text,
    has_escalation_process boolean DEFAULT false NOT NULL,
    escalation_comments text,
    program_reviewed_annually boolean DEFAULT false NOT NULL,
    last_review_date date,
    governance_overall_comments text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.training_audit_governance FORCE ROW LEVEL SECURITY;
--
-- Name: training_audit_participants; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.training_audit_participants (
    id character varying NOT NULL,
    audit_id character varying NOT NULL,
    person_id character varying,
    name character varying NOT NULL,
    role character varying NOT NULL,
    department character varying,
    location character varying,
    states_covered character varying,
    start_date date,
    active_during_period boolean DEFAULT true NOT NULL,
    required_training_count integer,
    completed_training_count integer,
    completion_rate double precision,
    has_high_risk_gaps boolean,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.training_audit_participants FORCE ROW LEVEL SECURITY;
--
-- Name: training_audit_records; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.training_audit_records (
    id character varying NOT NULL,
    audit_id character varying NOT NULL,
    participant_id character varying NOT NULL,
    training_name character varying NOT NULL,
    training_category public.trainingcategory NOT NULL,
    required_audience public.trainingaudience,
    required_frequency public.trainingfrequency NOT NULL,
    is_required boolean DEFAULT true NOT NULL,
    assigned_date date,
    due_date date,
    completed_date date,
    status public.trainingcompletionstatus DEFAULT 'INCOMPLETE'::public.trainingcompletionstatus NOT NULL,
    score double precision,
    version_label character varying,
    proof_url character varying,
    exception_flag boolean DEFAULT false NOT NULL,
    exception_reason text,
    remediation_date date,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.training_audit_records FORCE ROW LEVEL SECURITY;
--
-- Name: training_audits; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.training_audits (
    id character varying NOT NULL,
    client_id uuid NOT NULL,
    name character varying NOT NULL,
    period_start date,
    period_end date,
    period_label character varying,
    scope_summary text,
    objective text,
    status public.trainingauditstatus DEFAULT 'DRAFT'::public.trainingauditstatus NOT NULL,
    risk_rating character varying,
    risk_score integer,
    total_participants integer,
    total_training_records integer,
    overall_completion_rate double precision,
    high_risk_exception_count integer,
    lead_auditor_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    finalized_at timestamp with time zone,
    summary_conclusion text,
    key_recommendations text,
    internal_notes text,
    client_summary_notes text
);
ALTER TABLE ONLY public.training_audits FORCE ROW LEVEL SECURITY;
--
-- Name: training_records; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.training_records (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    mlo_id uuid,
    person_name character varying(255),
    person_email character varying(255),
    person_type character varying(50) DEFAULT 'MLO'::character varying,
    talentlms_user_id integer,
    talentlms_course_id integer NOT NULL,
    course_name character varying(500) NOT NULL,
    course_code character varying(100),
    course_track character varying(50),
    training_year integer DEFAULT EXTRACT(year FROM CURRENT_DATE) NOT NULL,
    status character varying(50) DEFAULT 'not_started'::character varying NOT NULL,
    completion_percentage integer DEFAULT 0,
    score numeric(5,2),
    completed_at timestamp with time zone,
    enrolled_at timestamp with time zone,
    last_activity_at timestamp with time zone,
    is_overdue boolean DEFAULT false,
    due_date date,
    obligation_id uuid,
    raw_data jsonb,
    synced_at timestamp with time zone DEFAULT now(),
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    deleted_at timestamp with time zone,
    last_login timestamp with time zone,
    never_logged_in boolean DEFAULT false NOT NULL,
    user_type character varying(50),
    days_overdue integer
);
ALTER TABLE ONLY public.training_records FORCE ROW LEVEL SECURITY;
--
-- Name: triage_items; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.triage_items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    source_type text NOT NULL,
    source_entity_type text,
    source_entity_id uuid,
    title text NOT NULL,
    detail text,
    severity text DEFAULT 'Medium'::text NOT NULL,
    suggested_action text,
    suggested_queue_id uuid,
    status text DEFAULT 'New'::text NOT NULL,
    actioned_as text,
    actioned_task_id uuid,
    actioned_by uuid,
    actioned_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    related_entity_type text,
    related_entity_id uuid,
    queue_id uuid,
    created_by_cascade boolean DEFAULT false NOT NULL
);
ALTER TABLE ONLY public.triage_items FORCE ROW LEVEL SECURITY;
--
-- Name: user_activity_logs; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.user_activity_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    "timestamp" timestamp with time zone DEFAULT now() NOT NULL,
    user_id uuid,
    clerk_user_id text,
    user_email text DEFAULT ''::text NOT NULL,
    user_name text DEFAULT ''::text NOT NULL,
    user_role text DEFAULT ''::text NOT NULL,
    action_type text NOT NULL,
    action text DEFAULT ''::text NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    ip_address text,
    user_agent text,
    metadata json,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.user_activity_logs FORCE ROW LEVEL SECURITY;
--
-- Name: user_notification_preferences; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.user_notification_preferences (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    tenant_id uuid,
    user_id text NOT NULL,
    event_type text NOT NULL,
    email_enabled boolean DEFAULT true NOT NULL,
    in_app_enabled boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
--
-- Name: volume_discount_tiers; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.volume_discount_tiers (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    tenant_id uuid NOT NULL,
    min_entities integer NOT NULL,
    max_entities integer,
    discount_percent numeric(5,2) NOT NULL,
    applies_to character varying(20) DEFAULT 'service_fee'::character varying,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    deleted_at timestamp with time zone
);
--
-- Name: COLUMN volume_discount_tiers.applies_to; Type: COMMENT; Schema: public; Owner: -
--
COMMENT ON COLUMN public.volume_discount_tiers.applies_to IS 'Always service_fee — volume discounts never apply to state fees.';
--
-- Name: work_queues; Type: TABLE; Schema: public; Owner: -
--
CREATE TABLE public.work_queues (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    queue_name text NOT NULL,
    queue_type text DEFAULT 'General'::text NOT NULL,
    description text,
    task_filter jsonb DEFAULT '{}'::jsonb NOT NULL,
    priority_sort text DEFAULT 'due_date'::text NOT NULL,
    default_assignees uuid[] DEFAULT '{}'::uuid[] NOT NULL,
    assignment_mode text DEFAULT 'Claim'::text NOT NULL,
    sla_target_hours integer,
    escalation_after_hours integer,
    active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE ONLY public.work_queues FORCE ROW LEVEL SECURITY;
--
-- Name: AlertRecipient AlertRecipient_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."AlertRecipient"
    ADD CONSTRAINT "AlertRecipient_pkey" PRIMARY KEY (id);
--
-- Name: AlertTemplate AlertTemplate_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."AlertTemplate"
    ADD CONSTRAINT "AlertTemplate_pkey" PRIMARY KEY (id);
--
-- Name: Alert Alert_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."Alert"
    ADD CONSTRAINT "Alert_pkey" PRIMARY KEY (id);
--
-- Name: LeadActivity LeadActivity_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."LeadActivity"
    ADD CONSTRAINT "LeadActivity_pkey" PRIMARY KEY (id);
--
-- Name: LeadAttachment LeadAttachment_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."LeadAttachment"
    ADD CONSTRAINT "LeadAttachment_pkey" PRIMARY KEY (id);
--
-- Name: LeadNote LeadNote_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."LeadNote"
    ADD CONSTRAINT "LeadNote_pkey" PRIMARY KEY (id);
--
-- Name: Lead Lead_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."Lead"
    ADD CONSTRAINT "Lead_pkey" PRIMARY KEY (id);
--
-- Name: PipelineActivity PipelineActivity_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."PipelineActivity"
    ADD CONSTRAINT "PipelineActivity_pkey" PRIMARY KEY (id);
--
-- Name: ProjectActivity ProjectActivity_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."ProjectActivity"
    ADD CONSTRAINT "ProjectActivity_pkey" PRIMARY KEY (id);
--
-- Name: ProjectDocument ProjectDocument_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."ProjectDocument"
    ADD CONSTRAINT "ProjectDocument_pkey" PRIMARY KEY (id);
--
-- Name: ProjectTask ProjectTask_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."ProjectTask"
    ADD CONSTRAINT "ProjectTask_pkey" PRIMARY KEY (id);
--
-- Name: Project Project_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."Project"
    ADD CONSTRAINT "Project_pkey" PRIMARY KEY (id);
--
-- Name: Project Project_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."Project"
    ADD CONSTRAINT "Project_slug_key" UNIQUE (slug);
--
-- Name: TaskAttachment TaskAttachment_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."TaskAttachment"
    ADD CONSTRAINT "TaskAttachment_pkey" PRIMARY KEY (id);
--
-- Name: TaskAuditLog TaskAuditLog_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."TaskAuditLog"
    ADD CONSTRAINT "TaskAuditLog_pkey" PRIMARY KEY (id);
--
-- Name: TaskComment TaskComment_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."TaskComment"
    ADD CONSTRAINT "TaskComment_pkey" PRIMARY KEY (id);
--
-- Name: VendorContract VendorContract_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."VendorContract"
    ADD CONSTRAINT "VendorContract_pkey" PRIMARY KEY (id);
--
-- Name: VendorDueDiligence VendorDueDiligence_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."VendorDueDiligence"
    ADD CONSTRAINT "VendorDueDiligence_pkey" PRIMARY KEY (id);
--
-- Name: VendorIncident VendorIncident_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."VendorIncident"
    ADD CONSTRAINT "VendorIncident_pkey" PRIMARY KEY (id);
--
-- Name: VendorMonitoring VendorMonitoring_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."VendorMonitoring"
    ADD CONSTRAINT "VendorMonitoring_pkey" PRIMARY KEY (id);
--
-- Name: VendorOffboarding VendorOffboarding_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."VendorOffboarding"
    ADD CONSTRAINT "VendorOffboarding_pkey" PRIMARY KEY (id);
--
-- Name: VendorOffboarding VendorOffboarding_vendorId_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."VendorOffboarding"
    ADD CONSTRAINT "VendorOffboarding_vendorId_key" UNIQUE ("vendorId");
--
-- Name: Vendor Vendor_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."Vendor"
    ADD CONSTRAINT "Vendor_pkey" PRIMARY KEY (id);
--
-- Name: additional_service_rules additional_service_rules_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.additional_service_rules
    ADD CONSTRAINT additional_service_rules_pkey PRIMARY KEY (id);
--
-- Name: additional_service_rules additional_service_rules_state_code_service_type_entity_typ_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.additional_service_rules
    ADD CONSTRAINT additional_service_rules_state_code_service_type_entity_typ_key UNIQUE (state_code, service_type, entity_type, domestic_foreign);
--
-- Name: agreement_line_items agreement_line_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.agreement_line_items
    ADD CONSTRAINT agreement_line_items_pkey PRIMARY KEY (id);
--
-- Name: alacarte_pricing alacarte_pricing_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.alacarte_pricing
    ADD CONSTRAINT alacarte_pricing_pkey PRIMARY KEY (id);
--
-- Name: alacarte_pricing alacarte_pricing_service_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.alacarte_pricing
    ADD CONSTRAINT alacarte_pricing_service_name_key UNIQUE (service_name);
--
-- Name: alert_rules alert_rules_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.alert_rules
    ADD CONSTRAINT alert_rules_pkey PRIMARY KEY (id);
--
-- Name: alerts alerts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.alerts
    ADD CONSTRAINT alerts_pkey PRIMARY KEY (id);
--
-- Name: assessment_findings assessment_findings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.assessment_findings
    ADD CONSTRAINT assessment_findings_pkey PRIMARY KEY (id);
--
-- Name: assessments assessments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.assessments
    ADD CONSTRAINT assessments_pkey PRIMARY KEY (id);
--
-- Name: audit_actions_log audit_actions_log_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_actions_log
    ADD CONSTRAINT audit_actions_log_pkey PRIMARY KEY (id);
--
-- Name: audit_compliance_score audit_compliance_score_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_compliance_score
    ADD CONSTRAINT audit_compliance_score_pkey PRIMARY KEY (id);
--
-- Name: audit_cycles audit_cycles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_cycles
    ADD CONSTRAINT audit_cycles_pkey PRIMARY KEY (id);
--
-- Name: audit_entities audit_entities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_entities
    ADD CONSTRAINT audit_entities_pkey PRIMARY KEY (id);
--
-- Name: audit_entity_attachments audit_entity_attachments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_entity_attachments
    ADD CONSTRAINT audit_entity_attachments_pkey PRIMARY KEY (id);
--
-- Name: audit_entity_notes audit_entity_notes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_entity_notes
    ADD CONSTRAINT audit_entity_notes_pkey PRIMARY KEY (id);
--
-- Name: audit_entity_risk_score audit_entity_risk_score_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_entity_risk_score
    ADD CONSTRAINT audit_entity_risk_score_pkey PRIMARY KEY (id);
--
-- Name: audit_findings audit_findings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_findings
    ADD CONSTRAINT audit_findings_pkey PRIMARY KEY (id);
--
-- Name: audit_log_entries audit_log_entries_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_log_entries
    ADD CONSTRAINT audit_log_entries_pkey PRIMARY KEY (id);
--
-- Name: audit_reports audit_reports_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_reports
    ADD CONSTRAINT audit_reports_pkey PRIMARY KEY (id);
--
-- Name: audit_run_attachments audit_run_attachments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_run_attachments
    ADD CONSTRAINT audit_run_attachments_pkey PRIMARY KEY (id);
--
-- Name: audit_run_notes audit_run_notes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_run_notes
    ADD CONSTRAINT audit_run_notes_pkey PRIMARY KEY (id);
--
-- Name: audit_runs audit_runs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_runs
    ADD CONSTRAINT audit_runs_pkey PRIMARY KEY (id);
--
-- Name: automation_rules automation_rules_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.automation_rules
    ADD CONSTRAINT automation_rules_pkey PRIMARY KEY (id);
--
-- Name: benefits_enrollments benefits_enrollments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.benefits_enrollments
    ADD CONSTRAINT benefits_enrollments_pkey PRIMARY KEY (id);
--
-- Name: billing_cycles billing_cycles_client_id_cycle_period_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.billing_cycles
    ADD CONSTRAINT billing_cycles_client_id_cycle_period_key UNIQUE (client_id, cycle_period);
--
-- Name: billing_cycles billing_cycles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.billing_cycles
    ADD CONSTRAINT billing_cycles_pkey PRIMARY KEY (id);
--
-- Name: billing_items billing_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.billing_items
    ADD CONSTRAINT billing_items_pkey PRIMARY KEY (billing_item_id);
--
-- Name: bond_audit_records bond_audit_records_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.bond_audit_records
    ADD CONSTRAINT bond_audit_records_pkey PRIMARY KEY (id);
--
-- Name: bond_audit_results bond_audit_results_audit_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.bond_audit_results
    ADD CONSTRAINT bond_audit_results_audit_id_key UNIQUE (audit_id);
--
-- Name: bond_audit_results bond_audit_results_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.bond_audit_results
    ADD CONSTRAINT bond_audit_results_pkey PRIMARY KEY (id);
--
-- Name: bond_audits bond_audits_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.bond_audits
    ADD CONSTRAINT bond_audits_pkey PRIMARY KEY (id);
--
-- Name: bond_requirements_config bond_requirements_config_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.bond_requirements_config
    ADD CONSTRAINT bond_requirements_config_pkey PRIMARY KEY (id);
--
-- Name: bsa_audit_attachments bsa_audit_attachments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.bsa_audit_attachments
    ADD CONSTRAINT bsa_audit_attachments_pkey PRIMARY KEY (id);
--
-- Name: bsa_audit_comments bsa_audit_comments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.bsa_audit_comments
    ADD CONSTRAINT bsa_audit_comments_pkey PRIMARY KEY (id);
--
-- Name: bsa_audit_history bsa_audit_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.bsa_audit_history
    ADD CONSTRAINT bsa_audit_history_pkey PRIMARY KEY (id);
--
-- Name: bsa_audit_inputs bsa_audit_inputs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.bsa_audit_inputs
    ADD CONSTRAINT bsa_audit_inputs_pkey PRIMARY KEY (id);
--
-- Name: bsa_audits bsa_audits_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.bsa_audits
    ADD CONSTRAINT bsa_audits_pkey PRIMARY KEY (id);
--
-- Name: calendar_events calendar_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.calendar_events
    ADD CONSTRAINT calendar_events_pkey PRIMARY KEY (id);
--
-- Name: cascade_trigger_log cascade_trigger_log_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.cascade_trigger_log
    ADD CONSTRAINT cascade_trigger_log_pkey PRIMARY KEY (id);
--
-- Name: cascade_trigger_rules cascade_trigger_rules_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.cascade_trigger_rules
    ADD CONSTRAINT cascade_trigger_rules_pkey PRIMARY KEY (id);
--
-- Name: checklist_items checklist_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.checklist_items
    ADD CONSTRAINT checklist_items_pkey PRIMARY KEY (id);
--
-- Name: client_ala_carte_services client_ala_carte_services_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_ala_carte_services
    ADD CONSTRAINT client_ala_carte_services_pkey PRIMARY KEY (id);
--
-- Name: client_branches client_branches_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_branches
    ADD CONSTRAINT client_branches_pkey PRIMARY KEY (id);
--
-- Name: client_branding_assets client_branding_assets_dba_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_branding_assets
    ADD CONSTRAINT client_branding_assets_dba_id_key UNIQUE (dba_id);
--
-- Name: client_branding_assets client_branding_assets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_branding_assets
    ADD CONSTRAINT client_branding_assets_pkey PRIMARY KEY (id);
--
-- Name: client_branding client_branding_client_id_unique; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_branding
    ADD CONSTRAINT client_branding_client_id_unique UNIQUE (client_id);
--
-- Name: client_branding client_branding_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_branding
    ADD CONSTRAINT client_branding_pkey PRIMARY KEY (id);
--
-- Name: client_contacts client_contacts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_contacts
    ADD CONSTRAINT client_contacts_pkey PRIMARY KEY (id);
--
-- Name: client_credentials client_credentials_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_credentials
    ADD CONSTRAINT client_credentials_pkey PRIMARY KEY (id);
--
-- Name: client_dbas client_dbas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_dbas
    ADD CONSTRAINT client_dbas_pkey PRIMARY KEY (id);
--
-- Name: client_documents client_documents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_documents
    ADD CONSTRAINT client_documents_pkey PRIMARY KEY (id);
--
-- Name: client_invitations client_invitations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_invitations
    ADD CONSTRAINT client_invitations_pkey PRIMARY KEY (id);
--
-- Name: client_invitations client_invitations_token_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_invitations
    ADD CONSTRAINT client_invitations_token_key UNIQUE (token);
--
-- Name: client_licensing_settings client_licensing_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_licensing_settings
    ADD CONSTRAINT client_licensing_settings_pkey PRIMARY KEY (client_id);
--
-- Name: client_lifecycle_events client_lifecycle_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_lifecycle_events
    ADD CONSTRAINT client_lifecycle_events_pkey PRIMARY KEY (id);
--
-- Name: client_notes client_notes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_notes
    ADD CONSTRAINT client_notes_pkey PRIMARY KEY (id);
--
-- Name: client_onboarding_steps client_onboarding_steps_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_onboarding_steps
    ADD CONSTRAINT client_onboarding_steps_pkey PRIMARY KEY (id);
--
-- Name: client_policy_answers client_policy_answers_client_id_question_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_policy_answers
    ADD CONSTRAINT client_policy_answers_client_id_question_code_key UNIQUE (client_id, question_code);
--
-- Name: client_policy_answers client_policy_answers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_policy_answers
    ADD CONSTRAINT client_policy_answers_pkey PRIMARY KEY (id);
--
-- Name: client_policy_documents client_policy_documents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_policy_documents
    ADD CONSTRAINT client_policy_documents_pkey PRIMARY KEY (id);
--
-- Name: client_policy_packages client_policy_packages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_policy_packages
    ADD CONSTRAINT client_policy_packages_pkey PRIMARY KEY (id);
--
-- Name: client_service_levels client_service_levels_client_id_service_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_service_levels
    ADD CONSTRAINT client_service_levels_client_id_service_name_key UNIQUE (client_id, service_name);
--
-- Name: client_service_levels client_service_levels_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_service_levels
    ADD CONSTRAINT client_service_levels_pkey PRIMARY KEY (id);
--
-- Name: client_services client_services_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_services
    ADD CONSTRAINT client_services_pkey PRIMARY KEY (id);
--
-- Name: client_team_assignments client_team_assignments_client_user_role_unique; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_team_assignments
    ADD CONSTRAINT client_team_assignments_client_user_role_unique UNIQUE (client_id, user_id, role);
--
-- Name: client_team_assignments client_team_assignments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_team_assignments
    ADD CONSTRAINT client_team_assignments_pkey PRIMARY KEY (id);
--
-- Name: client_teams client_teams_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_teams
    ADD CONSTRAINT client_teams_pkey PRIMARY KEY (id);
--
-- Name: client_vendors client_vendors_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_vendors
    ADD CONSTRAINT client_vendors_pkey PRIMARY KEY (id);
--
-- Name: clients clients_clerk_org_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.clients
    ADD CONSTRAINT clients_clerk_org_id_key UNIQUE (clerk_org_id);
--
-- Name: clients clients_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.clients
    ADD CONSTRAINT clients_pkey PRIMARY KEY (id);
--
-- Name: clients clients_stripe_customer_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.clients
    ADD CONSTRAINT clients_stripe_customer_id_key UNIQUE (stripe_customer_id);
--
-- Name: closed_loans closed_loans_audit_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.closed_loans
    ADD CONSTRAINT closed_loans_audit_id_key UNIQUE (audit_id);
--
-- Name: closed_loans closed_loans_client_loan_unique; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.closed_loans
    ADD CONSTRAINT closed_loans_client_loan_unique UNIQUE (client_id, loan_number);
--
-- Name: closed_loans closed_loans_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.closed_loans
    ADD CONSTRAINT closed_loans_pkey PRIMARY KEY (id);
--
-- Name: cms_index cms_index_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.cms_index
    ADD CONSTRAINT cms_index_pkey PRIMARY KEY (id);
--
-- Name: cogs_rules cogs_rules_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.cogs_rules
    ADD CONSTRAINT cogs_rules_pkey PRIMARY KEY (id);
--
-- Name: cogs_rules cogs_rules_state_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.cogs_rules
    ADD CONSTRAINT cogs_rules_state_code_key UNIQUE (state_code);
--
-- Name: company_license_events company_license_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.company_license_events
    ADD CONSTRAINT company_license_events_pkey PRIMARY KEY (id);
--
-- Name: company_license_order_activities company_license_order_activities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.company_license_order_activities
    ADD CONSTRAINT company_license_order_activities_pkey PRIMARY KEY (id);
--
-- Name: company_license_order_checklist_items company_license_order_checklist_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.company_license_order_checklist_items
    ADD CONSTRAINT company_license_order_checklist_items_pkey PRIMARY KEY (id);
--
-- Name: company_license_order_documents company_license_order_documents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.company_license_order_documents
    ADD CONSTRAINT company_license_order_documents_pkey PRIMARY KEY (id);
--
-- Name: company_license_orders company_license_orders_client_state_license_unique; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.company_license_orders
    ADD CONSTRAINT company_license_orders_client_state_license_unique UNIQUE (client_id, state, license_name);
--
-- Name: company_license_orders company_license_orders_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.company_license_orders
    ADD CONSTRAINT company_license_orders_pkey PRIMARY KEY (id);
--
-- Name: company_licenses company_licenses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.company_licenses
    ADD CONSTRAINT company_licenses_pkey PRIMARY KEY (id);
--
-- Name: company_policies company_policies_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.company_policies
    ADD CONSTRAINT company_policies_pkey PRIMARY KEY (id);
--
-- Name: compensation_history compensation_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.compensation_history
    ADD CONSTRAINT compensation_history_pkey PRIMARY KEY (id);
--
-- Name: complaint_audit_documents complaint_audit_documents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.complaint_audit_documents
    ADD CONSTRAINT complaint_audit_documents_pkey PRIMARY KEY (id);
--
-- Name: complaint_audit_findings complaint_audit_findings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.complaint_audit_findings
    ADD CONSTRAINT complaint_audit_findings_pkey PRIMARY KEY (id);
--
-- Name: complaint_audit_governance complaint_audit_governance_audit_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.complaint_audit_governance
    ADD CONSTRAINT complaint_audit_governance_audit_id_key UNIQUE (audit_id);
--
-- Name: complaint_audit_governance complaint_audit_governance_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.complaint_audit_governance
    ADD CONSTRAINT complaint_audit_governance_pkey PRIMARY KEY (id);
--
-- Name: complaint_audit_items complaint_audit_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.complaint_audit_items
    ADD CONSTRAINT complaint_audit_items_pkey PRIMARY KEY (id);
--
-- Name: complaint_audits complaint_audits_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.complaint_audits
    ADD CONSTRAINT complaint_audits_pkey PRIMARY KEY (id);
--
-- Name: compliance_alert_recipients compliance_alert_recipients_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.compliance_alert_recipients
    ADD CONSTRAINT compliance_alert_recipients_pkey PRIMARY KEY (id);
--
-- Name: compliance_alert_templates compliance_alert_templates_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.compliance_alert_templates
    ADD CONSTRAINT compliance_alert_templates_pkey PRIMARY KEY (id);
--
-- Name: compliance_alerts compliance_alerts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.compliance_alerts
    ADD CONSTRAINT compliance_alerts_pkey PRIMARY KEY (id);
--
-- Name: compliance_feed_items compliance_feed_items_content_hash_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.compliance_feed_items
    ADD CONSTRAINT compliance_feed_items_content_hash_key UNIQUE (content_hash);
--
-- Name: compliance_feed_items compliance_feed_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.compliance_feed_items
    ADD CONSTRAINT compliance_feed_items_pkey PRIMARY KEY (id);
--
-- Name: compliance_feed_sources compliance_feed_sources_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.compliance_feed_sources
    ADD CONSTRAINT compliance_feed_sources_pkey PRIMARY KEY (id);
--
-- Name: compliance_huddle_action_items compliance_huddle_action_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.compliance_huddle_action_items
    ADD CONSTRAINT compliance_huddle_action_items_pkey PRIMARY KEY (id);
--
-- Name: compliance_huddle_agenda_topics compliance_huddle_agenda_topics_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.compliance_huddle_agenda_topics
    ADD CONSTRAINT compliance_huddle_agenda_topics_pkey PRIMARY KEY (id);
--
-- Name: compliance_huddle_attachments compliance_huddle_attachments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.compliance_huddle_attachments
    ADD CONSTRAINT compliance_huddle_attachments_pkey PRIMARY KEY (id);
--
-- Name: compliance_huddle_linked_items compliance_huddle_linked_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.compliance_huddle_linked_items
    ADD CONSTRAINT compliance_huddle_linked_items_pkey PRIMARY KEY (id);
--
-- Name: compliance_huddle_meetings compliance_huddle_meetings_fireflies_meeting_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.compliance_huddle_meetings
    ADD CONSTRAINT compliance_huddle_meetings_fireflies_meeting_id_key UNIQUE (fireflies_meeting_id);
--
-- Name: compliance_huddle_meetings compliance_huddle_meetings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.compliance_huddle_meetings
    ADD CONSTRAINT compliance_huddle_meetings_pkey PRIMARY KEY (id);
--
-- Name: consumer_complaint_documents consumer_complaint_documents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.consumer_complaint_documents
    ADD CONSTRAINT consumer_complaint_documents_pkey PRIMARY KEY (id);
--
-- Name: consumer_complaint_logs consumer_complaint_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.consumer_complaint_logs
    ADD CONSTRAINT consumer_complaint_logs_pkey PRIMARY KEY (id);
--
-- Name: consumer_complaints consumer_complaints_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.consumer_complaints
    ADD CONSTRAINT consumer_complaints_pkey PRIMARY KEY (id);
--
-- Name: contracts contracts_client_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.contracts
    ADD CONSTRAINT contracts_client_id_key UNIQUE (client_id);
--
-- Name: contracts contracts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.contracts
    ADD CONSTRAINT contracts_pkey PRIMARY KEY (id);
--
-- Name: control_persons control_persons_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.control_persons
    ADD CONSTRAINT control_persons_pkey PRIMARY KEY (id);
--
-- Name: corrective_actions corrective_actions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.corrective_actions
    ADD CONSTRAINT corrective_actions_pkey PRIMARY KEY (id);
--
-- Name: dba_registration_records dba_registration_records_dba_team_id_state_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.dba_registration_records
    ADD CONSTRAINT dba_registration_records_dba_team_id_state_key UNIQUE (dba_team_id, state);
--
-- Name: dba_registration_records dba_registration_records_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.dba_registration_records
    ADD CONSTRAINT dba_registration_records_pkey PRIMARY KEY (id);
--
-- Name: dba_registrations dba_registrations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.dba_registrations
    ADD CONSTRAINT dba_registrations_pkey PRIMARY KEY (id);
--
-- Name: dba_teams dba_teams_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.dba_teams
    ADD CONSTRAINT dba_teams_pkey PRIMARY KEY (id);
--
-- Name: elite_pricing elite_pricing_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.elite_pricing
    ADD CONSTRAINT elite_pricing_pkey PRIMARY KEY (id);
--
-- Name: email_messages email_messages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.email_messages
    ADD CONSTRAINT email_messages_pkey PRIMARY KEY (id);
--
-- Name: email_threads email_threads_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.email_threads
    ADD CONSTRAINT email_threads_pkey PRIMARY KEY (id);
--
-- Name: employee_checklists employee_checklists_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.employee_checklists
    ADD CONSTRAINT employee_checklists_pkey PRIMARY KEY (id);
--
-- Name: employees employees_employee_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.employees
    ADD CONSTRAINT employees_employee_id_key UNIQUE (employee_id);
--
-- Name: employees employees_employment_agreement_document_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.employees
    ADD CONSTRAINT employees_employment_agreement_document_id_key UNIQUE (employment_agreement_document_id);
--
-- Name: employees employees_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.employees
    ADD CONSTRAINT employees_pkey PRIMARY KEY (id);
--
-- Name: employees employees_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.employees
    ADD CONSTRAINT employees_user_id_key UNIQUE (user_id);
--
-- Name: exam_attachments exam_attachments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.exam_attachments
    ADD CONSTRAINT exam_attachments_pkey PRIMARY KEY (id);
--
-- Name: exam_findings exam_findings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.exam_findings
    ADD CONSTRAINT exam_findings_pkey PRIMARY KEY (id);
--
-- Name: exam_milestones exam_milestones_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.exam_milestones
    ADD CONSTRAINT exam_milestones_pkey PRIMARY KEY (id);
--
-- Name: exam_remediation_documents exam_remediation_documents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.exam_remediation_documents
    ADD CONSTRAINT exam_remediation_documents_pkey PRIMARY KEY (id);
--
-- Name: exam_remediations exam_remediations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.exam_remediations
    ADD CONSTRAINT exam_remediations_pkey PRIMARY KEY (id);
--
-- Name: examinations examinations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.examinations
    ADD CONSTRAINT examinations_pkey PRIMARY KEY (id);
--
-- Name: filing_queue filing_queue_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.filing_queue
    ADD CONSTRAINT filing_queue_pkey PRIMARY KEY (queue_item_id);
--
-- Name: filing_requests filing_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.filing_requests
    ADD CONSTRAINT filing_requests_pkey PRIMARY KEY (filing_request_id);
--
-- Name: fireflies_unmatched_meetings fireflies_unmatched_meetings_fireflies_meeting_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.fireflies_unmatched_meetings
    ADD CONSTRAINT fireflies_unmatched_meetings_fireflies_meeting_id_key UNIQUE (fireflies_meeting_id);
--
-- Name: fireflies_unmatched_meetings fireflies_unmatched_meetings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.fireflies_unmatched_meetings
    ADD CONSTRAINT fireflies_unmatched_meetings_pkey PRIMARY KEY (id);
--
-- Name: forms_resource_documents forms_resource_documents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.forms_resource_documents
    ADD CONSTRAINT forms_resource_documents_pkey PRIMARY KEY (id);
--
-- Name: health_score_snapshots health_score_snapshots_client_id_snapshot_date_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.health_score_snapshots
    ADD CONSTRAINT health_score_snapshots_client_id_snapshot_date_key UNIQUE (client_id, snapshot_date);
--
-- Name: health_score_snapshots health_score_snapshots_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.health_score_snapshots
    ADD CONSTRAINT health_score_snapshots_pkey PRIMARY KEY (id);
--
-- Name: hr_benefits_enrollments hr_benefits_enrollments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.hr_benefits_enrollments
    ADD CONSTRAINT hr_benefits_enrollments_pkey PRIMARY KEY (id);
--
-- Name: hr_checklist_items hr_checklist_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.hr_checklist_items
    ADD CONSTRAINT hr_checklist_items_pkey PRIMARY KEY (id);
--
-- Name: hr_checklists hr_checklists_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.hr_checklists
    ADD CONSTRAINT hr_checklists_pkey PRIMARY KEY (id);
--
-- Name: hr_compensation hr_compensation_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.hr_compensation
    ADD CONSTRAINT hr_compensation_pkey PRIMARY KEY (id);
--
-- Name: hr_documents hr_documents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.hr_documents
    ADD CONSTRAINT hr_documents_pkey PRIMARY KEY (id);
--
-- Name: hr_employees hr_employees_employee_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.hr_employees
    ADD CONSTRAINT hr_employees_employee_id_key UNIQUE (employee_id);
--
-- Name: hr_employees hr_employees_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.hr_employees
    ADD CONSTRAINT hr_employees_pkey PRIMARY KEY (id);
--
-- Name: hr_pto_balances hr_pto_balances_employee_id_pto_type_year_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.hr_pto_balances
    ADD CONSTRAINT hr_pto_balances_employee_id_pto_type_year_key UNIQUE (employee_id, pto_type, year);
--
-- Name: hr_pto_balances hr_pto_balances_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.hr_pto_balances
    ADD CONSTRAINT hr_pto_balances_pkey PRIMARY KEY (id);
--
-- Name: hr_pto_requests hr_pto_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.hr_pto_requests
    ADD CONSTRAINT hr_pto_requests_pkey PRIMARY KEY (id);
--
-- Name: hr_time_entries hr_time_entries_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.hr_time_entries
    ADD CONSTRAINT hr_time_entries_pkey PRIMARY KEY (id);
--
-- Name: i9_audit_corrections i9_audit_corrections_issue_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.i9_audit_corrections
    ADD CONSTRAINT i9_audit_corrections_issue_id_key UNIQUE (issue_id);
--
-- Name: i9_audit_corrections i9_audit_corrections_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.i9_audit_corrections
    ADD CONSTRAINT i9_audit_corrections_pkey PRIMARY KEY (id);
--
-- Name: i9_audit_documents i9_audit_documents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.i9_audit_documents
    ADD CONSTRAINT i9_audit_documents_pkey PRIMARY KEY (id);
--
-- Name: i9_audit_governance i9_audit_governance_audit_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.i9_audit_governance
    ADD CONSTRAINT i9_audit_governance_audit_id_key UNIQUE (audit_id);
--
-- Name: i9_audit_governance i9_audit_governance_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.i9_audit_governance
    ADD CONSTRAINT i9_audit_governance_pkey PRIMARY KEY (id);
--
-- Name: i9_audit_issues i9_audit_issues_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.i9_audit_issues
    ADD CONSTRAINT i9_audit_issues_pkey PRIMARY KEY (id);
--
-- Name: i9_audit_items i9_audit_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.i9_audit_items
    ADD CONSTRAINT i9_audit_items_pkey PRIMARY KEY (id);
--
-- Name: i9_audits i9_audits_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.i9_audits
    ADD CONSTRAINT i9_audits_pkey PRIMARY KEY (id);
--
-- Name: client_ala_carte_services idx_client_ala_carte_services_unique; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_ala_carte_services
    ADD CONSTRAINT idx_client_ala_carte_services_unique UNIQUE (client_id, service_key);
--
-- Name: client_services idx_client_services_unique; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_services
    ADD CONSTRAINT idx_client_services_unique UNIQUE (client_id, service_id);
--
-- Name: lms_training_courses idx_lms_training_courses_client_talentlms; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lms_training_courses
    ADD CONSTRAINT idx_lms_training_courses_client_talentlms UNIQUE (client_id, talentlms_course_id);
--
-- Name: lms_training_metrics idx_lms_training_metrics_client_unique; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lms_training_metrics
    ADD CONSTRAINT idx_lms_training_metrics_client_unique UNIQUE (client_id);
--
-- Name: lms_training_progress idx_lms_training_progress_unique; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lms_training_progress
    ADD CONSTRAINT idx_lms_training_progress_unique UNIQUE (client_id, talentlms_user_id, talentlms_course_id);
--
-- Name: lms_training_users idx_lms_training_users_client_talentlms; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lms_training_users
    ADD CONSTRAINT idx_lms_training_users_client_talentlms UNIQUE (client_id, talentlms_user_id);
--
-- Name: pto_balances idx_pto_balances_employee_year_unique; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.pto_balances
    ADD CONSTRAINT idx_pto_balances_employee_year_unique UNIQUE (employee_id, year);
--
-- Name: regulatory_intelligence_tags idx_regulatory_intelligence_tags_unique; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.regulatory_intelligence_tags
    ADD CONSTRAINT idx_regulatory_intelligence_tags_unique UNIQUE (intelligence_id, tag);
--
-- Name: time_entries idx_time_entries_employee_week_unique; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.time_entries
    ADD CONSTRAINT idx_time_entries_employee_week_unique UNIQUE (employee_id, week_start_date);
--
-- Name: invitations invitations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.invitations
    ADD CONSTRAINT invitations_pkey PRIMARY KEY (id);
--
-- Name: invitations invitations_token_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.invitations
    ADD CONSTRAINT invitations_token_key UNIQUE (token);
--
-- Name: invoices invoices_invoice_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_invoice_number_key UNIQUE (invoice_number);
--
-- Name: invoices invoices_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_pkey PRIMARY KEY (invoice_id);
--
-- Name: jwks_cache jwks_cache_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.jwks_cache
    ADD CONSTRAINT jwks_cache_pkey PRIMARY KEY (id);
--
-- Name: jwks_cache jwks_cache_pool_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.jwks_cache
    ADD CONSTRAINT jwks_cache_pool_id_key UNIQUE (pool_id);
--
-- Name: lead_activities lead_activities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lead_activities
    ADD CONSTRAINT lead_activities_pkey PRIMARY KEY (id);
--
-- Name: lead_attachments lead_attachments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lead_attachments
    ADD CONSTRAINT lead_attachments_pkey PRIMARY KEY (id);
--
-- Name: lead_meetings lead_meetings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lead_meetings
    ADD CONSTRAINT lead_meetings_pkey PRIMARY KEY (id);
--
-- Name: lead_notes lead_notes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lead_notes
    ADD CONSTRAINT lead_notes_pkey PRIMARY KEY (id);
--
-- Name: lead_research_cache lead_research_cache_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lead_research_cache
    ADD CONSTRAINT lead_research_cache_pkey PRIMARY KEY (id);
--
-- Name: leads leads_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.leads
    ADD CONSTRAINT leads_pkey PRIMARY KEY (id);
--
-- Name: license_item_title_pattern license_item_title_pattern_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.license_item_title_pattern
    ADD CONSTRAINT license_item_title_pattern_pkey PRIMARY KEY (id);
--
-- Name: license_item_type_config license_item_type_config_item_type_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.license_item_type_config
    ADD CONSTRAINT license_item_type_config_item_type_key UNIQUE (item_type);
--
-- Name: license_item_type_config license_item_type_config_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.license_item_type_config
    ADD CONSTRAINT license_item_type_config_pkey PRIMARY KEY (id);
--
-- Name: license_notes license_notes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.license_notes
    ADD CONSTRAINT license_notes_pkey PRIMARY KEY (id);
--
-- Name: license_requirements license_requirements_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.license_requirements
    ADD CONSTRAINT license_requirements_pkey PRIMARY KEY (id);
--
-- Name: license_requirements license_requirements_state_license_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.license_requirements
    ADD CONSTRAINT license_requirements_state_license_name_key UNIQUE (state, license_name);
--
-- Name: licensing_programs licensing_programs_client_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.licensing_programs
    ADD CONSTRAINT licensing_programs_client_id_key UNIQUE (client_id);
--
-- Name: licensing_programs licensing_programs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.licensing_programs
    ADD CONSTRAINT licensing_programs_pkey PRIMARY KEY (id);
--
-- Name: lms_training_courses lms_training_courses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lms_training_courses
    ADD CONSTRAINT lms_training_courses_pkey PRIMARY KEY (id);
--
-- Name: lms_training_metrics lms_training_metrics_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lms_training_metrics
    ADD CONSTRAINT lms_training_metrics_pkey PRIMARY KEY (id);
--
-- Name: lms_training_progress lms_training_progress_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lms_training_progress
    ADD CONSTRAINT lms_training_progress_pkey PRIMARY KEY (id);
--
-- Name: lms_training_sync_log lms_training_sync_log_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lms_training_sync_log
    ADD CONSTRAINT lms_training_sync_log_pkey PRIMARY KEY (id);
--
-- Name: lms_training_users lms_training_users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lms_training_users
    ADD CONSTRAINT lms_training_users_pkey PRIMARY KEY (id);
--
-- Name: lo_band_pricing lo_band_pricing_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lo_band_pricing
    ADD CONSTRAINT lo_band_pricing_pkey PRIMARY KEY (band);
--
-- Name: lo_comp_audit_documents lo_comp_audit_documents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lo_comp_audit_documents
    ADD CONSTRAINT lo_comp_audit_documents_pkey PRIMARY KEY (id);
--
-- Name: lo_comp_audit_findings lo_comp_audit_findings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lo_comp_audit_findings
    ADD CONSTRAINT lo_comp_audit_findings_pkey PRIMARY KEY (id);
--
-- Name: lo_comp_audit_loans lo_comp_audit_loans_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lo_comp_audit_loans
    ADD CONSTRAINT lo_comp_audit_loans_pkey PRIMARY KEY (id);
--
-- Name: lo_comp_audits lo_comp_audits_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lo_comp_audits
    ADD CONSTRAINT lo_comp_audits_pkey PRIMARY KEY (id);
--
-- Name: lo_comp_comp_events lo_comp_comp_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lo_comp_comp_events
    ADD CONSTRAINT lo_comp_comp_events_pkey PRIMARY KEY (id);
--
-- Name: loan_audit_attachments loan_audit_attachments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.loan_audit_attachments
    ADD CONSTRAINT loan_audit_attachments_pkey PRIMARY KEY (id);
--
-- Name: loan_audit_audit_trail loan_audit_audit_trail_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.loan_audit_audit_trail
    ADD CONSTRAINT loan_audit_audit_trail_pkey PRIMARY KEY (id);
--
-- Name: loan_audit_checklist_items loan_audit_checklist_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.loan_audit_checklist_items
    ADD CONSTRAINT loan_audit_checklist_items_pkey PRIMARY KEY (id);
--
-- Name: loan_audit_cycle_responses loan_audit_cycle_responses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.loan_audit_cycle_responses
    ADD CONSTRAINT loan_audit_cycle_responses_pkey PRIMARY KEY (id);
--
-- Name: loan_audit_cycles loan_audit_cycles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.loan_audit_cycles
    ADD CONSTRAINT loan_audit_cycles_pkey PRIMARY KEY (id);
--
-- Name: loan_audit_findings loan_audit_findings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.loan_audit_findings
    ADD CONSTRAINT loan_audit_findings_pkey PRIMARY KEY (id);
--
-- Name: loan_audits loan_audits_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.loan_audits
    ADD CONSTRAINT loan_audits_pkey PRIMARY KEY (id);
--
-- Name: mcr_filing_activities mcr_filing_activities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mcr_filing_activities
    ADD CONSTRAINT mcr_filing_activities_pkey PRIMARY KEY (id);
--
-- Name: mcr_filing_attachments mcr_filing_attachments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mcr_filing_attachments
    ADD CONSTRAINT mcr_filing_attachments_pkey PRIMARY KEY (id);
--
-- Name: mcr_filings mcr_filings_period_state_license_unique; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mcr_filings
    ADD CONSTRAINT mcr_filings_period_state_license_unique UNIQUE (period_id, state_code, license_id);
--
-- Name: mcr_filings mcr_filings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mcr_filings
    ADD CONSTRAINT mcr_filings_pkey PRIMARY KEY (id);
--
-- Name: mcr_periods mcr_periods_client_year_quarter_unique; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mcr_periods
    ADD CONSTRAINT mcr_periods_client_year_quarter_unique UNIQUE (client_id, year, quarter);
--
-- Name: mcr_periods mcr_periods_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mcr_periods
    ADD CONSTRAINT mcr_periods_pkey PRIMARY KEY (id);
--
-- Name: mcr_state_filing_config mcr_state_filing_config_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mcr_state_filing_config
    ADD CONSTRAINT mcr_state_filing_config_pkey PRIMARY KEY (id);
--
-- Name: microsoft_oauth_tokens microsoft_oauth_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.microsoft_oauth_tokens
    ADD CONSTRAINT microsoft_oauth_tokens_pkey PRIMARY KEY (id);
--
-- Name: misc_filing_rules misc_filing_rules_filing_type_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.misc_filing_rules
    ADD CONSTRAINT misc_filing_rules_filing_type_key UNIQUE (filing_type);
--
-- Name: misc_filing_rules misc_filing_rules_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.misc_filing_rules
    ADD CONSTRAINT misc_filing_rules_pkey PRIMARY KEY (id);
--
-- Name: mlo_costs mlo_costs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mlo_costs
    ADD CONSTRAINT mlo_costs_pkey PRIMARY KEY (id);
--
-- Name: mlo_costs mlo_costs_state_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mlo_costs
    ADD CONSTRAINT mlo_costs_state_key UNIQUE (state);
--
-- Name: mlo_licensing_order_activities mlo_licensing_order_activities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mlo_licensing_order_activities
    ADD CONSTRAINT mlo_licensing_order_activities_pkey PRIMARY KEY (id);
--
-- Name: mlo_licensing_order_documents mlo_licensing_order_documents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mlo_licensing_order_documents
    ADD CONSTRAINT mlo_licensing_order_documents_pkey PRIMARY KEY (id);
--
-- Name: mlo_licensing_orders mlo_licensing_orders_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mlo_licensing_orders
    ADD CONSTRAINT mlo_licensing_orders_pkey PRIMARY KEY (id);
--
-- Name: mlo_persons mlo_persons_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mlo_persons
    ADD CONSTRAINT mlo_persons_pkey PRIMARY KEY (id);
--
-- Name: mlo_state_licenses mlo_state_licenses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mlo_state_licenses
    ADD CONSTRAINT mlo_state_licenses_pkey PRIMARY KEY (id);
--
-- Name: mlo_training_records mlo_training_records_client_id_mlo_id_training_year_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mlo_training_records
    ADD CONSTRAINT mlo_training_records_client_id_mlo_id_training_year_key UNIQUE (client_id, mlo_id, training_year);
--
-- Name: mlo_training_records mlo_training_records_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mlo_training_records
    ADD CONSTRAINT mlo_training_records_pkey PRIMARY KEY (id);
--
-- Name: nmls_cascade_pending nmls_cascade_pending_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.nmls_cascade_pending
    ADD CONSTRAINT nmls_cascade_pending_pkey PRIMARY KEY (id);
--
-- Name: nmls_company_license_items nmls_company_license_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.nmls_company_license_items
    ADD CONSTRAINT nmls_company_license_items_pkey PRIMARY KEY (id);
--
-- Name: nmls_import_log nmls_import_log_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.nmls_import_log
    ADD CONSTRAINT nmls_import_log_pkey PRIMARY KEY (id);
--
-- Name: nmls_import_snapshot nmls_import_snapshot_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.nmls_import_snapshot
    ADD CONSTRAINT nmls_import_snapshot_pkey PRIMARY KEY (id);
--
-- Name: nmls_individual_license_items nmls_individual_license_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.nmls_individual_license_items
    ADD CONSTRAINT nmls_individual_license_items_pkey PRIMARY KEY (id);
--
-- Name: nmls_license_items nmls_license_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.nmls_license_items
    ADD CONSTRAINT nmls_license_items_pkey PRIMARY KEY (id);
--
-- Name: nmls_status_history nmls_status_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.nmls_status_history
    ADD CONSTRAINT nmls_status_history_pkey PRIMARY KEY (id);
--
-- Name: nmls_status_mapping nmls_status_mapping_nmls_status_raw_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.nmls_status_mapping
    ADD CONSTRAINT nmls_status_mapping_nmls_status_raw_key UNIQUE (nmls_status_raw);
--
-- Name: nmls_status_mapping nmls_status_mapping_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.nmls_status_mapping
    ADD CONSTRAINT nmls_status_mapping_pkey PRIMARY KEY (id);
--
-- Name: no_charge_rules no_charge_rules_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.no_charge_rules
    ADD CONSTRAINT no_charge_rules_pkey PRIMARY KEY (id);
--
-- Name: notification_preferences notification_preferences_client_id_alert_category_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.notification_preferences
    ADD CONSTRAINT notification_preferences_client_id_alert_category_key UNIQUE (client_id, alert_category);
--
-- Name: notification_preferences notification_preferences_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.notification_preferences
    ADD CONSTRAINT notification_preferences_pkey PRIMARY KEY (id);
--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);
--
-- Name: obligation_engine_log obligation_engine_log_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.obligation_engine_log
    ADD CONSTRAINT obligation_engine_log_pkey PRIMARY KEY (id);
--
-- Name: obligation_evidence obligation_evidence_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.obligation_evidence
    ADD CONSTRAINT obligation_evidence_pkey PRIMARY KEY (id);
--
-- Name: obligation_fulfillments obligation_fulfillments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.obligation_fulfillments
    ADD CONSTRAINT obligation_fulfillments_pkey PRIMARY KEY (id);
--
-- Name: obligation_playbook_map obligation_playbook_map_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.obligation_playbook_map
    ADD CONSTRAINT obligation_playbook_map_pkey PRIMARY KEY (id);
--
-- Name: obligation_status_history obligation_status_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.obligation_status_history
    ADD CONSTRAINT obligation_status_history_pkey PRIMARY KEY (id);
--
-- Name: obligation_templates obligation_templates_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.obligation_templates
    ADD CONSTRAINT obligation_templates_pkey PRIMARY KEY (id);
--
-- Name: obligations obligations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.obligations
    ADD CONSTRAINT obligations_pkey PRIMARY KEY (id);
--
-- Name: onboarding_templates onboarding_templates_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.onboarding_templates
    ADD CONSTRAINT onboarding_templates_pkey PRIMARY KEY (id);
--
-- Name: onboarding_templates onboarding_templates_template_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.onboarding_templates
    ADD CONSTRAINT onboarding_templates_template_name_key UNIQUE (template_name);
--
-- Name: organizations organizations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.organizations
    ADD CONSTRAINT organizations_pkey PRIMARY KEY (id);
--
-- Name: organizations organizations_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.organizations
    ADD CONSTRAINT organizations_slug_key UNIQUE (slug);
--
-- Name: people people_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.people
    ADD CONSTRAINT people_pkey PRIMARY KEY (id);
--
-- Name: policy_questions policy_questions_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.policy_questions
    ADD CONSTRAINT policy_questions_code_key UNIQUE (code);
--
-- Name: policy_questions policy_questions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.policy_questions
    ADD CONSTRAINT policy_questions_pkey PRIMARY KEY (id);
--
-- Name: policy_template_versions policy_template_versions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.policy_template_versions
    ADD CONSTRAINT policy_template_versions_pkey PRIMARY KEY (id);
--
-- Name: policy_template_versions policy_template_versions_template_id_version_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.policy_template_versions
    ADD CONSTRAINT policy_template_versions_template_id_version_number_key UNIQUE (template_id, version_number);
--
-- Name: policy_templates policy_templates_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.policy_templates
    ADD CONSTRAINT policy_templates_code_key UNIQUE (code);
--
-- Name: policy_templates policy_templates_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.policy_templates
    ADD CONSTRAINT policy_templates_pkey PRIMARY KEY (id);
--
-- Name: policy_warning_instances policy_warning_instances_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.policy_warning_instances
    ADD CONSTRAINT policy_warning_instances_pkey PRIMARY KEY (id);
--
-- Name: policy_warning_rules policy_warning_rules_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.policy_warning_rules
    ADD CONSTRAINT policy_warning_rules_pkey PRIMARY KEY (id);
--
-- Name: project_milestones project_milestones_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.project_milestones
    ADD CONSTRAINT project_milestones_pkey PRIMARY KEY (id);
--
-- Name: project_templates project_templates_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.project_templates
    ADD CONSTRAINT project_templates_pkey PRIMARY KEY (id);
--
-- Name: projects projects_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.projects
    ADD CONSTRAINT projects_pkey PRIMARY KEY (id);
--
-- Name: proof_of_value_reports proof_of_value_reports_client_id_report_period_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.proof_of_value_reports
    ADD CONSTRAINT proof_of_value_reports_client_id_report_period_key UNIQUE (client_id, report_period);
--
-- Name: proof_of_value_reports proof_of_value_reports_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.proof_of_value_reports
    ADD CONSTRAINT proof_of_value_reports_pkey PRIMARY KEY (id);
--
-- Name: pto_balances pto_balances_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.pto_balances
    ADD CONSTRAINT pto_balances_pkey PRIMARY KEY (id);
--
-- Name: pto_requests pto_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.pto_requests
    ADD CONSTRAINT pto_requests_pkey PRIMARY KEY (id);
--
-- Name: public_users public_users_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.public_users
    ADD CONSTRAINT public_users_email_key UNIQUE (email);
--
-- Name: public_users public_users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.public_users
    ADD CONSTRAINT public_users_pkey PRIMARY KEY (id);
--
-- Name: public_users public_users_username_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.public_users
    ADD CONSTRAINT public_users_username_key UNIQUE (username);
--
-- Name: qc_plans qc_plans_client_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.qc_plans
    ADD CONSTRAINT qc_plans_client_id_key UNIQUE (client_id);
--
-- Name: qc_plans qc_plans_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.qc_plans
    ADD CONSTRAINT qc_plans_pkey PRIMARY KEY (id);
--
-- Name: questionnaire_questions questionnaire_questions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.questionnaire_questions
    ADD CONSTRAINT questionnaire_questions_pkey PRIMARY KEY (id);
--
-- Name: questionnaire_responses questionnaire_responses_client_id_question_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.questionnaire_responses
    ADD CONSTRAINT questionnaire_responses_client_id_question_id_key UNIQUE (client_id, question_id);
--
-- Name: questionnaire_responses questionnaire_responses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.questionnaire_responses
    ADD CONSTRAINT questionnaire_responses_pkey PRIMARY KEY (id);
--
-- Name: ra_service_documents ra_service_documents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.ra_service_documents
    ADD CONSTRAINT ra_service_documents_pkey PRIMARY KEY (document_id);
--
-- Name: registered_agent_services registered_agent_services_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.registered_agent_services
    ADD CONSTRAINT registered_agent_services_pkey PRIMARY KEY (ra_service_id);
--
-- Name: registered_agents registered_agents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.registered_agents
    ADD CONSTRAINT registered_agents_pkey PRIMARY KEY (id);
--
-- Name: regulatory_actions regulatory_actions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.regulatory_actions
    ADD CONSTRAINT regulatory_actions_pkey PRIMARY KEY (id);
--
-- Name: regulatory_intelligence_documents regulatory_intelligence_documents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.regulatory_intelligence_documents
    ADD CONSTRAINT regulatory_intelligence_documents_pkey PRIMARY KEY (id);
--
-- Name: regulatory_intelligence regulatory_intelligence_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.regulatory_intelligence
    ADD CONSTRAINT regulatory_intelligence_pkey PRIMARY KEY (id);
--
-- Name: regulatory_intelligence_tags regulatory_intelligence_tags_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.regulatory_intelligence_tags
    ADD CONSTRAINT regulatory_intelligence_tags_pkey PRIMARY KEY (id);
--
-- Name: saved_views saved_views_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.saved_views
    ADD CONSTRAINT saved_views_pkey PRIMARY KEY (id);
--
-- Name: service_agreements service_agreements_client_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.service_agreements
    ADD CONSTRAINT service_agreements_client_id_key UNIQUE (client_id);
--
-- Name: service_agreements service_agreements_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.service_agreements
    ADD CONSTRAINT service_agreements_pkey PRIMARY KEY (id);
--
-- Name: service_order_activity_log service_order_activity_log_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.service_order_activity_log
    ADD CONSTRAINT service_order_activity_log_pkey PRIMARY KEY (id);
--
-- Name: service_order_notes service_order_notes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.service_order_notes
    ADD CONSTRAINT service_order_notes_pkey PRIMARY KEY (id);
--
-- Name: service_order service_order_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.service_order
    ADD CONSTRAINT service_order_pkey PRIMARY KEY (id);
--
-- Name: service_orders service_orders_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.service_orders
    ADD CONSTRAINT service_orders_pkey PRIMARY KEY (id);
--
-- Name: sos_filings sos_filings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.sos_filings
    ADD CONSTRAINT sos_filings_pkey PRIMARY KEY (id);
--
-- Name: state_agency_directory state_agency_directory_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.state_agency_directory
    ADD CONSTRAINT state_agency_directory_pkey PRIMARY KEY (id);
--
-- Name: state_agency_directory state_agency_directory_state_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.state_agency_directory
    ADD CONSTRAINT state_agency_directory_state_code_key UNIQUE (state_code);
--
-- Name: state_brick_mortar_requirements state_brick_mortar_requirements_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.state_brick_mortar_requirements
    ADD CONSTRAINT state_brick_mortar_requirements_pkey PRIMARY KEY (id);
--
-- Name: state_filing_activities state_filing_activities_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.state_filing_activities
    ADD CONSTRAINT state_filing_activities_pkey PRIMARY KEY (id);
--
-- Name: state_filing_attachments state_filing_attachments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.state_filing_attachments
    ADD CONSTRAINT state_filing_attachments_pkey PRIMARY KEY (id);
--
-- Name: state_filing_periods state_filing_periods_client_year_unique; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.state_filing_periods
    ADD CONSTRAINT state_filing_periods_client_year_unique UNIQUE (client_id, year);
--
-- Name: state_filing_periods state_filing_periods_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.state_filing_periods
    ADD CONSTRAINT state_filing_periods_pkey PRIMARY KEY (id);
--
-- Name: state_filings state_filings_period_license_unique; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.state_filings
    ADD CONSTRAINT state_filings_period_license_unique UNIQUE (period_id, license_name);
--
-- Name: state_filings state_filings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.state_filings
    ADD CONSTRAINT state_filings_pkey PRIMARY KEY (id);
--
-- Name: state_financial_obligations state_financial_obligations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.state_financial_obligations
    ADD CONSTRAINT state_financial_obligations_pkey PRIMARY KEY (id);
--
-- Name: state_license_requirements state_license_requirements_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.state_license_requirements
    ADD CONSTRAINT state_license_requirements_pkey PRIMARY KEY (id);
--
-- Name: state_license_requirements state_license_requirements_state_code_license_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.state_license_requirements
    ADD CONSTRAINT state_license_requirements_state_code_license_name_key UNIQUE (state_code, license_name);
--
-- Name: state_licensing_playbooks state_licensing_playbooks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.state_licensing_playbooks
    ADD CONSTRAINT state_licensing_playbooks_pkey PRIMARY KEY (id);
--
-- Name: state_licensing_playbooks state_licensing_playbooks_state_license_type_entity_level_o_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.state_licensing_playbooks
    ADD CONSTRAINT state_licensing_playbooks_state_license_type_entity_level_o_key UNIQUE (state, license_type, entity_level, order_type, version);
--
-- Name: state_rules state_rules_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.state_rules
    ADD CONSTRAINT state_rules_pkey PRIMARY KEY (id);
--
-- Name: state_rules state_rules_state_abbrev_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.state_rules
    ADD CONSTRAINT state_rules_state_abbrev_key UNIQUE (state_abbrev);
--
-- Name: state_setup_costs state_setup_costs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.state_setup_costs
    ADD CONSTRAINT state_setup_costs_pkey PRIMARY KEY (id);
--
-- Name: state_setup_costs state_setup_costs_state_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.state_setup_costs
    ADD CONSTRAINT state_setup_costs_state_key UNIQUE (state);
--
-- Name: stripe_processed_events stripe_processed_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.stripe_processed_events
    ADD CONSTRAINT stripe_processed_events_pkey PRIMARY KEY (id);
--
-- Name: support_ticket_comments support_ticket_comments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.support_ticket_comments
    ADD CONSTRAINT support_ticket_comments_pkey PRIMARY KEY (id);
--
-- Name: support_ticket_related_records support_ticket_related_record_ticket_id_related_type_relate_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.support_ticket_related_records
    ADD CONSTRAINT support_ticket_related_record_ticket_id_related_type_relate_key UNIQUE (ticket_id, related_type, related_id);
--
-- Name: support_ticket_related_records support_ticket_related_records_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.support_ticket_related_records
    ADD CONSTRAINT support_ticket_related_records_pkey PRIMARY KEY (id);
--
-- Name: support_tickets support_tickets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.support_tickets
    ADD CONSTRAINT support_tickets_pkey PRIMARY KEY (id);
--
-- Name: surety_bonds surety_bonds_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.surety_bonds
    ADD CONSTRAINT surety_bonds_pkey PRIMARY KEY (id);
--
-- Name: suspicious_activity_documents suspicious_activity_documents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.suspicious_activity_documents
    ADD CONSTRAINT suspicious_activity_documents_pkey PRIMARY KEY (id);
--
-- Name: suspicious_activity_logs suspicious_activity_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.suspicious_activity_logs
    ADD CONSTRAINT suspicious_activity_logs_pkey PRIMARY KEY (id);
--
-- Name: suspicious_activity_reports suspicious_activity_reports_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.suspicious_activity_reports
    ADD CONSTRAINT suspicious_activity_reports_pkey PRIMARY KEY (id);
--
-- Name: task_checklist_items task_checklist_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.task_checklist_items
    ADD CONSTRAINT task_checklist_items_pkey PRIMARY KEY (id);
--
-- Name: task_comments task_comments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.task_comments
    ADD CONSTRAINT task_comments_pkey PRIMARY KEY (id);
--
-- Name: task_watchers task_watchers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.task_watchers
    ADD CONSTRAINT task_watchers_pkey PRIMARY KEY (task_id, user_id);
--
-- Name: tasks tasks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_pkey PRIMARY KEY (id);
--
-- Name: template_tasks template_tasks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.template_tasks
    ADD CONSTRAINT template_tasks_pkey PRIMARY KEY (id);
--
-- Name: tenant_settings tenant_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.tenant_settings
    ADD CONSTRAINT tenant_settings_pkey PRIMARY KEY (id);
--
-- Name: ticket_assignment_rules ticket_assignment_rules_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.ticket_assignment_rules
    ADD CONSTRAINT ticket_assignment_rules_pkey PRIMARY KEY (id);
--
-- Name: ticket_attachments ticket_attachments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.ticket_attachments
    ADD CONSTRAINT ticket_attachments_pkey PRIMARY KEY (id);
--
-- Name: ticket_document_anchors ticket_document_anchors_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.ticket_document_anchors
    ADD CONSTRAINT ticket_document_anchors_pkey PRIMARY KEY (id);
--
-- Name: ticket_events ticket_events_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.ticket_events
    ADD CONSTRAINT ticket_events_pkey PRIMARY KEY (id);
--
-- Name: ticket_feed_items ticket_feed_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.ticket_feed_items
    ADD CONSTRAINT ticket_feed_items_pkey PRIMARY KEY (id);
--
-- Name: ticket_knowledge_links ticket_knowledge_links_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.ticket_knowledge_links
    ADD CONSTRAINT ticket_knowledge_links_pkey PRIMARY KEY (id);
--
-- Name: ticket_messages ticket_messages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.ticket_messages
    ADD CONSTRAINT ticket_messages_pkey PRIMARY KEY (id);
--
-- Name: ticket_related_records ticket_related_records_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.ticket_related_records
    ADD CONSTRAINT ticket_related_records_pkey PRIMARY KEY (id);
--
-- Name: ticket_related_records ticket_related_records_unique; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.ticket_related_records
    ADD CONSTRAINT ticket_related_records_unique UNIQUE (ticket_id, related_type, related_id);
--
-- Name: ticket_sla ticket_sla_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.ticket_sla
    ADD CONSTRAINT ticket_sla_pkey PRIMARY KEY (id);
--
-- Name: ticket_sla ticket_sla_ticket_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.ticket_sla
    ADD CONSTRAINT ticket_sla_ticket_id_key UNIQUE (ticket_id);
--
-- Name: ticket_team_members ticket_team_members_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.ticket_team_members
    ADD CONSTRAINT ticket_team_members_pkey PRIMARY KEY (id);
--
-- Name: ticket_team_members ticket_team_members_unique; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.ticket_team_members
    ADD CONSTRAINT ticket_team_members_unique UNIQUE (ticket_id, user_id);
--
-- Name: tickets tickets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.tickets
    ADD CONSTRAINT tickets_pkey PRIMARY KEY (id);
--
-- Name: tier_included_services tier_included_services_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.tier_included_services
    ADD CONSTRAINT tier_included_services_pkey PRIMARY KEY (tier, service_name);
--
-- Name: time_entries time_entries_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.time_entries
    ADD CONSTRAINT time_entries_pkey PRIMARY KEY (id);
--
-- Name: training_audit_documents training_audit_documents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.training_audit_documents
    ADD CONSTRAINT training_audit_documents_pkey PRIMARY KEY (id);
--
-- Name: training_audit_findings training_audit_findings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.training_audit_findings
    ADD CONSTRAINT training_audit_findings_pkey PRIMARY KEY (id);
--
-- Name: training_audit_governance training_audit_governance_audit_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.training_audit_governance
    ADD CONSTRAINT training_audit_governance_audit_id_key UNIQUE (audit_id);
--
-- Name: training_audit_governance training_audit_governance_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.training_audit_governance
    ADD CONSTRAINT training_audit_governance_pkey PRIMARY KEY (id);
--
-- Name: training_audit_participants training_audit_participants_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.training_audit_participants
    ADD CONSTRAINT training_audit_participants_pkey PRIMARY KEY (id);
--
-- Name: training_audit_records training_audit_records_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.training_audit_records
    ADD CONSTRAINT training_audit_records_pkey PRIMARY KEY (id);
--
-- Name: training_audits training_audits_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.training_audits
    ADD CONSTRAINT training_audits_pkey PRIMARY KEY (id);
--
-- Name: training_records training_records_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.training_records
    ADD CONSTRAINT training_records_pkey PRIMARY KEY (id);
--
-- Name: triage_items triage_items_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.triage_items
    ADD CONSTRAINT triage_items_pkey PRIMARY KEY (id);
--
-- Name: audit_compliance_score uq_audit_compliance_score_client_entity_cycle; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_compliance_score
    ADD CONSTRAINT uq_audit_compliance_score_client_entity_cycle UNIQUE (client_id, entity_id, cycle_id);
--
-- Name: audit_entity_risk_score uq_audit_entity_risk_score_client_entity_cycle; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_entity_risk_score
    ADD CONSTRAINT uq_audit_entity_risk_score_client_entity_cycle UNIQUE (client_id, entity_id, cycle_id);
--
-- Name: bond_audits uq_bond_audits_client_audit; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.bond_audits
    ADD CONSTRAINT uq_bond_audits_client_audit UNIQUE (client_id, audit_id);
--
-- Name: bsa_audit_inputs uq_bsa_audit_inputs_audit_risk; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.bsa_audit_inputs
    ADD CONSTRAINT uq_bsa_audit_inputs_audit_risk UNIQUE (audit_id, risk_factor_id);
--
-- Name: bsa_audits uq_bsa_audits_client_audit; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.bsa_audits
    ADD CONSTRAINT uq_bsa_audits_client_audit UNIQUE (client_id, audit_id);
--
-- Name: elite_pricing uq_elite_pricing_tenant_service; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.elite_pricing
    ADD CONSTRAINT uq_elite_pricing_tenant_service UNIQUE (tenant_id, service_type);
--
-- Name: no_charge_rules uq_no_charge_rules_billing_code; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.no_charge_rules
    ADD CONSTRAINT uq_no_charge_rules_billing_code UNIQUE (organization_id, billing_code);
--
-- Name: stripe_processed_events uq_stripe_processed_events_event_id; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.stripe_processed_events
    ADD CONSTRAINT uq_stripe_processed_events_event_id UNIQUE (stripe_event_id);
--
-- Name: tenant_settings uq_tenant_settings_tenant_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.tenant_settings
    ADD CONSTRAINT uq_tenant_settings_tenant_key UNIQUE (tenant_id, key);
--
-- Name: user_activity_logs user_activity_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.user_activity_logs
    ADD CONSTRAINT user_activity_logs_pkey PRIMARY KEY (id);
--
-- Name: user_notification_preferences user_notification_preferences_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.user_notification_preferences
    ADD CONSTRAINT user_notification_preferences_pkey PRIMARY KEY (id);
--
-- Name: user_notification_preferences user_notification_preferences_tenant_id_user_id_event_type_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.user_notification_preferences
    ADD CONSTRAINT user_notification_preferences_tenant_id_user_id_event_type_key UNIQUE (tenant_id, user_id, event_type);
--
-- Name: volume_discount_tiers volume_discount_tiers_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.volume_discount_tiers
    ADD CONSTRAINT volume_discount_tiers_pkey PRIMARY KEY (id);
--
-- Name: work_queues work_queues_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.work_queues
    ADD CONSTRAINT work_queues_pkey PRIMARY KEY (id);
--
-- Name: work_queues work_queues_queue_name_key; Type: CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.work_queues
    ADD CONSTRAINT work_queues_queue_name_key UNIQUE (queue_name);
--
-- Name: calendar_events_source_entity_uq; Type: INDEX; Schema: public; Owner: -
--
CREATE UNIQUE INDEX calendar_events_source_entity_uq ON public.calendar_events USING btree (source, source_entity_type, source_entity_id) WHERE ((deleted_at IS NULL) AND (source_entity_id IS NOT NULL));
--
-- Name: idx_agency_dir_state; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_agency_dir_state ON public.state_agency_directory USING btree (state_code);
--
-- Name: idx_agreement_line_items_agreement_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_agreement_line_items_agreement_id ON public.agreement_line_items USING btree (agreement_id);
--
-- Name: idx_agreement_line_items_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_agreement_line_items_client_id ON public.agreement_line_items USING btree (client_id);
--
-- Name: idx_alert_rules_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_alert_rules_client_id ON public.alert_rules USING btree (client_id);
--
-- Name: idx_alerts_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_alerts_client_id ON public.alerts USING btree (client_id);
--
-- Name: idx_alerts_created_by; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_alerts_created_by ON public."Alert" USING btree ("createdByUserId");
--
-- Name: idx_alerts_entity; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_alerts_entity ON public.alerts USING btree (entity_type, entity_id);
--
-- Name: idx_alerts_send_at; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_alerts_send_at ON public."Alert" USING btree ("sendAt");
--
-- Name: idx_alerts_status; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_alerts_status ON public."Alert" USING btree (status);
--
-- Name: idx_alerts_type; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_alerts_type ON public."Alert" USING btree (type);
--
-- Name: idx_assessment_findings_assessment_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_assessment_findings_assessment_id ON public.assessment_findings USING btree (assessment_id);
--
-- Name: idx_assessment_findings_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_assessment_findings_client_id ON public.assessment_findings USING btree (client_id);
--
-- Name: idx_assessment_findings_status; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_assessment_findings_status ON public.assessment_findings USING btree (status);
--
-- Name: idx_assessments_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_assessments_client_id ON public.assessments USING btree (client_id);
--
-- Name: idx_assessments_obligation_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_assessments_obligation_id ON public.assessments USING btree (obligation_id);
--
-- Name: idx_assessments_scheduled_date; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_assessments_scheduled_date ON public.assessments USING btree (scheduled_date);
--
-- Name: idx_assessments_status; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_assessments_status ON public.assessments USING btree (status);
--
-- Name: idx_assessments_type; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_assessments_type ON public.assessments USING btree (assessment_type);
--
-- Name: idx_audit_log_action; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_audit_log_action ON public.audit_log_entries USING btree (action);
--
-- Name: idx_audit_log_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_audit_log_client_id ON public.audit_log_entries USING btree (client_id);
--
-- Name: idx_audit_log_created_at; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_audit_log_created_at ON public.audit_log_entries USING btree (created_at DESC);
--
-- Name: idx_audit_log_entity_type; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_audit_log_entity_type ON public.audit_log_entries USING btree (entity_type);
--
-- Name: idx_audit_log_org_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_audit_log_org_id ON public.audit_log_entries USING btree (organization_id);
--
-- Name: idx_audit_log_user_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_audit_log_user_id ON public.audit_log_entries USING btree (user_id);
--
-- Name: idx_automation_rules_active; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_automation_rules_active ON public.automation_rules USING btree (is_active);
--
-- Name: idx_billing_cycles_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_billing_cycles_client_id ON public.billing_cycles USING btree (client_id);
--
-- Name: idx_billing_cycles_due_date; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_billing_cycles_due_date ON public.billing_cycles USING btree (due_date);
--
-- Name: idx_billing_cycles_status; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_billing_cycles_status ON public.billing_cycles USING btree (status);
--
-- Name: idx_bond_req_config_license; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_bond_req_config_license ON public.bond_requirements_config USING btree (license_name);
--
-- Name: idx_bond_req_config_state; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_bond_req_config_state ON public.bond_requirements_config USING btree (state_name);
--
-- Name: idx_calendar_events_client; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_calendar_events_client ON public.calendar_events USING btree (client_id, start_date);
--
-- Name: idx_calendar_events_microsoft; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_calendar_events_microsoft ON public.calendar_events USING btree (microsoft_event_id) WHERE (microsoft_event_id IS NOT NULL);
--
-- Name: idx_calendar_events_tenant_dates; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_calendar_events_tenant_dates ON public.calendar_events USING btree (tenant_id, start_date);
--
-- Name: idx_calendar_events_type; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_calendar_events_type ON public.calendar_events USING btree (event_type, start_date);
--
-- Name: idx_cascade_log_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_cascade_log_client_id ON public.cascade_trigger_log USING btree (client_id);
--
-- Name: idx_cascade_log_entity; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_cascade_log_entity ON public.cascade_trigger_log USING btree (entity_type, entity_id);
--
-- Name: idx_cascade_log_fired_at; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_cascade_log_fired_at ON public.cascade_trigger_log USING btree (fired_at DESC);
--
-- Name: idx_cascade_log_outcome; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_cascade_log_outcome ON public.cascade_trigger_log USING btree (outcome);
--
-- Name: idx_cascade_log_rule_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_cascade_log_rule_id ON public.cascade_trigger_log USING btree (rule_id);
--
-- Name: idx_cascade_rules_entity_type; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_cascade_rules_entity_type ON public.cascade_trigger_rules USING btree (entity_type);
--
-- Name: idx_cascade_rules_is_active; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_cascade_rules_is_active ON public.cascade_trigger_rules USING btree (is_active);
--
-- Name: idx_cascade_rules_name; Type: INDEX; Schema: public; Owner: -
--
CREATE UNIQUE INDEX idx_cascade_rules_name ON public.cascade_trigger_rules USING btree (rule_name);
--
-- Name: idx_cascade_rules_trigger_on; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_cascade_rules_trigger_on ON public.cascade_trigger_rules USING btree (trigger_on);
--
-- Name: idx_cc_board_period; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_cc_board_period ON public.consumer_complaints USING btree (board_reporting_period);
--
-- Name: idx_cc_consumer_harm; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_cc_consumer_harm ON public.consumer_complaints USING btree (consumer_harm_indicator);
--
-- Name: idx_cc_deadline_type; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_cc_deadline_type ON public.consumer_complaints USING btree (deadline_type);
--
-- Name: idx_cc_deleted_at; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_cc_deleted_at ON public.consumer_complaints USING btree (deleted_at);
--
-- Name: idx_cc_department; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_cc_department ON public.consumer_complaints USING btree (department);
--
-- Name: idx_cc_inherent_risk; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_cc_inherent_risk ON public.consumer_complaints USING btree (inherent_risk);
--
-- Name: idx_cc_related; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_cc_related ON public.consumer_complaints USING btree (related_prior_complaint_id);
--
-- Name: idx_cc_udaap; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_cc_udaap ON public.consumer_complaints USING btree (udaap_risk_flag);
--
-- Name: idx_chm_obligation_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_chm_obligation_id ON public.compliance_huddle_meetings USING btree (obligation_id);
--
-- Name: idx_client_branches_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_client_branches_client_id ON public.client_branches USING btree (client_id);
--
-- Name: idx_client_branding_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_client_branding_client_id ON public.client_branding USING btree (client_id);
--
-- Name: idx_client_contacts_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_client_contacts_client_id ON public.client_contacts USING btree (client_id);
--
-- Name: idx_client_credentials_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_client_credentials_client_id ON public.client_credentials USING btree (client_id);
--
-- Name: idx_client_dbas_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_client_dbas_client_id ON public.client_dbas USING btree (client_id);
--
-- Name: idx_client_documents_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_client_documents_client_id ON public.client_documents USING btree (client_id);
--
-- Name: idx_client_documents_created_at; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_client_documents_created_at ON public.client_documents USING btree (created_at DESC);
--
-- Name: idx_client_invitations_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_client_invitations_client_id ON public.client_invitations USING btree (client_id);
--
-- Name: idx_client_invitations_email; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_client_invitations_email ON public.client_invitations USING btree (email);
--
-- Name: idx_client_invitations_token; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_client_invitations_token ON public.client_invitations USING btree (token);
--
-- Name: idx_client_notes_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_client_notes_client_id ON public.client_notes USING btree (client_id);
--
-- Name: idx_client_policy_answers_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_client_policy_answers_client_id ON public.client_policy_answers USING btree (client_id);
--
-- Name: idx_client_policy_documents_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_client_policy_documents_client_id ON public.client_policy_documents USING btree (client_id);
--
-- Name: idx_client_policy_documents_package_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_client_policy_documents_package_id ON public.client_policy_documents USING btree (package_id);
--
-- Name: idx_client_policy_documents_status; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_client_policy_documents_status ON public.client_policy_documents USING btree (status);
--
-- Name: idx_client_policy_packages_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_client_policy_packages_client_id ON public.client_policy_packages USING btree (client_id);
--
-- Name: idx_client_service_levels_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_client_service_levels_client_id ON public.client_service_levels USING btree (client_id);
--
-- Name: idx_client_services_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_client_services_client_id ON public.client_services USING btree (client_id);
--
-- Name: idx_client_vendors_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_client_vendors_client_id ON public.client_vendors USING btree (client_id);
--
-- Name: idx_client_vendors_next_review; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_client_vendors_next_review ON public.client_vendors USING btree (next_review_date);
--
-- Name: idx_client_vendors_risk_rating; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_client_vendors_risk_rating ON public.client_vendors USING btree (risk_rating);
--
-- Name: idx_client_vendors_status; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_client_vendors_status ON public.client_vendors USING btree (status);
--
-- Name: idx_clients_name; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_clients_name ON public.clients USING btree (name);
--
-- Name: idx_clients_relationship_owner; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_clients_relationship_owner ON public.clients USING btree (relationship_owner) WHERE (deleted_at IS NULL);
--
-- Name: idx_clients_relationship_owner_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_clients_relationship_owner_id ON public.clients USING btree (relationship_owner_id) WHERE (deleted_at IS NULL);
--
-- Name: idx_clients_service_tier; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_clients_service_tier ON public.clients USING btree (service_tier) WHERE (deleted_at IS NULL);
--
-- Name: idx_clients_slug; Type: INDEX; Schema: public; Owner: -
--
CREATE UNIQUE INDEX idx_clients_slug ON public.clients USING btree (slug) WHERE (slug IS NOT NULL);
--
-- Name: idx_clients_talentlms_branch; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_clients_talentlms_branch ON public.clients USING btree (talentlms_branch_id) WHERE (talentlms_branch_id IS NOT NULL);
--
-- Name: idx_clients_total_monthly_revenue; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_clients_total_monthly_revenue ON public.clients USING btree (total_monthly_revenue) WHERE (deleted_at IS NULL);
--
-- Name: idx_clo_program_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_clo_program_id ON public.company_license_orders USING btree (program_id);
--
-- Name: idx_cms_index_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_cms_index_client_id ON public.cms_index USING btree (client_id);
--
-- Name: idx_cms_index_next_review_date; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_cms_index_next_review_date ON public.cms_index USING btree (next_review_date);
--
-- Name: idx_cms_index_status; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_cms_index_status ON public.cms_index USING btree (status);
--
-- Name: idx_company_licenses_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_company_licenses_client_id ON public.company_licenses USING btree (client_id);
--
-- Name: idx_company_licenses_entity; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_company_licenses_entity ON public.company_licenses USING btree (entity_type, entity_id);
--
-- Name: idx_company_licenses_import_log_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_company_licenses_import_log_id ON public.company_licenses USING btree (import_log_id);
--
-- Name: idx_company_licenses_nmls_company_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_company_licenses_nmls_company_id ON public.company_licenses USING btree (nmls_company_id);
--
-- Name: idx_company_licenses_status; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_company_licenses_status ON public.company_licenses USING btree (status);
--
-- Name: idx_company_policies_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_company_policies_client_id ON public.company_policies USING btree (client_id);
--
-- Name: idx_company_policies_rev; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_company_policies_rev ON public.company_policies USING btree (client_id, revision_number);
--
-- Name: idx_company_policies_status; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_company_policies_status ON public.company_policies USING btree (status);
--
-- Name: idx_compliance_alert_recipients_alert_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_compliance_alert_recipients_alert_id ON public.compliance_alert_recipients USING btree (alert_id);
--
-- Name: idx_compliance_alert_recipients_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_compliance_alert_recipients_client_id ON public.compliance_alert_recipients USING btree (client_id);
--
-- Name: idx_compliance_alerts_created_at; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_compliance_alerts_created_at ON public.compliance_alerts USING btree (created_at DESC);
--
-- Name: idx_compliance_alerts_status; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_compliance_alerts_status ON public.compliance_alerts USING btree (status);
--
-- Name: idx_consumer_complaints_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_consumer_complaints_client_id ON public.consumer_complaints USING btree (client_id);
--
-- Name: idx_contracts_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_contracts_client_id ON public.contracts USING btree (client_id);
--
-- Name: idx_contracts_deleted_at; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_contracts_deleted_at ON public.contracts USING btree (deleted_at) WHERE (deleted_at IS NULL);
--
-- Name: idx_contracts_service_tier; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_contracts_service_tier ON public.contracts USING btree (service_tier);
--
-- Name: idx_contracts_tier_mismatch; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_contracts_tier_mismatch ON public.contracts USING btree (tier_mismatch) WHERE (tier_mismatch = true);
--
-- Name: idx_control_persons_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_control_persons_client_id ON public.control_persons USING btree (client_id);
--
-- Name: idx_corrective_actions_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_corrective_actions_client_id ON public.corrective_actions USING btree (client_id);
--
-- Name: idx_corrective_actions_due_date; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_corrective_actions_due_date ON public.corrective_actions USING btree (due_date);
--
-- Name: idx_corrective_actions_source_type; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_corrective_actions_source_type ON public.corrective_actions USING btree (source_type);
--
-- Name: idx_corrective_actions_status; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_corrective_actions_status ON public.corrective_actions USING btree (status);
--
-- Name: idx_dba_reg_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_dba_reg_client_id ON public.dba_registration_records USING btree (client_id);
--
-- Name: idx_dba_reg_state; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_dba_reg_state ON public.dba_registration_records USING btree (state);
--
-- Name: idx_dba_reg_team_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_dba_reg_team_id ON public.dba_registration_records USING btree (dba_team_id);
--
-- Name: idx_dba_registrations_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_dba_registrations_client_id ON public.dba_registrations USING btree (client_id);
--
-- Name: idx_dba_registrations_deleted_at; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_dba_registrations_deleted_at ON public.dba_registrations USING btree (deleted_at);
--
-- Name: idx_dba_registrations_renewal_date; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_dba_registrations_renewal_date ON public.dba_registrations USING btree (renewal_date);
--
-- Name: idx_dba_registrations_state; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_dba_registrations_state ON public.dba_registrations USING btree (state);
--
-- Name: idx_dba_registrations_status; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_dba_registrations_status ON public.dba_registrations USING btree (status);
--
-- Name: idx_dba_teams_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_dba_teams_client_id ON public.dba_teams USING btree (client_id);
--
-- Name: idx_elite_pricing_deleted_at; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_elite_pricing_deleted_at ON public.elite_pricing USING btree (deleted_at);
--
-- Name: idx_elite_pricing_tenant; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_elite_pricing_tenant ON public.elite_pricing USING btree (tenant_id);
--
-- Name: idx_email_messages_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_email_messages_client_id ON public.email_messages USING btree (client_id);
--
-- Name: idx_email_messages_thread_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_email_messages_thread_id ON public.email_messages USING btree (thread_id);
--
-- Name: idx_email_threads_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_email_threads_client_id ON public.email_threads USING btree (client_id);
--
-- Name: idx_examinations_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_examinations_client_id ON public.examinations USING btree (client_id);
--
-- Name: idx_examinations_obligation_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_examinations_obligation_id ON public.examinations USING btree (obligation_id);
--
-- Name: idx_fulfillments_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_fulfillments_client_id ON public.obligation_fulfillments USING btree (client_id);
--
-- Name: idx_fulfillments_obligation_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_fulfillments_obligation_id ON public.obligation_fulfillments USING btree (obligation_id);
--
-- Name: idx_health_snapshots_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_health_snapshots_client_id ON public.health_score_snapshots USING btree (client_id);
--
-- Name: idx_health_snapshots_date; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_health_snapshots_date ON public.health_score_snapshots USING btree (snapshot_date DESC);
--
-- Name: idx_hr_benefits_employee; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_hr_benefits_employee ON public.hr_benefits_enrollments USING btree (employee_id);
--
-- Name: idx_hr_checklists_employee; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_hr_checklists_employee ON public.hr_checklists USING btree (employee_id);
--
-- Name: idx_hr_employees_deleted; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_hr_employees_deleted ON public.hr_employees USING btree (deleted_at);
--
-- Name: idx_hr_employees_dept; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_hr_employees_dept ON public.hr_employees USING btree (department);
--
-- Name: idx_hr_employees_status; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_hr_employees_status ON public.hr_employees USING btree (status);
--
-- Name: idx_hr_pto_requests_dates; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_hr_pto_requests_dates ON public.hr_pto_requests USING btree (start_date, end_date);
--
-- Name: idx_hr_pto_requests_employee; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_hr_pto_requests_employee ON public.hr_pto_requests USING btree (employee_id);
--
-- Name: idx_hr_pto_requests_status; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_hr_pto_requests_status ON public.hr_pto_requests USING btree (status);
--
-- Name: idx_hr_time_entries_date; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_hr_time_entries_date ON public.hr_time_entries USING btree (work_date);
--
-- Name: idx_hr_time_entries_employee; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_hr_time_entries_employee ON public.hr_time_entries USING btree (employee_id);
--
-- Name: idx_hr_time_entries_status; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_hr_time_entries_status ON public.hr_time_entries USING btree (status);
--
-- Name: idx_huddle_meetings_source; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_huddle_meetings_source ON public.compliance_huddle_meetings USING btree (source);
--
-- Name: idx_lac_obligation_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_lac_obligation_id ON public.loan_audit_cycles USING btree (obligation_id);
--
-- Name: idx_lac_qc_plan_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_lac_qc_plan_id ON public.loan_audit_cycles USING btree (qc_plan_id);
--
-- Name: idx_lead_activities_lead; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_lead_activities_lead ON public.lead_activities USING btree (lead_id);
--
-- Name: idx_lead_attachments_lead; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_lead_attachments_lead ON public.lead_attachments USING btree (lead_id);
--
-- Name: idx_lead_meetings_lead_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_lead_meetings_lead_id ON public.lead_meetings USING btree (lead_id);
--
-- Name: idx_lead_meetings_unique; Type: INDEX; Schema: public; Owner: -
--
CREATE UNIQUE INDEX idx_lead_meetings_unique ON public.lead_meetings USING btree (lead_id, fireflies_meeting_id);
--
-- Name: idx_lead_notes_lead; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_lead_notes_lead ON public.lead_notes USING btree (lead_id);
--
-- Name: idx_lead_research_lead; Type: INDEX; Schema: public; Owner: -
--
CREATE UNIQUE INDEX idx_lead_research_lead ON public.lead_research_cache USING btree (lead_id);
--
-- Name: idx_leads_archived; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_leads_archived ON public.leads USING btree (archived);
--
-- Name: idx_leads_next_followup; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_leads_next_followup ON public.leads USING btree (next_follow_up_at);
--
-- Name: idx_leads_owner; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_leads_owner ON public.leads USING btree (lead_owner_id);
--
-- Name: idx_leads_priority; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_leads_priority ON public.leads USING btree (priority);
--
-- Name: idx_leads_status; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_leads_status ON public.leads USING btree (status);
--
-- Name: idx_leads_updated; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_leads_updated ON public.leads USING btree (updated_at DESC);
--
-- Name: idx_license_notes_license; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_license_notes_license ON public.license_notes USING btree (license_id, client_id);
--
-- Name: idx_license_requirements_ease_score; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_license_requirements_ease_score ON public.license_requirements USING btree (ease_score DESC);
--
-- Name: idx_license_requirements_state; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_license_requirements_state ON public.license_requirements USING btree (state);
--
-- Name: idx_licensing_programs_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_licensing_programs_client_id ON public.licensing_programs USING btree (client_id);
--
-- Name: idx_lifecycle_events_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_lifecycle_events_client_id ON public.client_lifecycle_events USING btree (client_id);
--
-- Name: idx_lifecycle_events_event_date; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_lifecycle_events_event_date ON public.client_lifecycle_events USING btree (event_date DESC);
--
-- Name: idx_lifecycle_events_event_type; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_lifecycle_events_event_type ON public.client_lifecycle_events USING btree (event_type);
--
-- Name: idx_loan_audits_compliance_date; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_loan_audits_compliance_date ON public.loan_audits USING btree (audit_compliance_date);
--
-- Name: idx_loan_audits_created_at; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_loan_audits_created_at ON public.loan_audits USING btree (created_at DESC);
--
-- Name: idx_loan_audits_mlo_person; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_loan_audits_mlo_person ON public.loan_audits USING btree (mlo_person_id);
--
-- Name: idx_mcr_filing_config_state; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_mcr_filing_config_state ON public.mcr_state_filing_config USING btree (state_code);
--
-- Name: idx_mcr_filing_config_type; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_mcr_filing_config_type ON public.mcr_state_filing_config USING btree (filing_type);
--
-- Name: idx_mcr_filings_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_mcr_filings_client_id ON public.mcr_filings USING btree (client_id);
--
-- Name: idx_mcr_filings_created_at; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_mcr_filings_created_at ON public.mcr_filings USING btree (created_at DESC);
--
-- Name: idx_microsoft_oauth_tenant_user; Type: INDEX; Schema: public; Owner: -
--
CREATE UNIQUE INDEX idx_microsoft_oauth_tenant_user ON public.microsoft_oauth_tokens USING btree (tenant_id, user_id);
--
-- Name: idx_mlo_persons_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_mlo_persons_client_id ON public.mlo_persons USING btree (client_id);
--
-- Name: idx_mlo_persons_deleted_at; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_mlo_persons_deleted_at ON public.mlo_persons USING btree (deleted_at);
--
-- Name: idx_mlo_persons_nmls_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_mlo_persons_nmls_id ON public.mlo_persons USING btree (nmls_id);
--
-- Name: idx_mlo_state_licenses_active; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_mlo_state_licenses_active ON public.mlo_state_licenses USING btree (client_id, active_in_last_report);
--
-- Name: idx_mlo_state_licenses_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_mlo_state_licenses_client_id ON public.mlo_state_licenses USING btree (client_id);
--
-- Name: idx_mlo_state_licenses_deleted_at; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_mlo_state_licenses_deleted_at ON public.mlo_state_licenses USING btree (deleted_at);
--
-- Name: idx_mlo_state_licenses_import_log_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_mlo_state_licenses_import_log_id ON public.mlo_state_licenses USING btree (import_log_id);
--
-- Name: idx_mlo_state_licenses_individual_nmls; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_mlo_state_licenses_individual_nmls ON public.mlo_state_licenses USING btree (individual_nmls_id);
--
-- Name: idx_mlo_state_licenses_mlo_person_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_mlo_state_licenses_mlo_person_id ON public.mlo_state_licenses USING btree (mlo_person_id);
--
-- Name: idx_mlo_state_licenses_person; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_mlo_state_licenses_person ON public.mlo_state_licenses USING btree (mlo_person_id);
--
-- Name: idx_mlo_training_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_mlo_training_client_id ON public.mlo_training_records USING btree (client_id);
--
-- Name: idx_mlo_training_status; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_mlo_training_status ON public.mlo_training_records USING btree (ce_status);
--
-- Name: idx_mlo_training_year; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_mlo_training_year ON public.mlo_training_records USING btree (training_year);
--
-- Name: idx_nmls_cascade_pending_client; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_nmls_cascade_pending_client ON public.nmls_cascade_pending USING btree (client_id);
--
-- Name: idx_nmls_cascade_pending_unprocessed; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_nmls_cascade_pending_unprocessed ON public.nmls_cascade_pending USING btree (processed) WHERE (processed = false);
--
-- Name: idx_nmls_cli_active; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_nmls_cli_active ON public.nmls_company_license_items USING btree (client_id, active_in_last_report);
--
-- Name: idx_nmls_cli_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_nmls_cli_client_id ON public.nmls_company_license_items USING btree (client_id);
--
-- Name: idx_nmls_cli_deleted_at; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_nmls_cli_deleted_at ON public.nmls_company_license_items USING btree (deleted_at);
--
-- Name: idx_nmls_cli_import_log_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_nmls_cli_import_log_id ON public.nmls_company_license_items USING btree (import_log_id);
--
-- Name: idx_nmls_cli_license_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_nmls_cli_license_id ON public.nmls_company_license_items USING btree (license_id) WHERE (deleted_at IS NULL);
--
-- Name: idx_nmls_cli_priority; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_nmls_cli_priority ON public.nmls_company_license_items USING btree (client_id, ease_priority);
--
-- Name: idx_nmls_ili_active; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_nmls_ili_active ON public.nmls_individual_license_items USING btree (client_id, active_in_last_report);
--
-- Name: idx_nmls_ili_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_nmls_ili_client_id ON public.nmls_individual_license_items USING btree (client_id);
--
-- Name: idx_nmls_ili_deleted_at; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_nmls_ili_deleted_at ON public.nmls_individual_license_items USING btree (deleted_at);
--
-- Name: idx_nmls_ili_import_log_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_nmls_ili_import_log_id ON public.nmls_individual_license_items USING btree (import_log_id);
--
-- Name: idx_nmls_ili_individual; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_nmls_ili_individual ON public.nmls_individual_license_items USING btree (individual_nmls_id);
--
-- Name: idx_nmls_ili_license_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_nmls_ili_license_id ON public.nmls_individual_license_items USING btree (license_id) WHERE (deleted_at IS NULL);
--
-- Name: idx_nmls_ili_priority; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_nmls_ili_priority ON public.nmls_individual_license_items USING btree (client_id, ease_priority);
--
-- Name: idx_nmls_import_log_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_nmls_import_log_client_id ON public.nmls_import_log USING btree (client_id);
--
-- Name: idx_nmls_import_log_file_hash; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_nmls_import_log_file_hash ON public.nmls_import_log USING btree (file_hash);
--
-- Name: idx_nmls_import_log_report_client_created; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_nmls_import_log_report_client_created ON public.nmls_import_log USING btree (report_type, client_id, created_at DESC);
--
-- Name: idx_nmls_import_log_status; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_nmls_import_log_status ON public.nmls_import_log USING btree (status);
--
-- Name: idx_nmls_import_snapshot_composite; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_nmls_import_snapshot_composite ON public.nmls_import_snapshot USING btree (client_id, report_type, composite_key);
--
-- Name: idx_nmls_import_snapshot_import_log; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_nmls_import_snapshot_import_log ON public.nmls_import_snapshot USING btree (import_log_id);
--
-- Name: idx_nmls_import_snapshot_needs_triage; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_nmls_import_snapshot_needs_triage ON public.nmls_import_snapshot USING btree (needs_triage) WHERE (needs_triage = true);
--
-- Name: idx_nmls_import_snapshot_status; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_nmls_import_snapshot_status ON public.nmls_import_snapshot USING btree (status);
--
-- Name: idx_nmls_license_items_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_nmls_license_items_client_id ON public.nmls_license_items USING btree (client_id);
--
-- Name: idx_nmls_license_items_client_status_priority; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_nmls_license_items_client_status_priority ON public.nmls_license_items USING btree (client_id, item_status, ease_priority);
--
-- Name: idx_nmls_license_items_company_license; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_nmls_license_items_company_license ON public.nmls_license_items USING btree (company_license_id);
--
-- Name: idx_nmls_license_items_mlo_person; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_nmls_license_items_mlo_person ON public.nmls_license_items USING btree (mlo_person_id);
--
-- Name: idx_nmls_license_items_needs_triage; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_nmls_license_items_needs_triage ON public.nmls_license_items USING btree (needs_triage) WHERE (needs_triage = true);
--
-- Name: idx_nmls_license_items_status; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_nmls_license_items_status ON public.nmls_license_items USING btree (item_status);
--
-- Name: idx_nmls_status_history_changed_at; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_nmls_status_history_changed_at ON public.nmls_status_history USING btree (changed_at DESC);
--
-- Name: idx_nmls_status_history_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_nmls_status_history_client_id ON public.nmls_status_history USING btree (client_id);
--
-- Name: idx_nmls_status_history_record; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_nmls_status_history_record ON public.nmls_status_history USING btree (record_type, record_id);
--
-- Name: idx_no_charge_rules_active; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_no_charge_rules_active ON public.no_charge_rules USING btree (is_active) WHERE (is_active = true);
--
-- Name: idx_no_charge_rules_deleted_at; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_no_charge_rules_deleted_at ON public.no_charge_rules USING btree (deleted_at);
--
-- Name: idx_no_charge_rules_tenant; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_no_charge_rules_tenant ON public.no_charge_rules USING btree (organization_id);
--
-- Name: idx_notification_prefs_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_notification_prefs_client_id ON public.notification_preferences USING btree (client_id);
--
-- Name: idx_notifications_tenant_read; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_notifications_tenant_read ON public.notifications USING btree (tenant_id, read);
--
-- Name: idx_notifications_user_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_notifications_user_id ON public.notifications USING btree (user_id);
--
-- Name: idx_ob_engine_log_client; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_ob_engine_log_client ON public.obligation_engine_log USING btree (client_id);
--
-- Name: idx_ob_evidence_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_ob_evidence_client_id ON public.obligation_evidence USING btree (client_id);
--
-- Name: idx_ob_evidence_obligation_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_ob_evidence_obligation_id ON public.obligation_evidence USING btree (obligation_id);
--
-- Name: idx_ob_status_history_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_ob_status_history_client_id ON public.obligation_status_history USING btree (client_id);
--
-- Name: idx_ob_status_history_obligation_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_ob_status_history_obligation_id ON public.obligation_status_history USING btree (obligation_id);
--
-- Name: idx_ob_templates_state; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_ob_templates_state ON public.obligation_templates USING btree (state);
--
-- Name: idx_ob_templates_type; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_ob_templates_type ON public.obligation_templates USING btree (license_type);
--
-- Name: idx_ob_templates_workflow; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_ob_templates_workflow ON public.obligation_templates USING btree (workflow);
--
-- Name: idx_obligations_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_obligations_client_id ON public.obligations USING btree (client_id);
--
-- Name: idx_obligations_compliance_status; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_obligations_compliance_status ON public.obligations USING btree (compliance_status);
--
-- Name: idx_obligations_due_date; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_obligations_due_date ON public.obligations USING btree (due_date);
--
-- Name: idx_obligations_license_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_obligations_license_id ON public.obligations USING btree (license_id);
--
-- Name: idx_obligations_trigger_type; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_obligations_trigger_type ON public.obligations USING btree (trigger_type);
--
-- Name: idx_onboarding_steps_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_onboarding_steps_client_id ON public.client_onboarding_steps USING btree (client_id);
--
-- Name: idx_onboarding_steps_status; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_onboarding_steps_status ON public.client_onboarding_steps USING btree (status);
--
-- Name: idx_playbook_map_rule_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_playbook_map_rule_id ON public.obligation_playbook_map USING btree (rule_id);
--
-- Name: idx_playbook_map_state_code; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_playbook_map_state_code ON public.obligation_playbook_map USING btree (state_code);
--
-- Name: idx_playbooks_entity_level; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_playbooks_entity_level ON public.state_licensing_playbooks USING btree (entity_level);
--
-- Name: idx_playbooks_state; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_playbooks_state ON public.state_licensing_playbooks USING btree (state);
--
-- Name: idx_playbooks_status; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_playbooks_status ON public.state_licensing_playbooks USING btree (status);
--
-- Name: idx_pov_reports_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_pov_reports_client_id ON public.proof_of_value_reports USING btree (client_id);
--
-- Name: idx_pov_reports_period; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_pov_reports_period ON public.proof_of_value_reports USING btree (report_period DESC);
--
-- Name: idx_pov_reports_status; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_pov_reports_status ON public.proof_of_value_reports USING btree (status);
--
-- Name: idx_project_milestones_date; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_project_milestones_date ON public.project_milestones USING btree (target_date);
--
-- Name: idx_project_milestones_project; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_project_milestones_project ON public.project_milestones USING btree (project_id);
--
-- Name: idx_projects_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_projects_client_id ON public.projects USING btree (client_id);
--
-- Name: idx_projects_deleted_at; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_projects_deleted_at ON public.projects USING btree (deleted_at);
--
-- Name: idx_ptv_status; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_ptv_status ON public.policy_template_versions USING btree (status);
--
-- Name: idx_ptv_template_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_ptv_template_id ON public.policy_template_versions USING btree (template_id);
--
-- Name: idx_public_users_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_public_users_client_id ON public.public_users USING btree (client_id);
--
-- Name: idx_public_users_cognito_sub; Type: INDEX; Schema: public; Owner: -
--
CREATE UNIQUE INDEX idx_public_users_cognito_sub ON public.public_users USING btree (cognito_sub);
--
-- Name: idx_public_users_email; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_public_users_email ON public.public_users USING btree (email);
--
-- Name: idx_qc_plans_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_qc_plans_client_id ON public.qc_plans USING btree (client_id);
--
-- Name: idx_questionnaire_questions_active; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_questionnaire_questions_active ON public.questionnaire_questions USING btree (is_active);
--
-- Name: idx_questionnaire_questions_scope; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_questionnaire_questions_scope ON public.questionnaire_questions USING btree (scope);
--
-- Name: idx_questionnaire_responses_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_questionnaire_responses_client_id ON public.questionnaire_responses USING btree (client_id);
--
-- Name: idx_questionnaire_responses_question_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_questionnaire_responses_question_id ON public.questionnaire_responses USING btree (question_id);
--
-- Name: idx_registered_agents_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_registered_agents_client_id ON public.registered_agents USING btree (client_id);
--
-- Name: idx_registered_agents_service_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_registered_agents_service_id ON public.registered_agents USING btree (service_id) WHERE (service_id IS NOT NULL);
--
-- Name: idx_regulatory_actions_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_regulatory_actions_client_id ON public.regulatory_actions USING btree (client_id);
--
-- Name: idx_regulatory_actions_state; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_regulatory_actions_state ON public.regulatory_actions USING btree (state);
--
-- Name: idx_regulatory_actions_status; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_regulatory_actions_status ON public.regulatory_actions USING btree (status);
--
-- Name: idx_sar_board_period; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_sar_board_period ON public.suspicious_activity_reports USING btree (board_reporting_period);
--
-- Name: idx_sar_category; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_sar_category ON public.suspicious_activity_reports USING btree (sar_category);
--
-- Name: idx_sar_geocoded; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_sar_geocoded ON public.suspicious_activity_reports USING btree (suspect_lat, suspect_lng) WHERE (suspect_lat IS NOT NULL);
--
-- Name: idx_sar_investigation_status; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_sar_investigation_status ON public.suspicious_activity_reports USING btree (investigation_status);
--
-- Name: idx_sar_investigator; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_sar_investigator ON public.suspicious_activity_reports USING btree (investigator_id);
--
-- Name: idx_sar_parent; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_sar_parent ON public.suspicious_activity_reports USING btree (parent_sar_id);
--
-- Name: idx_sar_risk_rating; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_sar_risk_rating ON public.suspicious_activity_reports USING btree (risk_rating);
--
-- Name: idx_saved_views_user; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_saved_views_user ON public.saved_views USING btree (user_id);
--
-- Name: idx_seed_clients_deleted; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_seed_clients_deleted ON public.clients USING btree (deleted_at);
--
-- Name: idx_seed_tasks_client; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_seed_tasks_client ON public.tasks USING btree (client_id);
--
-- Name: idx_seed_tasks_deleted; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_seed_tasks_deleted ON public.tasks USING btree (deleted_at);
--
-- Name: idx_seed_tickets_deleted; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_seed_tickets_deleted ON public.tickets USING btree (deleted_at);
--
-- Name: idx_service_agreements_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_service_agreements_client_id ON public.service_agreements USING btree (client_id);
--
-- Name: idx_service_agreements_status; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_service_agreements_status ON public.service_agreements USING btree (status);
--
-- Name: idx_service_agreements_tier; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_service_agreements_tier ON public.service_agreements USING btree (tier);
--
-- Name: idx_service_order_activity_log_deleted_at; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_service_order_activity_log_deleted_at ON public.service_order_activity_log USING btree (deleted_at);
--
-- Name: idx_service_order_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_service_order_client_id ON public.service_order USING btree (client_id);
--
-- Name: idx_service_order_notes_deleted_at; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_service_order_notes_deleted_at ON public.service_order_notes USING btree (deleted_at);
--
-- Name: idx_service_order_pre_approval; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_service_order_pre_approval ON public.service_order USING btree (pre_approval_status) WHERE ((pre_approval_status)::text = 'pending'::text);
--
-- Name: idx_service_order_status; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_service_order_status ON public.service_order USING btree (status);
--
-- Name: idx_service_orders_deleted_at; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_service_orders_deleted_at ON public.service_orders USING btree (deleted_at);
--
-- Name: idx_service_orders_tenant_assigned; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_service_orders_tenant_assigned ON public.service_orders USING btree (tenant_id, assigned_to);
--
-- Name: idx_service_orders_tenant_client; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_service_orders_tenant_client ON public.service_orders USING btree (tenant_id, client_id);
--
-- Name: idx_service_orders_tenant_due_date; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_service_orders_tenant_due_date ON public.service_orders USING btree (tenant_id, due_date);
--
-- Name: idx_service_orders_tenant_jurisdiction; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_service_orders_tenant_jurisdiction ON public.service_orders USING btree (tenant_id, jurisdiction_code);
--
-- Name: idx_service_orders_tenant_status; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_service_orders_tenant_status ON public.service_orders USING btree (tenant_id, status);
--
-- Name: idx_service_orders_tenant_type_status; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_service_orders_tenant_type_status ON public.service_orders USING btree (tenant_id, filing_type, status);
--
-- Name: idx_sfo_state_code; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_sfo_state_code ON public.state_financial_obligations USING btree (state_code);
--
-- Name: idx_slr_state_code; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_slr_state_code ON public.state_license_requirements USING btree (state_code);
--
-- Name: idx_so_activity_log_tenant; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_so_activity_log_tenant ON public.service_order_activity_log USING btree (tenant_id);
--
-- Name: idx_so_notes_tenant; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_so_notes_tenant ON public.service_order_notes USING btree (tenant_id);
--
-- Name: idx_sos_filings_deleted_at; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_sos_filings_deleted_at ON public.sos_filings USING btree (deleted_at);
--
-- Name: idx_sos_filings_tenant_state; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_sos_filings_tenant_state ON public.sos_filings USING btree (tenant_id, state_code);
--
-- Name: idx_sos_filings_tenant_state_type; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_sos_filings_tenant_state_type ON public.sos_filings USING btree (tenant_id, state_code, filing_type);
--
-- Name: idx_sos_filings_tenant_type; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_sos_filings_tenant_type ON public.sos_filings USING btree (tenant_id, filing_type);
--
-- Name: idx_sos_filings_tenant_type_entity_dom; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_sos_filings_tenant_type_entity_dom ON public.sos_filings USING btree (tenant_id, filing_type, entity_type_applicability, domestic_foreign);
--
-- Name: idx_state_filings_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_state_filings_client_id ON public.state_filings USING btree (client_id);
--
-- Name: idx_state_rules_abbrev; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_state_rules_abbrev ON public.state_rules USING btree (state_abbrev);
--
-- Name: idx_stripe_processed_events_event_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_stripe_processed_events_event_id ON public.stripe_processed_events USING btree (stripe_event_id);
--
-- Name: idx_stripe_processed_events_processed_at; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_stripe_processed_events_processed_at ON public.stripe_processed_events USING btree (processed_at);
--
-- Name: idx_support_ticket_comments_ticket; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_support_ticket_comments_ticket ON public.support_ticket_comments USING btree (ticket_id);
--
-- Name: idx_support_ticket_related_records_ticket_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_support_ticket_related_records_ticket_id ON public.support_ticket_related_records USING btree (ticket_id);
--
-- Name: idx_support_tickets_assigned_to; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_support_tickets_assigned_to ON public.support_tickets USING btree (assigned_to);
--
-- Name: idx_support_tickets_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_support_tickets_client_id ON public.support_tickets USING btree (client_id);
--
-- Name: idx_support_tickets_in_reply; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_support_tickets_in_reply ON public.support_tickets USING btree (in_reply_to_message_id) WHERE (in_reply_to_message_id IS NOT NULL);
--
-- Name: idx_support_tickets_mailgun_message_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_support_tickets_mailgun_message_id ON public.support_tickets USING btree (mailgun_message_id);
--
-- Name: idx_support_tickets_mailgun_mid; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_support_tickets_mailgun_mid ON public.support_tickets USING btree (mailgun_message_id) WHERE (mailgun_message_id IS NOT NULL);
--
-- Name: idx_support_tickets_sender_email; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_support_tickets_sender_email ON public.support_tickets USING btree (sender_email);
--
-- Name: idx_support_tickets_source; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_support_tickets_source ON public.support_tickets USING btree (source);
--
-- Name: idx_support_tickets_status; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_support_tickets_status ON public.support_tickets USING btree (status);
--
-- Name: idx_surety_bonds_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_surety_bonds_client_id ON public.surety_bonds USING btree (client_id);
--
-- Name: idx_surety_bonds_expiration; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_surety_bonds_expiration ON public.surety_bonds USING btree (expiration_date) WHERE (deleted_at IS NULL);
--
-- Name: idx_surety_bonds_license_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_surety_bonds_license_id ON public.surety_bonds USING btree (license_id);
--
-- Name: idx_suspicious_activity_reports_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_suspicious_activity_reports_client_id ON public.suspicious_activity_reports USING btree (client_id);
--
-- Name: idx_task_checklist_task; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_task_checklist_task ON public.task_checklist_items USING btree (task_id);
--
-- Name: idx_task_comments_task; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_task_comments_task ON public.task_comments USING btree (task_id);
--
-- Name: idx_task_watchers_task; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_task_watchers_task ON public.task_watchers USING btree (task_id);
--
-- Name: idx_task_watchers_user; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_task_watchers_user ON public.task_watchers USING btree (user_id);
--
-- Name: idx_tasks_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_tasks_client_id ON public.tasks USING btree (client_id);
--
-- Name: idx_tasks_client_visible; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_tasks_client_visible ON public.tasks USING btree (is_client_visible) WHERE (is_client_visible = true);
--
-- Name: idx_tasks_created_at; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_tasks_created_at ON public.tasks USING btree (created_at DESC);
--
-- Name: idx_tasks_depends_on; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_tasks_depends_on ON public.tasks USING btree (depends_on_task_id);
--
-- Name: idx_tasks_is_recurring; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_tasks_is_recurring ON public.tasks USING btree (is_recurring) WHERE (is_recurring = true);
--
-- Name: idx_tasks_next_occurrence; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_tasks_next_occurrence ON public.tasks USING btree (next_occurrence_date) WHERE (next_occurrence_date IS NOT NULL);
--
-- Name: idx_tasks_obligation_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_tasks_obligation_id ON public.tasks USING btree (obligation_id);
--
-- Name: idx_tasks_parent; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_tasks_parent ON public.tasks USING btree (parent_task_id);
--
-- Name: idx_tasks_recurrence_parent; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_tasks_recurrence_parent ON public.tasks USING btree (recurrence_parent_id);
--
-- Name: idx_tasks_service_order_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_tasks_service_order_id ON public.tasks USING btree (service_order_id);
--
-- Name: idx_tasks_work_queue_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_tasks_work_queue_id ON public.tasks USING btree (work_queue_id);
--
-- Name: idx_template_tasks_template; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_template_tasks_template ON public.template_tasks USING btree (template_id);
--
-- Name: idx_tenant_settings_deleted_at; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_tenant_settings_deleted_at ON public.tenant_settings USING btree (deleted_at);
--
-- Name: idx_tenant_settings_tenant; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_tenant_settings_tenant ON public.tenant_settings USING btree (tenant_id);
--
-- Name: idx_ticket_messages_ticket_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_ticket_messages_ticket_id ON public.ticket_messages USING btree (ticket_id);
--
-- Name: idx_tickets_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_tickets_client_id ON public.tickets USING btree (client_id);
--
-- Name: idx_tickets_created_at; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_tickets_created_at ON public.tickets USING btree (created_at DESC);
--
-- Name: idx_training_records_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_training_records_client_id ON public.training_records USING btree (client_id) WHERE (deleted_at IS NULL);
--
-- Name: idx_training_records_course_year; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_training_records_course_year ON public.training_records USING btree (client_id, training_year) WHERE (deleted_at IS NULL);
--
-- Name: idx_training_records_mlo_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_training_records_mlo_id ON public.training_records USING btree (mlo_id) WHERE (deleted_at IS NULL);
--
-- Name: idx_training_records_never_logged_in; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_training_records_never_logged_in ON public.training_records USING btree (client_id, never_logged_in) WHERE (never_logged_in = true);
--
-- Name: idx_training_records_overdue; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_training_records_overdue ON public.training_records USING btree (client_id, is_overdue) WHERE (is_overdue = true);
--
-- Name: idx_training_records_status; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_training_records_status ON public.training_records USING btree (client_id, status) WHERE (deleted_at IS NULL);
--
-- Name: idx_training_records_unique; Type: INDEX; Schema: public; Owner: -
--
CREATE UNIQUE INDEX idx_training_records_unique ON public.training_records USING btree (client_id, talentlms_user_id, talentlms_course_id, training_year) WHERE (deleted_at IS NULL);
--
-- Name: idx_triage_items_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_triage_items_client_id ON public.triage_items USING btree (client_id);
--
-- Name: idx_triage_items_severity; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_triage_items_severity ON public.triage_items USING btree (severity);
--
-- Name: idx_triage_items_status; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_triage_items_status ON public.triage_items USING btree (status);
--
-- Name: idx_unp_tenant_user; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_unp_tenant_user ON public.user_notification_preferences USING btree (tenant_id, user_id);
--
-- Name: idx_unp_user_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_unp_user_id ON public.user_notification_preferences USING btree (user_id);
--
-- Name: idx_vendor_annual_review; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_vendor_annual_review ON public."Vendor" USING btree (annual_review_due_date);
--
-- Name: idx_vendor_dd_expiry; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_vendor_dd_expiry ON public."VendorDueDiligence" USING btree (expiry_date);
--
-- Name: idx_vendor_deleted; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_vendor_deleted ON public."Vendor" USING btree (deleted_at);
--
-- Name: idx_vendor_incident_status; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_vendor_incident_status ON public."VendorIncident" USING btree (status);
--
-- Name: idx_vendor_incident_vendor_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_vendor_incident_vendor_id ON public."VendorIncident" USING btree ("vendorId");
--
-- Name: idx_volume_discount_tiers_deleted_at; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_volume_discount_tiers_deleted_at ON public.volume_discount_tiers USING btree (deleted_at);
--
-- Name: idx_volume_discount_tiers_tenant; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_volume_discount_tiers_tenant ON public.volume_discount_tiers USING btree (tenant_id);
--
-- Name: idx_warning_instances_client_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_warning_instances_client_id ON public.policy_warning_instances USING btree (client_id);
--
-- Name: idx_warning_instances_policy_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_warning_instances_policy_id ON public.policy_warning_instances USING btree (company_policy_id);
--
-- Name: idx_warning_instances_triggered; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_warning_instances_triggered ON public.policy_warning_instances USING btree (triggered);
--
-- Name: idx_warning_rules_active; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_warning_rules_active ON public.policy_warning_rules USING btree (is_active);
--
-- Name: idx_warning_rules_severity; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX idx_warning_rules_severity ON public.policy_warning_rules USING btree (severity);
--
-- Name: ix_service_order_activity_log_service_order_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX ix_service_order_activity_log_service_order_id ON public.service_order_activity_log USING btree (service_order_id);
--
-- Name: ix_service_order_notes_service_order_id; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX ix_service_order_notes_service_order_id ON public.service_order_notes USING btree (service_order_id);
--
-- Name: ix_so_activity_log_order_created; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX ix_so_activity_log_order_created ON public.service_order_activity_log USING btree (service_order_id, created_at);
--
-- Name: ix_so_notes_order_created; Type: INDEX; Schema: public; Owner: -
--
CREATE INDEX ix_so_notes_order_created ON public.service_order_notes USING btree (service_order_id, created_at);
--
-- Name: uq_cle_client_license_event; Type: INDEX; Schema: public; Owner: -
--
CREATE UNIQUE INDEX uq_cle_client_license_event ON public.company_license_events USING btree (client_id, license_id, event_name) WHERE ((status)::text <> 'Completed'::text);
--
-- Name: uq_nmls_import_log_client_file_hash; Type: INDEX; Schema: public; Owner: -
--
CREATE UNIQUE INDEX uq_nmls_import_log_client_file_hash ON public.nmls_import_log USING btree (client_id, file_hash) WHERE ((file_hash IS NOT NULL) AND ((file_hash)::text !~~ 'pending-%%'::text));
--
-- Name: uq_nmls_import_log_file_hash; Type: INDEX; Schema: public; Owner: -
--
CREATE UNIQUE INDEX uq_nmls_import_log_file_hash ON public.nmls_import_log USING btree (file_hash);
--
-- Name: uq_nmls_import_snapshot_log_key; Type: INDEX; Schema: public; Owner: -
--
CREATE UNIQUE INDEX uq_nmls_import_snapshot_log_key ON public.nmls_import_snapshot USING btree (import_log_id, composite_key);
--
-- Name: uq_ob_templates_state_lt_wf_name; Type: INDEX; Schema: public; Owner: -
--
CREATE UNIQUE INDEX uq_ob_templates_state_lt_wf_name ON public.obligation_templates USING btree (state, license_type, workflow, obligation_name);
--
-- Name: uq_obligations_client_license_name; Type: INDEX; Schema: public; Owner: -
--
CREATE UNIQUE INDEX uq_obligations_client_license_name ON public.obligations USING btree (client_id, license_id, obligation_name) WHERE (deleted_at IS NULL);
--
-- Name: uq_registered_agents_client_state; Type: INDEX; Schema: public; Owner: -
--
CREATE UNIQUE INDEX uq_registered_agents_client_state ON public.registered_agents USING btree (client_id, state) WHERE (deleted_at IS NULL);
--
-- Name: uq_sos_filings_natural_key; Type: INDEX; Schema: public; Owner: -
--
CREATE UNIQUE INDEX uq_sos_filings_natural_key ON public.sos_filings USING btree (tenant_id, state_code, filing_type, entity_type_applicability, domestic_foreign, COALESCE(county_or_locality, ''::character varying));
--
-- Name: uq_surety_bonds_client_license; Type: INDEX; Schema: public; Owner: -
--
CREATE UNIQUE INDEX uq_surety_bonds_client_license ON public.surety_bonds USING btree (client_id, license_id) WHERE (deleted_at IS NULL);
--
-- Name: clients auto_create_contract; Type: TRIGGER; Schema: public; Owner: -
--
CREATE TRIGGER auto_create_contract AFTER INSERT ON public.clients FOR EACH ROW EXECUTE FUNCTION public.create_contract_for_client();
--
-- Name: clients auto_seed_client_service_levels; Type: TRIGGER; Schema: public; Owner: -
--
CREATE TRIGGER auto_seed_client_service_levels AFTER INSERT ON public.clients FOR EACH ROW EXECUTE FUNCTION public.seed_client_service_levels();
--
-- Name: clients trg_clients_bump_version; Type: TRIGGER; Schema: public; Owner: -
--
CREATE TRIGGER trg_clients_bump_version BEFORE UPDATE ON public.clients FOR EACH ROW EXECUTE FUNCTION public.bump_version();
--
-- Name: company_licenses trg_company_licenses_bump_version; Type: TRIGGER; Schema: public; Owner: -
--
CREATE TRIGGER trg_company_licenses_bump_version BEFORE UPDATE ON public.company_licenses FOR EACH ROW EXECUTE FUNCTION public.bump_version();
--
-- Name: obligations trg_obligations_bump_version; Type: TRIGGER; Schema: public; Owner: -
--
CREATE TRIGGER trg_obligations_bump_version BEFORE UPDATE ON public.obligations FOR EACH ROW EXECUTE FUNCTION public.bump_version();
--
-- Name: tasks trg_tasks_bump_version; Type: TRIGGER; Schema: public; Owner: -
--
CREATE TRIGGER trg_tasks_bump_version BEFORE UPDATE ON public.tasks FOR EACH ROW EXECUTE FUNCTION public.bump_version();
--
-- Name: LeadActivity LeadActivity_lead_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."LeadActivity"
    ADD CONSTRAINT "LeadActivity_lead_id_fkey" FOREIGN KEY (lead_id) REFERENCES public."Lead"(id) ON DELETE CASCADE;
--
-- Name: LeadAttachment LeadAttachment_lead_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."LeadAttachment"
    ADD CONSTRAINT "LeadAttachment_lead_id_fkey" FOREIGN KEY (lead_id) REFERENCES public."Lead"(id) ON DELETE CASCADE;
--
-- Name: LeadNote LeadNote_lead_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."LeadNote"
    ADD CONSTRAINT "LeadNote_lead_id_fkey" FOREIGN KEY (lead_id) REFERENCES public."Lead"(id) ON DELETE CASCADE;
--
-- Name: ProjectActivity ProjectActivity_projectId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."ProjectActivity"
    ADD CONSTRAINT "ProjectActivity_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES public."Project"(id) ON DELETE CASCADE;
--
-- Name: ProjectDocument ProjectDocument_projectId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."ProjectDocument"
    ADD CONSTRAINT "ProjectDocument_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES public."Project"(id) ON DELETE CASCADE;
--
-- Name: ProjectTask ProjectTask_parentTaskId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."ProjectTask"
    ADD CONSTRAINT "ProjectTask_parentTaskId_fkey" FOREIGN KEY ("parentTaskId") REFERENCES public."ProjectTask"(id) ON DELETE CASCADE;
--
-- Name: ProjectTask ProjectTask_projectId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."ProjectTask"
    ADD CONSTRAINT "ProjectTask_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES public."Project"(id) ON DELETE CASCADE;
--
-- Name: TaskAttachment TaskAttachment_taskId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."TaskAttachment"
    ADD CONSTRAINT "TaskAttachment_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES public."ProjectTask"(id) ON DELETE CASCADE;
--
-- Name: TaskAuditLog TaskAuditLog_taskId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."TaskAuditLog"
    ADD CONSTRAINT "TaskAuditLog_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES public."ProjectTask"(id) ON DELETE CASCADE;
--
-- Name: TaskComment TaskComment_taskId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."TaskComment"
    ADD CONSTRAINT "TaskComment_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES public."ProjectTask"(id) ON DELETE CASCADE;
--
-- Name: VendorContract VendorContract_vendorId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."VendorContract"
    ADD CONSTRAINT "VendorContract_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES public."Vendor"(id) ON DELETE CASCADE;
--
-- Name: VendorDueDiligence VendorDueDiligence_vendorId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."VendorDueDiligence"
    ADD CONSTRAINT "VendorDueDiligence_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES public."Vendor"(id) ON DELETE CASCADE;
--
-- Name: VendorIncident VendorIncident_vendorId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."VendorIncident"
    ADD CONSTRAINT "VendorIncident_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES public."Vendor"(id) ON DELETE CASCADE;
--
-- Name: VendorMonitoring VendorMonitoring_vendorId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."VendorMonitoring"
    ADD CONSTRAINT "VendorMonitoring_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES public."Vendor"(id) ON DELETE CASCADE;
--
-- Name: VendorOffboarding VendorOffboarding_vendorId_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public."VendorOffboarding"
    ADD CONSTRAINT "VendorOffboarding_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES public."Vendor"(id) ON DELETE CASCADE;
--
-- Name: agreement_line_items agreement_line_items_agreement_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.agreement_line_items
    ADD CONSTRAINT agreement_line_items_agreement_id_fkey FOREIGN KEY (agreement_id) REFERENCES public.service_agreements(id) ON DELETE CASCADE;
--
-- Name: agreement_line_items agreement_line_items_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.agreement_line_items
    ADD CONSTRAINT agreement_line_items_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: alert_rules alert_rules_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.alert_rules
    ADD CONSTRAINT alert_rules_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: alert_rules alert_rules_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.alert_rules
    ADD CONSTRAINT alert_rules_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.public_users(id) ON DELETE SET NULL;
--
-- Name: alerts alerts_acknowledged_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.alerts
    ADD CONSTRAINT alerts_acknowledged_by_fkey FOREIGN KEY (acknowledged_by) REFERENCES public.public_users(id) ON DELETE SET NULL;
--
-- Name: alerts alerts_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.alerts
    ADD CONSTRAINT alerts_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: alerts alerts_rule_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.alerts
    ADD CONSTRAINT alerts_rule_id_fkey FOREIGN KEY (rule_id) REFERENCES public.alert_rules(id) ON DELETE SET NULL;
--
-- Name: assessment_findings assessment_findings_assessment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.assessment_findings
    ADD CONSTRAINT assessment_findings_assessment_id_fkey FOREIGN KEY (assessment_id) REFERENCES public.assessments(id) ON DELETE CASCADE;
--
-- Name: assessment_findings assessment_findings_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.assessment_findings
    ADD CONSTRAINT assessment_findings_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: assessments assessments_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.assessments
    ADD CONSTRAINT assessments_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: assessments assessments_obligation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.assessments
    ADD CONSTRAINT assessments_obligation_id_fkey FOREIGN KEY (obligation_id) REFERENCES public.obligations(id) ON DELETE SET NULL;
--
-- Name: audit_actions_log audit_actions_log_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_actions_log
    ADD CONSTRAINT audit_actions_log_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: audit_actions_log audit_actions_log_entity_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_actions_log
    ADD CONSTRAINT audit_actions_log_entity_id_fkey FOREIGN KEY (entity_id) REFERENCES public.audit_entities(id) ON DELETE CASCADE;
--
-- Name: audit_actions_log audit_actions_log_finding_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_actions_log
    ADD CONSTRAINT audit_actions_log_finding_id_fkey FOREIGN KEY (finding_id) REFERENCES public.audit_findings(id) ON DELETE CASCADE;
--
-- Name: audit_actions_log audit_actions_log_performed_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_actions_log
    ADD CONSTRAINT audit_actions_log_performed_by_user_id_fkey FOREIGN KEY (performed_by_user_id) REFERENCES public.public_users(id) ON DELETE RESTRICT;
--
-- Name: audit_actions_log audit_actions_log_report_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_actions_log
    ADD CONSTRAINT audit_actions_log_report_id_fkey FOREIGN KEY (report_id) REFERENCES public.audit_reports(id) ON DELETE CASCADE;
--
-- Name: audit_actions_log audit_actions_log_run_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_actions_log
    ADD CONSTRAINT audit_actions_log_run_id_fkey FOREIGN KEY (run_id) REFERENCES public.audit_runs(id) ON DELETE CASCADE;
--
-- Name: audit_compliance_score audit_compliance_score_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_compliance_score
    ADD CONSTRAINT audit_compliance_score_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: audit_compliance_score audit_compliance_score_cycle_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_compliance_score
    ADD CONSTRAINT audit_compliance_score_cycle_id_fkey FOREIGN KEY (cycle_id) REFERENCES public.audit_cycles(id) ON DELETE CASCADE;
--
-- Name: audit_compliance_score audit_compliance_score_entity_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_compliance_score
    ADD CONSTRAINT audit_compliance_score_entity_id_fkey FOREIGN KEY (entity_id) REFERENCES public.audit_entities(id) ON DELETE CASCADE;
--
-- Name: audit_cycles audit_cycles_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_cycles
    ADD CONSTRAINT audit_cycles_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: audit_entities audit_entities_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_entities
    ADD CONSTRAINT audit_entities_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: audit_entity_attachments audit_entity_attachments_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_entity_attachments
    ADD CONSTRAINT audit_entity_attachments_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: audit_entity_attachments audit_entity_attachments_entity_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_entity_attachments
    ADD CONSTRAINT audit_entity_attachments_entity_id_fkey FOREIGN KEY (entity_id) REFERENCES public.audit_entities(id) ON DELETE CASCADE;
--
-- Name: audit_entity_attachments audit_entity_attachments_uploaded_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_entity_attachments
    ADD CONSTRAINT audit_entity_attachments_uploaded_by_id_fkey FOREIGN KEY (uploaded_by_id) REFERENCES public.public_users(id) ON DELETE RESTRICT;
--
-- Name: audit_entity_notes audit_entity_notes_author_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_entity_notes
    ADD CONSTRAINT audit_entity_notes_author_id_fkey FOREIGN KEY (author_id) REFERENCES public.public_users(id) ON DELETE RESTRICT;
--
-- Name: audit_entity_notes audit_entity_notes_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_entity_notes
    ADD CONSTRAINT audit_entity_notes_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: audit_entity_notes audit_entity_notes_entity_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_entity_notes
    ADD CONSTRAINT audit_entity_notes_entity_id_fkey FOREIGN KEY (entity_id) REFERENCES public.audit_entities(id) ON DELETE CASCADE;
--
-- Name: audit_entity_risk_score audit_entity_risk_score_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_entity_risk_score
    ADD CONSTRAINT audit_entity_risk_score_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: audit_entity_risk_score audit_entity_risk_score_cycle_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_entity_risk_score
    ADD CONSTRAINT audit_entity_risk_score_cycle_id_fkey FOREIGN KEY (cycle_id) REFERENCES public.audit_cycles(id) ON DELETE SET NULL;
--
-- Name: audit_entity_risk_score audit_entity_risk_score_entity_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_entity_risk_score
    ADD CONSTRAINT audit_entity_risk_score_entity_id_fkey FOREIGN KEY (entity_id) REFERENCES public.audit_entities(id) ON DELETE CASCADE;
--
-- Name: audit_findings audit_findings_assigned_to_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_findings
    ADD CONSTRAINT audit_findings_assigned_to_user_id_fkey FOREIGN KEY (assigned_to_user_id) REFERENCES public.public_users(id) ON DELETE SET NULL;
--
-- Name: audit_findings audit_findings_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_findings
    ADD CONSTRAINT audit_findings_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: audit_findings audit_findings_cycle_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_findings
    ADD CONSTRAINT audit_findings_cycle_id_fkey FOREIGN KEY (cycle_id) REFERENCES public.audit_cycles(id) ON DELETE SET NULL;
--
-- Name: audit_findings audit_findings_entity_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_findings
    ADD CONSTRAINT audit_findings_entity_id_fkey FOREIGN KEY (entity_id) REFERENCES public.audit_entities(id) ON DELETE CASCADE;
--
-- Name: audit_findings audit_findings_run_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_findings
    ADD CONSTRAINT audit_findings_run_id_fkey FOREIGN KEY (run_id) REFERENCES public.audit_runs(id) ON DELETE SET NULL;
--
-- Name: audit_findings audit_findings_validated_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_findings
    ADD CONSTRAINT audit_findings_validated_by_user_id_fkey FOREIGN KEY (validated_by_user_id) REFERENCES public.public_users(id) ON DELETE SET NULL;
--
-- Name: audit_reports audit_reports_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_reports
    ADD CONSTRAINT audit_reports_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: audit_reports audit_reports_cycle_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_reports
    ADD CONSTRAINT audit_reports_cycle_id_fkey FOREIGN KEY (cycle_id) REFERENCES public.audit_cycles(id) ON DELETE SET NULL;
--
-- Name: audit_reports audit_reports_entity_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_reports
    ADD CONSTRAINT audit_reports_entity_id_fkey FOREIGN KEY (entity_id) REFERENCES public.audit_entities(id) ON DELETE SET NULL;
--
-- Name: audit_reports audit_reports_run_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_reports
    ADD CONSTRAINT audit_reports_run_id_fkey FOREIGN KEY (run_id) REFERENCES public.audit_runs(id) ON DELETE SET NULL;
--
-- Name: audit_reports audit_reports_uploaded_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_reports
    ADD CONSTRAINT audit_reports_uploaded_by_user_id_fkey FOREIGN KEY (uploaded_by_user_id) REFERENCES public.public_users(id) ON DELETE RESTRICT;
--
-- Name: audit_run_attachments audit_run_attachments_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_run_attachments
    ADD CONSTRAINT audit_run_attachments_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: audit_run_attachments audit_run_attachments_run_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_run_attachments
    ADD CONSTRAINT audit_run_attachments_run_id_fkey FOREIGN KEY (run_id) REFERENCES public.audit_runs(id) ON DELETE CASCADE;
--
-- Name: audit_run_attachments audit_run_attachments_uploaded_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_run_attachments
    ADD CONSTRAINT audit_run_attachments_uploaded_by_id_fkey FOREIGN KEY (uploaded_by_id) REFERENCES public.public_users(id) ON DELETE RESTRICT;
--
-- Name: audit_run_notes audit_run_notes_author_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_run_notes
    ADD CONSTRAINT audit_run_notes_author_id_fkey FOREIGN KEY (author_id) REFERENCES public.public_users(id) ON DELETE RESTRICT;
--
-- Name: audit_run_notes audit_run_notes_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_run_notes
    ADD CONSTRAINT audit_run_notes_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: audit_run_notes audit_run_notes_run_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_run_notes
    ADD CONSTRAINT audit_run_notes_run_id_fkey FOREIGN KEY (run_id) REFERENCES public.audit_runs(id) ON DELETE CASCADE;
--
-- Name: audit_runs audit_runs_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_runs
    ADD CONSTRAINT audit_runs_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: audit_runs audit_runs_cycle_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_runs
    ADD CONSTRAINT audit_runs_cycle_id_fkey FOREIGN KEY (cycle_id) REFERENCES public.audit_cycles(id) ON DELETE SET NULL;
--
-- Name: audit_runs audit_runs_entity_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.audit_runs
    ADD CONSTRAINT audit_runs_entity_id_fkey FOREIGN KEY (entity_id) REFERENCES public.audit_entities(id) ON DELETE CASCADE;
--
-- Name: benefits_enrollments benefits_enrollments_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.benefits_enrollments
    ADD CONSTRAINT benefits_enrollments_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id) ON DELETE CASCADE;
--
-- Name: billing_cycles billing_cycles_agreement_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.billing_cycles
    ADD CONSTRAINT billing_cycles_agreement_id_fkey FOREIGN KEY (agreement_id) REFERENCES public.service_agreements(id) ON DELETE CASCADE;
--
-- Name: billing_cycles billing_cycles_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.billing_cycles
    ADD CONSTRAINT billing_cycles_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: billing_items billing_items_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.billing_items
    ADD CONSTRAINT billing_items_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: billing_items billing_items_filing_request_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.billing_items
    ADD CONSTRAINT billing_items_filing_request_id_fkey FOREIGN KEY (filing_request_id) REFERENCES public.filing_requests(filing_request_id) ON DELETE SET NULL;
--
-- Name: billing_items billing_items_invoice_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.billing_items
    ADD CONSTRAINT billing_items_invoice_id_fkey FOREIGN KEY (invoice_id) REFERENCES public.invoices(invoice_id) ON DELETE SET NULL;
--
-- Name: billing_items billing_items_ra_service_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.billing_items
    ADD CONSTRAINT billing_items_ra_service_id_fkey FOREIGN KEY (ra_service_id) REFERENCES public.registered_agent_services(ra_service_id) ON DELETE SET NULL;
--
-- Name: bond_audit_records bond_audit_records_audit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.bond_audit_records
    ADD CONSTRAINT bond_audit_records_audit_id_fkey FOREIGN KEY (audit_id) REFERENCES public.bond_audits(id) ON DELETE CASCADE;
--
-- Name: bond_audit_results bond_audit_results_audit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.bond_audit_results
    ADD CONSTRAINT bond_audit_results_audit_id_fkey FOREIGN KEY (audit_id) REFERENCES public.bond_audits(id) ON DELETE CASCADE;
--
-- Name: bond_audits bond_audits_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.bond_audits
    ADD CONSTRAINT bond_audits_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: bond_audits bond_audits_finalized_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.bond_audits
    ADD CONSTRAINT bond_audits_finalized_by_fkey FOREIGN KEY (finalized_by) REFERENCES public.public_users(id);
--
-- Name: bsa_audit_attachments bsa_audit_attachments_audit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.bsa_audit_attachments
    ADD CONSTRAINT bsa_audit_attachments_audit_id_fkey FOREIGN KEY (audit_id) REFERENCES public.bsa_audits(id) ON DELETE CASCADE;
--
-- Name: bsa_audit_attachments bsa_audit_attachments_uploaded_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.bsa_audit_attachments
    ADD CONSTRAINT bsa_audit_attachments_uploaded_by_fkey FOREIGN KEY (uploaded_by) REFERENCES public.public_users(id);
--
-- Name: bsa_audit_comments bsa_audit_comments_audit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.bsa_audit_comments
    ADD CONSTRAINT bsa_audit_comments_audit_id_fkey FOREIGN KEY (audit_id) REFERENCES public.bsa_audits(id) ON DELETE CASCADE;
--
-- Name: bsa_audit_comments bsa_audit_comments_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.bsa_audit_comments
    ADD CONSTRAINT bsa_audit_comments_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.public_users(id);
--
-- Name: bsa_audit_history bsa_audit_history_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.bsa_audit_history
    ADD CONSTRAINT bsa_audit_history_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: bsa_audit_history bsa_audit_history_finalized_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.bsa_audit_history
    ADD CONSTRAINT bsa_audit_history_finalized_by_fkey FOREIGN KEY (finalized_by) REFERENCES public.public_users(id);
--
-- Name: bsa_audit_inputs bsa_audit_inputs_audit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.bsa_audit_inputs
    ADD CONSTRAINT bsa_audit_inputs_audit_id_fkey FOREIGN KEY (audit_id) REFERENCES public.bsa_audits(id) ON DELETE CASCADE;
--
-- Name: bsa_audits bsa_audits_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.bsa_audits
    ADD CONSTRAINT bsa_audits_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: bsa_audits bsa_audits_finalized_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.bsa_audits
    ADD CONSTRAINT bsa_audits_finalized_by_fkey FOREIGN KEY (finalized_by) REFERENCES public.public_users(id);
--
-- Name: calendar_events calendar_events_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.calendar_events
    ADD CONSTRAINT calendar_events_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id);
--
-- Name: cascade_trigger_log cascade_trigger_log_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.cascade_trigger_log
    ADD CONSTRAINT cascade_trigger_log_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE SET NULL;
--
-- Name: cascade_trigger_log cascade_trigger_log_rule_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.cascade_trigger_log
    ADD CONSTRAINT cascade_trigger_log_rule_id_fkey FOREIGN KEY (rule_id) REFERENCES public.cascade_trigger_rules(id);
--
-- Name: checklist_items checklist_items_assigned_to_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.checklist_items
    ADD CONSTRAINT checklist_items_assigned_to_user_id_fkey FOREIGN KEY (assigned_to_user_id) REFERENCES public.public_users(id);
--
-- Name: checklist_items checklist_items_checklist_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.checklist_items
    ADD CONSTRAINT checklist_items_checklist_id_fkey FOREIGN KEY (checklist_id) REFERENCES public.employee_checklists(id) ON DELETE CASCADE;
--
-- Name: checklist_items checklist_items_completed_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.checklist_items
    ADD CONSTRAINT checklist_items_completed_by_user_id_fkey FOREIGN KEY (completed_by_user_id) REFERENCES public.public_users(id);
--
-- Name: client_ala_carte_services client_ala_carte_services_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_ala_carte_services
    ADD CONSTRAINT client_ala_carte_services_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: client_branches client_branches_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_branches
    ADD CONSTRAINT client_branches_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: client_branches client_branches_manager_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_branches
    ADD CONSTRAINT client_branches_manager_id_fkey FOREIGN KEY (manager_id) REFERENCES public.people(id) ON DELETE SET NULL;
--
-- Name: client_branding_assets client_branding_assets_dba_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_branding_assets
    ADD CONSTRAINT client_branding_assets_dba_id_fkey FOREIGN KEY (dba_id) REFERENCES public.client_dbas(id) ON DELETE CASCADE;
--
-- Name: client_branding client_branding_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_branding
    ADD CONSTRAINT client_branding_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: client_contacts client_contacts_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_contacts
    ADD CONSTRAINT client_contacts_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: client_credentials client_credentials_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_credentials
    ADD CONSTRAINT client_credentials_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: client_dbas client_dbas_branding_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_dbas
    ADD CONSTRAINT client_dbas_branding_id_fkey FOREIGN KEY (branding_id) REFERENCES public.client_branding(id) ON DELETE CASCADE;
--
-- Name: client_dbas client_dbas_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_dbas
    ADD CONSTRAINT client_dbas_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: client_documents client_documents_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_documents
    ADD CONSTRAINT client_documents_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: client_documents client_documents_mcr_period_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_documents
    ADD CONSTRAINT client_documents_mcr_period_id_fkey FOREIGN KEY (mcr_period_id) REFERENCES public.mcr_periods(id) ON DELETE SET NULL;
--
-- Name: client_documents client_documents_uploaded_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_documents
    ADD CONSTRAINT client_documents_uploaded_by_fkey FOREIGN KEY (uploaded_by) REFERENCES public.public_users(id);
--
-- Name: client_invitations client_invitations_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_invitations
    ADD CONSTRAINT client_invitations_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: client_invitations client_invitations_invited_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_invitations
    ADD CONSTRAINT client_invitations_invited_by_fkey FOREIGN KEY (invited_by) REFERENCES public.public_users(id) ON DELETE SET NULL;
--
-- Name: client_licensing_settings client_licensing_settings_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_licensing_settings
    ADD CONSTRAINT client_licensing_settings_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: client_lifecycle_events client_lifecycle_events_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_lifecycle_events
    ADD CONSTRAINT client_lifecycle_events_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: client_notes client_notes_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_notes
    ADD CONSTRAINT client_notes_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: client_notes client_notes_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_notes
    ADD CONSTRAINT client_notes_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.public_users(id);
--
-- Name: client_onboarding_steps client_onboarding_steps_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_onboarding_steps
    ADD CONSTRAINT client_onboarding_steps_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: client_policy_answers client_policy_answers_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_policy_answers
    ADD CONSTRAINT client_policy_answers_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: client_policy_documents client_policy_documents_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_policy_documents
    ADD CONSTRAINT client_policy_documents_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: client_policy_documents client_policy_documents_package_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_policy_documents
    ADD CONSTRAINT client_policy_documents_package_id_fkey FOREIGN KEY (package_id) REFERENCES public.client_policy_packages(id) ON DELETE CASCADE;
--
-- Name: client_policy_packages client_policy_packages_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_policy_packages
    ADD CONSTRAINT client_policy_packages_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: client_service_levels client_service_levels_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_service_levels
    ADD CONSTRAINT client_service_levels_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: client_services client_services_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_services
    ADD CONSTRAINT client_services_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: client_team_assignments client_team_assignments_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_team_assignments
    ADD CONSTRAINT client_team_assignments_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: client_team_assignments client_team_assignments_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_team_assignments
    ADD CONSTRAINT client_team_assignments_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.public_users(id) ON DELETE CASCADE;
--
-- Name: client_teams client_teams_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_teams
    ADD CONSTRAINT client_teams_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.client_branches(id) ON DELETE SET NULL;
--
-- Name: client_teams client_teams_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_teams
    ADD CONSTRAINT client_teams_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: client_teams client_teams_dba_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_teams
    ADD CONSTRAINT client_teams_dba_id_fkey FOREIGN KEY (dba_id) REFERENCES public.client_dbas(id) ON DELETE SET NULL;
--
-- Name: client_teams client_teams_manager_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_teams
    ADD CONSTRAINT client_teams_manager_id_fkey FOREIGN KEY (manager_id) REFERENCES public.people(id) ON DELETE SET NULL;
--
-- Name: client_vendors client_vendors_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_vendors
    ADD CONSTRAINT client_vendors_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: client_vendors client_vendors_obligation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.client_vendors
    ADD CONSTRAINT client_vendors_obligation_id_fkey FOREIGN KEY (obligation_id) REFERENCES public.obligations(id) ON DELETE SET NULL;
--
-- Name: closed_loans closed_loans_audit_cycle_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.closed_loans
    ADD CONSTRAINT closed_loans_audit_cycle_id_fkey FOREIGN KEY (audit_cycle_id) REFERENCES public.loan_audit_cycles(id) ON DELETE SET NULL;
--
-- Name: closed_loans closed_loans_audit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.closed_loans
    ADD CONSTRAINT closed_loans_audit_id_fkey FOREIGN KEY (audit_id) REFERENCES public.loan_audits(id) ON DELETE SET NULL;
--
-- Name: closed_loans closed_loans_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.closed_loans
    ADD CONSTRAINT closed_loans_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: closed_loans closed_loans_imported_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.closed_loans
    ADD CONSTRAINT closed_loans_imported_by_fkey FOREIGN KEY (imported_by) REFERENCES public.public_users(id);
--
-- Name: cms_index cms_index_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.cms_index
    ADD CONSTRAINT cms_index_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: cms_index cms_index_company_policy_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.cms_index
    ADD CONSTRAINT cms_index_company_policy_id_fkey FOREIGN KEY (company_policy_id) REFERENCES public.company_policies(id) ON DELETE SET NULL;
--
-- Name: company_license_events company_license_events_assigned_to_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.company_license_events
    ADD CONSTRAINT company_license_events_assigned_to_id_fkey FOREIGN KEY (assigned_to_id) REFERENCES public.public_users(id) ON DELETE SET NULL;
--
-- Name: company_license_events company_license_events_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.company_license_events
    ADD CONSTRAINT company_license_events_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: company_license_events company_license_events_license_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.company_license_events
    ADD CONSTRAINT company_license_events_license_id_fkey FOREIGN KEY (license_id) REFERENCES public.company_licenses(id) ON DELETE SET NULL;
--
-- Name: company_license_order_activities company_license_order_activities_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.company_license_order_activities
    ADD CONSTRAINT company_license_order_activities_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.company_license_orders(id) ON DELETE CASCADE;
--
-- Name: company_license_order_activities company_license_order_activities_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.company_license_order_activities
    ADD CONSTRAINT company_license_order_activities_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.public_users(id);
--
-- Name: company_license_order_checklist_items company_license_order_checklist_items_completed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.company_license_order_checklist_items
    ADD CONSTRAINT company_license_order_checklist_items_completed_by_fkey FOREIGN KEY (completed_by) REFERENCES public.public_users(id);
--
-- Name: company_license_order_checklist_items company_license_order_checklist_items_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.company_license_order_checklist_items
    ADD CONSTRAINT company_license_order_checklist_items_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.company_license_orders(id) ON DELETE CASCADE;
--
-- Name: company_license_order_documents company_license_order_documents_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.company_license_order_documents
    ADD CONSTRAINT company_license_order_documents_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.company_license_orders(id) ON DELETE CASCADE;
--
-- Name: company_license_order_documents company_license_order_documents_uploaded_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.company_license_order_documents
    ADD CONSTRAINT company_license_order_documents_uploaded_by_fkey FOREIGN KEY (uploaded_by) REFERENCES public.public_users(id);
--
-- Name: company_license_orders company_license_orders_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.company_license_orders
    ADD CONSTRAINT company_license_orders_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: company_license_orders company_license_orders_ease_owner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.company_license_orders
    ADD CONSTRAINT company_license_orders_ease_owner_id_fkey FOREIGN KEY (ease_owner_id) REFERENCES public.public_users(id);
--
-- Name: company_licenses company_licenses_assigned_to_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.company_licenses
    ADD CONSTRAINT company_licenses_assigned_to_fkey FOREIGN KEY (assigned_to) REFERENCES public.public_users(id);
--
-- Name: company_licenses company_licenses_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.company_licenses
    ADD CONSTRAINT company_licenses_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: company_policies company_policies_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.company_policies
    ADD CONSTRAINT company_policies_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: compensation_history compensation_history_changed_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.compensation_history
    ADD CONSTRAINT compensation_history_changed_by_user_id_fkey FOREIGN KEY (changed_by_user_id) REFERENCES public.public_users(id);
--
-- Name: compensation_history compensation_history_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.compensation_history
    ADD CONSTRAINT compensation_history_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id) ON DELETE CASCADE;
--
-- Name: complaint_audit_documents complaint_audit_documents_audit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.complaint_audit_documents
    ADD CONSTRAINT complaint_audit_documents_audit_id_fkey FOREIGN KEY (audit_id) REFERENCES public.complaint_audits(id) ON DELETE CASCADE;
--
-- Name: complaint_audit_findings complaint_audit_findings_audit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.complaint_audit_findings
    ADD CONSTRAINT complaint_audit_findings_audit_id_fkey FOREIGN KEY (audit_id) REFERENCES public.complaint_audits(id) ON DELETE CASCADE;
--
-- Name: complaint_audit_findings complaint_audit_findings_complaint_audit_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.complaint_audit_findings
    ADD CONSTRAINT complaint_audit_findings_complaint_audit_item_id_fkey FOREIGN KEY (complaint_audit_item_id) REFERENCES public.complaint_audit_items(id) ON DELETE SET NULL;
--
-- Name: complaint_audit_governance complaint_audit_governance_audit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.complaint_audit_governance
    ADD CONSTRAINT complaint_audit_governance_audit_id_fkey FOREIGN KEY (audit_id) REFERENCES public.complaint_audits(id) ON DELETE CASCADE;
--
-- Name: complaint_audit_items complaint_audit_items_audit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.complaint_audit_items
    ADD CONSTRAINT complaint_audit_items_audit_id_fkey FOREIGN KEY (audit_id) REFERENCES public.complaint_audits(id) ON DELETE CASCADE;
--
-- Name: complaint_audit_items complaint_audit_items_lo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.complaint_audit_items
    ADD CONSTRAINT complaint_audit_items_lo_id_fkey FOREIGN KEY (lo_id) REFERENCES public.people(id);
--
-- Name: complaint_audits complaint_audits_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.complaint_audits
    ADD CONSTRAINT complaint_audits_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: complaint_audits complaint_audits_lead_auditor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.complaint_audits
    ADD CONSTRAINT complaint_audits_lead_auditor_id_fkey FOREIGN KEY (lead_auditor_id) REFERENCES public.public_users(id);
--
-- Name: compliance_alert_recipients compliance_alert_recipients_alert_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.compliance_alert_recipients
    ADD CONSTRAINT compliance_alert_recipients_alert_id_fkey FOREIGN KEY (alert_id) REFERENCES public.compliance_alerts(id) ON DELETE CASCADE;
--
-- Name: compliance_feed_items compliance_feed_items_reviewed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.compliance_feed_items
    ADD CONSTRAINT compliance_feed_items_reviewed_by_fkey FOREIGN KEY (reviewed_by) REFERENCES public.public_users(id);
--
-- Name: compliance_feed_items compliance_feed_items_source_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.compliance_feed_items
    ADD CONSTRAINT compliance_feed_items_source_id_fkey FOREIGN KEY (source_id) REFERENCES public.compliance_feed_sources(id) ON DELETE CASCADE;
--
-- Name: compliance_huddle_action_items compliance_huddle_action_items_meeting_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.compliance_huddle_action_items
    ADD CONSTRAINT compliance_huddle_action_items_meeting_id_fkey FOREIGN KEY (meeting_id) REFERENCES public.compliance_huddle_meetings(id) ON DELETE CASCADE;
--
-- Name: compliance_huddle_agenda_topics compliance_huddle_agenda_topics_meeting_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.compliance_huddle_agenda_topics
    ADD CONSTRAINT compliance_huddle_agenda_topics_meeting_id_fkey FOREIGN KEY (meeting_id) REFERENCES public.compliance_huddle_meetings(id) ON DELETE CASCADE;
--
-- Name: compliance_huddle_attachments compliance_huddle_attachments_meeting_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.compliance_huddle_attachments
    ADD CONSTRAINT compliance_huddle_attachments_meeting_id_fkey FOREIGN KEY (meeting_id) REFERENCES public.compliance_huddle_meetings(id) ON DELETE CASCADE;
--
-- Name: compliance_huddle_linked_items compliance_huddle_linked_items_meeting_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.compliance_huddle_linked_items
    ADD CONSTRAINT compliance_huddle_linked_items_meeting_id_fkey FOREIGN KEY (meeting_id) REFERENCES public.compliance_huddle_meetings(id) ON DELETE CASCADE;
--
-- Name: compliance_huddle_meetings compliance_huddle_meetings_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.compliance_huddle_meetings
    ADD CONSTRAINT compliance_huddle_meetings_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: compliance_huddle_meetings compliance_huddle_meetings_obligation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.compliance_huddle_meetings
    ADD CONSTRAINT compliance_huddle_meetings_obligation_id_fkey FOREIGN KEY (obligation_id) REFERENCES public.obligations(id) ON DELETE SET NULL;
--
-- Name: consumer_complaint_documents consumer_complaint_documents_complaint_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.consumer_complaint_documents
    ADD CONSTRAINT consumer_complaint_documents_complaint_id_fkey FOREIGN KEY (complaint_id) REFERENCES public.consumer_complaints(id) ON DELETE CASCADE;
--
-- Name: consumer_complaint_documents consumer_complaint_documents_uploaded_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.consumer_complaint_documents
    ADD CONSTRAINT consumer_complaint_documents_uploaded_by_id_fkey FOREIGN KEY (uploaded_by_id) REFERENCES public.public_users(id);
--
-- Name: consumer_complaint_logs consumer_complaint_logs_complaint_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.consumer_complaint_logs
    ADD CONSTRAINT consumer_complaint_logs_complaint_id_fkey FOREIGN KEY (complaint_id) REFERENCES public.consumer_complaints(id) ON DELETE CASCADE;
--
-- Name: consumer_complaint_logs consumer_complaint_logs_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.consumer_complaint_logs
    ADD CONSTRAINT consumer_complaint_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.public_users(id);
--
-- Name: consumer_complaints consumer_complaints_assigned_to_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.consumer_complaints
    ADD CONSTRAINT consumer_complaints_assigned_to_id_fkey FOREIGN KEY (assigned_to_id) REFERENCES public.people(id);
--
-- Name: consumer_complaints consumer_complaints_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.consumer_complaints
    ADD CONSTRAINT consumer_complaints_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: consumer_complaints consumer_complaints_created_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.consumer_complaints
    ADD CONSTRAINT consumer_complaints_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.public_users(id);
--
-- Name: consumer_complaints consumer_complaints_related_prior_complaint_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.consumer_complaints
    ADD CONSTRAINT consumer_complaints_related_prior_complaint_id_fkey FOREIGN KEY (related_prior_complaint_id) REFERENCES public.consumer_complaints(id) ON DELETE SET NULL;
--
-- Name: contracts contracts_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.contracts
    ADD CONSTRAINT contracts_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: control_persons control_persons_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.control_persons
    ADD CONSTRAINT control_persons_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: corrective_actions corrective_actions_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.corrective_actions
    ADD CONSTRAINT corrective_actions_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: corrective_actions corrective_actions_obligation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.corrective_actions
    ADD CONSTRAINT corrective_actions_obligation_id_fkey FOREIGN KEY (obligation_id) REFERENCES public.obligations(id) ON DELETE SET NULL;
--
-- Name: dba_registration_records dba_registration_records_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.dba_registration_records
    ADD CONSTRAINT dba_registration_records_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: dba_registration_records dba_registration_records_dba_team_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.dba_registration_records
    ADD CONSTRAINT dba_registration_records_dba_team_id_fkey FOREIGN KEY (dba_team_id) REFERENCES public.dba_teams(id) ON DELETE CASCADE;
--
-- Name: dba_registrations dba_registrations_assigned_to_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.dba_registrations
    ADD CONSTRAINT dba_registrations_assigned_to_id_fkey FOREIGN KEY (assigned_to_id) REFERENCES public.public_users(id) ON DELETE SET NULL;
--
-- Name: dba_registrations dba_registrations_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.dba_registrations
    ADD CONSTRAINT dba_registrations_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: dba_registrations dba_registrations_filing_request_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.dba_registrations
    ADD CONSTRAINT dba_registrations_filing_request_id_fkey FOREIGN KEY (filing_request_id) REFERENCES public.filing_requests(filing_request_id) ON DELETE SET NULL;
--
-- Name: dba_teams dba_teams_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.dba_teams
    ADD CONSTRAINT dba_teams_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: email_messages email_messages_sender_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.email_messages
    ADD CONSTRAINT email_messages_sender_id_fkey FOREIGN KEY (sender_id) REFERENCES public.public_users(id) ON DELETE SET NULL;
--
-- Name: email_messages email_messages_thread_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.email_messages
    ADD CONSTRAINT email_messages_thread_id_fkey FOREIGN KEY (thread_id) REFERENCES public.email_threads(id) ON DELETE CASCADE;
--
-- Name: email_threads email_threads_assigned_to_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.email_threads
    ADD CONSTRAINT email_threads_assigned_to_fkey FOREIGN KEY (assigned_to) REFERENCES public.public_users(id) ON DELETE SET NULL;
--
-- Name: email_threads email_threads_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.email_threads
    ADD CONSTRAINT email_threads_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: email_threads email_threads_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.email_threads
    ADD CONSTRAINT email_threads_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.public_users(id) ON DELETE SET NULL;
--
-- Name: employee_checklists employee_checklists_assigned_to_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.employee_checklists
    ADD CONSTRAINT employee_checklists_assigned_to_user_id_fkey FOREIGN KEY (assigned_to_user_id) REFERENCES public.public_users(id);
--
-- Name: employee_checklists employee_checklists_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.employee_checklists
    ADD CONSTRAINT employee_checklists_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id) ON DELETE CASCADE;
--
-- Name: employees employees_employment_agreement_document_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.employees
    ADD CONSTRAINT employees_employment_agreement_document_id_fkey FOREIGN KEY (employment_agreement_document_id) REFERENCES public.hr_documents(id) ON DELETE SET NULL;
--
-- Name: employees employees_manager_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.employees
    ADD CONSTRAINT employees_manager_id_fkey FOREIGN KEY (manager_id) REFERENCES public.employees(id) ON DELETE SET NULL;
--
-- Name: employees employees_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.employees
    ADD CONSTRAINT employees_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.public_users(id) ON DELETE SET NULL;
--
-- Name: exam_attachments exam_attachments_exam_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.exam_attachments
    ADD CONSTRAINT exam_attachments_exam_id_fkey FOREIGN KEY (exam_id) REFERENCES public.examinations(id) ON DELETE CASCADE;
--
-- Name: exam_findings exam_findings_exam_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.exam_findings
    ADD CONSTRAINT exam_findings_exam_id_fkey FOREIGN KEY (exam_id) REFERENCES public.examinations(id) ON DELETE CASCADE;
--
-- Name: exam_milestones exam_milestones_exam_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.exam_milestones
    ADD CONSTRAINT exam_milestones_exam_id_fkey FOREIGN KEY (exam_id) REFERENCES public.examinations(id) ON DELETE CASCADE;
--
-- Name: exam_remediation_documents exam_remediation_documents_remediation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.exam_remediation_documents
    ADD CONSTRAINT exam_remediation_documents_remediation_id_fkey FOREIGN KEY (remediation_id) REFERENCES public.exam_remediations(id) ON DELETE CASCADE;
--
-- Name: exam_remediations exam_remediations_exam_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.exam_remediations
    ADD CONSTRAINT exam_remediations_exam_id_fkey FOREIGN KEY (exam_id) REFERENCES public.examinations(id) ON DELETE CASCADE;
--
-- Name: exam_remediations exam_remediations_finding_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.exam_remediations
    ADD CONSTRAINT exam_remediations_finding_id_fkey FOREIGN KEY (finding_id) REFERENCES public.exam_findings(id) ON DELETE SET NULL;
--
-- Name: examinations examinations_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.examinations
    ADD CONSTRAINT examinations_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: examinations examinations_obligation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.examinations
    ADD CONSTRAINT examinations_obligation_id_fkey FOREIGN KEY (obligation_id) REFERENCES public.obligations(id) ON DELETE SET NULL;
--
-- Name: filing_queue filing_queue_filing_request_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.filing_queue
    ADD CONSTRAINT filing_queue_filing_request_id_fkey FOREIGN KEY (filing_request_id) REFERENCES public.filing_requests(filing_request_id) ON DELETE SET NULL;
--
-- Name: filing_queue filing_queue_ra_service_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.filing_queue
    ADD CONSTRAINT filing_queue_ra_service_id_fkey FOREIGN KEY (ra_service_id) REFERENCES public.registered_agent_services(ra_service_id) ON DELETE CASCADE;
--
-- Name: filing_requests filing_requests_assigned_to_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.filing_requests
    ADD CONSTRAINT filing_requests_assigned_to_fkey FOREIGN KEY (assigned_to) REFERENCES public.public_users(id) ON DELETE SET NULL;
--
-- Name: filing_requests filing_requests_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.filing_requests
    ADD CONSTRAINT filing_requests_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: filing_requests filing_requests_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.filing_requests
    ADD CONSTRAINT filing_requests_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.public_users(id) ON DELETE SET NULL;
--
-- Name: clients fk_clients_relationship_owner_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.clients
    ADD CONSTRAINT fk_clients_relationship_owner_id FOREIGN KEY (relationship_owner_id) REFERENCES public.public_users(id) ON DELETE SET NULL;
--
-- Name: company_licenses fk_company_licenses_import_log_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.company_licenses
    ADD CONSTRAINT fk_company_licenses_import_log_id FOREIGN KEY (import_log_id) REFERENCES public.nmls_import_log(id) ON DELETE SET NULL;
--
-- Name: company_licenses fk_company_licenses_last_import_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.company_licenses
    ADD CONSTRAINT fk_company_licenses_last_import_id FOREIGN KEY (last_import_id) REFERENCES public.nmls_import_log(id) ON DELETE SET NULL;
--
-- Name: mlo_persons fk_mlo_persons_last_import_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mlo_persons
    ADD CONSTRAINT fk_mlo_persons_last_import_id FOREIGN KEY (last_import_id) REFERENCES public.nmls_import_log(id) ON DELETE SET NULL;
--
-- Name: mlo_state_licenses fk_mlo_state_licenses_import_log_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mlo_state_licenses
    ADD CONSTRAINT fk_mlo_state_licenses_import_log_id FOREIGN KEY (import_log_id) REFERENCES public.nmls_import_log(id) ON DELETE SET NULL;
--
-- Name: mlo_state_licenses fk_mlo_state_licenses_person_id_mlo; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mlo_state_licenses
    ADD CONSTRAINT fk_mlo_state_licenses_person_id_mlo FOREIGN KEY (person_id) REFERENCES public.mlo_persons(id) ON DELETE CASCADE;
--
-- Name: registered_agents fk_registered_agents_service_id; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.registered_agents
    ADD CONSTRAINT fk_registered_agents_service_id FOREIGN KEY (service_id) REFERENCES public.registered_agent_services(ra_service_id) ON DELETE SET NULL;
--
-- Name: forms_resource_documents forms_resource_documents_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.forms_resource_documents
    ADD CONSTRAINT forms_resource_documents_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: health_score_snapshots health_score_snapshots_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.health_score_snapshots
    ADD CONSTRAINT health_score_snapshots_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: hr_benefits_enrollments hr_benefits_enrollments_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.hr_benefits_enrollments
    ADD CONSTRAINT hr_benefits_enrollments_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.hr_employees(id) ON DELETE CASCADE;
--
-- Name: hr_checklist_items hr_checklist_items_checklist_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.hr_checklist_items
    ADD CONSTRAINT hr_checklist_items_checklist_id_fkey FOREIGN KEY (checklist_id) REFERENCES public.hr_checklists(id) ON DELETE CASCADE;
--
-- Name: hr_checklists hr_checklists_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.hr_checklists
    ADD CONSTRAINT hr_checklists_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.hr_employees(id) ON DELETE CASCADE;
--
-- Name: hr_compensation hr_compensation_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.hr_compensation
    ADD CONSTRAINT hr_compensation_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.hr_employees(id) ON DELETE CASCADE;
--
-- Name: hr_documents hr_documents_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.hr_documents
    ADD CONSTRAINT hr_documents_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id) ON DELETE CASCADE;
--
-- Name: hr_documents hr_documents_person_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.hr_documents
    ADD CONSTRAINT hr_documents_person_id_fkey FOREIGN KEY (person_id) REFERENCES public.people(id) ON DELETE CASCADE;
--
-- Name: hr_documents hr_documents_signed_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.hr_documents
    ADD CONSTRAINT hr_documents_signed_by_user_id_fkey FOREIGN KEY (signed_by_user_id) REFERENCES public.public_users(id);
--
-- Name: hr_employees hr_employees_reports_to_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.hr_employees
    ADD CONSTRAINT hr_employees_reports_to_id_fkey FOREIGN KEY (reports_to_id) REFERENCES public.hr_employees(id);
--
-- Name: hr_pto_balances hr_pto_balances_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.hr_pto_balances
    ADD CONSTRAINT hr_pto_balances_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.hr_employees(id) ON DELETE CASCADE;
--
-- Name: hr_pto_requests hr_pto_requests_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.hr_pto_requests
    ADD CONSTRAINT hr_pto_requests_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.hr_employees(id) ON DELETE CASCADE;
--
-- Name: hr_time_entries hr_time_entries_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.hr_time_entries
    ADD CONSTRAINT hr_time_entries_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.hr_employees(id) ON DELETE CASCADE;
--
-- Name: i9_audit_corrections i9_audit_corrections_approved_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.i9_audit_corrections
    ADD CONSTRAINT i9_audit_corrections_approved_by_user_id_fkey FOREIGN KEY (approved_by_user_id) REFERENCES public.public_users(id);
--
-- Name: i9_audit_corrections i9_audit_corrections_corrected_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.i9_audit_corrections
    ADD CONSTRAINT i9_audit_corrections_corrected_by_user_id_fkey FOREIGN KEY (corrected_by_user_id) REFERENCES public.public_users(id);
--
-- Name: i9_audit_corrections i9_audit_corrections_issue_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.i9_audit_corrections
    ADD CONSTRAINT i9_audit_corrections_issue_id_fkey FOREIGN KEY (issue_id) REFERENCES public.i9_audit_issues(id) ON DELETE CASCADE;
--
-- Name: i9_audit_documents i9_audit_documents_audit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.i9_audit_documents
    ADD CONSTRAINT i9_audit_documents_audit_id_fkey FOREIGN KEY (audit_id) REFERENCES public.i9_audits(id) ON DELETE CASCADE;
--
-- Name: i9_audit_governance i9_audit_governance_audit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.i9_audit_governance
    ADD CONSTRAINT i9_audit_governance_audit_id_fkey FOREIGN KEY (audit_id) REFERENCES public.i9_audits(id) ON DELETE CASCADE;
--
-- Name: i9_audit_issues i9_audit_issues_item_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.i9_audit_issues
    ADD CONSTRAINT i9_audit_issues_item_id_fkey FOREIGN KEY (item_id) REFERENCES public.i9_audit_items(id) ON DELETE CASCADE;
--
-- Name: i9_audit_items i9_audit_items_assigned_reviewer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.i9_audit_items
    ADD CONSTRAINT i9_audit_items_assigned_reviewer_id_fkey FOREIGN KEY (assigned_reviewer_id) REFERENCES public.public_users(id);
--
-- Name: i9_audit_items i9_audit_items_audit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.i9_audit_items
    ADD CONSTRAINT i9_audit_items_audit_id_fkey FOREIGN KEY (audit_id) REFERENCES public.i9_audits(id) ON DELETE CASCADE;
--
-- Name: i9_audit_items i9_audit_items_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.i9_audit_items
    ADD CONSTRAINT i9_audit_items_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.people(id);
--
-- Name: i9_audit_items i9_audit_items_section2_completed_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.i9_audit_items
    ADD CONSTRAINT i9_audit_items_section2_completed_by_user_id_fkey FOREIGN KEY (section2_completed_by_user_id) REFERENCES public.public_users(id);
--
-- Name: i9_audits i9_audits_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.i9_audits
    ADD CONSTRAINT i9_audits_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: i9_audits i9_audits_lead_auditor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.i9_audits
    ADD CONSTRAINT i9_audits_lead_auditor_id_fkey FOREIGN KEY (lead_auditor_id) REFERENCES public.public_users(id);
--
-- Name: invitations invitations_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.invitations
    ADD CONSTRAINT invitations_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: invoices invoices_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.invoices
    ADD CONSTRAINT invoices_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: lead_activities lead_activities_lead_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lead_activities
    ADD CONSTRAINT lead_activities_lead_id_fkey FOREIGN KEY (lead_id) REFERENCES public.leads(id) ON DELETE CASCADE;
--
-- Name: lead_attachments lead_attachments_lead_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lead_attachments
    ADD CONSTRAINT lead_attachments_lead_id_fkey FOREIGN KEY (lead_id) REFERENCES public.leads(id) ON DELETE CASCADE;
--
-- Name: lead_meetings lead_meetings_lead_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lead_meetings
    ADD CONSTRAINT lead_meetings_lead_id_fkey FOREIGN KEY (lead_id) REFERENCES public.leads(id) ON DELETE CASCADE;
--
-- Name: lead_notes lead_notes_lead_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lead_notes
    ADD CONSTRAINT lead_notes_lead_id_fkey FOREIGN KEY (lead_id) REFERENCES public.leads(id) ON DELETE CASCADE;
--
-- Name: lead_research_cache lead_research_cache_lead_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lead_research_cache
    ADD CONSTRAINT lead_research_cache_lead_id_fkey FOREIGN KEY (lead_id) REFERENCES public.leads(id) ON DELETE CASCADE;
--
-- Name: license_item_title_pattern license_item_title_pattern_license_item_type_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.license_item_title_pattern
    ADD CONSTRAINT license_item_title_pattern_license_item_type_id_fkey FOREIGN KEY (license_item_type_id) REFERENCES public.license_item_type_config(id) ON DELETE CASCADE;
--
-- Name: licensing_programs licensing_programs_assigned_analyst_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.licensing_programs
    ADD CONSTRAINT licensing_programs_assigned_analyst_id_fkey FOREIGN KEY (assigned_analyst_id) REFERENCES public.public_users(id) ON DELETE SET NULL;
--
-- Name: licensing_programs licensing_programs_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.licensing_programs
    ADD CONSTRAINT licensing_programs_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: lms_training_courses lms_training_courses_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lms_training_courses
    ADD CONSTRAINT lms_training_courses_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: lms_training_metrics lms_training_metrics_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lms_training_metrics
    ADD CONSTRAINT lms_training_metrics_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: lms_training_progress lms_training_progress_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lms_training_progress
    ADD CONSTRAINT lms_training_progress_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: lms_training_sync_log lms_training_sync_log_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lms_training_sync_log
    ADD CONSTRAINT lms_training_sync_log_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: lms_training_users lms_training_users_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lms_training_users
    ADD CONSTRAINT lms_training_users_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: lo_comp_audit_documents lo_comp_audit_documents_audit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lo_comp_audit_documents
    ADD CONSTRAINT lo_comp_audit_documents_audit_id_fkey FOREIGN KEY (audit_id) REFERENCES public.lo_comp_audits(id) ON DELETE CASCADE;
--
-- Name: lo_comp_audit_findings lo_comp_audit_findings_audit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lo_comp_audit_findings
    ADD CONSTRAINT lo_comp_audit_findings_audit_id_fkey FOREIGN KEY (audit_id) REFERENCES public.lo_comp_audits(id) ON DELETE CASCADE;
--
-- Name: lo_comp_audit_findings lo_comp_audit_findings_loan_audit_loan_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lo_comp_audit_findings
    ADD CONSTRAINT lo_comp_audit_findings_loan_audit_loan_id_fkey FOREIGN KEY (loan_audit_loan_id) REFERENCES public.lo_comp_audit_loans(id) ON DELETE SET NULL;
--
-- Name: lo_comp_audit_loans lo_comp_audit_loans_audit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lo_comp_audit_loans
    ADD CONSTRAINT lo_comp_audit_loans_audit_id_fkey FOREIGN KEY (audit_id) REFERENCES public.lo_comp_audits(id) ON DELETE CASCADE;
--
-- Name: lo_comp_audits lo_comp_audits_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lo_comp_audits
    ADD CONSTRAINT lo_comp_audits_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: lo_comp_audits lo_comp_audits_lead_auditor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lo_comp_audits
    ADD CONSTRAINT lo_comp_audits_lead_auditor_id_fkey FOREIGN KEY (lead_auditor_id) REFERENCES public.public_users(id);
--
-- Name: lo_comp_comp_events lo_comp_comp_events_audit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.lo_comp_comp_events
    ADD CONSTRAINT lo_comp_comp_events_audit_id_fkey FOREIGN KEY (audit_id) REFERENCES public.lo_comp_audits(id) ON DELETE CASCADE;
--
-- Name: loan_audit_attachments loan_audit_attachments_audit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.loan_audit_attachments
    ADD CONSTRAINT loan_audit_attachments_audit_id_fkey FOREIGN KEY (audit_id) REFERENCES public.loan_audits(id) ON DELETE CASCADE;
--
-- Name: loan_audit_attachments loan_audit_attachments_uploaded_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.loan_audit_attachments
    ADD CONSTRAINT loan_audit_attachments_uploaded_by_fkey FOREIGN KEY (uploaded_by) REFERENCES public.public_users(id);
--
-- Name: loan_audit_audit_trail loan_audit_audit_trail_audit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.loan_audit_audit_trail
    ADD CONSTRAINT loan_audit_audit_trail_audit_id_fkey FOREIGN KEY (audit_id) REFERENCES public.loan_audits(id) ON DELETE CASCADE;
--
-- Name: loan_audit_audit_trail loan_audit_audit_trail_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.loan_audit_audit_trail
    ADD CONSTRAINT loan_audit_audit_trail_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.public_users(id) ON DELETE CASCADE;
--
-- Name: loan_audit_checklist_items loan_audit_checklist_items_audit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.loan_audit_checklist_items
    ADD CONSTRAINT loan_audit_checklist_items_audit_id_fkey FOREIGN KEY (audit_id) REFERENCES public.loan_audits(id) ON DELETE CASCADE;
--
-- Name: loan_audit_cycle_responses loan_audit_cycle_responses_acknowledged_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.loan_audit_cycle_responses
    ADD CONSTRAINT loan_audit_cycle_responses_acknowledged_by_fkey FOREIGN KEY (acknowledged_by) REFERENCES public.public_users(id);
--
-- Name: loan_audit_cycle_responses loan_audit_cycle_responses_cycle_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.loan_audit_cycle_responses
    ADD CONSTRAINT loan_audit_cycle_responses_cycle_id_fkey FOREIGN KEY (cycle_id) REFERENCES public.loan_audit_cycles(id) ON DELETE CASCADE;
--
-- Name: loan_audit_cycle_responses loan_audit_cycle_responses_finding_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.loan_audit_cycle_responses
    ADD CONSTRAINT loan_audit_cycle_responses_finding_id_fkey FOREIGN KEY (finding_id) REFERENCES public.loan_audit_findings(id) ON DELETE SET NULL;
--
-- Name: loan_audit_cycle_responses loan_audit_cycle_responses_verified_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.loan_audit_cycle_responses
    ADD CONSTRAINT loan_audit_cycle_responses_verified_by_fkey FOREIGN KEY (verified_by) REFERENCES public.public_users(id);
--
-- Name: loan_audit_cycles loan_audit_cycles_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.loan_audit_cycles
    ADD CONSTRAINT loan_audit_cycles_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: loan_audit_cycles loan_audit_cycles_obligation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.loan_audit_cycles
    ADD CONSTRAINT loan_audit_cycles_obligation_id_fkey FOREIGN KEY (obligation_id) REFERENCES public.obligations(id) ON DELETE SET NULL;
--
-- Name: loan_audit_cycles loan_audit_cycles_qc_plan_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.loan_audit_cycles
    ADD CONSTRAINT loan_audit_cycles_qc_plan_id_fkey FOREIGN KEY (qc_plan_id) REFERENCES public.qc_plans(id) ON DELETE SET NULL;
--
-- Name: loan_audit_findings loan_audit_findings_audit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.loan_audit_findings
    ADD CONSTRAINT loan_audit_findings_audit_id_fkey FOREIGN KEY (audit_id) REFERENCES public.loan_audits(id) ON DELETE CASCADE;
--
-- Name: loan_audits loan_audits_assigned_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.loan_audits
    ADD CONSTRAINT loan_audits_assigned_user_id_fkey FOREIGN KEY (assigned_user_id) REFERENCES public.public_users(id);
--
-- Name: loan_audits loan_audits_cycle_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.loan_audits
    ADD CONSTRAINT loan_audits_cycle_id_fkey FOREIGN KEY (cycle_id) REFERENCES public.loan_audit_cycles(id) ON DELETE CASCADE;
--
-- Name: loan_audits loan_audits_loan_officer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.loan_audits
    ADD CONSTRAINT loan_audits_loan_officer_id_fkey FOREIGN KEY (loan_officer_id) REFERENCES public.people(id) ON DELETE SET NULL;
--
-- Name: loan_audits loan_audits_mlo_person_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.loan_audits
    ADD CONSTRAINT loan_audits_mlo_person_id_fkey FOREIGN KEY (mlo_person_id) REFERENCES public.mlo_persons(id) ON DELETE SET NULL;
--
-- Name: loan_audits loan_audits_reviewed_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.loan_audits
    ADD CONSTRAINT loan_audits_reviewed_by_user_id_fkey FOREIGN KEY (reviewed_by_user_id) REFERENCES public.public_users(id);
--
-- Name: mcr_filing_activities mcr_filing_activities_filing_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mcr_filing_activities
    ADD CONSTRAINT mcr_filing_activities_filing_id_fkey FOREIGN KEY (filing_id) REFERENCES public.mcr_filings(id) ON DELETE CASCADE;
--
-- Name: mcr_filing_activities mcr_filing_activities_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mcr_filing_activities
    ADD CONSTRAINT mcr_filing_activities_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.public_users(id);
--
-- Name: mcr_filing_attachments mcr_filing_attachments_filing_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mcr_filing_attachments
    ADD CONSTRAINT mcr_filing_attachments_filing_id_fkey FOREIGN KEY (filing_id) REFERENCES public.mcr_filings(id) ON DELETE CASCADE;
--
-- Name: mcr_filing_attachments mcr_filing_attachments_uploaded_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mcr_filing_attachments
    ADD CONSTRAINT mcr_filing_attachments_uploaded_by_fkey FOREIGN KEY (uploaded_by) REFERENCES public.public_users(id);
--
-- Name: mcr_filings mcr_filings_owner_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mcr_filings
    ADD CONSTRAINT mcr_filings_owner_user_id_fkey FOREIGN KEY (owner_user_id) REFERENCES public.public_users(id);
--
-- Name: mcr_filings mcr_filings_period_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mcr_filings
    ADD CONSTRAINT mcr_filings_period_id_fkey FOREIGN KEY (period_id) REFERENCES public.mcr_periods(id) ON DELETE CASCADE;
--
-- Name: mcr_periods mcr_periods_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mcr_periods
    ADD CONSTRAINT mcr_periods_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: mlo_licensing_order_activities mlo_licensing_order_activities_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mlo_licensing_order_activities
    ADD CONSTRAINT mlo_licensing_order_activities_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.mlo_licensing_orders(id) ON DELETE CASCADE;
--
-- Name: mlo_licensing_order_activities mlo_licensing_order_activities_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mlo_licensing_order_activities
    ADD CONSTRAINT mlo_licensing_order_activities_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.public_users(id);
--
-- Name: mlo_licensing_order_documents mlo_licensing_order_documents_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mlo_licensing_order_documents
    ADD CONSTRAINT mlo_licensing_order_documents_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.mlo_licensing_orders(id) ON DELETE CASCADE;
--
-- Name: mlo_licensing_order_documents mlo_licensing_order_documents_uploaded_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mlo_licensing_order_documents
    ADD CONSTRAINT mlo_licensing_order_documents_uploaded_by_fkey FOREIGN KEY (uploaded_by) REFERENCES public.public_users(id);
--
-- Name: mlo_licensing_orders mlo_licensing_orders_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mlo_licensing_orders
    ADD CONSTRAINT mlo_licensing_orders_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: mlo_licensing_orders mlo_licensing_orders_ease_owner_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mlo_licensing_orders
    ADD CONSTRAINT mlo_licensing_orders_ease_owner_id_fkey FOREIGN KEY (ease_owner_id) REFERENCES public.public_users(id);
--
-- Name: mlo_persons mlo_persons_branch_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mlo_persons
    ADD CONSTRAINT mlo_persons_branch_id_fkey FOREIGN KEY (branch_id) REFERENCES public.client_branches(id) ON DELETE SET NULL;
--
-- Name: mlo_persons mlo_persons_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mlo_persons
    ADD CONSTRAINT mlo_persons_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: mlo_persons mlo_persons_dba_team_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mlo_persons
    ADD CONSTRAINT mlo_persons_dba_team_id_fkey FOREIGN KEY (dba_team_id) REFERENCES public.dba_teams(id) ON DELETE SET NULL;
--
-- Name: mlo_state_licenses mlo_state_licenses_mlo_person_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mlo_state_licenses
    ADD CONSTRAINT mlo_state_licenses_mlo_person_id_fkey FOREIGN KEY (mlo_person_id) REFERENCES public.mlo_persons(id) ON DELETE SET NULL;
--
-- Name: mlo_training_records mlo_training_records_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mlo_training_records
    ADD CONSTRAINT mlo_training_records_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: mlo_training_records mlo_training_records_obligation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.mlo_training_records
    ADD CONSTRAINT mlo_training_records_obligation_id_fkey FOREIGN KEY (obligation_id) REFERENCES public.obligations(id) ON DELETE SET NULL;
--
-- Name: nmls_cascade_pending nmls_cascade_pending_import_log_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.nmls_cascade_pending
    ADD CONSTRAINT nmls_cascade_pending_import_log_id_fkey FOREIGN KEY (import_log_id) REFERENCES public.nmls_import_log(id);
--
-- Name: nmls_company_license_items nmls_company_license_items_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.nmls_company_license_items
    ADD CONSTRAINT nmls_company_license_items_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: nmls_company_license_items nmls_company_license_items_import_log_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.nmls_company_license_items
    ADD CONSTRAINT nmls_company_license_items_import_log_id_fkey FOREIGN KEY (import_log_id) REFERENCES public.nmls_import_log(id) ON DELETE SET NULL;
--
-- Name: nmls_company_license_items nmls_company_license_items_last_import_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.nmls_company_license_items
    ADD CONSTRAINT nmls_company_license_items_last_import_id_fkey FOREIGN KEY (last_import_id) REFERENCES public.nmls_import_log(id) ON DELETE SET NULL;
--
-- Name: nmls_company_license_items nmls_company_license_items_license_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.nmls_company_license_items
    ADD CONSTRAINT nmls_company_license_items_license_id_fkey FOREIGN KEY (license_id) REFERENCES public.company_licenses(id) ON DELETE SET NULL;
--
-- Name: nmls_import_log nmls_import_log_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.nmls_import_log
    ADD CONSTRAINT nmls_import_log_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: nmls_import_snapshot nmls_import_snapshot_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.nmls_import_snapshot
    ADD CONSTRAINT nmls_import_snapshot_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: nmls_import_snapshot nmls_import_snapshot_first_seen_import_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.nmls_import_snapshot
    ADD CONSTRAINT nmls_import_snapshot_first_seen_import_id_fkey FOREIGN KEY (first_seen_import_id) REFERENCES public.nmls_import_log(id) ON DELETE SET NULL;
--
-- Name: nmls_import_snapshot nmls_import_snapshot_import_log_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.nmls_import_snapshot
    ADD CONSTRAINT nmls_import_snapshot_import_log_id_fkey FOREIGN KEY (import_log_id) REFERENCES public.nmls_import_log(id) ON DELETE CASCADE;
--
-- Name: nmls_import_snapshot nmls_import_snapshot_last_seen_import_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.nmls_import_snapshot
    ADD CONSTRAINT nmls_import_snapshot_last_seen_import_id_fkey FOREIGN KEY (last_seen_import_id) REFERENCES public.nmls_import_log(id) ON DELETE SET NULL;
--
-- Name: nmls_individual_license_items nmls_individual_license_items_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.nmls_individual_license_items
    ADD CONSTRAINT nmls_individual_license_items_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: nmls_individual_license_items nmls_individual_license_items_import_log_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.nmls_individual_license_items
    ADD CONSTRAINT nmls_individual_license_items_import_log_id_fkey FOREIGN KEY (import_log_id) REFERENCES public.nmls_import_log(id) ON DELETE SET NULL;
--
-- Name: nmls_individual_license_items nmls_individual_license_items_last_import_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.nmls_individual_license_items
    ADD CONSTRAINT nmls_individual_license_items_last_import_id_fkey FOREIGN KEY (last_import_id) REFERENCES public.nmls_import_log(id) ON DELETE SET NULL;
--
-- Name: nmls_individual_license_items nmls_individual_license_items_license_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.nmls_individual_license_items
    ADD CONSTRAINT nmls_individual_license_items_license_id_fkey FOREIGN KEY (license_id) REFERENCES public.company_licenses(id) ON DELETE SET NULL;
--
-- Name: nmls_license_items nmls_license_items_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.nmls_license_items
    ADD CONSTRAINT nmls_license_items_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: nmls_license_items nmls_license_items_company_license_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.nmls_license_items
    ADD CONSTRAINT nmls_license_items_company_license_id_fkey FOREIGN KEY (company_license_id) REFERENCES public.company_licenses(id) ON DELETE SET NULL;
--
-- Name: nmls_license_items nmls_license_items_import_log_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.nmls_license_items
    ADD CONSTRAINT nmls_license_items_import_log_id_fkey FOREIGN KEY (import_log_id) REFERENCES public.nmls_import_log(id) ON DELETE SET NULL;
--
-- Name: nmls_license_items nmls_license_items_license_item_type_config_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.nmls_license_items
    ADD CONSTRAINT nmls_license_items_license_item_type_config_id_fkey FOREIGN KEY (license_item_type_config_id) REFERENCES public.license_item_type_config(id) ON DELETE SET NULL;
--
-- Name: nmls_license_items nmls_license_items_mlo_person_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.nmls_license_items
    ADD CONSTRAINT nmls_license_items_mlo_person_id_fkey FOREIGN KEY (mlo_person_id) REFERENCES public.mlo_persons(id) ON DELETE SET NULL;
--
-- Name: nmls_license_items nmls_license_items_mlo_state_license_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.nmls_license_items
    ADD CONSTRAINT nmls_license_items_mlo_state_license_id_fkey FOREIGN KEY (mlo_state_license_id) REFERENCES public.mlo_state_licenses(id) ON DELETE SET NULL;
--
-- Name: nmls_license_items nmls_license_items_pattern_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.nmls_license_items
    ADD CONSTRAINT nmls_license_items_pattern_id_fkey FOREIGN KEY (pattern_id) REFERENCES public.license_item_title_pattern(id) ON DELETE SET NULL;
--
-- Name: nmls_license_items nmls_license_items_resolved_import_log_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.nmls_license_items
    ADD CONSTRAINT nmls_license_items_resolved_import_log_id_fkey FOREIGN KEY (resolved_import_log_id) REFERENCES public.nmls_import_log(id) ON DELETE SET NULL;
--
-- Name: nmls_license_items nmls_license_items_snapshot_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.nmls_license_items
    ADD CONSTRAINT nmls_license_items_snapshot_id_fkey FOREIGN KEY (snapshot_id) REFERENCES public.nmls_import_snapshot(id) ON DELETE SET NULL;
--
-- Name: nmls_status_history nmls_status_history_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.nmls_status_history
    ADD CONSTRAINT nmls_status_history_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: nmls_status_history nmls_status_history_import_log_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.nmls_status_history
    ADD CONSTRAINT nmls_status_history_import_log_id_fkey FOREIGN KEY (import_log_id) REFERENCES public.nmls_import_log(id) ON DELETE SET NULL;
--
-- Name: notification_preferences notification_preferences_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.notification_preferences
    ADD CONSTRAINT notification_preferences_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: obligation_engine_log obligation_engine_log_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.obligation_engine_log
    ADD CONSTRAINT obligation_engine_log_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: obligation_engine_log obligation_engine_log_obligation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.obligation_engine_log
    ADD CONSTRAINT obligation_engine_log_obligation_id_fkey FOREIGN KEY (obligation_id) REFERENCES public.obligations(id);
--
-- Name: obligation_engine_log obligation_engine_log_template_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.obligation_engine_log
    ADD CONSTRAINT obligation_engine_log_template_id_fkey FOREIGN KEY (template_id) REFERENCES public.obligation_templates(id);
--
-- Name: obligation_evidence obligation_evidence_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.obligation_evidence
    ADD CONSTRAINT obligation_evidence_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: obligation_evidence obligation_evidence_obligation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.obligation_evidence
    ADD CONSTRAINT obligation_evidence_obligation_id_fkey FOREIGN KEY (obligation_id) REFERENCES public.obligations(id) ON DELETE CASCADE;
--
-- Name: obligation_fulfillments obligation_fulfillments_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.obligation_fulfillments
    ADD CONSTRAINT obligation_fulfillments_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: obligation_fulfillments obligation_fulfillments_fulfilled_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.obligation_fulfillments
    ADD CONSTRAINT obligation_fulfillments_fulfilled_by_fkey FOREIGN KEY (fulfilled_by) REFERENCES public.public_users(id) ON DELETE SET NULL;
--
-- Name: obligation_fulfillments obligation_fulfillments_obligation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.obligation_fulfillments
    ADD CONSTRAINT obligation_fulfillments_obligation_id_fkey FOREIGN KEY (obligation_id) REFERENCES public.obligations(id) ON DELETE CASCADE;
--
-- Name: obligation_playbook_map obligation_playbook_map_playbook_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.obligation_playbook_map
    ADD CONSTRAINT obligation_playbook_map_playbook_id_fkey FOREIGN KEY (playbook_id) REFERENCES public.state_licensing_playbooks(id) ON DELETE SET NULL;
--
-- Name: obligation_playbook_map obligation_playbook_map_rule_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.obligation_playbook_map
    ADD CONSTRAINT obligation_playbook_map_rule_id_fkey FOREIGN KEY (rule_id) REFERENCES public.cascade_trigger_rules(id) ON DELETE CASCADE;
--
-- Name: obligation_status_history obligation_status_history_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.obligation_status_history
    ADD CONSTRAINT obligation_status_history_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: obligation_status_history obligation_status_history_obligation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.obligation_status_history
    ADD CONSTRAINT obligation_status_history_obligation_id_fkey FOREIGN KEY (obligation_id) REFERENCES public.obligations(id) ON DELETE CASCADE;
--
-- Name: obligations obligations_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.obligations
    ADD CONSTRAINT obligations_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: people people_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.people
    ADD CONSTRAINT people_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: policy_warning_instances policy_warning_instances_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.policy_warning_instances
    ADD CONSTRAINT policy_warning_instances_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: policy_warning_instances policy_warning_instances_company_policy_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.policy_warning_instances
    ADD CONSTRAINT policy_warning_instances_company_policy_id_fkey FOREIGN KEY (company_policy_id) REFERENCES public.company_policies(id) ON DELETE CASCADE;
--
-- Name: policy_warning_instances policy_warning_instances_rule_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.policy_warning_instances
    ADD CONSTRAINT policy_warning_instances_rule_id_fkey FOREIGN KEY (rule_id) REFERENCES public.policy_warning_rules(id) ON DELETE SET NULL;
--
-- Name: projects projects_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.projects
    ADD CONSTRAINT projects_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: proof_of_value_reports proof_of_value_reports_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.proof_of_value_reports
    ADD CONSTRAINT proof_of_value_reports_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: pto_balances pto_balances_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.pto_balances
    ADD CONSTRAINT pto_balances_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id) ON DELETE CASCADE;
--
-- Name: pto_requests pto_requests_approved_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.pto_requests
    ADD CONSTRAINT pto_requests_approved_by_user_id_fkey FOREIGN KEY (approved_by_user_id) REFERENCES public.public_users(id);
--
-- Name: pto_requests pto_requests_denied_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.pto_requests
    ADD CONSTRAINT pto_requests_denied_by_user_id_fkey FOREIGN KEY (denied_by_user_id) REFERENCES public.public_users(id);
--
-- Name: pto_requests pto_requests_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.pto_requests
    ADD CONSTRAINT pto_requests_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id) ON DELETE CASCADE;
--
-- Name: public_users public_users_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.public_users
    ADD CONSTRAINT public_users_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id);
--
-- Name: public_users public_users_invited_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.public_users
    ADD CONSTRAINT public_users_invited_by_fkey FOREIGN KEY (invited_by) REFERENCES public.public_users(id) ON DELETE SET NULL;
--
-- Name: qc_plans qc_plans_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.qc_plans
    ADD CONSTRAINT qc_plans_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: questionnaire_responses questionnaire_responses_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.questionnaire_responses
    ADD CONSTRAINT questionnaire_responses_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: questionnaire_responses questionnaire_responses_question_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.questionnaire_responses
    ADD CONSTRAINT questionnaire_responses_question_id_fkey FOREIGN KEY (question_id) REFERENCES public.questionnaire_questions(id) ON DELETE CASCADE;
--
-- Name: ra_service_documents ra_service_documents_ra_service_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.ra_service_documents
    ADD CONSTRAINT ra_service_documents_ra_service_id_fkey FOREIGN KEY (ra_service_id) REFERENCES public.registered_agent_services(ra_service_id) ON DELETE CASCADE;
--
-- Name: ra_service_documents ra_service_documents_uploaded_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.ra_service_documents
    ADD CONSTRAINT ra_service_documents_uploaded_by_fkey FOREIGN KEY (uploaded_by) REFERENCES public.public_users(id) ON DELETE SET NULL;
--
-- Name: registered_agent_services registered_agent_services_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.registered_agent_services
    ADD CONSTRAINT registered_agent_services_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: registered_agents registered_agents_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.registered_agents
    ADD CONSTRAINT registered_agents_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: registered_agents registered_agents_next_annual_report_assignee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.registered_agents
    ADD CONSTRAINT registered_agents_next_annual_report_assignee_id_fkey FOREIGN KEY (next_annual_report_assignee_id) REFERENCES public.public_users(id) ON DELETE SET NULL;
--
-- Name: regulatory_actions regulatory_actions_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.regulatory_actions
    ADD CONSTRAINT regulatory_actions_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: regulatory_actions regulatory_actions_obligation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.regulatory_actions
    ADD CONSTRAINT regulatory_actions_obligation_id_fkey FOREIGN KEY (obligation_id) REFERENCES public.obligations(id) ON DELETE SET NULL;
--
-- Name: regulatory_intelligence regulatory_intelligence_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.regulatory_intelligence
    ADD CONSTRAINT regulatory_intelligence_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.public_users(id);
--
-- Name: regulatory_intelligence_documents regulatory_intelligence_documents_intelligence_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.regulatory_intelligence_documents
    ADD CONSTRAINT regulatory_intelligence_documents_intelligence_id_fkey FOREIGN KEY (intelligence_id) REFERENCES public.regulatory_intelligence(id) ON DELETE CASCADE;
--
-- Name: regulatory_intelligence_documents regulatory_intelligence_documents_uploaded_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.regulatory_intelligence_documents
    ADD CONSTRAINT regulatory_intelligence_documents_uploaded_by_fkey FOREIGN KEY (uploaded_by) REFERENCES public.public_users(id);
--
-- Name: regulatory_intelligence_tags regulatory_intelligence_tags_intelligence_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.regulatory_intelligence_tags
    ADD CONSTRAINT regulatory_intelligence_tags_intelligence_id_fkey FOREIGN KEY (intelligence_id) REFERENCES public.regulatory_intelligence(id) ON DELETE CASCADE;
--
-- Name: regulatory_intelligence regulatory_intelligence_updated_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.regulatory_intelligence
    ADD CONSTRAINT regulatory_intelligence_updated_by_fkey FOREIGN KEY (updated_by) REFERENCES public.public_users(id);
--
-- Name: service_agreements service_agreements_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.service_agreements
    ADD CONSTRAINT service_agreements_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: service_orders service_orders_assigned_to_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.service_orders
    ADD CONSTRAINT service_orders_assigned_to_fkey FOREIGN KEY (assigned_to) REFERENCES public.public_users(id) ON DELETE SET NULL;
--
-- Name: service_orders service_orders_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.service_orders
    ADD CONSTRAINT service_orders_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE RESTRICT;
--
-- Name: service_orders service_orders_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.service_orders
    ADD CONSTRAINT service_orders_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.public_users(id) ON DELETE SET NULL;
--
-- Name: service_orders service_orders_next_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.service_orders
    ADD CONSTRAINT service_orders_next_order_id_fkey FOREIGN KEY (next_order_id) REFERENCES public.service_orders(id) ON DELETE SET NULL;
--
-- Name: service_orders service_orders_parent_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.service_orders
    ADD CONSTRAINT service_orders_parent_order_id_fkey FOREIGN KEY (parent_order_id) REFERENCES public.service_orders(id) ON DELETE SET NULL;
--
-- Name: state_filing_activities state_filing_activities_filing_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.state_filing_activities
    ADD CONSTRAINT state_filing_activities_filing_id_fkey FOREIGN KEY (filing_id) REFERENCES public.state_filings(id) ON DELETE CASCADE;
--
-- Name: state_filing_activities state_filing_activities_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.state_filing_activities
    ADD CONSTRAINT state_filing_activities_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.public_users(id);
--
-- Name: state_filing_attachments state_filing_attachments_filing_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.state_filing_attachments
    ADD CONSTRAINT state_filing_attachments_filing_id_fkey FOREIGN KEY (filing_id) REFERENCES public.state_filings(id) ON DELETE CASCADE;
--
-- Name: state_filing_attachments state_filing_attachments_uploaded_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.state_filing_attachments
    ADD CONSTRAINT state_filing_attachments_uploaded_by_fkey FOREIGN KEY (uploaded_by) REFERENCES public.public_users(id);
--
-- Name: state_filing_periods state_filing_periods_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.state_filing_periods
    ADD CONSTRAINT state_filing_periods_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: state_filings state_filings_license_order_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.state_filings
    ADD CONSTRAINT state_filings_license_order_id_fkey FOREIGN KEY (license_order_id) REFERENCES public.company_license_orders(id) ON DELETE SET NULL;
--
-- Name: state_filings state_filings_owner_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.state_filings
    ADD CONSTRAINT state_filings_owner_user_id_fkey FOREIGN KEY (owner_user_id) REFERENCES public.public_users(id);
--
-- Name: state_filings state_filings_period_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.state_filings
    ADD CONSTRAINT state_filings_period_id_fkey FOREIGN KEY (period_id) REFERENCES public.state_filing_periods(id) ON DELETE CASCADE;
--
-- Name: support_ticket_comments support_ticket_comments_author_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.support_ticket_comments
    ADD CONSTRAINT support_ticket_comments_author_id_fkey FOREIGN KEY (author_id) REFERENCES public.public_users(id) ON DELETE SET NULL;
--
-- Name: support_ticket_comments support_ticket_comments_ticket_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.support_ticket_comments
    ADD CONSTRAINT support_ticket_comments_ticket_id_fkey FOREIGN KEY (ticket_id) REFERENCES public.support_tickets(id) ON DELETE CASCADE;
--
-- Name: support_ticket_related_records support_ticket_related_records_ticket_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.support_ticket_related_records
    ADD CONSTRAINT support_ticket_related_records_ticket_id_fkey FOREIGN KEY (ticket_id) REFERENCES public.support_tickets(id) ON DELETE CASCADE;
--
-- Name: support_tickets support_tickets_assigned_to_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.support_tickets
    ADD CONSTRAINT support_tickets_assigned_to_fkey FOREIGN KEY (assigned_to) REFERENCES public.public_users(id) ON DELETE SET NULL;
--
-- Name: support_tickets support_tickets_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.support_tickets
    ADD CONSTRAINT support_tickets_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: support_tickets support_tickets_submitted_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.support_tickets
    ADD CONSTRAINT support_tickets_submitted_by_fkey FOREIGN KEY (submitted_by) REFERENCES public.public_users(id) ON DELETE SET NULL;
--
-- Name: support_tickets support_tickets_thread_root_ticket_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.support_tickets
    ADD CONSTRAINT support_tickets_thread_root_ticket_id_fkey FOREIGN KEY (thread_root_ticket_id) REFERENCES public.support_tickets(id);
--
-- Name: surety_bonds surety_bonds_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.surety_bonds
    ADD CONSTRAINT surety_bonds_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id);
--
-- Name: surety_bonds surety_bonds_license_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.surety_bonds
    ADD CONSTRAINT surety_bonds_license_id_fkey FOREIGN KEY (license_id) REFERENCES public.company_licenses(id) ON DELETE SET NULL;
--
-- Name: suspicious_activity_documents suspicious_activity_documents_report_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.suspicious_activity_documents
    ADD CONSTRAINT suspicious_activity_documents_report_id_fkey FOREIGN KEY (report_id) REFERENCES public.suspicious_activity_reports(id) ON DELETE CASCADE;
--
-- Name: suspicious_activity_documents suspicious_activity_documents_uploaded_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.suspicious_activity_documents
    ADD CONSTRAINT suspicious_activity_documents_uploaded_by_id_fkey FOREIGN KEY (uploaded_by_id) REFERENCES public.public_users(id);
--
-- Name: suspicious_activity_logs suspicious_activity_logs_report_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.suspicious_activity_logs
    ADD CONSTRAINT suspicious_activity_logs_report_id_fkey FOREIGN KEY (report_id) REFERENCES public.suspicious_activity_reports(id) ON DELETE CASCADE;
--
-- Name: suspicious_activity_logs suspicious_activity_logs_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.suspicious_activity_logs
    ADD CONSTRAINT suspicious_activity_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.public_users(id);
--
-- Name: suspicious_activity_reports suspicious_activity_reports_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.suspicious_activity_reports
    ADD CONSTRAINT suspicious_activity_reports_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: suspicious_activity_reports suspicious_activity_reports_co_reviewer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.suspicious_activity_reports
    ADD CONSTRAINT suspicious_activity_reports_co_reviewer_id_fkey FOREIGN KEY (co_reviewer_id) REFERENCES public.public_users(id) ON DELETE SET NULL;
--
-- Name: suspicious_activity_reports suspicious_activity_reports_created_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.suspicious_activity_reports
    ADD CONSTRAINT suspicious_activity_reports_created_by_id_fkey FOREIGN KEY (created_by_id) REFERENCES public.public_users(id);
--
-- Name: suspicious_activity_reports suspicious_activity_reports_investigator_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.suspicious_activity_reports
    ADD CONSTRAINT suspicious_activity_reports_investigator_id_fkey FOREIGN KEY (investigator_id) REFERENCES public.public_users(id) ON DELETE SET NULL;
--
-- Name: suspicious_activity_reports suspicious_activity_reports_parent_sar_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.suspicious_activity_reports
    ADD CONSTRAINT suspicious_activity_reports_parent_sar_id_fkey FOREIGN KEY (parent_sar_id) REFERENCES public.suspicious_activity_reports(id) ON DELETE SET NULL;
--
-- Name: suspicious_activity_reports suspicious_activity_reports_reported_by_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.suspicious_activity_reports
    ADD CONSTRAINT suspicious_activity_reports_reported_by_id_fkey FOREIGN KEY (reported_by_id) REFERENCES public.people(id);
--
-- Name: suspicious_activity_reports suspicious_activity_reports_second_level_reviewer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.suspicious_activity_reports
    ADD CONSTRAINT suspicious_activity_reports_second_level_reviewer_id_fkey FOREIGN KEY (second_level_reviewer_id) REFERENCES public.public_users(id) ON DELETE SET NULL;
--
-- Name: task_checklist_items task_checklist_items_task_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.task_checklist_items
    ADD CONSTRAINT task_checklist_items_task_id_fkey FOREIGN KEY (task_id) REFERENCES public.tasks(id) ON DELETE CASCADE;
--
-- Name: task_comments task_comments_task_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.task_comments
    ADD CONSTRAINT task_comments_task_id_fkey FOREIGN KEY (task_id) REFERENCES public.tasks(id) ON DELETE CASCADE;
--
-- Name: task_watchers task_watchers_task_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.task_watchers
    ADD CONSTRAINT task_watchers_task_id_fkey FOREIGN KEY (task_id) REFERENCES public.tasks(id) ON DELETE CASCADE;
--
-- Name: tasks tasks_depends_on_task_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_depends_on_task_id_fkey FOREIGN KEY (depends_on_task_id) REFERENCES public.tasks(id) ON DELETE SET NULL;
--
-- Name: tasks tasks_obligation_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_obligation_id_fkey FOREIGN KEY (obligation_id) REFERENCES public.obligations(id) ON DELETE SET NULL;
--
-- Name: tasks tasks_parent_task_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_parent_task_id_fkey FOREIGN KEY (parent_task_id) REFERENCES public.tasks(id) ON DELETE CASCADE;
--
-- Name: tasks tasks_recurrence_parent_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_recurrence_parent_id_fkey FOREIGN KEY (recurrence_parent_id) REFERENCES public.tasks(id) ON DELETE SET NULL;
--
-- Name: tasks tasks_work_queue_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.tasks
    ADD CONSTRAINT tasks_work_queue_id_fkey FOREIGN KEY (work_queue_id) REFERENCES public.work_queues(id) ON DELETE SET NULL;
--
-- Name: template_tasks template_tasks_template_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.template_tasks
    ADD CONSTRAINT template_tasks_template_id_fkey FOREIGN KEY (template_id) REFERENCES public.project_templates(id) ON DELETE CASCADE;
--
-- Name: ticket_attachments ticket_attachments_message_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.ticket_attachments
    ADD CONSTRAINT ticket_attachments_message_id_fkey FOREIGN KEY (message_id) REFERENCES public.ticket_messages(id) ON DELETE CASCADE;
--
-- Name: ticket_attachments ticket_attachments_ticket_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.ticket_attachments
    ADD CONSTRAINT ticket_attachments_ticket_id_fkey FOREIGN KEY (ticket_id) REFERENCES public.tickets(id) ON DELETE CASCADE;
--
-- Name: ticket_document_anchors ticket_document_anchors_ticket_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.ticket_document_anchors
    ADD CONSTRAINT ticket_document_anchors_ticket_id_fkey FOREIGN KEY (ticket_id) REFERENCES public.tickets(id) ON DELETE CASCADE;
--
-- Name: ticket_events ticket_events_ticket_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.ticket_events
    ADD CONSTRAINT ticket_events_ticket_id_fkey FOREIGN KEY (ticket_id) REFERENCES public.tickets(id) ON DELETE CASCADE;
--
-- Name: ticket_feed_items ticket_feed_items_ticket_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.ticket_feed_items
    ADD CONSTRAINT ticket_feed_items_ticket_id_fkey FOREIGN KEY (ticket_id) REFERENCES public.tickets(id) ON DELETE CASCADE;
--
-- Name: ticket_knowledge_links ticket_knowledge_links_ticket_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.ticket_knowledge_links
    ADD CONSTRAINT ticket_knowledge_links_ticket_id_fkey FOREIGN KEY (ticket_id) REFERENCES public.tickets(id) ON DELETE CASCADE;
--
-- Name: ticket_messages ticket_messages_ticket_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.ticket_messages
    ADD CONSTRAINT ticket_messages_ticket_id_fkey FOREIGN KEY (ticket_id) REFERENCES public.tickets(id) ON DELETE CASCADE;
--
-- Name: ticket_related_records ticket_related_records_ticket_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.ticket_related_records
    ADD CONSTRAINT ticket_related_records_ticket_id_fkey FOREIGN KEY (ticket_id) REFERENCES public.tickets(id) ON DELETE CASCADE;
--
-- Name: ticket_sla ticket_sla_ticket_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.ticket_sla
    ADD CONSTRAINT ticket_sla_ticket_id_fkey FOREIGN KEY (ticket_id) REFERENCES public.tickets(id) ON DELETE CASCADE;
--
-- Name: ticket_team_members ticket_team_members_ticket_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.ticket_team_members
    ADD CONSTRAINT ticket_team_members_ticket_id_fkey FOREIGN KEY (ticket_id) REFERENCES public.tickets(id) ON DELETE CASCADE;
--
-- Name: time_entries time_entries_approved_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.time_entries
    ADD CONSTRAINT time_entries_approved_by_user_id_fkey FOREIGN KEY (approved_by_user_id) REFERENCES public.public_users(id);
--
-- Name: time_entries time_entries_employee_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.time_entries
    ADD CONSTRAINT time_entries_employee_id_fkey FOREIGN KEY (employee_id) REFERENCES public.employees(id) ON DELETE CASCADE;
--
-- Name: training_audit_documents training_audit_documents_audit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.training_audit_documents
    ADD CONSTRAINT training_audit_documents_audit_id_fkey FOREIGN KEY (audit_id) REFERENCES public.training_audits(id) ON DELETE CASCADE;
--
-- Name: training_audit_findings training_audit_findings_audit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.training_audit_findings
    ADD CONSTRAINT training_audit_findings_audit_id_fkey FOREIGN KEY (audit_id) REFERENCES public.training_audits(id) ON DELETE CASCADE;
--
-- Name: training_audit_findings training_audit_findings_participant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.training_audit_findings
    ADD CONSTRAINT training_audit_findings_participant_id_fkey FOREIGN KEY (participant_id) REFERENCES public.training_audit_participants(id) ON DELETE SET NULL;
--
-- Name: training_audit_governance training_audit_governance_audit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.training_audit_governance
    ADD CONSTRAINT training_audit_governance_audit_id_fkey FOREIGN KEY (audit_id) REFERENCES public.training_audits(id) ON DELETE CASCADE;
--
-- Name: training_audit_participants training_audit_participants_audit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.training_audit_participants
    ADD CONSTRAINT training_audit_participants_audit_id_fkey FOREIGN KEY (audit_id) REFERENCES public.training_audits(id) ON DELETE CASCADE;
--
-- Name: training_audit_records training_audit_records_audit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.training_audit_records
    ADD CONSTRAINT training_audit_records_audit_id_fkey FOREIGN KEY (audit_id) REFERENCES public.training_audits(id) ON DELETE CASCADE;
--
-- Name: training_audit_records training_audit_records_participant_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.training_audit_records
    ADD CONSTRAINT training_audit_records_participant_id_fkey FOREIGN KEY (participant_id) REFERENCES public.training_audit_participants(id) ON DELETE CASCADE;
--
-- Name: training_audits training_audits_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.training_audits
    ADD CONSTRAINT training_audits_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: training_audits training_audits_lead_auditor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.training_audits
    ADD CONSTRAINT training_audits_lead_auditor_id_fkey FOREIGN KEY (lead_auditor_id) REFERENCES public.public_users(id);
--
-- Name: training_records training_records_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.training_records
    ADD CONSTRAINT training_records_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: training_records training_records_mlo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.training_records
    ADD CONSTRAINT training_records_mlo_id_fkey FOREIGN KEY (mlo_id) REFERENCES public.mlo_persons(id) ON DELETE SET NULL;
--
-- Name: triage_items triage_items_actioned_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.triage_items
    ADD CONSTRAINT triage_items_actioned_by_fkey FOREIGN KEY (actioned_by) REFERENCES public.public_users(id) ON DELETE SET NULL;
--
-- Name: triage_items triage_items_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.triage_items
    ADD CONSTRAINT triage_items_client_id_fkey FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
--
-- Name: triage_items triage_items_suggested_queue_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.triage_items
    ADD CONSTRAINT triage_items_suggested_queue_id_fkey FOREIGN KEY (suggested_queue_id) REFERENCES public.work_queues(id) ON DELETE SET NULL;
--
-- Name: user_activity_logs user_activity_logs_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--
ALTER TABLE ONLY public.user_activity_logs
    ADD CONSTRAINT user_activity_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.public_users(id) ON DELETE SET NULL;
--
-- Name: agreement_line_items; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.agreement_line_items ENABLE ROW LEVEL SECURITY;
--
-- Name: alacarte_pricing; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.alacarte_pricing ENABLE ROW LEVEL SECURITY;
--
-- Name: alert_rules; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.alert_rules ENABLE ROW LEVEL SECURITY;
--
-- Name: alerts; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.alerts ENABLE ROW LEVEL SECURITY;
--
-- Name: assessment_findings; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.assessment_findings ENABLE ROW LEVEL SECURITY;
--
-- Name: assessments; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.assessments ENABLE ROW LEVEL SECURITY;
--
-- Name: audit_actions_log; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.audit_actions_log ENABLE ROW LEVEL SECURITY;
--
-- Name: audit_compliance_score; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.audit_compliance_score ENABLE ROW LEVEL SECURITY;
--
-- Name: audit_cycles; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.audit_cycles ENABLE ROW LEVEL SECURITY;
--
-- Name: audit_entities; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.audit_entities ENABLE ROW LEVEL SECURITY;
--
-- Name: audit_entity_attachments; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.audit_entity_attachments ENABLE ROW LEVEL SECURITY;
--
-- Name: audit_entity_notes; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.audit_entity_notes ENABLE ROW LEVEL SECURITY;
--
-- Name: audit_entity_risk_score; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.audit_entity_risk_score ENABLE ROW LEVEL SECURITY;
--
-- Name: audit_findings; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.audit_findings ENABLE ROW LEVEL SECURITY;
--
-- Name: audit_reports; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.audit_reports ENABLE ROW LEVEL SECURITY;
--
-- Name: audit_run_attachments; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.audit_run_attachments ENABLE ROW LEVEL SECURITY;
--
-- Name: audit_run_notes; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.audit_run_notes ENABLE ROW LEVEL SECURITY;
--
-- Name: audit_runs; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.audit_runs ENABLE ROW LEVEL SECURITY;
--
-- Name: benefits_enrollments; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.benefits_enrollments ENABLE ROW LEVEL SECURITY;
--
-- Name: billing_cycles; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.billing_cycles ENABLE ROW LEVEL SECURITY;
--
-- Name: billing_items; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.billing_items ENABLE ROW LEVEL SECURITY;
--
-- Name: bond_audit_records; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.bond_audit_records ENABLE ROW LEVEL SECURITY;
--
-- Name: bond_audit_results; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.bond_audit_results ENABLE ROW LEVEL SECURITY;
--
-- Name: bond_audits; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.bond_audits ENABLE ROW LEVEL SECURITY;
--
-- Name: bsa_audit_attachments; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.bsa_audit_attachments ENABLE ROW LEVEL SECURITY;
--
-- Name: bsa_audit_comments; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.bsa_audit_comments ENABLE ROW LEVEL SECURITY;
--
-- Name: bsa_audit_history; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.bsa_audit_history ENABLE ROW LEVEL SECURITY;
--
-- Name: bsa_audit_inputs; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.bsa_audit_inputs ENABLE ROW LEVEL SECURITY;
--
-- Name: bsa_audits; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.bsa_audits ENABLE ROW LEVEL SECURITY;
--
-- Name: cascade_trigger_log; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.cascade_trigger_log ENABLE ROW LEVEL SECURITY;
--
-- Name: cascade_trigger_rules; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.cascade_trigger_rules ENABLE ROW LEVEL SECURITY;
--
-- Name: checklist_items; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.checklist_items ENABLE ROW LEVEL SECURITY;
--
-- Name: client_ala_carte_services; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.client_ala_carte_services ENABLE ROW LEVEL SECURITY;
--
-- Name: client_branches; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.client_branches ENABLE ROW LEVEL SECURITY;
--
-- Name: client_branding; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.client_branding ENABLE ROW LEVEL SECURITY;
--
-- Name: client_branding_assets; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.client_branding_assets ENABLE ROW LEVEL SECURITY;
--
-- Name: client_contacts; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.client_contacts ENABLE ROW LEVEL SECURITY;
--
-- Name: client_credentials; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.client_credentials ENABLE ROW LEVEL SECURITY;
--
-- Name: client_dbas; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.client_dbas ENABLE ROW LEVEL SECURITY;
--
-- Name: client_documents; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.client_documents ENABLE ROW LEVEL SECURITY;
--
-- Name: client_invitations; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.client_invitations ENABLE ROW LEVEL SECURITY;
--
-- Name: client_lifecycle_events; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.client_lifecycle_events ENABLE ROW LEVEL SECURITY;
--
-- Name: client_notes; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.client_notes ENABLE ROW LEVEL SECURITY;
--
-- Name: client_onboarding_steps; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.client_onboarding_steps ENABLE ROW LEVEL SECURITY;
--
-- Name: alerts client_portal_alerts; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY client_portal_alerts ON public.alerts FOR SELECT USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR (((client_id)::text = current_setting('app.current_client_id'::text, true)) AND (is_internal = false) AND (status <> 'dismissed'::text))));
--
-- Name: email_messages client_portal_email_messages; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY client_portal_email_messages ON public.email_messages USING (((current_setting('app.is_client_portal'::text, true) = 'true'::text) AND ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: email_threads client_portal_email_threads; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY client_portal_email_threads ON public.email_threads USING (((current_setting('app.is_client_portal'::text, true) = 'true'::text) AND ((client_id)::text = current_setting('app.current_client_id'::text, true)) AND (is_internal = false)));
--
-- Name: proof_of_value_reports client_portal_pov; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY client_portal_pov ON public.proof_of_value_reports USING (((current_setting('app.is_client_portal'::text, true) = 'true'::text) AND ((client_id)::text = current_setting('app.current_client_id'::text, true)) AND (status = 'delivered'::text)));
--
-- Name: support_ticket_comments client_portal_support_comments; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY client_portal_support_comments ON public.support_ticket_comments USING (((current_setting('app.is_client_portal'::text, true) = 'true'::text) AND (is_internal = false)));
--
-- Name: support_tickets client_portal_support_tickets; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY client_portal_support_tickets ON public.support_tickets USING (((current_setting('app.is_client_portal'::text, true) = 'true'::text) AND ((client_id)::text = current_setting('app.current_client_id'::text, true)) AND (client_visible = true)));
--
-- Name: client_service_levels; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.client_service_levels ENABLE ROW LEVEL SECURITY;
--
-- Name: client_services; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.client_services ENABLE ROW LEVEL SECURITY;
--
-- Name: client_team_assignments; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.client_team_assignments ENABLE ROW LEVEL SECURITY;
--
-- Name: client_teams; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.client_teams ENABLE ROW LEVEL SECURITY;
--
-- Name: client_vendors; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.client_vendors ENABLE ROW LEVEL SECURITY;
--
-- Name: clients; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
--
-- Name: closed_loans; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.closed_loans ENABLE ROW LEVEL SECURITY;
--
-- Name: cms_index; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.cms_index ENABLE ROW LEVEL SECURITY;
--
-- Name: company_license_events; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.company_license_events ENABLE ROW LEVEL SECURITY;
--
-- Name: company_license_order_activities; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.company_license_order_activities ENABLE ROW LEVEL SECURITY;
--
-- Name: company_license_order_checklist_items; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.company_license_order_checklist_items ENABLE ROW LEVEL SECURITY;
--
-- Name: company_license_order_documents; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.company_license_order_documents ENABLE ROW LEVEL SECURITY;
--
-- Name: company_license_orders; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.company_license_orders ENABLE ROW LEVEL SECURITY;
--
-- Name: company_licenses; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.company_licenses ENABLE ROW LEVEL SECURITY;
--
-- Name: company_policies; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.company_policies ENABLE ROW LEVEL SECURITY;
--
-- Name: compensation_history; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.compensation_history ENABLE ROW LEVEL SECURITY;
--
-- Name: complaint_audit_documents; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.complaint_audit_documents ENABLE ROW LEVEL SECURITY;
--
-- Name: complaint_audit_findings; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.complaint_audit_findings ENABLE ROW LEVEL SECURITY;
--
-- Name: complaint_audit_governance; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.complaint_audit_governance ENABLE ROW LEVEL SECURITY;
--
-- Name: complaint_audit_items; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.complaint_audit_items ENABLE ROW LEVEL SECURITY;
--
-- Name: complaint_audits; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.complaint_audits ENABLE ROW LEVEL SECURITY;
--
-- Name: compliance_alert_recipients; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.compliance_alert_recipients ENABLE ROW LEVEL SECURITY;
--
-- Name: compliance_alert_templates; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.compliance_alert_templates ENABLE ROW LEVEL SECURITY;
--
-- Name: compliance_alerts; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.compliance_alerts ENABLE ROW LEVEL SECURITY;
--
-- Name: compliance_feed_items; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.compliance_feed_items ENABLE ROW LEVEL SECURITY;
--
-- Name: compliance_feed_sources; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.compliance_feed_sources ENABLE ROW LEVEL SECURITY;
--
-- Name: compliance_huddle_action_items; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.compliance_huddle_action_items ENABLE ROW LEVEL SECURITY;
--
-- Name: compliance_huddle_agenda_topics; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.compliance_huddle_agenda_topics ENABLE ROW LEVEL SECURITY;
--
-- Name: compliance_huddle_attachments; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.compliance_huddle_attachments ENABLE ROW LEVEL SECURITY;
--
-- Name: compliance_huddle_linked_items; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.compliance_huddle_linked_items ENABLE ROW LEVEL SECURITY;
--
-- Name: compliance_huddle_meetings; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.compliance_huddle_meetings ENABLE ROW LEVEL SECURITY;
--
-- Name: consumer_complaint_documents; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.consumer_complaint_documents ENABLE ROW LEVEL SECURITY;
--
-- Name: consumer_complaint_logs; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.consumer_complaint_logs ENABLE ROW LEVEL SECURITY;
--
-- Name: consumer_complaints; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.consumer_complaints ENABLE ROW LEVEL SECURITY;
--
-- Name: contracts; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;
--
-- Name: contracts contracts_tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY contracts_tenant_isolation ON public.contracts USING ((((current_setting('app.is_ease_team'::text, true))::boolean = true) OR ((client_id)::text = ANY (string_to_array(current_setting('app.current_tenant_ids'::text, true), ','::text)))));
--
-- Name: control_persons; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.control_persons ENABLE ROW LEVEL SECURITY;
--
-- Name: corrective_actions; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.corrective_actions ENABLE ROW LEVEL SECURITY;
--
-- Name: client_service_levels csl_tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY csl_tenant_isolation ON public.client_service_levels USING ((client_id IN ( SELECT clients.id
   FROM public.clients
  WHERE (clients.deleted_at IS NULL))));
--
-- Name: dba_registration_records; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.dba_registration_records ENABLE ROW LEVEL SECURITY;
--
-- Name: dba_teams; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.dba_teams ENABLE ROW LEVEL SECURITY;
--
-- Name: alerts ease_team_alerts; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_alerts ON public.alerts USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: alacarte_pricing ease_team_all_alacarte_pricing; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_alacarte_pricing ON public.alacarte_pricing USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: alert_rules ease_team_all_alert_rules; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_alert_rules ON public.alert_rules USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: assessment_findings ease_team_all_assessment_findings; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_assessment_findings ON public.assessment_findings USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: assessments ease_team_all_assessments; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_assessments ON public.assessments USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: audit_actions_log ease_team_all_audit_actions_log; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_audit_actions_log ON public.audit_actions_log USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: audit_compliance_score ease_team_all_audit_compliance_score; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_audit_compliance_score ON public.audit_compliance_score USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: audit_cycles ease_team_all_audit_cycles; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_audit_cycles ON public.audit_cycles USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: audit_entities ease_team_all_audit_entities; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_audit_entities ON public.audit_entities USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: audit_entity_attachments ease_team_all_audit_entity_attachments; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_audit_entity_attachments ON public.audit_entity_attachments USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: audit_entity_notes ease_team_all_audit_entity_notes; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_audit_entity_notes ON public.audit_entity_notes USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: audit_entity_risk_score ease_team_all_audit_entity_risk_score; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_audit_entity_risk_score ON public.audit_entity_risk_score USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: audit_findings ease_team_all_audit_findings; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_audit_findings ON public.audit_findings USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: audit_reports ease_team_all_audit_reports; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_audit_reports ON public.audit_reports USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: audit_run_attachments ease_team_all_audit_run_attachments; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_audit_run_attachments ON public.audit_run_attachments USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: audit_run_notes ease_team_all_audit_run_notes; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_audit_run_notes ON public.audit_run_notes USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: audit_runs ease_team_all_audit_runs; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_audit_runs ON public.audit_runs USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: benefits_enrollments ease_team_all_benefits_enrollments; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_benefits_enrollments ON public.benefits_enrollments USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: billing_items ease_team_all_billing_items; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_billing_items ON public.billing_items USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: bond_audit_records ease_team_all_bond_audit_records; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_bond_audit_records ON public.bond_audit_records USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: bond_audit_results ease_team_all_bond_audit_results; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_bond_audit_results ON public.bond_audit_results USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: bond_audits ease_team_all_bond_audits; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_bond_audits ON public.bond_audits USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: bsa_audit_attachments ease_team_all_bsa_audit_attachments; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_bsa_audit_attachments ON public.bsa_audit_attachments USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: bsa_audit_comments ease_team_all_bsa_audit_comments; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_bsa_audit_comments ON public.bsa_audit_comments USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: bsa_audit_history ease_team_all_bsa_audit_history; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_bsa_audit_history ON public.bsa_audit_history USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: bsa_audit_inputs ease_team_all_bsa_audit_inputs; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_bsa_audit_inputs ON public.bsa_audit_inputs USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: bsa_audits ease_team_all_bsa_audits; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_bsa_audits ON public.bsa_audits USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: cascade_trigger_log ease_team_all_cascade_trigger_log; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_cascade_trigger_log ON public.cascade_trigger_log USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: cascade_trigger_rules ease_team_all_cascade_trigger_rules; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_cascade_trigger_rules ON public.cascade_trigger_rules USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: checklist_items ease_team_all_checklist_items; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_checklist_items ON public.checklist_items USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: client_ala_carte_services ease_team_all_client_ala_carte_services; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_client_ala_carte_services ON public.client_ala_carte_services USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: client_branches ease_team_all_client_branches; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_client_branches ON public.client_branches USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: client_branding ease_team_all_client_branding; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_client_branding ON public.client_branding USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: client_branding_assets ease_team_all_client_branding_assets; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_client_branding_assets ON public.client_branding_assets USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: client_contacts ease_team_all_client_contacts; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_client_contacts ON public.client_contacts USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: client_credentials ease_team_all_client_credentials; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_client_credentials ON public.client_credentials USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: client_dbas ease_team_all_client_dbas; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_client_dbas ON public.client_dbas USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: client_documents ease_team_all_client_documents; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_client_documents ON public.client_documents USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: client_invitations ease_team_all_client_invitations; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_client_invitations ON public.client_invitations USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: client_lifecycle_events ease_team_all_client_lifecycle_events; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_client_lifecycle_events ON public.client_lifecycle_events USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: client_notes ease_team_all_client_notes; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_client_notes ON public.client_notes USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: client_onboarding_steps ease_team_all_client_onboarding_steps; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_client_onboarding_steps ON public.client_onboarding_steps USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: client_team_assignments ease_team_all_client_team_assignments; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_client_team_assignments ON public.client_team_assignments USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: client_teams ease_team_all_client_teams; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_client_teams ON public.client_teams USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: client_vendors ease_team_all_client_vendors; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_client_vendors ON public.client_vendors USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: closed_loans ease_team_all_closed_loans; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_closed_loans ON public.closed_loans USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: cms_index ease_team_all_cms_index; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_cms_index ON public.cms_index USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: company_license_events ease_team_all_company_license_events; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_company_license_events ON public.company_license_events USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: company_license_order_activities ease_team_all_company_license_order_activities; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_company_license_order_activities ON public.company_license_order_activities USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: company_license_order_checklist_items ease_team_all_company_license_order_checklist_items; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_company_license_order_checklist_items ON public.company_license_order_checklist_items USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: company_license_order_documents ease_team_all_company_license_order_documents; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_company_license_order_documents ON public.company_license_order_documents USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: company_license_orders ease_team_all_company_license_orders; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_company_license_orders ON public.company_license_orders USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: company_policies ease_team_all_company_policies; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_company_policies ON public.company_policies USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: compensation_history ease_team_all_compensation_history; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_compensation_history ON public.compensation_history USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: complaint_audit_documents ease_team_all_complaint_audit_documents; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_complaint_audit_documents ON public.complaint_audit_documents USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: complaint_audit_findings ease_team_all_complaint_audit_findings; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_complaint_audit_findings ON public.complaint_audit_findings USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: complaint_audit_governance ease_team_all_complaint_audit_governance; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_complaint_audit_governance ON public.complaint_audit_governance USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: complaint_audit_items ease_team_all_complaint_audit_items; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_complaint_audit_items ON public.complaint_audit_items USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: complaint_audits ease_team_all_complaint_audits; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_complaint_audits ON public.complaint_audits USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: compliance_alert_recipients ease_team_all_compliance_alert_recipients; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_compliance_alert_recipients ON public.compliance_alert_recipients USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: compliance_alert_templates ease_team_all_compliance_alert_templates; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_compliance_alert_templates ON public.compliance_alert_templates USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: compliance_alerts ease_team_all_compliance_alerts; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_compliance_alerts ON public.compliance_alerts USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: compliance_feed_items ease_team_all_compliance_feed_items; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_compliance_feed_items ON public.compliance_feed_items USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: compliance_feed_sources ease_team_all_compliance_feed_sources; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_compliance_feed_sources ON public.compliance_feed_sources USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: compliance_huddle_action_items ease_team_all_compliance_huddle_action_items; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_compliance_huddle_action_items ON public.compliance_huddle_action_items USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: compliance_huddle_agenda_topics ease_team_all_compliance_huddle_agenda_topics; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_compliance_huddle_agenda_topics ON public.compliance_huddle_agenda_topics USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: compliance_huddle_attachments ease_team_all_compliance_huddle_attachments; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_compliance_huddle_attachments ON public.compliance_huddle_attachments USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: compliance_huddle_linked_items ease_team_all_compliance_huddle_linked_items; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_compliance_huddle_linked_items ON public.compliance_huddle_linked_items USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: compliance_huddle_meetings ease_team_all_compliance_huddle_meetings; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_compliance_huddle_meetings ON public.compliance_huddle_meetings USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: consumer_complaint_documents ease_team_all_consumer_complaint_documents; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_consumer_complaint_documents ON public.consumer_complaint_documents USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: consumer_complaint_logs ease_team_all_consumer_complaint_logs; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_consumer_complaint_logs ON public.consumer_complaint_logs USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: consumer_complaints ease_team_all_consumer_complaints; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_consumer_complaints ON public.consumer_complaints USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: contracts ease_team_all_contracts; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_contracts ON public.contracts USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: control_persons ease_team_all_control_persons; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_control_persons ON public.control_persons USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: corrective_actions ease_team_all_corrective_actions; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_corrective_actions ON public.corrective_actions USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: dba_registration_records ease_team_all_dba_registration_records; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_dba_registration_records ON public.dba_registration_records USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: dba_teams ease_team_all_dba_teams; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_dba_teams ON public.dba_teams USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: email_messages ease_team_all_email_messages; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_email_messages ON public.email_messages USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: email_threads ease_team_all_email_threads; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_email_threads ON public.email_threads USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: employee_checklists ease_team_all_employee_checklists; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_employee_checklists ON public.employee_checklists USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: employees ease_team_all_employees; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_employees ON public.employees USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: exam_attachments ease_team_all_exam_attachments; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_exam_attachments ON public.exam_attachments USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: exam_findings ease_team_all_exam_findings; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_exam_findings ON public.exam_findings USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: exam_milestones ease_team_all_exam_milestones; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_exam_milestones ON public.exam_milestones USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: exam_remediation_documents ease_team_all_exam_remediation_documents; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_exam_remediation_documents ON public.exam_remediation_documents USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: exam_remediations ease_team_all_exam_remediations; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_exam_remediations ON public.exam_remediations USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: examinations ease_team_all_examinations; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_examinations ON public.examinations USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: filing_queue ease_team_all_filing_queue; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_filing_queue ON public.filing_queue USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: filing_requests ease_team_all_filing_requests; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_filing_requests ON public.filing_requests USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: fireflies_unmatched_meetings ease_team_all_fireflies_unmatched_meetings; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_fireflies_unmatched_meetings ON public.fireflies_unmatched_meetings USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: forms_resource_documents ease_team_all_forms_resource_documents; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_forms_resource_documents ON public.forms_resource_documents USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: health_score_snapshots ease_team_all_health_score_snapshots; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_health_score_snapshots ON public.health_score_snapshots USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: hr_documents ease_team_all_hr_documents; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_hr_documents ON public.hr_documents USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: i9_audit_corrections ease_team_all_i9_audit_corrections; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_i9_audit_corrections ON public.i9_audit_corrections USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: i9_audit_documents ease_team_all_i9_audit_documents; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_i9_audit_documents ON public.i9_audit_documents USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: i9_audit_governance ease_team_all_i9_audit_governance; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_i9_audit_governance ON public.i9_audit_governance USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: i9_audit_issues ease_team_all_i9_audit_issues; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_i9_audit_issues ON public.i9_audit_issues USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: i9_audit_items ease_team_all_i9_audit_items; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_i9_audit_items ON public.i9_audit_items USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: i9_audits ease_team_all_i9_audits; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_i9_audits ON public.i9_audits USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: invoices ease_team_all_invoices; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_invoices ON public.invoices USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: jwks_cache ease_team_all_jwks_cache; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_jwks_cache ON public.jwks_cache USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: license_item_title_pattern ease_team_all_license_item_title_pattern; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_license_item_title_pattern ON public.license_item_title_pattern USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: license_item_type_config ease_team_all_license_item_type_config; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_license_item_type_config ON public.license_item_type_config USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: licensing_programs ease_team_all_licensing_programs; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_licensing_programs ON public.licensing_programs USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: lms_training_courses ease_team_all_lms_training_courses; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_lms_training_courses ON public.lms_training_courses USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: lms_training_metrics ease_team_all_lms_training_metrics; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_lms_training_metrics ON public.lms_training_metrics USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: lms_training_progress ease_team_all_lms_training_progress; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_lms_training_progress ON public.lms_training_progress USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: lms_training_sync_log ease_team_all_lms_training_sync_log; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_lms_training_sync_log ON public.lms_training_sync_log USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: lms_training_users ease_team_all_lms_training_users; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_lms_training_users ON public.lms_training_users USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: lo_band_pricing ease_team_all_lo_band_pricing; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_lo_band_pricing ON public.lo_band_pricing USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: lo_comp_audit_documents ease_team_all_lo_comp_audit_documents; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_lo_comp_audit_documents ON public.lo_comp_audit_documents USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: lo_comp_audit_findings ease_team_all_lo_comp_audit_findings; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_lo_comp_audit_findings ON public.lo_comp_audit_findings USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: lo_comp_audit_loans ease_team_all_lo_comp_audit_loans; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_lo_comp_audit_loans ON public.lo_comp_audit_loans USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: lo_comp_audits ease_team_all_lo_comp_audits; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_lo_comp_audits ON public.lo_comp_audits USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: lo_comp_comp_events ease_team_all_lo_comp_comp_events; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_lo_comp_comp_events ON public.lo_comp_comp_events USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: loan_audit_attachments ease_team_all_loan_audit_attachments; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_loan_audit_attachments ON public.loan_audit_attachments USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: loan_audit_audit_trail ease_team_all_loan_audit_audit_trail; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_loan_audit_audit_trail ON public.loan_audit_audit_trail USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: loan_audit_checklist_items ease_team_all_loan_audit_checklist_items; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_loan_audit_checklist_items ON public.loan_audit_checklist_items USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: loan_audit_cycle_responses ease_team_all_loan_audit_cycle_responses; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_loan_audit_cycle_responses ON public.loan_audit_cycle_responses USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: loan_audit_cycles ease_team_all_loan_audit_cycles; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_loan_audit_cycles ON public.loan_audit_cycles USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: loan_audit_findings ease_team_all_loan_audit_findings; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_loan_audit_findings ON public.loan_audit_findings USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: loan_audits ease_team_all_loan_audits; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_loan_audits ON public.loan_audits USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: mcr_filing_activities ease_team_all_mcr_filing_activities; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_mcr_filing_activities ON public.mcr_filing_activities USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: mcr_filing_attachments ease_team_all_mcr_filing_attachments; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_mcr_filing_attachments ON public.mcr_filing_attachments USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: mcr_periods ease_team_all_mcr_periods; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_mcr_periods ON public.mcr_periods USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: mlo_licensing_order_activities ease_team_all_mlo_licensing_order_activities; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_mlo_licensing_order_activities ON public.mlo_licensing_order_activities USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: mlo_licensing_order_documents ease_team_all_mlo_licensing_order_documents; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_mlo_licensing_order_documents ON public.mlo_licensing_order_documents USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: mlo_licensing_orders ease_team_all_mlo_licensing_orders; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_mlo_licensing_orders ON public.mlo_licensing_orders USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: mlo_persons ease_team_all_mlo_persons; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_mlo_persons ON public.mlo_persons USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: mlo_state_licenses ease_team_all_mlo_state_licenses; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_mlo_state_licenses ON public.mlo_state_licenses USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: mlo_training_records ease_team_all_mlo_training_records; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_mlo_training_records ON public.mlo_training_records USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: nmls_import_log ease_team_all_nmls_import_log; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_nmls_import_log ON public.nmls_import_log USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: nmls_import_snapshot ease_team_all_nmls_import_snapshot; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_nmls_import_snapshot ON public.nmls_import_snapshot USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: nmls_license_items ease_team_all_nmls_license_items; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_nmls_license_items ON public.nmls_license_items USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: nmls_status_mapping ease_team_all_nmls_status_mapping; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_nmls_status_mapping ON public.nmls_status_mapping USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: notification_preferences ease_team_all_notification_preferences; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_notification_preferences ON public.notification_preferences USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: obligation_engine_log ease_team_all_obligation_engine_log; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_obligation_engine_log ON public.obligation_engine_log USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: obligation_fulfillments ease_team_all_obligation_fulfillments; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_obligation_fulfillments ON public.obligation_fulfillments USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: obligation_playbook_map ease_team_all_obligation_playbook_map; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_obligation_playbook_map ON public.obligation_playbook_map USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: obligation_templates ease_team_all_obligation_templates; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_obligation_templates ON public.obligation_templates USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: obligations ease_team_all_obligations; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_obligations ON public.obligations USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: onboarding_templates ease_team_all_onboarding_templates; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_onboarding_templates ON public.onboarding_templates USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: people ease_team_all_people; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_people ON public.people USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: policy_template_versions ease_team_all_policy_template_versions; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_policy_template_versions ON public.policy_template_versions USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: policy_warning_rules ease_team_all_policy_warning_rules; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_policy_warning_rules ON public.policy_warning_rules USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: proof_of_value_reports ease_team_all_proof_of_value_reports; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_proof_of_value_reports ON public.proof_of_value_reports USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: pto_balances ease_team_all_pto_balances; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_pto_balances ON public.pto_balances USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: pto_requests ease_team_all_pto_requests; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_pto_requests ON public.pto_requests USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: public_users ease_team_all_public_users; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_public_users ON public.public_users USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: qc_plans ease_team_all_qc_plans; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_qc_plans ON public.qc_plans USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: questionnaire_questions ease_team_all_questionnaire_questions; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_questionnaire_questions ON public.questionnaire_questions USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: questionnaire_responses ease_team_all_questionnaire_responses; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_questionnaire_responses ON public.questionnaire_responses USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: ra_service_documents ease_team_all_ra_service_documents; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_ra_service_documents ON public.ra_service_documents USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: registered_agent_services ease_team_all_registered_agent_services; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_registered_agent_services ON public.registered_agent_services USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: registered_agents ease_team_all_registered_agents; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_registered_agents ON public.registered_agents USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: regulatory_actions ease_team_all_regulatory_actions; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_regulatory_actions ON public.regulatory_actions USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: regulatory_intelligence ease_team_all_regulatory_intelligence; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_regulatory_intelligence ON public.regulatory_intelligence USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: regulatory_intelligence_documents ease_team_all_regulatory_intelligence_documents; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_regulatory_intelligence_documents ON public.regulatory_intelligence_documents USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: regulatory_intelligence_tags ease_team_all_regulatory_intelligence_tags; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_regulatory_intelligence_tags ON public.regulatory_intelligence_tags USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: service_agreements ease_team_all_service_agreements; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_service_agreements ON public.service_agreements USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: state_filing_activities ease_team_all_state_filing_activities; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_state_filing_activities ON public.state_filing_activities USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: state_filing_attachments ease_team_all_state_filing_attachments; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_state_filing_attachments ON public.state_filing_attachments USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: state_filing_periods ease_team_all_state_filing_periods; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_state_filing_periods ON public.state_filing_periods USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: state_licensing_playbooks ease_team_all_state_licensing_playbooks; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_state_licensing_playbooks ON public.state_licensing_playbooks USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: support_ticket_comments ease_team_all_support_ticket_comments; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_support_ticket_comments ON public.support_ticket_comments USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: support_tickets ease_team_all_support_tickets; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_support_tickets ON public.support_tickets USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: suspicious_activity_documents ease_team_all_suspicious_activity_documents; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_suspicious_activity_documents ON public.suspicious_activity_documents USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: suspicious_activity_logs ease_team_all_suspicious_activity_logs; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_suspicious_activity_logs ON public.suspicious_activity_logs USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: suspicious_activity_reports ease_team_all_suspicious_activity_reports; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_suspicious_activity_reports ON public.suspicious_activity_reports USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: tasks ease_team_all_tasks; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_tasks ON public.tasks USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: ticket_assignment_rules ease_team_all_ticket_assignment_rules; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_ticket_assignment_rules ON public.ticket_assignment_rules USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: ticket_attachments ease_team_all_ticket_attachments; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_ticket_attachments ON public.ticket_attachments USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: ticket_document_anchors ease_team_all_ticket_document_anchors; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_ticket_document_anchors ON public.ticket_document_anchors USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: ticket_events ease_team_all_ticket_events; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_ticket_events ON public.ticket_events USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: ticket_feed_items ease_team_all_ticket_feed_items; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_ticket_feed_items ON public.ticket_feed_items USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: ticket_knowledge_links ease_team_all_ticket_knowledge_links; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_ticket_knowledge_links ON public.ticket_knowledge_links USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: ticket_messages ease_team_all_ticket_messages; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_ticket_messages ON public.ticket_messages USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: ticket_related_records ease_team_all_ticket_related_records; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_ticket_related_records ON public.ticket_related_records USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: ticket_sla ease_team_all_ticket_sla; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_ticket_sla ON public.ticket_sla USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: ticket_team_members ease_team_all_ticket_team_members; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_ticket_team_members ON public.ticket_team_members USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: tickets ease_team_all_tickets; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_tickets ON public.tickets USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: tier_included_services ease_team_all_tier_included_services; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_tier_included_services ON public.tier_included_services USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: time_entries ease_team_all_time_entries; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_time_entries ON public.time_entries USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: training_audit_documents ease_team_all_training_audit_documents; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_training_audit_documents ON public.training_audit_documents USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: training_audit_findings ease_team_all_training_audit_findings; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_training_audit_findings ON public.training_audit_findings USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: training_audit_governance ease_team_all_training_audit_governance; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_training_audit_governance ON public.training_audit_governance USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: training_audit_participants ease_team_all_training_audit_participants; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_training_audit_participants ON public.training_audit_participants USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: training_audit_records ease_team_all_training_audit_records; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_training_audit_records ON public.training_audit_records USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: training_audits ease_team_all_training_audits; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_training_audits ON public.training_audits USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: training_records ease_team_all_training_records; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_training_records ON public.training_records USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: triage_items ease_team_all_triage_items; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_triage_items ON public.triage_items USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: user_activity_logs ease_team_all_user_activity_logs; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_user_activity_logs ON public.user_activity_logs USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: work_queues ease_team_all_work_queues; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_all_work_queues ON public.work_queues USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: email_messages ease_team_email_messages; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_email_messages ON public.email_messages USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: email_threads ease_team_email_threads; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_email_threads ON public.email_threads USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: client_invitations ease_team_invitations; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_invitations ON public.client_invitations USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: proof_of_value_reports ease_team_pov; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_pov ON public.proof_of_value_reports USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: support_ticket_comments ease_team_support_comments; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_support_comments ON public.support_ticket_comments USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: support_tickets ease_team_support_tickets; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY ease_team_support_tickets ON public.support_tickets USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: email_messages; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.email_messages ENABLE ROW LEVEL SECURITY;
--
-- Name: email_threads; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.email_threads ENABLE ROW LEVEL SECURITY;
--
-- Name: employee_checklists; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.employee_checklists ENABLE ROW LEVEL SECURITY;
--
-- Name: employees; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
--
-- Name: exam_attachments; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.exam_attachments ENABLE ROW LEVEL SECURITY;
--
-- Name: exam_findings; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.exam_findings ENABLE ROW LEVEL SECURITY;
--
-- Name: exam_milestones; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.exam_milestones ENABLE ROW LEVEL SECURITY;
--
-- Name: exam_remediation_documents; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.exam_remediation_documents ENABLE ROW LEVEL SECURITY;
--
-- Name: exam_remediations; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.exam_remediations ENABLE ROW LEVEL SECURITY;
--
-- Name: examinations; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.examinations ENABLE ROW LEVEL SECURITY;
--
-- Name: filing_queue; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.filing_queue ENABLE ROW LEVEL SECURITY;
--
-- Name: filing_requests; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.filing_requests ENABLE ROW LEVEL SECURITY;
--
-- Name: fireflies_unmatched_meetings; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.fireflies_unmatched_meetings ENABLE ROW LEVEL SECURITY;
--
-- Name: forms_resource_documents; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.forms_resource_documents ENABLE ROW LEVEL SECURITY;
--
-- Name: health_score_snapshots; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.health_score_snapshots ENABLE ROW LEVEL SECURITY;
--
-- Name: hr_documents; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.hr_documents ENABLE ROW LEVEL SECURITY;
--
-- Name: i9_audit_corrections; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.i9_audit_corrections ENABLE ROW LEVEL SECURITY;
--
-- Name: i9_audit_documents; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.i9_audit_documents ENABLE ROW LEVEL SECURITY;
--
-- Name: i9_audit_governance; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.i9_audit_governance ENABLE ROW LEVEL SECURITY;
--
-- Name: i9_audit_issues; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.i9_audit_issues ENABLE ROW LEVEL SECURITY;
--
-- Name: i9_audit_items; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.i9_audit_items ENABLE ROW LEVEL SECURITY;
--
-- Name: i9_audits; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.i9_audits ENABLE ROW LEVEL SECURITY;
--
-- Name: invoices; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
--
-- Name: jwks_cache; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.jwks_cache ENABLE ROW LEVEL SECURITY;
--
-- Name: license_item_title_pattern; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.license_item_title_pattern ENABLE ROW LEVEL SECURITY;
--
-- Name: license_item_type_config; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.license_item_type_config ENABLE ROW LEVEL SECURITY;
--
-- Name: licensing_programs; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.licensing_programs ENABLE ROW LEVEL SECURITY;
--
-- Name: lms_training_courses; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.lms_training_courses ENABLE ROW LEVEL SECURITY;
--
-- Name: lms_training_metrics; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.lms_training_metrics ENABLE ROW LEVEL SECURITY;
--
-- Name: lms_training_progress; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.lms_training_progress ENABLE ROW LEVEL SECURITY;
--
-- Name: lms_training_sync_log; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.lms_training_sync_log ENABLE ROW LEVEL SECURITY;
--
-- Name: lms_training_users; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.lms_training_users ENABLE ROW LEVEL SECURITY;
--
-- Name: lo_band_pricing; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.lo_band_pricing ENABLE ROW LEVEL SECURITY;
--
-- Name: lo_comp_audit_documents; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.lo_comp_audit_documents ENABLE ROW LEVEL SECURITY;
--
-- Name: lo_comp_audit_findings; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.lo_comp_audit_findings ENABLE ROW LEVEL SECURITY;
--
-- Name: lo_comp_audit_loans; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.lo_comp_audit_loans ENABLE ROW LEVEL SECURITY;
--
-- Name: lo_comp_audits; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.lo_comp_audits ENABLE ROW LEVEL SECURITY;
--
-- Name: lo_comp_comp_events; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.lo_comp_comp_events ENABLE ROW LEVEL SECURITY;
--
-- Name: loan_audit_attachments; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.loan_audit_attachments ENABLE ROW LEVEL SECURITY;
--
-- Name: loan_audit_audit_trail; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.loan_audit_audit_trail ENABLE ROW LEVEL SECURITY;
--
-- Name: loan_audit_checklist_items; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.loan_audit_checklist_items ENABLE ROW LEVEL SECURITY;
--
-- Name: loan_audit_cycle_responses; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.loan_audit_cycle_responses ENABLE ROW LEVEL SECURITY;
--
-- Name: loan_audit_cycles; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.loan_audit_cycles ENABLE ROW LEVEL SECURITY;
--
-- Name: loan_audit_findings; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.loan_audit_findings ENABLE ROW LEVEL SECURITY;
--
-- Name: loan_audits; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.loan_audits ENABLE ROW LEVEL SECURITY;
--
-- Name: mcr_filing_activities; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.mcr_filing_activities ENABLE ROW LEVEL SECURITY;
--
-- Name: mcr_filing_attachments; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.mcr_filing_attachments ENABLE ROW LEVEL SECURITY;
--
-- Name: mcr_filings; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.mcr_filings ENABLE ROW LEVEL SECURITY;
--
-- Name: mcr_periods; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.mcr_periods ENABLE ROW LEVEL SECURITY;
--
-- Name: mlo_licensing_order_activities; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.mlo_licensing_order_activities ENABLE ROW LEVEL SECURITY;
--
-- Name: mlo_licensing_order_documents; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.mlo_licensing_order_documents ENABLE ROW LEVEL SECURITY;
--
-- Name: mlo_licensing_orders; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.mlo_licensing_orders ENABLE ROW LEVEL SECURITY;
--
-- Name: mlo_persons; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.mlo_persons ENABLE ROW LEVEL SECURITY;
--
-- Name: mlo_state_licenses; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.mlo_state_licenses ENABLE ROW LEVEL SECURITY;
--
-- Name: mlo_training_records; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.mlo_training_records ENABLE ROW LEVEL SECURITY;
--
-- Name: nmls_company_license_items; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.nmls_company_license_items ENABLE ROW LEVEL SECURITY;
--
-- Name: nmls_import_log; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.nmls_import_log ENABLE ROW LEVEL SECURITY;
--
-- Name: nmls_import_snapshot; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.nmls_import_snapshot ENABLE ROW LEVEL SECURITY;
--
-- Name: nmls_individual_license_items; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.nmls_individual_license_items ENABLE ROW LEVEL SECURITY;
--
-- Name: nmls_license_items; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.nmls_license_items ENABLE ROW LEVEL SECURITY;
--
-- Name: nmls_status_history; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.nmls_status_history ENABLE ROW LEVEL SECURITY;
--
-- Name: nmls_status_mapping; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.nmls_status_mapping ENABLE ROW LEVEL SECURITY;
--
-- Name: notification_preferences; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;
--
-- Name: obligation_engine_log; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.obligation_engine_log ENABLE ROW LEVEL SECURITY;
--
-- Name: obligation_engine_log obligation_engine_log_ease_team; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY obligation_engine_log_ease_team ON public.obligation_engine_log USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: obligation_evidence; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.obligation_evidence ENABLE ROW LEVEL SECURITY;
--
-- Name: obligation_fulfillments; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.obligation_fulfillments ENABLE ROW LEVEL SECURITY;
--
-- Name: obligation_playbook_map; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.obligation_playbook_map ENABLE ROW LEVEL SECURITY;
--
-- Name: obligation_status_history; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.obligation_status_history ENABLE ROW LEVEL SECURITY;
--
-- Name: obligation_templates; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.obligation_templates ENABLE ROW LEVEL SECURITY;
--
-- Name: obligation_templates obligation_templates_ease_team; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY obligation_templates_ease_team ON public.obligation_templates USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: obligations; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.obligations ENABLE ROW LEVEL SECURITY;
--
-- Name: onboarding_templates; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.onboarding_templates ENABLE ROW LEVEL SECURITY;
--
-- Name: people; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.people ENABLE ROW LEVEL SECURITY;
--
-- Name: policy_template_versions; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.policy_template_versions ENABLE ROW LEVEL SECURITY;
--
-- Name: policy_warning_instances; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.policy_warning_instances ENABLE ROW LEVEL SECURITY;
--
-- Name: policy_warning_rules; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.policy_warning_rules ENABLE ROW LEVEL SECURITY;
--
-- Name: proof_of_value_reports; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.proof_of_value_reports ENABLE ROW LEVEL SECURITY;
--
-- Name: pto_balances; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.pto_balances ENABLE ROW LEVEL SECURITY;
--
-- Name: pto_requests; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.pto_requests ENABLE ROW LEVEL SECURITY;
--
-- Name: public_users; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.public_users ENABLE ROW LEVEL SECURITY;
--
-- Name: qc_plans; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.qc_plans ENABLE ROW LEVEL SECURITY;
--
-- Name: questionnaire_questions; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.questionnaire_questions ENABLE ROW LEVEL SECURITY;
--
-- Name: questionnaire_responses; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.questionnaire_responses ENABLE ROW LEVEL SECURITY;
--
-- Name: ra_service_documents; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.ra_service_documents ENABLE ROW LEVEL SECURITY;
--
-- Name: registered_agent_services; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.registered_agent_services ENABLE ROW LEVEL SECURITY;
--
-- Name: registered_agents; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.registered_agents ENABLE ROW LEVEL SECURITY;
--
-- Name: regulatory_actions; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.regulatory_actions ENABLE ROW LEVEL SECURITY;
--
-- Name: regulatory_intelligence; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.regulatory_intelligence ENABLE ROW LEVEL SECURITY;
--
-- Name: regulatory_intelligence_documents; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.regulatory_intelligence_documents ENABLE ROW LEVEL SECURITY;
--
-- Name: regulatory_intelligence_tags; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.regulatory_intelligence_tags ENABLE ROW LEVEL SECURITY;
--
-- Name: service_agreements; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.service_agreements ENABLE ROW LEVEL SECURITY;
--
-- Name: state_filing_activities; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.state_filing_activities ENABLE ROW LEVEL SECURITY;
--
-- Name: state_filing_attachments; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.state_filing_attachments ENABLE ROW LEVEL SECURITY;
--
-- Name: state_filing_periods; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.state_filing_periods ENABLE ROW LEVEL SECURITY;
--
-- Name: state_filings; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.state_filings ENABLE ROW LEVEL SECURITY;
--
-- Name: state_licensing_playbooks; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.state_licensing_playbooks ENABLE ROW LEVEL SECURITY;
--
-- Name: support_ticket_comments; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.support_ticket_comments ENABLE ROW LEVEL SECURITY;
--
-- Name: support_tickets; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
--
-- Name: suspicious_activity_documents; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.suspicious_activity_documents ENABLE ROW LEVEL SECURITY;
--
-- Name: suspicious_activity_logs; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.suspicious_activity_logs ENABLE ROW LEVEL SECURITY;
--
-- Name: suspicious_activity_reports; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.suspicious_activity_reports ENABLE ROW LEVEL SECURITY;
--
-- Name: tasks; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
--
-- Name: agreement_line_items tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.agreement_line_items USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: alert_rules tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.alert_rules USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: assessment_findings tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.assessment_findings USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = ANY (string_to_array(NULLIF(current_setting('app.current_tenant_ids'::text, true), ''::text), ','::text))) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: assessments tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.assessments USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = ANY (string_to_array(NULLIF(current_setting('app.current_tenant_ids'::text, true), ''::text), ','::text))) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: billing_cycles tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.billing_cycles USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: cascade_trigger_log tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.cascade_trigger_log USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: cascade_trigger_rules tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.cascade_trigger_rules USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: client_branches tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.client_branches USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: client_contacts tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.client_contacts USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: client_credentials tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.client_credentials USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: client_dbas tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.client_dbas USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: client_documents tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.client_documents USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: client_lifecycle_events tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.client_lifecycle_events USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = ANY (string_to_array(NULLIF(current_setting('app.current_tenant_ids'::text, true), ''::text), ','::text))) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: client_notes tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.client_notes USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: client_onboarding_steps tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.client_onboarding_steps USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = ANY (string_to_array(NULLIF(current_setting('app.current_tenant_ids'::text, true), ''::text), ','::text))) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: client_services tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.client_services USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: client_vendors tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.client_vendors USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = ANY (string_to_array(NULLIF(current_setting('app.current_tenant_ids'::text, true), ''::text), ','::text))) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: clients tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.clients USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: cms_index tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.cms_index USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = ANY (string_to_array(NULLIF(current_setting('app.current_tenant_ids'::text, true), ''::text), ','::text))) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: company_licenses tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.company_licenses USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: company_policies tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.company_policies USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = ANY (string_to_array(NULLIF(current_setting('app.current_tenant_ids'::text, true), ''::text), ','::text))) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: consumer_complaints tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.consumer_complaints USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: control_persons tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.control_persons USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = ANY (string_to_array(NULLIF(current_setting('app.current_tenant_ids'::text, true), ''::text), ','::text))) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: corrective_actions tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.corrective_actions USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = ANY (string_to_array(NULLIF(current_setting('app.current_tenant_ids'::text, true), ''::text), ','::text))) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: dba_registration_records tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.dba_registration_records USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = ANY (string_to_array(NULLIF(current_setting('app.current_tenant_ids'::text, true), ''::text), ','::text))) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: dba_teams tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.dba_teams USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = ANY (string_to_array(NULLIF(current_setting('app.current_tenant_ids'::text, true), ''::text), ','::text))) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: health_score_snapshots tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.health_score_snapshots USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = ANY (string_to_array(NULLIF(current_setting('app.current_tenant_ids'::text, true), ''::text), ','::text))) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: licensing_programs tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.licensing_programs USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = ANY (string_to_array(NULLIF(current_setting('app.current_tenant_ids'::text, true), ''::text), ','::text))) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: mcr_filings tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.mcr_filings USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: mlo_persons tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.mlo_persons USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: mlo_state_licenses tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.mlo_state_licenses USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: mlo_training_records tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.mlo_training_records USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = ANY (string_to_array(NULLIF(current_setting('app.current_tenant_ids'::text, true), ''::text), ','::text))) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: nmls_company_license_items tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.nmls_company_license_items USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: nmls_import_log tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.nmls_import_log USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: nmls_import_snapshot tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.nmls_import_snapshot USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: nmls_individual_license_items tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.nmls_individual_license_items USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: nmls_license_items tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.nmls_license_items USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: nmls_status_history tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.nmls_status_history USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: notification_preferences tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.notification_preferences USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = ANY (string_to_array(NULLIF(current_setting('app.current_tenant_ids'::text, true), ''::text), ','::text))) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: obligation_fulfillments tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.obligation_fulfillments USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = ANY (string_to_array(NULLIF(current_setting('app.current_tenant_ids'::text, true), ''::text), ','::text))) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: obligation_playbook_map tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.obligation_playbook_map USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: obligations tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.obligations USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = ANY (string_to_array(NULLIF(current_setting('app.current_tenant_ids'::text, true), ''::text), ','::text))) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: policy_warning_instances tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.policy_warning_instances USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = ANY (string_to_array(NULLIF(current_setting('app.current_tenant_ids'::text, true), ''::text), ','::text))) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: proof_of_value_reports tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.proof_of_value_reports USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: qc_plans tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.qc_plans USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = ANY (string_to_array(NULLIF(current_setting('app.current_tenant_ids'::text, true), ''::text), ','::text))) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: questionnaire_responses tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.questionnaire_responses USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = ANY (string_to_array(NULLIF(current_setting('app.current_tenant_ids'::text, true), ''::text), ','::text))) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: registered_agents tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.registered_agents USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: regulatory_actions tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.regulatory_actions USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = ANY (string_to_array(NULLIF(current_setting('app.current_tenant_ids'::text, true), ''::text), ','::text))) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: service_agreements tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.service_agreements USING ((current_setting('app.is_ease_team'::text, true) = 'true'::text));
--
-- Name: state_filings tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.state_filings USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: suspicious_activity_reports tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.suspicious_activity_reports USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: tasks tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.tasks USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: tickets tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.tickets USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: triage_items tenant_isolation; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation ON public.triage_items USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR ((client_id)::text = ANY (string_to_array(NULLIF(current_setting('app.current_tenant_ids'::text, true), ''::text), ','::text))) OR ((client_id)::text = current_setting('app.current_client_id'::text, true))));
--
-- Name: obligation_evidence tenant_isolation_obligation_evidence; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation_obligation_evidence ON public.obligation_evidence USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR (client_id IN ( SELECT client_team_assignments.client_id
   FROM public.client_team_assignments
  WHERE (client_team_assignments.user_id = (current_setting('app.current_user_id'::text, true))::uuid)))));
--
-- Name: obligation_status_history tenant_isolation_obligation_status_history; Type: POLICY; Schema: public; Owner: -
--
CREATE POLICY tenant_isolation_obligation_status_history ON public.obligation_status_history USING (((current_setting('app.is_ease_team'::text, true) = 'true'::text) OR (client_id IN ( SELECT client_team_assignments.client_id
   FROM public.client_team_assignments
  WHERE (client_team_assignments.user_id = (current_setting('app.current_user_id'::text, true))::uuid)))));
--
-- Name: ticket_assignment_rules; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.ticket_assignment_rules ENABLE ROW LEVEL SECURITY;
--
-- Name: ticket_attachments; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.ticket_attachments ENABLE ROW LEVEL SECURITY;
--
-- Name: ticket_document_anchors; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.ticket_document_anchors ENABLE ROW LEVEL SECURITY;
--
-- Name: ticket_events; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.ticket_events ENABLE ROW LEVEL SECURITY;
--
-- Name: ticket_feed_items; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.ticket_feed_items ENABLE ROW LEVEL SECURITY;
--
-- Name: ticket_knowledge_links; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.ticket_knowledge_links ENABLE ROW LEVEL SECURITY;
--
-- Name: ticket_messages; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.ticket_messages ENABLE ROW LEVEL SECURITY;
--
-- Name: ticket_related_records; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.ticket_related_records ENABLE ROW LEVEL SECURITY;
--
-- Name: ticket_sla; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.ticket_sla ENABLE ROW LEVEL SECURITY;
--
-- Name: ticket_team_members; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.ticket_team_members ENABLE ROW LEVEL SECURITY;
--
-- Name: tickets; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;
--
-- Name: tier_included_services; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.tier_included_services ENABLE ROW LEVEL SECURITY;
--
-- Name: time_entries; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.time_entries ENABLE ROW LEVEL SECURITY;
--
-- Name: training_audit_documents; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.training_audit_documents ENABLE ROW LEVEL SECURITY;
--
-- Name: training_audit_findings; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.training_audit_findings ENABLE ROW LEVEL SECURITY;
--
-- Name: training_audit_governance; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.training_audit_governance ENABLE ROW LEVEL SECURITY;
--
-- Name: training_audit_participants; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.training_audit_participants ENABLE ROW LEVEL SECURITY;
--
-- Name: training_audit_records; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.training_audit_records ENABLE ROW LEVEL SECURITY;
--
-- Name: training_audits; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.training_audits ENABLE ROW LEVEL SECURITY;
--
-- Name: training_records; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.training_records ENABLE ROW LEVEL SECURITY;
--
-- Name: triage_items; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.triage_items ENABLE ROW LEVEL SECURITY;
--
-- Name: user_activity_logs; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.user_activity_logs ENABLE ROW LEVEL SECURITY;
--
-- Name: work_queues; Type: ROW SECURITY; Schema: public; Owner: -
--
ALTER TABLE public.work_queues ENABLE ROW LEVEL SECURITY;
--
-- PostgreSQL database dump complete
--
\unrestrict 4TDBpoYp3kcnehX1Vj7j9EqMRazfgF5KGpcFjfgQjytH3YONzi6bxcYImTgGVBF
