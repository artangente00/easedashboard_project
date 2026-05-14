"""All PostgreSQL ENUM types used across the EASE Dashboard schema."""

import enum

__all__ = [
    "AalLevel",
    "CodeChallengeMethod",
    "FactorStatus",
    "FactorType",
    "OauthAuthorizationStatus",
    "OauthClientType",
    "OauthRegistrationType",
    "OauthResponseType",
    "OneTimeTokenType",
    "ClientStatus",
    "ClientDocumentCategory",
    "ClientTier",
    "WorkloadLevel",
    "FeeStructureType",
    "AlaCarteCategory",
    "AlaCarteServiceKey",
    "FilingStatus",
    "ComponentStatus",
    "LicenseOrderOverallStatus",
    "MloOrderOverallStatus",
    "LeadStatus",
    "LeadPriority",
    "RelationshipType",
    "LeadSource",
    "AnnualLoanVolumeRange",
    "ActivityType",
    "ProjectStatus",
    "ProjectPriority",
    "ProjectHealthStatus",
    "ProjectRiskLevel",
    "ProjectTypeInternal",
    "ProjectTaskType",
    "InternalTaskType",
    "TaskStatus",
    "TaskPriority",
    "TaskCategory",
    "ClientImpact",
    "EstimatedEffort",
    "WaitingOn",
    "TaskAuditAction",
    "AlertType",
    "AlertStatus",
    "AlertDeliveryStatus",
    "FormsResourceCategory",
    "FormsResourceStatus",
    "LoCompAuditStatus",
    "LoCompVarianceType",
    "LoCompVarianceReason",
    "LoCompFindingCategory",
    "LoCompFindingSeverity",
    "LoCompDocumentType",
    "LoCompCompEventType",
    "LoanAuditStatus",
    "CheckpointStatus",
    "LoanAuditFindingSeverity",
    "LoanAuditOverallResult",
    "LoanAuditCycleStatus",
    "LoanAuditClientResponseType",
    "LoanAuditAttachmentCategory",
    "TrainingAuditStatus",
    "TrainingCategory",
    "TrainingAudience",
    "TrainingFrequency",
    "TrainingCompletionStatus",
    "TrainingFindingCategory",
    "TrainingFindingSeverity",
    "TrainingDocumentType",
    "ComplaintAuditStatus",
    "ComplaintSource",
    "ComplaintChannel",
    "ComplaintIssueCategory",
    "ComplaintRootCause",
    "ComplaintStatus",
    "ComplaintEscalationLevel",
    "ComplaintSeverity",
    "ComplaintFindingCategory",
    "ComplaintFindingSeverity",
    "ComplaintDocumentType",
    "I9AuditStatus",
    "I9ReviewStatus",
    "I9Timeliness",
    "I9Section",
    "I9IssueCategory",
    "I9IssueSeverity",
    "I9CorrectionType",
    "I9Section3Reason",
    "I9DocumentType",
    "ExamStatus",
    "ExamType",
    "ExamRiskLevel",
    "FindingSeverity",
    "FindingStatus",
    "RemediationStatus",
    "FilingType",
    "RAServiceDocumentType",
    "DomesticOrForeign",
    "ExpediteLevel",
    "FilingDeliveryMethod",
    "FilingRequestStatus",
    "RABillingAnchorType",
    "RAServiceStatus",
    "BillingItemType",
    "BillingStatus",
    "InvoiceStatus",
    "FilingQueueStatus",
    "WorkerClassification",
    "EmploymentType",
    "EmploymentStatus",
    "PayType",
    "PayFrequency",
    "TimeEntryStatus",
    "PTORequestType",
    "PTORequestStatus",
    "HRDocumentType",
    "AgreementStatus",
    "ChecklistType",
    "ChecklistStatus",
    "ChecklistItemStatus",
    "ChecklistItemCategory",
    "BenefitType",
    "CoverageLevel",
    "TicketStatus",
    "TicketPriority",
    "TicketCategory",
    "MessageDirection",
    "MessageSource",
    "TicketEventType",
    "FeedItemType",
    "TicketTeamRole",
    "AnchorType",
    "EnforcementType",
]


# ============================================
# AUTH SCHEMA ENUMS
# ============================================

class AalLevel(str, enum.Enum):
    AAL1 = "aal1"
    AAL2 = "aal2"
    AAL3 = "aal3"


class CodeChallengeMethod(str, enum.Enum):
    S256 = "s256"
    PLAIN = "plain"


class FactorStatus(str, enum.Enum):
    UNVERIFIED = "unverified"
    VERIFIED = "verified"


class FactorType(str, enum.Enum):
    TOTP = "totp"
    WEBAUTHN = "webauthn"
    PHONE = "phone"


class OauthAuthorizationStatus(str, enum.Enum):
    PENDING = "pending"
    APPROVED = "approved"
    DENIED = "denied"
    EXPIRED = "expired"


class OauthClientType(str, enum.Enum):
    PUBLIC = "public"
    CONFIDENTIAL = "confidential"


class OauthRegistrationType(str, enum.Enum):
    DYNAMIC = "dynamic"
    MANUAL = "manual"


class OauthResponseType(str, enum.Enum):
    CODE = "code"


class OneTimeTokenType(str, enum.Enum):
    CONFIRMATION_TOKEN = "confirmation_token"
    REAUTHENTICATION_TOKEN = "reauthentication_token"
    RECOVERY_TOKEN = "recovery_token"
    EMAIL_CHANGE_TOKEN_NEW = "email_change_token_new"
    EMAIL_CHANGE_TOKEN_CURRENT = "email_change_token_current"
    PHONE_CHANGE_TOKEN = "phone_change_token"


# ============================================
# CLIENT ENUMS
# ============================================

class ClientStatus(str, enum.Enum):
    ONBOARDING = "Onboarding"
    ACTIVE = "Active"
    INACTIVE = "Inactive"


class ClientDocumentCategory(str, enum.Enum):
    COMPANY_FORMATION = "COMPANY_FORMATION"
    LICENSING = "LICENSING"
    OLD_POLICIES_PROCEDURES = "OLD_POLICIES_PROCEDURES"
    COMPENSATION_PLANS = "COMPENSATION_PLANS"
    HR_EMPLOYMENT = "HR_EMPLOYMENT"
    FINANCIAL = "FINANCIAL"
    CONTRACTS_AGREEMENTS = "CONTRACTS_AGREEMENTS"
    MISCELLANEOUS = "MISCELLANEOUS"
    OPERATING_AGREEMENT_OR_BYLAWS = "OPERATING_AGREEMENT_OR_BYLAWS"
    EIN_LETTER_CP575 = "EIN_LETTER_CP575"
    POLICIES_AND_PROCEDURES = "POLICIES_AND_PROCEDURES"
    COMPENSATION_PLAN = "COMPENSATION_PLAN"
    EMPLOYMENT_AGREEMENT_SAMPLE = "EMPLOYMENT_AGREEMENT_SAMPLE"
    INDEPENDENT_CONTRACTOR_AGREEMENT_SAMPLE = "INDEPENDENT_CONTRACTOR_AGREEMENT_SAMPLE"
    PAST_EXAM_REPORT = "PAST_EXAM_REPORT"
    MCR_FINANCIAL = "MCR_FINANCIAL"


class ClientTier(str, enum.Enum):
    LAUNCH = "LAUNCH"
    GROW = "GROW"
    SCALE = "SCALE"
    THRIVE = "THRIVE"
    ENTERPRISE = "ENTERPRISE"
    ENTERPRISE_PLUS = "ENTERPRISE_PLUS"


class WorkloadLevel(str, enum.Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"


class FeeStructureType(str, enum.Enum):
    SUBSCRIPTION_ONLY = "SUBSCRIPTION_ONLY"
    SUBSCRIPTION_PLUS_ADDONS = "SUBSCRIPTION_PLUS_ADDONS"
    ADDONS_ONLY = "ADDONS_ONLY"


class AlaCarteCategory(str, enum.Enum):
    AUDITS_AND_ASSESSMENTS = "AUDITS_AND_ASSESSMENTS"
    POLICY_AND_TRAINING = "POLICY_AND_TRAINING"
    SUPPORT_SERVICES = "SUPPORT_SERVICES"
    LICENSING_AND_FILINGS = "LICENSING_AND_FILINGS"


class AlaCarteServiceKey(str, enum.Enum):
    BSA_AML_OFAC_AUDIT = "BSA_AML_OFAC_AUDIT"
    IT_GLBA_AUDIT = "IT_GLBA_AUDIT"
    BOND_AUDIT = "BOND_AUDIT"
    MARKETING_AUDIT_SOCIAL_MEDIA = "MARKETING_AUDIT_SOCIAL_MEDIA"
    MARKETING_REVIEW_WEBSITE = "MARKETING_REVIEW_WEBSITE"
    LOAN_FILE_AUDIT_BUNDLE = "LOAN_FILE_AUDIT_BUNDLE"
    FOUNDATIONAL_COMPLIANCE_ASSESSMENT = "FOUNDATIONAL_COMPLIANCE_ASSESSMENT"
    POLICIES_AND_PROCEDURES_PACKAGE = "POLICIES_AND_PROCEDURES_PACKAGE"
    SUITE_OF_8_TRAININGS = "SUITE_OF_8_TRAININGS"
    COMPLAINT_MANAGEMENT = "COMPLAINT_MANAGEMENT"
    COMPLIANCE_HUDDLE_MONTHLY = "COMPLIANCE_HUDDLE_MONTHLY"
    COMPLIANCE_HUDDLE_BIWEEKLY = "COMPLIANCE_HUDDLE_BIWEEKLY"
    EXAM_SUPPORT = "EXAM_SUPPORT"
    NEW_COMPANY_LICENSING = "NEW_COMPANY_LICENSING"
    MCR_STATE_FILING = "MCR_STATE_FILING"


# ============================================
# FILING ENUMS
# ============================================

class FilingStatus(str, enum.Enum):
    NOT_REQUIRED = "not_required"
    NOT_STARTED = "not_started"
    IN_PROGRESS_DATA = "in_progress_data"
    INTERNAL_SANITY_CHECK = "internal_sanity_check"
    AWAITING_CLIENT_CONFIRMATION = "awaiting_client_confirmation"
    READY_TO_FILE = "ready_to_file"
    FILED_PENDING_ACCEPTANCE = "filed_pending_acceptance"
    ACCEPTED = "accepted"
    REJECTED_NEEDS_CORRECTION = "rejected_needs_correction"


# ============================================
# LICENSING ENUMS
# ============================================

class ComponentStatus(str, enum.Enum):
    NOT_SUBMITTED = "Not_Submitted"
    APP_IN_PROGRESS = "App_in_Progress"
    STATE_CONDITIONS_PENDING = "State_Conditions_Pending"
    SUBMITTED = "Submitted"
    APPROVED = "Approved"
    OUTSTANDING_ITEMS = "Outstanding_Items"
    APPROVED_INACTIVE = "Approved_Inactive"
    NOT_ORDERED = "Not_Ordered"
    ORDERED = "Ordered"
    NOT_REQUIRED = "Not_Required"
    RECEIVED = "Received"
    PENDING = "Pending"
    REAPPLY_FOR_LENDER = "Reapply_for_Lender"
    NO_ACTION_SAME_LICENSE = "No_Action_Same_License"
    BROKER_AND_LENDER_REQUIRED = "Broker_and_Lender_Required"
    ACTION_NEEDED = "Action_Needed"


class LicenseOrderOverallStatus(str, enum.Enum):
    NOT_STARTED = "Not_Started"
    IN_PROGRESS = "In_Progress"
    DEFICIENCY = "Deficiency"
    SUBMITTED = "Submitted"
    APPROVED = "Approved"
    CLOSED = "Closed"


class MloOrderOverallStatus(str, enum.Enum):
    NEW = "New"
    IN_PROGRESS = "In_Progress"
    AWAITING_LO = "Awaiting_LO"
    AWAITING_STATE = "Awaiting_State"
    DEFICIENCY = "Deficiency"
    APPROVED = "Approved"
    CLOSED = "Closed"


# ============================================
# LEAD ENUMS
# ============================================

class LeadStatus(str, enum.Enum):
    LEAD_RECEIVED = "LEAD_RECEIVED"
    CONTACTED = "CONTACTED"
    IN_PROGRESS = "IN_PROGRESS"
    PROPOSAL_SENT = "PROPOSAL_SENT"
    NEGOTIATION = "NEGOTIATION"
    COLD = "COLD"
    CONVERTED = "CONVERTED"
    NOT_INTERESTED = "NOT_INTERESTED"


class LeadPriority(str, enum.Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    HOT = "HOT"


class RelationshipType(str, enum.Enum):
    PROSPECT = "PROSPECT"
    REFERRAL_PARTNER = "REFERRAL_PARTNER"
    WHOLESALE_PARTNER = "WHOLESALE_PARTNER"
    TECHNOLOGY_PARTNER = "TECHNOLOGY_PARTNER"
    OTHER = "OTHER"


class LeadSource(str, enum.Enum):
    REFERRAL = "REFERRAL"
    BROKERX_PROGRAM = "BROKERX_PROGRAM"
    CONFERENCE_EVENT = "CONFERENCE_EVENT"
    WEBSITE_INQUIRY = "WEBSITE_INQUIRY"
    EMAIL_CAMPAIGN = "EMAIL_CAMPAIGN"
    LINKEDIN = "LINKEDIN"
    UWM_INTRODUCTION = "UWM_INTRODUCTION"
    EXISTING_CLIENT_EXPANSION = "EXISTING_CLIENT_EXPANSION"
    OTHER = "OTHER"


class AnnualLoanVolumeRange(str, enum.Enum):
    UNKNOWN = "UNKNOWN"
    UNDER_50M = "UNDER_50M"
    FIFTY_TO_100M = "FIFTY_TO_100M"
    ONEHUNDRED_TO_250M = "ONEHUNDRED_TO_250M"
    TWO50_TO_500M = "TWO50_TO_500M"
    FIVEHUNDRED_TO_1B = "FIVEHUNDRED_TO_1B"
    OVER_1B = "OVER_1B"


class ActivityType(str, enum.Enum):
    NOTE = "NOTE"
    CALL = "CALL"
    EMAIL = "EMAIL"
    MEETING = "MEETING"
    TASK = "TASK"
    FILE_UPLOAD = "FILE_UPLOAD"
    STATUS_CHANGE = "STATUS_CHANGE"


# ============================================
# PROJECT / TASK ENUMS
# ============================================

class ProjectStatus(str, enum.Enum):
    NOT_STARTED = "NOT_STARTED"
    IN_PROGRESS = "IN_PROGRESS"
    BLOCKED = "BLOCKED"
    ON_HOLD = "ON_HOLD"
    COMPLETED = "COMPLETED"
    CANCELLED = "CANCELLED"


class ProjectPriority(str, enum.Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class ProjectHealthStatus(str, enum.Enum):
    ON_TRACK = "ON_TRACK"
    AT_RISK = "AT_RISK"
    OFF_TRACK = "OFF_TRACK"
    UNKNOWN = "UNKNOWN"


class ProjectRiskLevel(str, enum.Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"


class ProjectTypeInternal(str, enum.Enum):
    SOFTWARE_BUILDOUT = "SOFTWARE_BUILDOUT"
    BSA_AML_AUDIT = "BSA_AML_AUDIT"
    POLICIES_PROCEDURE = "POLICIES_PROCEDURE"
    MARKETING_BRANDING = "MARKETING_BRANDING"
    TRAINING = "TRAINING"
    CONFERENCE_EVENT = "CONFERENCE_EVENT"
    SPECIAL_PROJECTS = "SPECIAL_PROJECTS"
    OTHER = "OTHER"


class ProjectTaskType(str, enum.Enum):
    TASK = "TASK"
    MILESTONE = "MILESTONE"


class InternalTaskType(str, enum.Enum):
    SOFTWARE_BUILDOUT = "SOFTWARE_BUILDOUT"
    BUSINESS_DEVELOPMENT = "BUSINESS_DEVELOPMENT"
    TRAINING = "TRAINING"
    COMPLIANCE_OPERATIONS = "COMPLIANCE_OPERATIONS"
    HR_ADMIN = "HR_ADMIN"
    MARKETING = "MARKETING"
    OTHER = "OTHER"


class TaskStatus(str, enum.Enum):
    NOT_STARTED = "NOT_STARTED"
    IN_PROGRESS = "IN_PROGRESS"
    WAITING = "WAITING"
    DONE = "DONE"
    CANCELLED = "CANCELLED"
    READY_FOR_BILLING = "READY_FOR_BILLING"
    INVOICE_CREATED = "INVOICE_CREATED"
    INVOICE_SENT = "INVOICE_SENT"
    PAYMENT_PENDING = "PAYMENT_PENDING"
    PAID_CLOSED = "PAID_CLOSED"
    DISPUTED_ADJUSTMENT_NEEDED = "DISPUTED_ADJUSTMENT_NEEDED"
    INTERNAL_REVIEW_HOLD = "INTERNAL_REVIEW_HOLD"


class TaskPriority(str, enum.Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class TaskCategory(str, enum.Enum):
    LICENSING = "LICENSING"
    AUDIT = "AUDIT"
    POLICIES = "POLICIES"
    EXAM = "EXAM"
    INTERNAL_OPS = "INTERNAL_OPS"
    COMPLIANCE = "COMPLIANCE"
    TRAINING = "TRAINING"
    MARKETING = "MARKETING"
    HR = "HR"
    OTHER = "OTHER"


class ClientImpact(str, enum.Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"


class EstimatedEffort(str, enum.Enum):
    QUICK = "QUICK"
    SHORT = "SHORT"
    MEDIUM = "MEDIUM"
    LONG = "LONG"
    EXTENDED = "EXTENDED"


class WaitingOn(str, enum.Enum):
    NONE = "NONE"
    CLIENT = "CLIENT"
    REGULATOR = "REGULATOR"
    VENDOR = "VENDOR"
    INTERNAL = "INTERNAL"


class TaskAuditAction(str, enum.Enum):
    CREATED = "CREATED"
    FIELD_UPDATED = "FIELD_UPDATED"
    COMMENT_ADDED = "COMMENT_ADDED"
    COMMENT_DELETED = "COMMENT_DELETED"
    FILE_UPLOADED = "FILE_UPLOADED"
    FILE_DELETED = "FILE_DELETED"
    COMPLETED = "COMPLETED"
    CANCELLED = "CANCELLED"


# ============================================
# ALERT ENUMS
# ============================================

class AlertType(str, enum.Enum):
    STATE_BASED = "STATE_BASED"
    LICENSE_TYPE_BASED = "LICENSE_TYPE_BASED"
    GENERAL = "GENERAL"


class AlertStatus(str, enum.Enum):
    DRAFT = "DRAFT"
    SCHEDULED = "SCHEDULED"
    SENDING = "SENDING"
    SENT = "SENT"
    FAILED = "FAILED"
    CANCELLED = "CANCELLED"


class AlertDeliveryStatus(str, enum.Enum):
    PENDING = "PENDING"
    SENT = "SENT"
    FAILED = "FAILED"
    BOUNCED = "BOUNCED"
    OPENED = "OPENED"
    CLICKED = "CLICKED"


# ============================================
# FORMS & RESOURCES ENUMS
# ============================================

class FormsResourceCategory(str, enum.Enum):
    COMPANY_GOVERNANCE = "COMPANY_GOVERNANCE"
    LICENSING_NMLS = "LICENSING_NMLS"
    POLICIES_PROCEDURES = "POLICIES_PROCEDURES"
    LOAN_OPERATIONS_DISCLOSURES = "LOAN_OPERATIONS_DISCLOSURES"
    COMPLIANCE_AUDIT_TOOLS = "COMPLIANCE_AUDIT_TOOLS"
    MARKETING_ADVERTISING = "MARKETING_ADVERTISING"
    BSA_AML_FRAUD = "BSA_AML_FRAUD"
    COMPLAINTS_ESCALATIONS = "COMPLAINTS_ESCALATIONS"
    HR_TRAINING_LO_COMP = "HR_TRAINING_LO_COMP"
    IT_SECURITY_VENDOR_MGMT = "IT_SECURITY_VENDOR_MGMT"
    STATE_SPECIFIC = "STATE_SPECIFIC"
    TOOLS_CALCULATORS_JOB_AIDS = "TOOLS_CALCULATORS_JOB_AIDS"


class FormsResourceStatus(str, enum.Enum):
    DRAFT = "DRAFT"
    IN_REVIEW = "IN_REVIEW"
    APPROVED = "APPROVED"
    ARCHIVED = "ARCHIVED"


# ============================================
# LO COMPENSATION AUDIT ENUMS
# ============================================

class LoCompAuditStatus(str, enum.Enum):
    DRAFT = "DRAFT"
    IN_PROGRESS = "IN_PROGRESS"
    FINAL_REVIEW = "FINAL_REVIEW"
    FINALIZED = "FINALIZED"


class LoCompVarianceType(str, enum.Enum):
    NONE = "NONE"
    REDUCTION = "REDUCTION"
    INCREASE = "INCREASE"
    BONUS = "BONUS"
    EXPENSE_OFFSET = "EXPENSE_OFFSET"
    BRANCH_DISTRIBUTION = "BRANCH_DISTRIBUTION"
    OTHER = "OTHER"


class LoCompVarianceReason(str, enum.Enum):
    LOA_REDUCTION = "LOA_REDUCTION"
    TEAM_SPLIT = "TEAM_SPLIT"
    DUPLICATE_CORRECTION = "DUPLICATE_CORRECTION"
    CLIENT_EXPENSE_RECOUP = "CLIENT_EXPENSE_RECOUP"
    COACHING_PROGRAM_COST = "COACHING_PROGRAM_COST"
    BRANCH_PROFIT_DISTRIBUTION = "BRANCH_PROFIT_DISTRIBUTION"
    PRICING_CONCESSION = "PRICING_CONCESSION"
    VOLUME_BONUS = "VOLUME_BONUS"
    TERM_BASED_INCENTIVE = "TERM_BASED_INCENTIVE"
    OTHER = "OTHER"


class LoCompFindingCategory(str, enum.Enum):
    NO_FINDING = "NO_FINDING"
    DOCUMENTATION_GAP = "DOCUMENTATION_GAP"
    GOVERNANCE_ISSUE = "GOVERNANCE_ISSUE"
    POTENTIAL_LO_COMP_VIOLATION = "POTENTIAL_LO_COMP_VIOLATION"
    OTHER = "OTHER"


class LoCompFindingSeverity(str, enum.Enum):
    LOW = "LOW"
    MODERATE = "MODERATE"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class LoCompDocumentType(str, enum.Enum):
    LO_COMP_PLAN = "LO_COMP_PLAN"
    EMPLOYMENT_AGREEMENT = "EMPLOYMENT_AGREEMENT"
    INDEPENDENT_CONTRACTOR_AGREEMENT = "INDEPENDENT_CONTRACTOR_AGREEMENT"
    PAYROLL_REGISTER = "PAYROLL_REGISTER"
    PAY_STATEMENT = "PAY_STATEMENT"
    FINAL_CD = "FINAL_CD"
    BONUS_LOG = "BONUS_LOG"
    BRANCH_DISTRIBUTION_SUPPORT = "BRANCH_DISTRIBUTION_SUPPORT"
    COACHING_PROGRAM_DOC = "COACHING_PROGRAM_DOC"
    OTHER_SUPPORT = "OTHER_SUPPORT"


class LoCompCompEventType(str, enum.Enum):
    BRANCH_DISTRIBUTION = "BRANCH_DISTRIBUTION"
    BONUS = "BONUS"
    COACHING_PROGRAM = "COACHING_PROGRAM"
    EXPENSE_REIMBURSEMENT = "EXPENSE_REIMBURSEMENT"
    SALARY_BASE = "SALARY_BASE"
    OTHER = "OTHER"


# ============================================
# LOAN AUDIT ENUMS
# ============================================

class LoanAuditStatus(str, enum.Enum):
    DRAFT = "DRAFT"
    IN_PROGRESS = "IN_PROGRESS"
    READY_FOR_REVIEW = "READY_FOR_REVIEW"
    UNDER_REVIEW = "UNDER_REVIEW"
    APPROVED = "APPROVED"
    NEEDS_REVISION = "NEEDS_REVISION"
    COMPLETE = "COMPLETE"
    ON_HOLD = "ON_HOLD"


class CheckpointStatus(str, enum.Enum):
    WAITING = "WAITING"
    PASS = "PASS"
    FAIL = "FAIL"
    N_A = "N_A"


class LoanAuditFindingSeverity(str, enum.Enum):
    LOW = "LOW"
    MODERATE = "MODERATE"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class LoanAuditOverallResult(str, enum.Enum):
    PASS = "PASS"
    PASS_WITH_FINDINGS = "PASS_WITH_FINDINGS"
    FAIL = "FAIL"


class LoanAuditCycleStatus(str, enum.Enum):
    PLANNED = "PLANNED"
    IN_PROGRESS = "IN_PROGRESS"
    COMPLETE = "COMPLETE"
    REPORT_SENT = "REPORT_SENT"


class LoanAuditClientResponseType(str, enum.Enum):
    FINDING_RESPONSE = "FINDING_RESPONSE"
    CATEGORY_RESPONSE = "CATEGORY_RESPONSE"
    GENERAL_RESPONSE = "GENERAL_RESPONSE"


class LoanAuditAttachmentCategory(str, enum.Enum):
    WORKING_FILE = "WORKING_FILE"
    FINAL_OUTPUT = "FINAL_OUTPUT"


# ============================================
# TRAINING AUDIT ENUMS
# ============================================

class TrainingAuditStatus(str, enum.Enum):
    DRAFT = "DRAFT"
    IN_PROGRESS = "IN_PROGRESS"
    FINAL_REVIEW = "FINAL_REVIEW"
    FINALIZED = "FINALIZED"


class TrainingCategory(str, enum.Enum):
    AML_BSA = "AML_BSA"
    GLBA_PRIVACY = "GLBA_PRIVACY"
    CYBERSECURITY = "CYBERSECURITY"
    CODE_OF_CONDUCT = "CODE_OF_CONDUCT"
    SAFE_ACT = "SAFE_ACT"
    TILA_REG_Z = "TILA_REG_Z"
    LO_COMP_RULE = "LO_COMP_RULE"
    RESPA_REG_X = "RESPA_REG_X"
    TRID = "TRID"
    FAIR_LENDING = "FAIR_LENDING"
    ECOA_REG_B = "ECOA_REG_B"
    HMDA = "HMDA"
    UDAAP = "UDAAP"
    RED_FLAGS_FRAUD = "RED_FLAGS_FRAUD"
    QC_QA = "QC_QA"
    STATE_SPECIFIC = "STATE_SPECIFIC"
    GENERAL_COMPLIANCE = "GENERAL_COMPLIANCE"
    OTHER = "OTHER"


class TrainingAudience(str, enum.Enum):
    ALL_STAFF = "ALL_STAFF"
    LO_ONLY = "LO_ONLY"
    OPERATIONS_ONLY = "OPERATIONS_ONLY"
    COMPLIANCE_ONLY = "COMPLIANCE_ONLY"
    MANAGEMENT_ONLY = "MANAGEMENT_ONLY"
    IT_ONLY = "IT_ONLY"
    OTHER = "OTHER"


class TrainingFrequency(str, enum.Enum):
    ONBOARDING = "ONBOARDING"
    ANNUAL = "ANNUAL"
    BIENNIAL = "BIENNIAL"
    AD_HOC = "AD_HOC"


class TrainingCompletionStatus(str, enum.Enum):
    COMPLETE = "COMPLETE"
    INCOMPLETE = "INCOMPLETE"
    OVERDUE = "OVERDUE"
    EXEMPT = "EXEMPT"
    NOT_APPLICABLE = "NOT_APPLICABLE"


class TrainingFindingCategory(str, enum.Enum):
    DOCUMENTATION_GAP = "DOCUMENTATION_GAP"
    GOVERNANCE_ISSUE = "GOVERNANCE_ISSUE"
    NONCOMPLIANCE = "NONCOMPLIANCE"
    SYSTEM_ISSUE = "SYSTEM_ISSUE"
    OTHER = "OTHER"


class TrainingFindingSeverity(str, enum.Enum):
    LOW = "LOW"
    MODERATE = "MODERATE"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class TrainingDocumentType(str, enum.Enum):
    TRAINING_POLICY = "TRAINING_POLICY"
    ANNUAL_TRAINING_PLAN = "ANNUAL_TRAINING_PLAN"
    ROLE_TRAINING_MATRIX = "ROLE_TRAINING_MATRIX"
    LMS_EXPORT = "LMS_EXPORT"
    SIGN_IN_SHEET = "SIGN_IN_SHEET"
    TRAINING_CONTENT = "TRAINING_CONTENT"
    ATTESTATION_FORM = "ATTESTATION_FORM"
    OTHER_SUPPORT = "OTHER_SUPPORT"


# ============================================
# COMPLAINT AUDIT ENUMS
# ============================================

class ComplaintAuditStatus(str, enum.Enum):
    DRAFT = "DRAFT"
    IN_PROGRESS = "IN_PROGRESS"
    FINAL_REVIEW = "FINAL_REVIEW"
    FINALIZED = "FINALIZED"


class ComplaintSource(str, enum.Enum):
    CFPB = "CFPB"
    NMLS = "NMLS"
    STATE_REGULATOR = "STATE_REGULATOR"
    INTERNAL = "INTERNAL"
    LENDER_PARTNER = "LENDER_PARTNER"
    INVESTOR = "INVESTOR"
    SOCIAL_MEDIA = "SOCIAL_MEDIA"
    EMAIL = "EMAIL"
    PHONE = "PHONE"
    WEB_PORTAL = "WEB_PORTAL"
    LETTER = "LETTER"
    OTHER = "OTHER"


class ComplaintChannel(str, enum.Enum):
    PHONE = "PHONE"
    EMAIL = "EMAIL"
    WEB_PORTAL = "WEB_PORTAL"
    SOCIAL_MEDIA = "SOCIAL_MEDIA"
    IN_PERSON = "IN_PERSON"
    LETTER = "LETTER"
    OTHER = "OTHER"


class ComplaintIssueCategory(str, enum.Enum):
    DISCLOSURES_TRID = "DISCLOSURES_TRID"
    FEES_CHARGES = "FEES_CHARGES"
    CLOSING_DELAY = "CLOSING_DELAY"
    RATE_LOCK = "RATE_LOCK"
    UNDERWRITING_DECISION = "UNDERWRITING_DECISION"
    APPRAISAL = "APPRAISAL"
    CUSTOMER_SERVICE = "CUSTOMER_SERVICE"
    ADVERTISING_MARKETING = "ADVERTISING_MARKETING"
    LO_CONDUCT = "LO_CONDUCT"
    SERVICING = "SERVICING"
    ESCROW = "ESCROW"
    CREDIT_REPORTING = "CREDIT_REPORTING"
    FAIR_LENDING = "FAIR_LENDING"
    UDAAP = "UDAAP"
    OTHER = "OTHER"


class ComplaintRootCause(str, enum.Enum):
    PROCESS_ERROR = "PROCESS_ERROR"
    TRAINING_GAP = "TRAINING_GAP"
    SYSTEM_ERROR = "SYSTEM_ERROR"
    VENDOR_ERROR = "VENDOR_ERROR"
    LO_BEHAVIOR = "LO_BEHAVIOR"
    MISCOMMUNICATION = "MISCOMMUNICATION"
    DOCUMENT_DEFICIENCY = "DOCUMENT_DEFICIENCY"
    POLICY_GAP = "POLICY_GAP"
    COMPLIANCE_FAILURE = "COMPLIANCE_FAILURE"
    PRODUCT_DESIGN = "PRODUCT_DESIGN"
    OTHER = "OTHER"


class ComplaintStatus(str, enum.Enum):
    OPEN = "OPEN"
    IN_PROGRESS = "IN_PROGRESS"
    RESOLVED = "RESOLVED"
    CLOSED_NO_RESPONSE = "CLOSED_NO_RESPONSE"
    REFERRED = "REFERRED"
    WITHDRAWN = "WITHDRAWN"


class ComplaintEscalationLevel(str, enum.Enum):
    NONE = "NONE"
    MANAGEMENT = "MANAGEMENT"
    COMPLIANCE = "COMPLIANCE"
    LEGAL = "LEGAL"
    EXECUTIVE = "EXECUTIVE"


class ComplaintSeverity(str, enum.Enum):
    LOW = "LOW"
    MODERATE = "MODERATE"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class ComplaintFindingCategory(str, enum.Enum):
    DOCUMENTATION_GAP = "DOCUMENTATION_GAP"
    GOVERNANCE_ISSUE = "GOVERNANCE_ISSUE"
    ROOT_CAUSE_FAILURE = "ROOT_CAUSE_FAILURE"
    UDAAP_RISK = "UDAAP_RISK"
    FAIR_LENDING_RISK = "FAIR_LENDING_RISK"
    OPERATIONAL_ISSUE = "OPERATIONAL_ISSUE"
    VENDOR_ISSUE = "VENDOR_ISSUE"
    OTHER = "OTHER"


class ComplaintFindingSeverity(str, enum.Enum):
    LOW = "LOW"
    MODERATE = "MODERATE"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class ComplaintDocumentType(str, enum.Enum):
    COMPLAINT_POLICY = "COMPLAINT_POLICY"
    COMPLAINT_PROCEDURE = "COMPLAINT_PROCEDURE"
    COMPLAINT_LOG_EXPORT = "COMPLAINT_LOG_EXPORT"
    REGULATOR_COMPLAINT_EXPORT = "REGULATOR_COMPLAINT_EXPORT"
    CFPB_PORTAL_EXPORT = "CFPB_PORTAL_EXPORT"
    SAMPLE_COMPLAINT_FILES = "SAMPLE_COMPLAINT_FILES"
    BOARD_REPORT = "BOARD_REPORT"
    MANAGEMENT_REPORT = "MANAGEMENT_REPORT"
    OTHER_SUPPORT = "OTHER_SUPPORT"


# ============================================
# I-9 AUDIT ENUMS
# ============================================

class I9AuditStatus(str, enum.Enum):
    DRAFT = "DRAFT"
    IN_PROGRESS = "IN_PROGRESS"
    FINAL_REVIEW = "FINAL_REVIEW"
    FINALIZED = "FINALIZED"


class I9ReviewStatus(str, enum.Enum):
    NOT_STARTED = "NOT_STARTED"
    IN_REVIEW = "IN_REVIEW"
    CLEAN = "CLEAN"
    ISSUES_FOUND = "ISSUES_FOUND"
    CORRECTED = "CORRECTED"


class I9Timeliness(str, enum.Enum):
    ON_TIME = "ON_TIME"
    LATE = "LATE"
    NOT_COMPLETED = "NOT_COMPLETED"


class I9Section(str, enum.Enum):
    SECTION1 = "SECTION1"
    SECTION2 = "SECTION2"
    SECTION3 = "SECTION3"
    RETENTION = "RETENTION"


class I9IssueCategory(str, enum.Enum):
    TECHNICAL = "TECHNICAL"
    SUBSTANTIVE = "SUBSTANTIVE"
    TIMELINESS = "TIMELINESS"
    DOCUMENTATION = "DOCUMENTATION"
    RETENTION = "RETENTION"
    REVERIFICATION = "REVERIFICATION"
    EVERIFY = "EVERIFY"


class I9IssueSeverity(str, enum.Enum):
    CRITICAL = "CRITICAL"
    HIGH = "HIGH"
    MEDIUM = "MEDIUM"
    LOW = "LOW"


class I9CorrectionType(str, enum.Enum):
    NEW_I9 = "NEW_I9"
    LINE_CORRECTION = "LINE_CORRECTION"
    SUPPLEMENT_A = "SUPPLEMENT_A"
    MEMORANDUM_OF_RECORD = "MEMORANDUM_OF_RECORD"


class I9Section3Reason(str, enum.Enum):
    REHIRE = "REHIRE"
    REVERIFICATION = "REVERIFICATION"
    NAME_CHANGE = "NAME_CHANGE"


class I9DocumentType(str, enum.Enum):
    I9_FORM = "I9_FORM"
    SUPPORTING_DOCUMENT = "SUPPORTING_DOCUMENT"
    CORRECTION_MEMO = "CORRECTION_MEMO"
    EVERIFY_RESULT = "EVERIFY_RESULT"
    OTHER_SUPPORT = "OTHER_SUPPORT"


# ============================================
# EXAMINATION ENUMS
# ============================================

class ExamStatus(str, enum.Enum):
    RESPONSE_DUE = "response_due"
    FIELDWORK = "fieldwork"
    UPCOMING = "upcoming"
    CLOSED = "closed"
    SCHEDULED = "scheduled"


class ExamType(str, enum.Enum):
    FULL_SCOPE = "full_scope"
    TARGETED = "targeted"
    DESK_REVIEW = "desk_review"
    OTHER = "other"


class ExamRiskLevel(str, enum.Enum):
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


class FindingSeverity(str, enum.Enum):
    CRITICAL = "critical"
    HIGH = "high"
    MEDIUM = "medium"
    LOW = "low"


class FindingStatus(str, enum.Enum):
    OPEN = "open"
    IN_REMEDIATION = "in_remediation"
    REMEDIATED = "remediated"
    CLOSED = "closed"


class RemediationStatus(str, enum.Enum):
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    VERIFIED = "verified"


# ============================================
# ELITE REGISTERED AGENT / FILING ENUMS
# ============================================

class FilingType(str, enum.Enum):
    STATE_REGISTRATION = "STATE_REGISTRATION"
    DBA_TRADE_NAME = "DBA_TRADE_NAME"
    STATEMENT_OF_CHANGE = "STATEMENT_OF_CHANGE"
    AMENDMENT = "AMENDMENT"
    CERTIFICATE_OF_AUTHORITY = "CERTIFICATE_OF_AUTHORITY"
    CERTIFICATE_OF_GOOD_STANDING = "CERTIFICATE_OF_GOOD_STANDING"
    PERIODIC_REPORT = "PERIODIC_REPORT"
    CONVERSION = "CONVERSION"
    REINSTATEMENT = "REINSTATEMENT"
    STATEMENT_CURING_DELINQUENCY = "STATEMENT_CURING_DELINQUENCY"
    COMPANY_STATUS_REPORT = "COMPANY_STATUS_REPORT"
    COMPANY_CERTIFIED_COPY = "COMPANY_CERTIFIED_COPY"
    AD_HOC = "AD_HOC"


class RAServiceDocumentType(str, enum.Enum):
    ANNUAL_REPORT = "ANNUAL_REPORT"
    TAX_NOTICE = "TAX_NOTICE"
    SERVICE_OF_PROCESS = "SERVICE_OF_PROCESS"
    STATE_CORRESPONDENCE = "STATE_CORRESPONDENCE"
    OTHER = "OTHER"


class DomesticOrForeign(str, enum.Enum):
    DOMESTIC = "DOMESTIC"
    FOREIGN = "FOREIGN"


class ExpediteLevel(str, enum.Enum):
    STANDARD = "STANDARD"
    EXPEDITED = "EXPEDITED"
    SAME_DAY = "SAME_DAY"
    NEXT_DAY = "NEXT_DAY"
    TWO_HOUR = "TWO_HOUR"


class FilingDeliveryMethod(str, enum.Enum):
    ONLINE = "ONLINE"
    PAPER = "PAPER"
    PORTAL = "PORTAL"
    MAIL = "MAIL"
    IN_PERSON = "IN_PERSON"


class FilingRequestStatus(str, enum.Enum):
    DRAFT = "DRAFT"
    PENDING_INTERNAL_APPROVAL = "PENDING_INTERNAL_APPROVAL"
    AWAITING_CLIENT_PAYMENT = "AWAITING_CLIENT_PAYMENT"
    READY_FOR_FULFILLMENT = "READY_FOR_FULFILLMENT"
    IN_PREPARATION = "IN_PREPARATION"
    SUBMITTED_TO_STATE = "SUBMITTED_TO_STATE"
    ACCEPTED = "ACCEPTED"
    REJECTED = "REJECTED"


class RABillingAnchorType(str, enum.Enum):
    ANNIVERSARY = "ANNIVERSARY"
    FIXED_MONTH_DAY = "FIXED_MONTH_DAY"
    ANNUAL_REPORT = "ANNUAL_REPORT"


class RAServiceStatus(str, enum.Enum):
    ACTIVE = "ACTIVE"
    CANCELLED = "CANCELLED"
    PENDING = "PENDING"
    SUSPENDED = "SUSPENDED"


class BillingItemType(str, enum.Enum):
    FILING = "FILING"
    RA_ANNUAL = "RA_ANNUAL"
    OTHER = "OTHER"


class BillingStatus(str, enum.Enum):
    READY_FOR_BILLING = "READY_FOR_BILLING"
    INVOICE_CREATED = "INVOICE_CREATED"
    INVOICE_SENT = "INVOICE_SENT"
    PAYMENT_PENDING = "PAYMENT_PENDING"
    PAID_CLOSED = "PAID_CLOSED"
    DISPUTED_ADJUSTMENT_NEEDED = "DISPUTED_ADJUSTMENT_NEEDED"
    INTERNAL_REVIEW_HOLD = "INTERNAL_REVIEW_HOLD"


class InvoiceStatus(str, enum.Enum):
    DRAFT = "DRAFT"
    SENT = "SENT"
    PAID = "PAID"
    VOID = "VOID"


class FilingQueueStatus(str, enum.Enum):
    PENDING = "PENDING"
    IN_PREPARATION = "IN_PREPARATION"
    SUBMITTED = "SUBMITTED"
    COMPLETED = "COMPLETED"
    CANCELLED = "CANCELLED"


# ============================================
# HR & TEAM MANAGEMENT ENUMS
# ============================================

class WorkerClassification(str, enum.Enum):
    EMPLOYEE = "EMPLOYEE"
    INDEPENDENT_CONTRACTOR = "INDEPENDENT_CONTRACTOR"


class EmploymentType(str, enum.Enum):
    FULL_TIME = "FULL_TIME"
    PART_TIME = "PART_TIME"
    CONTRACTOR = "CONTRACTOR"
    INTERN = "INTERN"


class EmploymentStatus(str, enum.Enum):
    ACTIVE = "ACTIVE"
    ON_LEAVE = "ON_LEAVE"
    TERMINATED = "TERMINATED"
    INACTIVE = "INACTIVE"


class PayType(str, enum.Enum):
    HOURLY = "HOURLY"
    SALARIED = "SALARIED"


class PayFrequency(str, enum.Enum):
    WEEKLY = "WEEKLY"
    BIWEEKLY = "BIWEEKLY"
    MONTHLY = "MONTHLY"


class TimeEntryStatus(str, enum.Enum):
    DRAFT = "DRAFT"
    SUBMITTED = "SUBMITTED"
    APPROVED = "APPROVED"
    LOCKED = "LOCKED"
    REJECTED = "REJECTED"


class PTORequestType(str, enum.Enum):
    PTO = "PTO"
    SICK = "SICK"
    UNPAID = "UNPAID"
    HOLIDAY = "HOLIDAY"


class PTORequestStatus(str, enum.Enum):
    SUBMITTED = "SUBMITTED"
    PENDING_APPROVAL = "PENDING_APPROVAL"
    APPROVED = "APPROVED"
    DENIED = "DENIED"
    CANCELLED = "CANCELLED"


class HRDocumentType(str, enum.Enum):
    POLICY = "POLICY"
    EMPLOYMENT_AGREEMENT = "EMPLOYMENT_AGREEMENT"
    INDEPENDENT_CONTRACTOR_AGREEMENT = "INDEPENDENT_CONTRACTOR_AGREEMENT"
    FORM = "FORM"
    ACKNOWLEDGMENT = "ACKNOWLEDGMENT"
    OTHER = "OTHER"


class AgreementStatus(str, enum.Enum):
    ACTIVE = "ACTIVE"
    EXPIRED = "EXPIRED"
    TERMINATED = "TERMINATED"
    PENDING = "PENDING"


class ChecklistType(str, enum.Enum):
    ONBOARDING = "ONBOARDING"
    OFFBOARDING = "OFFBOARDING"


class ChecklistStatus(str, enum.Enum):
    NOT_STARTED = "NOT_STARTED"
    IN_PROGRESS = "IN_PROGRESS"
    COMPLETED = "COMPLETED"


class ChecklistItemStatus(str, enum.Enum):
    PENDING = "PENDING"
    IN_PROGRESS = "IN_PROGRESS"
    COMPLETED = "COMPLETED"
    SKIPPED = "SKIPPED"


class ChecklistItemCategory(str, enum.Enum):
    ACCOUNTS = "ACCOUNTS"
    EQUIPMENT = "EQUIPMENT"
    TRAINING = "TRAINING"
    DOCUMENTS = "DOCUMENTS"
    OTHER = "OTHER"


class BenefitType(str, enum.Enum):
    HEALTH = "HEALTH"
    DENTAL = "DENTAL"
    VISION = "VISION"
    LIFE = "LIFE"
    DISABILITY = "DISABILITY"
    RETIREMENT = "RETIREMENT"
    OTHER = "OTHER"


class CoverageLevel(str, enum.Enum):
    EMPLOYEE_ONLY = "EMPLOYEE_ONLY"
    EMPLOYEE_SPOUSE = "EMPLOYEE_SPOUSE"
    FAMILY = "FAMILY"


# ============================================
# TICKET SYSTEM ENUMS
# ============================================

class TicketStatus(str, enum.Enum):
    NEW = "NEW"
    OPEN = "OPEN"
    PENDING_CLIENT = "PENDING_CLIENT"
    PENDING_INTERNAL = "PENDING_INTERNAL"
    ESCALATED = "ESCALATED"
    RESOLVED = "RESOLVED"
    CLOSED = "CLOSED"
    REOPENED = "REOPENED"


class TicketPriority(str, enum.Enum):
    LOW = "LOW"
    NORMAL = "NORMAL"
    HIGH = "HIGH"
    URGENT = "URGENT"


class TicketCategory(str, enum.Enum):
    LICENSING = "LICENSING"
    COMPLIANCE = "COMPLIANCE"
    HELPDESK = "HELPDESK"
    BILLING = "BILLING"
    OTHER = "OTHER"


class MessageDirection(str, enum.Enum):
    INBOUND = "INBOUND"
    OUTBOUND = "OUTBOUND"
    INTERNAL = "INTERNAL"


class MessageSource(str, enum.Enum):
    PORTAL = "PORTAL"
    EMAIL = "EMAIL"
    SYSTEM = "SYSTEM"


class TicketEventType(str, enum.Enum):
    CREATED = "CREATED"
    STATUS_CHANGED = "STATUS_CHANGED"
    ASSIGNED = "ASSIGNED"
    QUEUED = "QUEUED"
    REOPENED = "REOPENED"
    NOTE_ADDED = "NOTE_ADDED"
    EMAIL_RECEIVED = "EMAIL_RECEIVED"
    EMAIL_SENT = "EMAIL_SENT"
    PRIORITY_CHANGED = "PRIORITY_CHANGED"
    QUEUE_CHANGED = "QUEUE_CHANGED"
    SLA_BREACHED = "SLA_BREACHED"
    ESCALATED = "ESCALATED"


class FeedItemType(str, enum.Enum):
    CREATED = "CREATED"
    STATUS_CHANGED = "STATUS_CHANGED"
    ASSIGNED = "ASSIGNED"
    MESSAGE_ADDED = "MESSAGE_ADDED"
    ATTACHMENT_ADDED = "ATTACHMENT_ADDED"
    DOCUMENT_LINKED = "DOCUMENT_LINKED"
    KNOWLEDGE_LINKED = "KNOWLEDGE_LINKED"
    SLA_BREACHED = "SLA_BREACHED"
    ESCALATED = "ESCALATED"
    RESOLVED = "RESOLVED"
    REOPENED = "REOPENED"


class TicketTeamRole(str, enum.Enum):
    OWNER = "OWNER"
    CONTRIBUTOR = "CONTRIBUTOR"
    WATCHER = "WATCHER"


class AnchorType(str, enum.Enum):
    PRIMARY = "PRIMARY"
    REFERENCE = "REFERENCE"
    TEMPLATE = "TEMPLATE"


# ============================================
# REGULATORY INTELLIGENCE ENUMS
# ============================================

class EnforcementType(str, enum.Enum):
    CONSENT_ORDER = "CONSENT_ORDER"
    CEASE_AND_DESIST = "CEASE_AND_DESIST"
    SETTLEMENT = "SETTLEMENT"
    ADMINISTRATIVE_FINDING = "ADMINISTRATIVE_FINDING"
    PENALTY_ASSESSMENT = "PENALTY_ASSESSMENT"
    LICENSE_REVOCATION = "LICENSE_REVOCATION"
    LICENSE_SUSPENSION = "LICENSE_SUSPENSION"
    LICENSE_RESTRICTION = "LICENSE_RESTRICTION"
    CIVIL_PENALTY = "CIVIL_PENALTY"
    OTHER = "OTHER"
