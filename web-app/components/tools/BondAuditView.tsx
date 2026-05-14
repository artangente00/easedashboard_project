'use client'

import { useState, useRef, useEffect } from 'react'
import { Upload, Download, FileText, CheckCircle2, XCircle, AlertCircle, FileSpreadsheet, ArrowLeft, Save, Lock, Settings, Search, Filter, ChevronDown, ChevronUp, Edit2, Plus, Trash2, CheckCircle, X, FileDown, History, Eye } from 'lucide-react'
import { useClients } from '@/context/ClientContext'
import { useAuth } from '@/context/AuthContext'
import jsPDF from 'jspdf'
import html2canvas from 'html2canvas'
import Papa from 'papaparse'

interface BondAuditViewProps {
  clientId: string
}

// Data structures - these will be populated with your exact data points
interface BondRecord {
  id?: string
  licenseType: string
  currentBondAmount: number
  requiredBondAmount?: number
  difference?: number
  status?: 'Pass' | 'Fail' | 'Error'
  notes?: string
  validationErrors?: string[]
  metric1Value?: number // Generic metric value (backward compatibility)
  metric1AsOfDate?: string
  internalNotes?: string
  loan_volume_prior_year?: number // For tiered_loan_volume (generic)
  loan_volume_prior_calendar_year?: number // Illinois Residential Mortgage License
  LoanVolume?: number // Kansas Mortgage Company License
  loan_volume_prior_calendar_year_combination?: number // Arkansas combination license
  loan_volume_prior_calendar_year_banker?: number // Arkansas banker license
  loan_volume_prior_calendar_year_broker?: number // Arkansas/Connecticut/DC broker license
  loan_volume_prior_calendar_year_corr_lender?: number // Connecticut correspondent lender
  loan_volume_prior_calendar_year_lender?: number // Connecticut/Delaware/DC lender
  loan_volume_prior_calendar_year_dual?: number // DC dual authority license
  aggregate_loan_volume_prior_calendar_year?: number // California DFPI Financing Law
  sponsored_mlo_count_current_licensing_year?: number // Colorado MLO count
  total_assets_plus_unpaid_loans_prior_fy?: number // For tiered_total_assets_plus_unpaid_loans
  loan_volume_brokered?: number // Missouri brokered loan volume
  loan_volume_funded?: number // Missouri funded loan volume
  loan_volume_serviced?: number // Missouri serviced loan volume
  loan_volume?: number // Montana loan volume (generic)
  number_of_ny_applications?: number // New York application count
  number_of_locations?: number // Rhode Island location count
  // Add more metric fields as needed for other bond types
  [key: string]: any // Allow dynamic metric fields
}

interface BondRequirement {
  licenseType: string
  licenseName?: string // For matching with your JSON structure
  bondAmount?: number
  tierThresholds?: Array<{
    min?: number
    max?: number
    min_value?: number // Minnesota style
    max_value?: number // Minnesota style
    min_loan_volume?: number
    max_loan_volume?: number
    min_volume?: number
    max_volume?: number
    min_base_amount?: number
    max_base_amount?: number
    min_mlo_count?: number
    max_mlo_count?: number
    bondAmount: number
    required_bond_amount?: number
    threshold_label?: string
    metric?: string
    citations?: string
    regulatory_notes?: string
  }>
  isFixed?: boolean
  bond_logic_type?: string // 'fixed', 'tiered_loan_volume', 'tiered_total_assets_plus_unpaid_loans', etc.
  metric?: {
    key: string | null
    label: string
    period: string
    source_system: string
    basis: string
  }
  citations?: string
  regulatory_notes?: string
  version?: string
  effectiveDate?: string
}

// Your JSON structure interface
interface StateBondRequirements {
  state_code: string
  state_name: string
  licenses: Array<{
    license_name: string
    entity_type: string
    bond_logic_type: string
    bond_currency?: string
    metric?: {
      key?: string | null
      metric_type?: string | null // Louisiana style
      label?: string
      metric_description?: string // Louisiana style
      period?: string
      metric_period?: string // Louisiana style
      source_system: string
      basis: string
      metric_range?: string // Louisiana style range
    } | null
    source_system?: string // Can be at license level (Kentucky/Louisiana style)
    basis?: string // Can be at license level (Kentucky/Louisiana style)
    tier_variable?: string | null // Minnesota/Missouri/Montana/Nebraska/Nevada style: "LoanVolume" or "loan_volume"
    tier_variable_description?: string | null // Minnesota/Missouri/Montana/Nebraska/Nevada style
    tier_variable_period?: string | null // Minnesota/Missouri/Montana/Nebraska/Nevada style
    tier_min_value?: number | null // New Jersey style: tier values at license level
    tier_max_value?: number | null // New Jersey style: tier values at license level
    tier_unit?: string | null // New Jersey style
    tiers?: Array<{
      min?: number | null // Missouri style (direct min/max)
      max?: number | null // Missouri style (direct min/max)
      min_loan_volume?: number | null
      max_loan_volume?: number | null
      min_volume?: number | null
      max_volume?: number | null
      min_value?: number | null // Minnesota style
      max_value?: number | null // Minnesota style
      min_base_amount?: number | null
      max_base_amount?: number | null
      min_mlo_count?: number | null
      max_mlo_count?: number | null
      tier_min_value?: number | null // Oregon/New Jersey style: tier values at tier level
      tier_max_value?: number | null // Oregon/New Jersey style: tier values at tier level
      tier_unit?: string | null // Oregon/New Jersey style: unit at tier level
      required_bond_amount: number
      threshold_label?: string
      range?: string // Kansas style range label
      notes?: string // Minnesota/Missouri style (instead of regulatory_notes)
      metric?: {
        key: string | null
        label: string
        period: string
        source_system: string
        basis: string
        range?: string
      }
      citations?: string
      regulatory_notes?: string
      bond_currency?: string
    }>
    required_bond_amount?: number // For fixed bonds
    bond_amount?: number // Legacy field name (also supported)
    fixed_bond_amount?: number // Pennsylvania style: fixed bond amount field
    fixed_bond?: { // Massachusetts style fixed bond object
      required_bond_amount: number
      bond_currency?: string
    }
    citations?: string
    regulatory_notes?: string
  }>
}

interface AuditSummary {
  passed: number
  failed: number
  errors: number
  totalRecords: number
  largestShortfall: number
}

interface Recommendation {
  licenseType: string
  currentAmount: number
  requiredAmount: number
  shortfall: number
  recommendation: string
  priority: 'High' | 'Medium' | 'Low'
}

interface BondAuditHistory {
  id: string
  clientId: string
  auditId: string
  finalizedAt: string
  finalizedBy: string
  finalizedByUserId: string
  fileName: string
  summary: AuditSummary
  totalRecords: number
}

interface ValidationError {
  row: number
  field: string
  message: string
  severity: 'error' | 'warning'
}

type ViewMode = 'upload' | 'edit' | 'results' | 'config' | 'history'
type SortField = 'licenseType' | 'currentBondAmount' | 'requiredBondAmount' | 'difference' | 'status'
type SortDirection = 'asc' | 'desc'

export default function BondAuditView({ clientId }: BondAuditViewProps) {
  const { getClient } = useClients()
  const { user, isLoading: authLoading } = useAuth()
  const isClientViewer = !authLoading && user?.role === 'client_viewer'
  const client = getClient(clientId)
  
  const [uploadedData, setUploadedData] = useState<BondRecord[]>([])
  const [bondRequirements, setBondRequirements] = useState<BondRequirement[]>([])
  const [auditResults, setAuditResults] = useState<BondRecord[]>([])
  const [summary, setSummary] = useState<AuditSummary | null>(null)
  const [recommendations, setRecommendations] = useState<Recommendation[]>([])
  const [validationErrors, setValidationErrors] = useState<ValidationError[]>([])
  const [isProcessing, setIsProcessing] = useState(false)
  const [processingProgress, setProcessingProgress] = useState(0)
  const [activeView, setActiveView] = useState<ViewMode>('upload')
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null)
  const [isFinalized, setIsFinalized] = useState(false)
  const [finalizedAt, setFinalizedAt] = useState<string | null>(null)
  const [auditId, setAuditId] = useState<string>(() => `bond_audit_${clientId || 'default'}_${Date.now()}`)
  
  // Filtering and sorting
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<'All' | 'Pass' | 'Fail' | 'Error'>('All')
  const [sortField, setSortField] = useState<SortField>('licenseType')
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc')
  const [showConfigModal, setShowConfigModal] = useState(false)
  const [showHistoryModal, setShowHistoryModal] = useState(false)
  
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Pre-configured Bond Requirements
  // This will be populated with your exact requirements data
  const getPreConfiguredRequirements = (): BondRequirement[] => {
    // TODO: Replace this array with your complete JSON data
    // You can provide it as an array of StateBondRequirements objects
    // Example:
    const stateRequirements: StateBondRequirements[] = [
      {
        "state_code": "AL",
        "state_name": "Alabama",
        "licenses": [
          {
            "license_name": "Alabama Consumer Credit License",
            "entity_type": "Company",
            "bond_logic_type": "tiered_loan_volume",
            "bond_currency": "USD",
            "metric": {
              "key": "loan_volume_prior_year",
              "label": "Prior calendar year aggregate dollar amount of consumer credit loans originated (USD)",
              "period": "Prior Calendar Year",
              "source_system": "NMLS",
              "basis": "Calendar"
            },
            "tiers": [
              {
                "min_loan_volume": 0,
                "max_loan_volume": 25000000,
                "required_bond_amount": 25000,
                "threshold_label": "< $25,000,000"
              },
              {
                "min_loan_volume": 25000001,
                "max_loan_volume": 100000000,
                "required_bond_amount": 50000,
                "threshold_label": "$25,000,001 – $100,000,000"
              },
              {
                "min_loan_volume": 100000001,
                "max_loan_volume": null,
                "required_bond_amount": 75000,
                "threshold_label": "> $100,000,000"
              }
            ],
            "citations": "Ala. Code § 5-19-22; Alabama Consumer Credit Act; Alabama State Banking Dept. Rules",
            "regulatory_notes": "Consumer credit licensees must maintain a bond based on prior-year loan volume. Minimum bond of $25,000 when annual loans are below $25M; bond increases to $50,000 when volume is between $25M and $100M; bond increases to $75,000 when prior-year loan volume exceeds $100M."
          },
          {
            "license_name": "Alabama Mortgage Brokers License",
            "entity_type": "Company",
            "bond_logic_type": "tiered_loan_volume",
            "bond_currency": "USD",
            "metric": {
              "key": "loan_volume_prior_year",
              "label": "Prior calendar year aggregate dollar amount of residential mortgage loans brokered (USD)",
              "period": "Prior Calendar Year",
              "source_system": "NMLS",
              "basis": "Calendar"
            },
            "tiers": [
              {
                "min_loan_volume": 0,
                "max_loan_volume": 25000000,
                "required_bond_amount": 25000,
                "threshold_label": "< $25,000,000"
              },
              {
                "min_loan_volume": 25000001,
                "max_loan_volume": 100000000,
                "required_bond_amount": 50000,
                "threshold_label": "$25,000,001 – $100,000,000"
              },
              {
                "min_loan_volume": 100000001,
                "max_loan_volume": null,
                "required_bond_amount": 75000,
                "threshold_label": "> $100,000,000"
              }
            ],
            "citations": "Ala. Code § 5-25-1 et seq.; Alabama Mortgage Brokers Licensing Act",
            "regulatory_notes": "Mortgage brokers must maintain a surety bond scaled by prior-year loan volume. $25,000 required when volume is below $25M; $50,000 when volume is between $25M and $100M; $75,000 when prior-year volume exceeds $100M. Surety form filed through NMLS; renews on calendar year."
          }
        ]
      },
      {
        "state_code": "AK",
        "state_name": "Alaska",
        "licenses": [
          {
            "license_name": "Alaska Mortgage Broker/Lender License",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "bond_currency": "USD",
            "metric": {
              "key": null,
              "label": "Not Applicable",
              "period": "Not Applicable",
              "source_system": "NMLS",
              "basis": "Calendar"
            },
            "required_bond_amount": 75000,
            "citations": "AS 06.60 et seq.; 3 AAC 14",
            "regulatory_notes": "Alaska requires a $75,000 surety bond for mortgage broker/lender companies. See NNA Surety Bonds guidance."
          }
        ]
      },
      {
        "state_code": "AZ",
        "state_name": "Arizona",
        "licenses": [
          {
            "license_name": "Arizona Mortgage Banker License",
            "entity_type": "Company",
            "bond_logic_type": "tiered_total_assets_plus_unpaid_loans",
            "bond_currency": "USD",
            "metric": {
              "key": "total_assets_plus_unpaid_loans_prior_fy",
              "label": "Total assets of the licensee/applicant plus unpaid balance of loans contracted at fiscal year end (USD)",
              "period": "Prior Fiscal Year",
              "source_system": "NMLS",
              "basis": "Calendar"
            },
            "tiers": [
              {
                "min_base_amount": 0,
                "max_base_amount": 500000,
                "required_bond_amount": 25000,
                "threshold_label": "≤ $500,000"
              },
              {
                "min_base_amount": 500001,
                "max_base_amount": 600000,
                "required_bond_amount": 30000,
                "threshold_label": "$500,001–$600,000"
              },
              {
                "min_base_amount": 600001,
                "max_base_amount": 700000,
                "required_bond_amount": 35000,
                "threshold_label": "$600,001–$700,000"
              },
              {
                "min_base_amount": 700001,
                "max_base_amount": 800000,
                "required_bond_amount": 40000,
                "threshold_label": "$700,001–$800,000"
              },
              {
                "min_base_amount": 800001,
                "max_base_amount": 900000,
                "required_bond_amount": 45000,
                "threshold_label": "$800,001–$900,000"
              },
              {
                "min_base_amount": 900001,
                "max_base_amount": 1000000,
                "required_bond_amount": 50000,
                "threshold_label": "$900,001–$1,000,000"
              },
              {
                "min_base_amount": 1000001,
                "max_base_amount": 2800000,
                "required_bond_amount": 55000,
                "threshold_label": "$1,000,001–$2,800,000"
              },
              {
                "min_base_amount": 2800001,
                "max_base_amount": 4600000,
                "required_bond_amount": 60000,
                "threshold_label": "$2,800,001–$4,600,000"
              },
              {
                "min_base_amount": 4600001,
                "max_base_amount": 6400000,
                "required_bond_amount": 65000,
                "threshold_label": "$4,600,001–$6,400,000"
              },
              {
                "min_base_amount": 6400001,
                "max_base_amount": 8200000,
                "required_bond_amount": 70000,
                "threshold_label": "$6,400,001–$8,200,000"
              },
              {
                "min_base_amount": 8200001,
                "max_base_amount": 10000000,
                "required_bond_amount": 75000,
                "threshold_label": "$8,200,001–$10,000,000"
              },
              {
                "min_base_amount": 10000001,
                "max_base_amount": 28000000,
                "required_bond_amount": 80000,
                "threshold_label": "$10,000,001–$28,000,000"
              },
              {
                "min_base_amount": 28000001,
                "max_base_amount": 46000000,
                "required_bond_amount": 85000,
                "threshold_label": "$28,000,001–$46,000,000"
              },
              {
                "min_base_amount": 46000001,
                "max_base_amount": 64000000,
                "required_bond_amount": 90000,
                "threshold_label": "$46,000,001–$64,000,000"
              },
              {
                "min_base_amount": 64000001,
                "max_base_amount": 82000000,
                "required_bond_amount": 95000,
                "threshold_label": "$64,000,001–$82,000,000"
              },
              {
                "min_base_amount": 82000001,
                "max_base_amount": 100000000,
                "required_bond_amount": 100000,
                "threshold_label": "$82,000,001–$100,000,000"
              },
              {
                "min_base_amount": 100000001,
                "max_base_amount": null,
                "required_bond_amount": 100000,
                "threshold_label": "> $100,000,000"
              }
            ],
            "citations": "ARS § 6-943",
            "regulatory_notes": "Arizona mortgage bankers must maintain a surety bond based on the combined total assets and unpaid balance of loans at prior fiscal year end. Bond ranges from $25,000 when the base is $500,000 or less up to a maximum of $100,000 when the base exceeds $100,000,000."
          }
        ]
      },
      {
        "state_code": "AZ",
        "state_name": "Arizona",
        "licenses": [
          {
            "license_name": "Arizona Mortgage Banker License",
            "entity_type": "Company",
            "bond_logic_type": "tiered_total_assets_plus_unpaid_loans",
            "bond_currency": "USD",
            "metric": {
              "key": "total_assets_plus_unpaid_loans_prior_fy",
              "label": "Total assets of the licensee/applicant plus unpaid balance of loans contracted at fiscal year end (USD)",
              "period": "Prior Fiscal Year",
              "source_system": "NMLS",
              "basis": "Calendar"
            },
            "tiers": [
              {
                "min_base_amount": 0,
                "max_base_amount": 500000,
                "required_bond_amount": 25000,
                "threshold_label": "≤ $500,000"
              },
              {
                "min_base_amount": 500001,
                "max_base_amount": 600000,
                "required_bond_amount": 30000,
                "threshold_label": "$500,001–$600,000"
              },
              {
                "min_base_amount": 600001,
                "max_base_amount": 700000,
                "required_bond_amount": 35000,
                "threshold_label": "$600,001–$700,000"
              },
              {
                "min_base_amount": 700001,
                "max_base_amount": 800000,
                "required_bond_amount": 40000,
                "threshold_label": "$700,001–$800,000"
              },
              {
                "min_base_amount": 800001,
                "max_base_amount": 900000,
                "required_bond_amount": 45000,
                "threshold_label": "$800,001–$900,000"
              },
              {
                "min_base_amount": 900001,
                "max_base_amount": 1000000,
                "required_bond_amount": 50000,
                "threshold_label": "$900,001–$1,000,000"
              },
              {
                "min_base_amount": 1000001,
                "max_base_amount": 2800000,
                "required_bond_amount": 55000,
                "threshold_label": "$1,000,001–$2,800,000"
              },
              {
                "min_base_amount": 2800001,
                "max_base_amount": 4600000,
                "required_bond_amount": 60000,
                "threshold_label": "$2,800,001–$4,600,000"
              },
              {
                "min_base_amount": 4600001,
                "max_base_amount": 6400000,
                "required_bond_amount": 65000,
                "threshold_label": "$4,600,001–$6,400,000"
              },
              {
                "min_base_amount": 6400001,
                "max_base_amount": 8200000,
                "required_bond_amount": 70000,
                "threshold_label": "$6,400,001–$8,200,000"
              },
              {
                "min_base_amount": 8200001,
                "max_base_amount": 10000000,
                "required_bond_amount": 75000,
                "threshold_label": "$8,200,001–$10,000,000"
              },
              {
                "min_base_amount": 10000001,
                "max_base_amount": 28000000,
                "required_bond_amount": 80000,
                "threshold_label": "$10,000,001–$28,000,000"
              },
              {
                "min_base_amount": 28000001,
                "max_base_amount": 46000000,
                "required_bond_amount": 85000,
                "threshold_label": "$28,000,001–$46,000,000"
              },
              {
                "min_base_amount": 46000001,
                "max_base_amount": 64000000,
                "required_bond_amount": 90000,
                "threshold_label": "$46,000,001–$64,000,000"
              },
              {
                "min_base_amount": 64000001,
                "max_base_amount": 82000000,
                "required_bond_amount": 95000,
                "threshold_label": "$64,000,001–$82,000,000"
              },
              {
                "min_base_amount": 82000001,
                "max_base_amount": 100000000,
                "required_bond_amount": 100000,
                "threshold_label": "$82,000,001–$100,000,000"
              },
              {
                "min_base_amount": 100000001,
                "max_base_amount": null,
                "required_bond_amount": 100000,
                "threshold_label": "> $100,000,000"
              }
            ],
            "citations": "ARS § 6-943",
            "regulatory_notes": "Arizona mortgage bankers must maintain a surety bond based on the combined total assets and unpaid balance of loans at prior fiscal year end. Bond ranges from $25,000 when the base is $500,000 or less up to a maximum of $100,000 when the base exceeds $100,000,000."
          }
        ]
      },
      {
        "state_code": "AR",
        "state_name": "Arkansas",
        "licenses": [
          {
            "license_name": "Arkansas Combination Mortgage Banker-Broker-Servicer License",
            "entity_type": "Company",
            "bond_logic_type": "tiered_loan_volume",
            "bond_currency": "USD",
            "metric": {
              "key": "loan_volume_prior_calendar_year_combination",
              "label": "Prior calendar year total dollar amount of mortgage loans originated, brokered, or serviced secured by Arkansas residential real property (USD)",
              "period": "Prior Calendar Year",
              "source_system": "NMLS",
              "basis": "Calendar"
            },
            "tiers": [
              {
                "min_loan_volume": 0,
                "max_loan_volume": 10000000,
                "required_bond_amount": 100000,
                "threshold_label": "≤ $10,000,000"
              },
              {
                "min_loan_volume": 10000001,
                "max_loan_volume": 25000000,
                "required_bond_amount": 150000,
                "threshold_label": "$10,000,001–$25,000,000"
              },
              {
                "min_loan_volume": 25000001,
                "max_loan_volume": null,
                "required_bond_amount": 200000,
                "threshold_label": "> $25,000,000"
              }
            ],
            "citations": "Ark. Code Ann. § 23-39-505(f); Arkansas Securities Dept. Rule 214-00-13",
            "regulatory_notes": "Combination mortgage banker-broker-servicer licensees must maintain a surety bond based on prior-calendar-year total loan volume (originated, brokered, or serviced) secured by Arkansas residential real property. Bond is $100,000 at ≤ $10M, $150,000 at $10,000,001–$25M, and $200,000 when volume exceeds $25M. Filed via NMLS; renews on a calendar-year basis."
          },
          {
            "license_name": "Arkansas Mortgage Banker License",
            "entity_type": "Company",
            "bond_logic_type": "tiered_loan_volume",
            "bond_currency": "USD",
            "metric": {
              "key": "loan_volume_prior_calendar_year_banker",
              "label": "Prior calendar year total dollar amount of mortgage loans originated or funded secured by Arkansas residential real property (USD)",
              "period": "Prior Calendar Year",
              "source_system": "NMLS",
              "basis": "Calendar"
            },
            "tiers": [
              {
                "min_loan_volume": 0,
                "max_loan_volume": 10000000,
                "required_bond_amount": 100000,
                "threshold_label": "≤ $10,000,000"
              },
              {
                "min_loan_volume": 10000001,
                "max_loan_volume": 25000000,
                "required_bond_amount": 150000,
                "threshold_label": "$10,000,001–$25,000,000"
              },
              {
                "min_loan_volume": 25000001,
                "max_loan_volume": null,
                "required_bond_amount": 200000,
                "threshold_label": "> $25,000,000"
              }
            ],
            "citations": "Ark. Code Ann. § 23-39-505(f)",
            "regulatory_notes": "Arkansas mortgage bankers must maintain a surety bond based on prior-calendar-year loan volume secured by Arkansas residential real property. Bond is $100,000 at ≤ $10M, $150,000 at $10,000,001–$25M, and $200,000 when volume exceeds $25M. Filed through NMLS; continuous coverage required."
          },
          {
            "license_name": "Arkansas Mortgage Broker License",
            "entity_type": "Company",
            "bond_logic_type": "tiered_loan_volume",
            "bond_currency": "USD",
            "metric": {
              "key": "loan_volume_prior_calendar_year_broker",
              "label": "Prior calendar year total dollar amount of mortgage loans brokered secured by Arkansas residential real property (USD)",
              "period": "Prior Calendar Year",
              "source_system": "NMLS",
              "basis": "Calendar"
            },
            "tiers": [
              {
                "min_loan_volume": 0,
                "max_loan_volume": 10000000,
                "required_bond_amount": 100000,
                "threshold_label": "≤ $10,000,000"
              },
              {
                "min_loan_volume": 10000001,
                "max_loan_volume": 25000000,
                "required_bond_amount": 150000,
                "threshold_label": "$10,000,001–$25,000,000"
              },
              {
                "min_loan_volume": 25000001,
                "max_loan_volume": null,
                "required_bond_amount": 200000,
                "threshold_label": "> $25,000,000"
              }
            ],
            "citations": "Ark. Code Ann. § 23-39-503; § 23-39-505(f)",
            "regulatory_notes": "Arkansas mortgage brokers must maintain a surety bond based on prior-calendar-year brokered loan volume secured by Arkansas residential real property. Bond is $100,000 at ≤ $10M, $150,000 at $10,000,001–$25M, and $200,000 when volume exceeds $25M. Filed via NMLS; continuous coverage required."
          }
        ]
      },
      {
        "state_code": "CA",
        "state_name": "California",
        "licenses": [
          {
            "license_name": "California - DFPI Financing Law License",
            "entity_type": "Company",
            "bond_logic_type": "tiered_aggregate_loan_volume",
            "bond_currency": "USD",
            "metric": {
              "key": "aggregate_loan_volume_prior_calendar_year",
              "label": "Prior calendar year total of residential mortgage loans originated or arranged (USD)",
              "period": "Prior Calendar Year",
              "source_system": "NMLS",
              "basis": "Calendar"
            },
            "tiers": [
              {
                "min_loan_volume": 0,
                "max_loan_volume": 50000000,
                "required_bond_amount": 50000,
                "threshold_label": "0–$50,000,000"
              },
              {
                "min_loan_volume": 50000001,
                "max_loan_volume": 500000000,
                "required_bond_amount": 100000,
                "threshold_label": "$50,000,001–$500,000,000"
              },
              {
                "min_loan_volume": 500000001,
                "max_loan_volume": null,
                "required_bond_amount": 200000,
                "threshold_label": "> $500,000,000"
              }
            ],
            "citations": "Cal. Code Regs. Tit. 10 § 1950.205.1; Cal. Fin. Code § 50205",
            "regulatory_notes": "For DFPI Financing Law residential mortgage lender/servicer licensees, the surety bond is $50,000 when prior-calendar-year aggregate residential mortgage loans originated or arranged are ≤ $50M, $100,000 when between $50M and $500M, and capped at $200,000 when aggregate loans exceed $500M."
          }
        ]
      },
      {
        "state_code": "CO",
        "state_name": "Colorado",
        "licenses": [
          {
            "license_name": "Colorado Mortgage Company Registration",
            "entity_type": "Company",
            "bond_logic_type": "tiered_mlo_count",
            "bond_currency": "USD",
            "metric": {
              "key": "sponsored_mlo_count_current_licensing_year",
              "label": "Total number of licensed mortgage loan originators sponsored by the company",
              "period": "Current Licensing Year",
              "source_system": "NMLS",
              "basis": "Calendar"
            },
            "tiers": [
              {
                "min_mlo_count": 0,
                "max_mlo_count": 19,
                "required_bond_amount": 100000,
                "threshold_label": "< 20"
              },
              {
                "min_mlo_count": 20,
                "max_mlo_count": null,
                "required_bond_amount": 200000,
                "threshold_label": "≥ 20"
              }
            ],
            "citations": "C.R.S. § 12-10-701 et seq.",
            "regulatory_notes": "Colorado mortgage companies must maintain a surety bond based on the number of sponsored licensed mortgage loan originators. A $100,000 bond is required for companies with fewer than 20 sponsored MLOs, and a $200,000 bond is required for companies with 20 or more sponsored MLOs. Bond is filed through NMLS and renews annually."
          }
        ]
      },
      {
        "state_code": "CT",
        "state_name": "Connecticut",
        "licenses": [
          {
            "license_name": "Connecticut Mortgage Broker License",
            "entity_type": "Company",
            "bond_logic_type": "tiered_loan_volume",
            "bond_currency": "USD",
            "metric": {
              "key": "loan_volume_prior_calendar_year_broker",
              "label": "Prior calendar year total dollar amount of mortgage loans originated (USD)",
              "period": "Prior Calendar Year",
              "source_system": "NMLS",
              "basis": "Calendar"
            },
            "tiers": [
              {
                "min_loan_volume": 0,
                "max_loan_volume": 30000000,
                "required_bond_amount": 50000,
                "threshold_label": "$0–$30,000,000"
              },
              {
                "min_loan_volume": 30000001,
                "max_loan_volume": 49999999,
                "required_bond_amount": 100000,
                "threshold_label": "$30,000,001–$49,999,999"
              },
              {
                "min_loan_volume": 50000000,
                "max_loan_volume": null,
                "required_bond_amount": 150000,
                "threshold_label": "≥ $50,000,000"
              }
            ],
            "citations": "Conn. Gen. Stat. § 36a-492",
            "regulatory_notes": "Mortgage broker licensees must maintain a surety bond based on prior-calendar-year mortgage loan origination volume. Bond is $50,000 up to $30M, $100,000 between $30,000,001 and $49,999,999, and $150,000 when volume is $50M or more."
          },
          {
            "license_name": "Connecticut Mortgage Correspondent Lender License",
            "entity_type": "Company",
            "bond_logic_type": "tiered_loan_volume",
            "bond_currency": "USD",
            "metric": {
              "key": "loan_volume_prior_calendar_year_corr_lender",
              "label": "Prior calendar year total dollar amount of mortgage loans originated (USD)",
              "period": "Prior Calendar Year",
              "source_system": "NMLS",
              "basis": "Calendar"
            },
            "tiers": [
              {
                "min_loan_volume": 0,
                "max_loan_volume": 30000000,
                "required_bond_amount": 100000,
                "threshold_label": "$0–$30,000,000"
              },
              {
                "min_loan_volume": 30000001,
                "max_loan_volume": 100000000,
                "required_bond_amount": 200000,
                "threshold_label": "$30,000,001–$100,000,000"
              },
              {
                "min_loan_volume": 100000001,
                "max_loan_volume": 250000000,
                "required_bond_amount": 300000,
                "threshold_label": "$100,000,001–$250,000,000"
              },
              {
                "min_loan_volume": 250000001,
                "max_loan_volume": null,
                "required_bond_amount": 500000,
                "threshold_label": "> $250,000,000"
              }
            ],
            "citations": "Conn. Gen. Stat. § 36a-489",
            "regulatory_notes": "Mortgage correspondent lender licensees must maintain a tiered surety bond based on prior-calendar-year origination volume. Bond ranges from $100,000 at ≤ $30M up to $500,000 when volume exceeds $250M."
          },
          {
            "license_name": "Connecticut Mortgage Lender License",
            "entity_type": "Company",
            "bond_logic_type": "tiered_loan_volume",
            "bond_currency": "USD",
            "metric": {
              "key": "loan_volume_prior_calendar_year_lender",
              "label": "Prior calendar year total dollar amount of mortgage loans originated (USD)",
              "period": "Prior Calendar Year",
              "source_system": "NMLS",
              "basis": "Calendar"
            },
            "tiers": [
              {
                "min_loan_volume": 0,
                "max_loan_volume": 30000000,
                "required_bond_amount": 100000,
                "threshold_label": "$0–$30,000,000"
              },
              {
                "min_loan_volume": 30000001,
                "max_loan_volume": 100000000,
                "required_bond_amount": 200000,
                "threshold_label": "$30,000,001–$100,000,000"
              },
              {
                "min_loan_volume": 100000001,
                "max_loan_volume": 250000000,
                "required_bond_amount": 300000,
                "threshold_label": "$100,000,001–$250,000,000"
              },
              {
                "min_loan_volume": 250000001,
                "max_loan_volume": null,
                "required_bond_amount": 500000,
                "threshold_label": "> $250,000,000"
              }
            ],
            "citations": "Conn. Gen. Stat. § 36a-489",
            "regulatory_notes": "Mortgage lender licensees must maintain a tiered surety bond based on prior-calendar-year origination volume. Bond is $100,000 up to $30M, $200,000 between $30M and $100M, $300,000 between $100M and $250M, and $500,000 when volume exceeds $250M."
          },
          {
            "license_name": "Connecticut Mortgage Servicer License",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "bond_currency": "USD",
            "metric": {
              "key": null,
              "label": "Not Applicable",
              "period": "Not Applicable",
              "source_system": "NMLS",
              "basis": "Calendar"
            },
            "required_bond_amount": 100000,
            "citations": "Conn. Gen. Stat. § 36a-489a",
            "regulatory_notes": "All licensed mortgage servicers must maintain a $100,000 surety bond. Requirement applies to dedicated servicers and lender/servicer licensees performing servicing functions; bond is filed through NMLS."
          }
        ]
      },
      {
        "state_code": "DE",
        "state_name": "Delaware",
        "licenses": [
          {
            "license_name": "Delaware Broker License",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "bond_currency": "USD",
            "metric": {
              "key": null,
              "label": "Not Applicable",
              "period": "Not Applicable",
              "source_system": "NMLS",
              "basis": "Calendar"
            },
            "required_bond_amount": 25000,
            "citations": "5 Del. C. § 2106",
            "regulatory_notes": "Flat $25,000 surety bond required for all Delaware mortgage broker licensees. Filed via NMLS; renews annually."
          },
          {
            "license_name": "Delaware Lender License",
            "entity_type": "Company",
            "bond_logic_type": "tiered_loan_volume",
            "bond_currency": "USD",
            "metric": {
              "key": "loan_volume_prior_calendar_year_lender",
              "label": "Prior calendar year aggregate dollar amount of loans originated (USD)",
              "period": "Prior Calendar Year",
              "source_system": "NMLS",
              "basis": "Calendar"
            },
            "tiers": [
              {
                "min_loan_volume": 0,
                "max_loan_volume": 23000000,
                "required_bond_amount": 50000,
                "threshold_label": "$0–$23,000,000"
              },
              {
                "min_loan_volume": 23000001,
                "max_loan_volume": 35000000,
                "required_bond_amount": 75000,
                "threshold_label": "$23,000,001–$35,000,000"
              },
              {
                "min_loan_volume": 35000001,
                "max_loan_volume": 47000000,
                "required_bond_amount": 100000,
                "threshold_label": "$35,000,001–$47,000,000"
              },
              {
                "min_loan_volume": 47000001,
                "max_loan_volume": 59000000,
                "required_bond_amount": 125000,
                "threshold_label": "$47,000,001–$59,000,000"
              },
              {
                "min_loan_volume": 59000001,
                "max_loan_volume": 71000000,
                "required_bond_amount": 150000,
                "threshold_label": "$59,000,001–$71,000,000"
              },
              {
                "min_loan_volume": 71000001,
                "max_loan_volume": 83000000,
                "required_bond_amount": 175000,
                "threshold_label": "$71,000,001–$83,000,000"
              },
              {
                "min_loan_volume": 83000001,
                "max_loan_volume": null,
                "required_bond_amount": 200000,
                "threshold_label": "≥ $83,000,001"
              }
            ],
            "citations": "5 Del. C. § 2111",
            "regulatory_notes": "Delaware lender licensees must maintain a tiered surety bond based on prior-calendar-year aggregate loan origination volume. Bond ranges from $50,000 at $0–$23M up to $200,000 when volume is $83,000,001 or more."
          }
        ]
      },
      {
        "state_code": "DC",
        "state_name": "District of Columbia",
        "licenses": [
          {
            "license_name": "District of Columbia Mortgage Broker License",
            "entity_type": "Company",
            "bond_logic_type": "tiered_loan_volume",
            "bond_currency": "USD",
            "metric": {
              "key": "loan_volume_prior_calendar_year_broker",
              "label": "Prior calendar year aggregate dollar amount of residential mortgage loans originated (USD)",
              "period": "Prior Calendar Year",
              "source_system": "NMLS",
              "basis": "Calendar"
            },
            "tiers": [
              {
                "min_loan_volume": 0,
                "max_loan_volume": 1000000,
                "required_bond_amount": 12500,
                "threshold_label": "$0–$1,000,000"
              },
              {
                "min_loan_volume": 1000001,
                "max_loan_volume": 2000000,
                "required_bond_amount": 17500,
                "threshold_label": "$1,000,001–$2,000,000"
              },
              {
                "min_loan_volume": 2000001,
                "max_loan_volume": 3000000,
                "required_bond_amount": 25000,
                "threshold_label": "$2,000,001–$3,000,000"
              },
              {
                "min_loan_volume": 3000001,
                "max_loan_volume": null,
                "required_bond_amount": 50000,
                "threshold_label": "Over $3,000,000"
              }
            ],
            "citations": "DC Code § 26–1103",
            "regulatory_notes": "Surety bond required based on prior-year mortgage broker loan volume. Bond ranges from $12,500 to $50,000."
          },
          {
            "license_name": "District of Columbia Mortgage Dual Authority License",
            "entity_type": "Company",
            "bond_logic_type": "tiered_loan_volume",
            "bond_currency": "USD",
            "metric": {
              "key": "loan_volume_prior_calendar_year_dual",
              "label": "Prior calendar year aggregate dollar amount of residential mortgage loans originated or brokered (USD)",
              "period": "Prior Calendar Year",
              "source_system": "NMLS",
              "basis": "Calendar"
            },
            "tiers": [
              {
                "min_loan_volume": 0,
                "max_loan_volume": 1000000,
                "required_bond_amount": 12500,
                "threshold_label": "$0–$1,000,000"
              },
              {
                "min_loan_volume": 1000001,
                "max_loan_volume": 2000000,
                "required_bond_amount": 17500,
                "threshold_label": "$1,000,001–$2,000,000"
              },
              {
                "min_loan_volume": 2000001,
                "max_loan_volume": 3000000,
                "required_bond_amount": 25000,
                "threshold_label": "$2,000,001–$3,000,000"
              },
              {
                "min_loan_volume": 3000001,
                "max_loan_volume": null,
                "required_bond_amount": 50000,
                "threshold_label": "Over $3,000,000"
              }
            ],
            "citations": "DC Code § 26–1103",
            "regulatory_notes": "Dual authority license (brokering + lending) requires bond based on prior-year loan volume. Caps at $50,000."
          },
          {
            "license_name": "District of Columbia Mortgage Lender License",
            "entity_type": "Company",
            "bond_logic_type": "tiered_loan_volume",
            "bond_currency": "USD",
            "metric": {
              "key": "loan_volume_prior_calendar_year_lender",
              "label": "Prior calendar year aggregate dollar amount of residential mortgage loans originated (USD)",
              "period": "Prior Calendar Year",
              "source_system": "NMLS",
              "basis": "Calendar"
            },
            "tiers": [
              {
                "min_loan_volume": 0,
                "max_loan_volume": 1000000,
                "required_bond_amount": 12500,
                "threshold_label": "$0–$1,000,000"
              },
              {
                "min_loan_volume": 1000001,
                "max_loan_volume": 2000000,
                "required_bond_amount": 17500,
                "threshold_label": "$1,000,001–$2,000,000"
              },
              {
                "min_loan_volume": 2000001,
                "max_loan_volume": 3000000,
                "required_bond_amount": 25000,
                "threshold_label": "$2,000,001–$3,000,000"
              },
              {
                "min_loan_volume": 3000001,
                "max_loan_volume": null,
                "required_bond_amount": 50000,
                "threshold_label": "Over $3,000,000"
              }
            ],
            "citations": "DC Code § 26–1103",
            "regulatory_notes": "DC mortgage lenders must maintain a bond between $12,500 and $50,000 based on prior-year origination volume."
          }
        ]
      },
      {
        "state_code": "GA",
        "state_name": "Georgia",
        "licenses": [
          {
            "license_name": "Georgia Mortgage Broker/Processor License/Registration",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "bond_currency": "USD",
            "required_bond_amount": 150000,
            "metric": {
              "key": null,
              "label": "Not Applicable",
              "period": "Not Applicable",
              "source_system": "NMLS",
              "basis": "Calendar"
            },
            "citations": "GA Code Ann. § 7-1-1003; Georgia Department of Banking and Finance",
            "regulatory_notes": "Georgia mortgage brokers must maintain a fixed $150,000 surety bond. Premium approx. $900/year. No credit check required for aggregate bonds up to $1M."
          },
          {
            "license_name": "Georgia Mortgage Lender License",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "bond_currency": "USD",
            "required_bond_amount": 250000,
            "metric": {
              "key": null,
              "label": "Not Applicable",
              "period": "Not Applicable",
              "source_system": "NMLS",
              "basis": "Calendar"
            },
            "citations": "GA Code Ann. § 7-1-1003; Georgia Department of Banking and Finance",
            "regulatory_notes": "Georgia mortgage lenders must maintain a fixed $250,000 surety bond. Premium approx. $1,500/year. No credit check required for aggregate bonds up to $1M."
          }
        ]
      },
      {
        "state_code": "HI",
        "state_name": "Hawaii",
        "licenses": [
          {
            "license_name": "Hawaii Mortgage Servicer License",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "bond_currency": "USD",
            "required_bond_amount": 100000,
            "metric": {
              "key": null,
              "label": "Not Applicable",
              "period": "Not Applicable",
              "source_system": "NMLS",
              "basis": "Calendar"
            },
            "citations": "Haw. Rev. Stat. § 454M-4; Hawaii Division of Financial Institutions",
            "regulatory_notes": "Mortgage servicers must maintain a fixed $100,000 surety bond. Premium approx. $600/year. Required to protect consumers and ensure compliance with Hawaii servicing regulations."
          }
        ]
      },
      {
        "state_code": "IL",
        "state_name": "Illinois",
        "licenses": [
          {
            "license_name": "Illinois Exempt Entity Processor Registration",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "bond_currency": "USD",
            "required_bond_amount": 50000,
            "metric": {
              "key": null,
              "label": "Not Applicable",
              "period": "Not Applicable",
              "source_system": "NMLS",
              "basis": "Calendar"
            },
            "citations": "205 ILCS 635/1-4; Illinois Department of Financial and Professional Regulation (IDFPR)",
            "regulatory_notes": "Exempt entity processor registration holders must maintain a fixed $50,000 surety bond. Premium approx. $300/year. Ensures compliance with Illinois Residential Mortgage License Act requirements."
          },
          {
            "license_name": "Illinois Residential Mortgage License",
            "entity_type": "Company",
            "bond_logic_type": "tiered_loan_volume",
            "bond_currency": "USD",
            "metric": {
              "key": "loan_volume_prior_calendar_year",
              "label": "Prior calendar year aggregate dollar amount of residential mortgage loans originated (USD)",
              "period": "Prior Calendar Year",
              "source_system": "NMLS",
              "basis": "Calendar"
            },
            "tiers": [
              {
                "min_volume": 0,
                "max_volume": 5000000,
                "required_bond_amount": 25000,
                "threshold_label": "$0–$5,000,000"
              },
              {
                "min_volume": 5000001,
                "max_volume": 20000000,
                "required_bond_amount": 50000,
                "threshold_label": "$5,000,001–$20,000,000"
              },
              {
                "min_volume": 20000001,
                "max_volume": 50000000,
                "required_bond_amount": 75000,
                "threshold_label": "$20,000,001–$50,000,000"
              },
              {
                "min_volume": 50000001,
                "max_volume": 100000000,
                "required_bond_amount": 100000,
                "threshold_label": "$50,000,001–$100,000,000"
              },
              {
                "min_volume": 100000001,
                "max_volume": null,
                "required_bond_amount": 150000,
                "threshold_label": "Over $100,000,000"
              }
            ],
            "citations": "205 ILCS 635/1-4; Illinois Department of Financial and Professional Regulation (IDFPR)",
            "regulatory_notes": "Bond requirement scales based on prior-year residential mortgage loan originations. Minimum $25,000 for ≤ $5M, max $150,000 for > $100M. Premium ranges from approx. $150–$900/year depending on bond size."
          }
        ]
      },
      {
        "state_code": "IN",
        "state_name": "Indiana",
        "licenses": [
          {
            "license_name": "Indiana-DFI Mortgage Lending License",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "bond_currency": "USD",
            "required_bond_amount": 100000,
            "metric": {
              "key": null,
              "label": "Not Applicable",
              "period": "Not Applicable",
              "source_system": "NMLS",
              "basis": "Calendar"
            },
            "citations": "Ind. Code § 23-2-5 et seq.; Indiana Department of Financial Institutions",
            "regulatory_notes": "Mortgage lenders must maintain a fixed $100,000 surety bond. Premium approx. $600/year. Filed through NMLS; no credit check required."
          },
          {
            "license_name": "Indiana-SOS Loan Broker License",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "bond_currency": "USD",
            "required_bond_amount": 60000,
            "metric": {
              "key": null,
              "label": "Not Applicable",
              "period": "Not Applicable",
              "source_system": "NMLS",
              "basis": "Calendar"
            },
            "citations": "Ind. Code § 23-2-5-8; Indiana Department of Financial Institutions",
            "regulatory_notes": "Loan brokers must maintain a fixed $60,000 surety bond. Premium approx. $360/year. Protects consumers under Indiana's Loan Broker Act."
          },
          {
            "license_name": "Indiana-SOS Loan Processing Company Registration",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "bond_currency": "USD",
            "required_bond_amount": 100000,
            "metric": {
              "key": null,
              "label": "Not Applicable",
              "period": "Not Applicable",
              "source_system": "NMLS",
              "basis": "Calendar"
            },
            "citations": "Ind. Code § 23-2-5 et seq.; Indiana Department of Financial Institutions",
            "regulatory_notes": "Third-party loan processing companies registered with Indiana must maintain a fixed $100,000 bond. Premium approx. $600/year. Ensures compliance and consumer protection."
          }
        ]
      },
      {
        "state_code": "IA",
        "state_name": "Iowa",
        "licenses": [
          {
            "license_name": "Iowa Mortgage Broker License",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "bond_currency": "USD",
            "required_bond_amount": 100000,
            "metric": {
              "key": null,
              "label": "Not Applicable",
              "period": "Not Applicable",
              "source_system": "NMLS",
              "basis": "Calendar"
            },
            "citations": "Iowa Code § 535B.4; Iowa Division of Banking",
            "regulatory_notes": "Mortgage brokers must maintain a fixed $100,000 surety bond as a condition of licensure. Bond is filed through NMLS and satisfies Iowa mortgage broker licensing requirements."
          }
        ]
      },
      {
        "state_code": "KS",
        "state_name": "Kansas",
        "licenses": [
          {
            "license_name": "Kansas Mortgage Company License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "tiers": [
              {
                "required_bond_amount": 100000,
                "bond_currency": "USD",
                "metric": {
                  "key": "LoanVolume",
                  "label": "Prior calendar year aggregate dollar amount of mortgage loans originated or funded (USD)",
                  "period": "Prior Calendar Year",
                  "range": "$0–$50,000,000",
                  "source_system": "NMLS",
                  "basis": "Calendar"
                },
                "citations": "K.S.A. § 9-2208; Kansas Office of the State Bank Commissioner",
                "regulatory_notes": "Minimum $100,000 bond required for companies with prior-year aggregate funded loan volume up to $50M. Premium approximately $600/year."
              },
              {
                "required_bond_amount": 125000,
                "bond_currency": "USD",
                "metric": {
                  "key": "LoanVolume",
                  "label": "Prior calendar year aggregate dollar amount of mortgage loans originated or funded (USD)",
                  "period": "Prior Calendar Year",
                  "range": "Over $50,000,000",
                  "source_system": "NMLS",
                  "basis": "Calendar"
                },
                "citations": "K.S.A. § 9-2208; Kansas Office of the State Bank Commissioner",
                "regulatory_notes": "Bond increases to $125,000 for companies with prior-year loan volume exceeding $50M. Premium approximately $750/year."
              }
            ]
          }
        ]
      },
      {
        "state_code": "KY",
        "state_name": "Kentucky",
        "licenses": [
          {
            "license_name": "Kentucky Mortgage Broker License",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "required_bond_amount": 50000,
            "bond_currency": "USD",
            "metric": null,
            "source_system": "NMLS",
            "basis": "Calendar",
            "citations": "KRS § 286.8-255; Kentucky Department of Financial Institutions",
            "regulatory_notes": "Mortgage brokers must maintain a fixed $50,000 surety bond as a condition of licensure. Premium approximately $300/year. No credit check or financials required. Filed through NMLS and valid for one year."
          },
          {
            "license_name": "Kentucky Mortgage Company License",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "required_bond_amount": 250000,
            "bond_currency": "USD",
            "metric": null,
            "source_system": "NMLS",
            "basis": "Calendar",
            "citations": "KRS § 286.8-255; Kentucky Department of Financial Institutions",
            "regulatory_notes": "Mortgage loan companies must maintain a fixed $250,000 surety bond as a condition of licensure. Premium approximately $1,500/year. No credit check or financials required. Filed through NMLS and valid for one year."
          }
        ]
      },
      {
        "state_code": "LA",
        "state_name": "Louisiana",
        "licenses": [
          {
            "license_name": "Louisiana Residential Mortgage Lending License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 25000,
            "bond_currency": "USD",
            "metric": {
              "metric_type": "LoanVolume",
              "metric_description": "Prior calendar year aggregate dollar amount of residential mortgage loans originated or funded (USD)",
              "metric_period": "Prior Calendar Year",
              "metric_range": "$0–$99,999,999",
              "source_system": "NMLS",
              "basis": "Calendar"
            },
            "citations": "La. R.S. § 6:1088; Louisiana Office of Financial Institutions (OFI)",
            "regulatory_notes": "Residential mortgage lenders must maintain a $25,000 surety bond when prior-year loan volume does not exceed $100M. Premium approximately $150/year."
          },
          {
            "license_name": "Louisiana Residential Mortgage Lending License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 50000,
            "bond_currency": "USD",
            "metric": {
              "metric_type": "LoanVolume",
              "metric_description": "Prior calendar year aggregate dollar amount of residential mortgage loans originated or funded (USD)",
              "metric_period": "Prior Calendar Year",
              "metric_range": "Over $100,000,000",
              "source_system": "NMLS",
              "basis": "Calendar"
            },
            "citations": "La. R.S. § 6:1088; Louisiana Office of Financial Institutions (OFI)",
            "regulatory_notes": "Residential mortgage lenders must maintain a $50,000 surety bond when prior-year loan volume exceeds $100M. Premium approximately $300/year."
          }
        ]
      },
      {
        "state_code": "ME",
        "state_name": "Maine",
        "licenses": [
          {
            "license_name": "Maine Loan Broker License",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "required_bond_amount": 25000,
            "bond_currency": "USD",
            "metric": {
              "metric_type": "Not Applicable",
              "metric_description": "Not Applicable",
              "metric_period": "Not Applicable",
              "metric_range": "Not Applicable",
              "source_system": "NMLS",
              "basis": "Calendar"
            },
            "citations": "9-A M.R.S. § 10-102; Maine Bureau of Consumer Credit Protection",
            "regulatory_notes": "Loan brokers must maintain a fixed $25,000 surety bond as a condition of licensure. Premium approximately $150/year. No credit check or financial review required. Applies to any individual or company providing consumer credit assistance or arranging loans."
          },
          {
            "license_name": "Maine Supervised Lender License",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "required_bond_amount": 50000,
            "bond_currency": "USD",
            "metric": {
              "metric_type": "Not Applicable",
              "metric_description": "Not Applicable",
              "metric_period": "Not Applicable",
              "metric_range": "Not Applicable",
              "source_system": "NMLS",
              "basis": "Calendar"
            },
            "citations": "9-A M.R.S. § 2-301; Maine Bureau of Consumer Credit Protection",
            "regulatory_notes": "Supervised lenders must maintain a fixed $50,000 surety bond as a condition of licensure. Premium approximately $300/year. Ensures compliance with Maine consumer credit laws and protects borrowers from lender misconduct."
          }
        ]
      },
      {
        "state_code": "MD",
        "state_name": "Maryland",
        "licenses": [
          {
            "license_name": "Maryland Mortgage Lender License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "tiers": [
              {
                "required_bond_amount": 50000,
                "bond_currency": "USD",
                "min_volume": 0,
                "max_volume": 5000000,
                "metric": {
                  "key": "LoanVolume",
                  "label": "Prior calendar year aggregate dollar amount of residential mortgage loans originated or funded (USD)",
                  "period": "Prior Calendar Year",
                  "range": "≤ $5,000,000",
                  "source_system": "NMLS",
                  "basis": "Calendar"
                },
                "citations": "MD Code, Fin. Inst. § 11-508; Maryland Department of Labor, Office of the Commissioner of Financial Regulation",
                "regulatory_notes": "Minimum $50,000 surety bond required for lenders with annual loan volume of $5M or less. Premium approximately $300/year. Bonds are filed electronically in NMLS (ESB)."
              },
              {
                "required_bond_amount": 100000,
                "bond_currency": "USD",
                "min_volume": 5000001,
                "max_volume": 25000000,
                "metric": {
                  "key": "LoanVolume",
                  "label": "Prior calendar year aggregate dollar amount of residential mortgage loans originated or funded (USD)",
                  "period": "Prior Calendar Year",
                  "range": "$5,000,001–$25,000,000",
                  "source_system": "NMLS",
                  "basis": "Calendar"
                },
                "citations": "MD Code, Fin. Inst. § 11-508; Maryland Department of Labor, Office of the Commissioner of Financial Regulation",
                "regulatory_notes": "Bond increases to $100,000 for annual loan volume between $5M and $25M. Premium approximately $600/year."
              },
              {
                "required_bond_amount": 250000,
                "bond_currency": "USD",
                "min_volume": 25000001,
                "max_volume": 100000000,
                "metric": {
                  "key": "LoanVolume",
                  "label": "Prior calendar year aggregate dollar amount of residential mortgage loans originated or funded (USD)",
                  "period": "Prior Calendar Year",
                  "range": "$25,000,001–$100,000,000",
                  "source_system": "NMLS",
                  "basis": "Calendar"
                },
                "citations": "MD Code, Fin. Inst. § 11-508; Maryland Department of Labor, Office of the Commissioner of Financial Regulation",
                "regulatory_notes": "Bond increases to $250,000 for annual loan volume between $25M and $100M. Premium approximately $1,500/year. No credit check required for bonds up to $250K."
              },
              {
                "required_bond_amount": 500000,
                "bond_currency": "USD",
                "min_volume": 100000001,
                "max_volume": 250000000,
                "metric": {
                  "key": "LoanVolume",
                  "label": "Prior calendar year aggregate dollar amount of residential mortgage loans originated or funded (USD)",
                  "period": "Prior Calendar Year",
                  "range": "$100,000,001–$250,000,000",
                  "source_system": "NMLS",
                  "basis": "Calendar"
                },
                "citations": "MD Code, Fin. Inst. § 11-508; Maryland Department of Labor, Office of the Commissioner of Financial Regulation",
                "regulatory_notes": "Bond increases to $500,000 for annual loan volume between $100M and $250M. Premium approximately $3,000/year. Applicants must provide full financials and credit review."
              },
              {
                "required_bond_amount": 750000,
                "bond_currency": "USD",
                "min_volume": 250000001,
                "max_volume": null,
                "metric": {
                  "key": "LoanVolume",
                  "label": "Prior calendar year aggregate dollar amount of residential mortgage loans originated or funded (USD)",
                  "period": "Prior Calendar Year",
                  "range": "Over $250,000,000",
                  "source_system": "NMLS",
                  "basis": "Calendar"
                },
                "citations": "MD Code, Fin. Inst. § 11-508; Maryland Department of Labor, Office of the Commissioner of Financial Regulation",
                "regulatory_notes": "Maximum $750,000 surety bond required for lenders with annual loan volume exceeding $250M. Premium approximately $4,500/year. Applicants must provide audited financials and owner credit."
              }
            ]
          }
        ]
      },
      {
        "state_code": "MA",
        "state_name": "Massachusetts",
        "licenses": [
          {
            "license_name": "Massachusetts Mortgage Broker License",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "fixed_bond": {
              "required_bond_amount": 75000,
              "bond_currency": "USD"
            },
            "citations": "Mass. Gen. Laws ch. 255E, § 6; Massachusetts Division of Banks",
            "regulatory_notes": "Mortgage brokers must maintain a fixed $75,000 surety bond as a condition of licensure. Premium approximately $450/year. No credit check required. Bond satisfies Massachusetts Division of Banks licensing requirements and renews annually."
          },
          {
            "license_name": "Massachusetts Mortgage Lender License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "tiers": [
              {
                "required_bond_amount": 100000,
                "bond_currency": "USD",
                "min_volume": 0,
                "max_volume": 49999999,
                "metric": {
                  "key": "LoanVolume",
                  "label": "Prior 12-month aggregate dollar amount of closed residential mortgage loans (USD)",
                  "period": "Prior 12 Months",
                  "range": "$0–$49,999,999",
                  "source_system": "NMLS",
                  "basis": "Calendar"
                },
                "citations": "Mass. Gen. Laws ch. 255E, § 6; Massachusetts Division of Banks",
                "regulatory_notes": "Mortgage lenders must maintain a $100,000 surety bond when the prior-year closed loan volume is less than $50M. Premium approximately $600/year."
              },
              {
                "required_bond_amount": 250000,
                "bond_currency": "USD",
                "min_volume": 50000000,
                "max_volume": 249999999,
                "metric": {
                  "key": "LoanVolume",
                  "label": "Prior 12-month aggregate dollar amount of closed residential mortgage loans (USD)",
                  "period": "Prior 12 Months",
                  "range": "$50,000,000–$249,999,999",
                  "source_system": "NMLS",
                  "basis": "Calendar"
                },
                "citations": "Mass. Gen. Laws ch. 255E, § 6; Massachusetts Division of Banks",
                "regulatory_notes": "Bond increases to $250,000 for lenders with closed loan volume between $50M and $250M. Premium approximately $1,500/year."
              },
              {
                "required_bond_amount": 500000,
                "bond_currency": "USD",
                "min_volume": 250000000,
                "max_volume": null,
                "metric": {
                  "key": "LoanVolume",
                  "label": "Prior 12-month aggregate dollar amount of closed residential mortgage loans (USD)",
                  "period": "Prior 12 Months",
                  "range": "Over $250,000,000",
                  "source_system": "NMLS",
                  "basis": "Calendar"
                },
                "citations": "Mass. Gen. Laws ch. 255E, § 6; Massachusetts Division of Banks",
                "regulatory_notes": "Maximum $500,000 bond required when closed loan volume exceeds $250M. Premium approximately $3,000/year. Bonds filed via NMLS and renewed annually."
              }
            ]
          }
        ]
      },
      {
        "state_code": "MI",
        "state_name": "Michigan",
        "licenses": [
          {
            "license_name": "Michigan 1st Mortgage Broker/Lender/Servicer License",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "fixed_bond": {
              "required_bond_amount": 125000,
              "bond_currency": "USD"
            },
            "citations": "MCL § 445.1651 et seq.; Michigan Department of Insurance and Financial Services (DIFS)",
            "regulatory_notes": "Mortgage brokers, lenders, and servicers must maintain a fixed $125,000 surety bond as a condition of licensure. Premium approximately $750/year. Required for entities engaged in 1st lien origination, lending, and servicing. Filed through NMLS and renewed annually."
          },
          {
            "license_name": "Michigan 2nd Mortgage Broker/Lender/Servicer License",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "fixed_bond": {
              "required_bond_amount": 125000,
              "bond_currency": "USD"
            },
            "citations": "MCL § 493.51 et seq.; Michigan Department of Insurance and Financial Services (DIFS)",
            "regulatory_notes": "Required for entities making, brokering, or servicing subordinate lien residential mortgage loans under Michigan's Secondary Mortgage Loan Act. Fixed $125,000 surety bond; premium approx. $750/year. Protects consumers from violations or noncompliance. Filed via NMLS and renewed annually."
          },
          {
            "license_name": "Michigan 1st Mortgage Broker License",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "fixed_bond": {
              "required_bond_amount": 25000,
              "bond_currency": "USD"
            },
            "citations": "MCL § 445.1651 et seq.; Michigan Department of Insurance and Financial Services (DIFS)",
            "regulatory_notes": "Mortgage brokers engaged in 1st lien origination must maintain a fixed $25,000 surety bond. Premium approx. $150/year. Filed via NMLS and renewed annually."
          },
          {
            "license_name": "Michigan 1st Mortgage Broker/Lender License",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "fixed_bond": {
              "required_bond_amount": 25000,
              "bond_currency": "USD"
            },
            "citations": "MCL § 445.1651 et seq.; Michigan Department of Insurance and Financial Services (DIFS)",
            "regulatory_notes": "Mortgage brokers and lenders engaged in 1st lien origination must maintain a fixed $25,000 surety bond. Premium approx. $150/year. Filed via NMLS and renewed annually."
          },
          {
            "license_name": "Michigan 2nd Mortgage Broker Registrant",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "fixed_bond": {
              "required_bond_amount": 25000,
              "bond_currency": "USD"
            },
            "citations": "MCL § 493.51 et seq.; Michigan Department of Insurance and Financial Services (DIFS)",
            "regulatory_notes": "Mortgage brokers engaged in second mortgage origination must maintain a fixed $25,000 surety bond. Premium approx. $150/year. Filed via NMLS and renewed annually."
          },
          {
            "license_name": "Michigan 2nd Mortgage Broker Registrant (Alternate Description)",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "fixed_bond": {
              "required_bond_amount": 25000,
              "bond_currency": "USD"
            },
            "citations": "MCL § 493.51 et seq.; Michigan Department of Insurance and Financial Services (DIFS)",
            "regulatory_notes": "Registrants under the Secondary Mortgage Loan Act must maintain a fixed $25,000 bond. Premium approx. $150/year. Protects consumers from broker misconduct or noncompliance."
          },
          {
            "license_name": "Michigan 2nd Mortgage Broker/Lender License",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "fixed_bond": {
              "required_bond_amount": 25000,
              "bond_currency": "USD"
            },
            "citations": "MCL § 493.51 et seq.; Michigan Department of Insurance and Financial Services (DIFS)",
            "regulatory_notes": "Required for brokers and lenders making or offering subordinate lien mortgage loans (including land contracts). Fixed $25,000 bond; premium approx. $150/year. Filed via NMLS."
          },
          {
            "license_name": "Michigan 2nd Mortgage Broker/Lender Registrant",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "fixed_bond": {
              "required_bond_amount": 25000,
              "bond_currency": "USD"
            },
            "citations": "MCL § 493.51 et seq.; Michigan Department of Insurance and Financial Services (DIFS)",
            "regulatory_notes": "Registrants under the Secondary Mortgage Loan Act must maintain a fixed $25,000 surety bond. Premium approx. $150/year. Ensures compliance; filed via NMLS and renewed annually."
          },
          {
            "license_name": "Michigan 2nd Mortgage Broker/Lender/Servicer Registrant",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "fixed_bond": {
              "required_bond_amount": 125000,
              "bond_currency": "USD"
            },
            "citations": "MCL § 493.51 et seq.; Michigan Department of Insurance and Financial Services (DIFS)",
            "regulatory_notes": "Entities registering to make, broker, or service subordinate lien loans must maintain a fixed $125,000 surety bond. Premium approx. $750/year. Filed via NMLS and renewed annually."
          }
        ]
      },
      {
        "state_code": "MN",
        "state_name": "Minnesota",
        "licenses": [
          {
            "license_name": "Minnesota Residential Mortgage Originator License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "tier_variable": "LoanVolume",
            "tier_variable_description": "Aggregate loan volume of residential mortgage loans originated in the preceding year",
            "tier_variable_period": "Prior Calendar Year",
            "tiers": [
              {
                "min_value": 0,
                "max_value": 10000000,
                "required_bond_amount": 125000,
                "bond_currency": "USD",
                "notes": "Minimum bond of $125,000 required for licensees with prior-year loan volume up to $10M."
              },
              {
                "min_value": 10000001,
                "max_value": 25000000,
                "required_bond_amount": 150000,
                "bond_currency": "USD",
                "notes": "Bond increases to $150,000 for licensees with prior-year volume between $10M and $25M."
              },
              {
                "min_value": 25000001,
                "max_value": 100000000,
                "required_bond_amount": 200000,
                "bond_currency": "USD",
                "notes": "Bond increases to $200,000 when prior-year loan volume is between $25M and $100M."
              },
              {
                "min_value": 100000001,
                "max_value": null,
                "required_bond_amount": 300000,
                "bond_currency": "USD",
                "notes": "Maximum bond of $300,000 required when prior-year loan volume exceeds $100M."
              }
            ],
            "citations": "Minn. Stat. § 58.08; Minnesota Department of Commerce",
            "regulatory_notes": "Bond is filed via NMLS and expires December 31 annually. Renewal required on January 1. Premium typically based on $6 per $1,000 of bond amount."
          }
        ]
      },
      {
        "state_code": "MN",
        "state_name": "Minnesota",
        "licenses": [
          {
            "license_name": "Minnesota Residential Mortgage Originator License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "tier_variable": "LoanVolume",
            "tier_variable_description": "Aggregate loan volume of residential mortgage loans originated in the preceding year",
            "tier_variable_period": "Prior Calendar Year",
            "tiers": [
              {
                "min_value": 0,
                "max_value": 10000000,
                "required_bond_amount": 125000,
                "bond_currency": "USD",
                "notes": "Minimum bond of $125,000 required for licensees with prior-year loan volume up to $10M."
              },
              {
                "min_value": 10000001,
                "max_value": 25000000,
                "required_bond_amount": 150000,
                "bond_currency": "USD",
                "notes": "Bond increases to $150,000 for licensees with prior-year volume between $10M and $25M."
              },
              {
                "min_value": 25000001,
                "max_value": 100000000,
                "required_bond_amount": 200000,
                "bond_currency": "USD",
                "notes": "Bond increases to $200,000 when prior-year loan volume is between $25M and $100M."
              },
              {
                "min_value": 100000001,
                "max_value": null,
                "required_bond_amount": 300000,
                "bond_currency": "USD",
                "notes": "Maximum bond of $300,000 required when prior-year loan volume exceeds $100M."
              }
            ],
            "citations": "Minn. Stat. § 58.08; Minnesota Department of Commerce",
            "regulatory_notes": "Bond is filed via NMLS and expires December 31 annually. Renewal required on January 1. Premium typically based on $6 per $1,000 of bond amount."
          }
        ]
      },
      {
        "state_code": "MS",
        "state_name": "Mississippi",
        "licenses": [
          {
            "license_name": "Mississippi Mortgage Broker License",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "required_bond_amount": 50000,
            "bond_currency": "USD",
            "tier_variable": null,
            "tier_variable_description": null,
            "tier_variable_period": null,
            "tiers": [],
            "citations": "Miss. Code Ann. § 81-18-5; Mississippi Department of Banking and Consumer Finance",
            "regulatory_notes": "Required for all entities that broker or arrange residential mortgage loans. Fixed $50,000 surety bond filed via NMLS; renews annually under the Mississippi Mortgage Consumer Protection Law."
          },
          {
            "license_name": "Mississippi Mortgage Lender License",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "required_bond_amount": 250000,
            "bond_currency": "USD",
            "tier_variable": null,
            "tier_variable_description": null,
            "tier_variable_period": null,
            "tiers": [],
            "citations": "Miss. Code Ann. § 81-18-5; Mississippi Department of Banking and Consumer Finance",
            "regulatory_notes": "Required for all entities that originate, fund, purchase, or service residential mortgage loans. Fixed $250,000 surety bond with annual premium of approximately $1,500 ($6 per $1,000 bond). Must be maintained continuously; filed via NMLS and renewed annually."
          }
        ]
      },
      {
        "state_code": "MO",
        "state_name": "Missouri",
        "licenses": [
          {
            "license_name": "Missouri Mortgage Company License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "tier_variable": "loan_volume_brokered",
            "tier_variable_description": "Aggregate dollar amount of residential mortgage loans brokered in the prior calendar year",
            "tier_variable_period": "Prior Calendar Year",
            "tiers": [
              {
                "min": 0,
                "max": 15000000,
                "required_bond_amount": 50000,
                "bond_currency": "USD",
                "notes": "Minimum bond requirement for companies brokering up to $15M in loans."
              },
              {
                "min": 15000001,
                "max": 22500000,
                "required_bond_amount": 75000,
                "bond_currency": "USD",
                "notes": "Bond increases to $75,000 for brokered volume between $15M and $22.5M."
              },
              {
                "min": 22500001,
                "max": 30000000,
                "required_bond_amount": 100000,
                "bond_currency": "USD",
                "notes": "Bond increases to $100,000 for brokered volume between $22.5M and $30M."
              },
              {
                "min": 30000001,
                "max": 45000000,
                "required_bond_amount": 150000,
                "bond_currency": "USD",
                "notes": "Bond increases to $150,000 for brokered volume between $30M and $45M."
              },
              {
                "min": 45000001,
                "max": 60000000,
                "required_bond_amount": 200000,
                "bond_currency": "USD",
                "notes": "Bond increases to $200,000 for brokered volume between $45M and $60M."
              },
              {
                "min": 60000001,
                "max": null,
                "required_bond_amount": 250000,
                "bond_currency": "USD",
                "notes": "Maximum brokered loan bond for volume above $60M."
              }
            ],
            "citations": "Mo. Rev. Stat. § 443.849; Missouri Division of Finance",
            "regulatory_notes": "Bond amount is based on prior year brokered loan volume. Filed through NMLS; renews annually."
          },
          {
            "license_name": "Missouri Mortgage Company License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "tier_variable": "loan_volume_funded",
            "tier_variable_description": "Aggregate dollar amount of residential mortgage loans funded in the prior calendar year",
            "tier_variable_period": "Prior Calendar Year",
            "tiers": [
              {
                "min": 0,
                "max": 7500000,
                "required_bond_amount": 50000,
                "bond_currency": "USD",
                "notes": "Minimum bond requirement for companies funding up to $7.5M in loans."
              },
              {
                "min": 7500001,
                "max": 15000000,
                "required_bond_amount": 100000,
                "bond_currency": "USD",
                "notes": "Bond increases to $100,000 for funded volume between $7.5M and $15M."
              },
              {
                "min": 15000001,
                "max": 22500000,
                "required_bond_amount": 150000,
                "bond_currency": "USD",
                "notes": "Bond increases to $150,000 for funded volume between $15M and $22.5M."
              },
              {
                "min": 22500001,
                "max": 30000000,
                "required_bond_amount": 200000,
                "bond_currency": "USD",
                "notes": "Bond increases to $200,000 for funded volume between $22.5M and $30M."
              },
              {
                "min": 30000001,
                "max": 45000000,
                "required_bond_amount": 300000,
                "bond_currency": "USD",
                "notes": "Bond increases to $300,000 for funded volume between $30M and $45M."
              },
              {
                "min": 45000001,
                "max": 60000000,
                "required_bond_amount": 400000,
                "bond_currency": "USD",
                "notes": "Bond increases to $400,000 for funded volume between $45M and $60M."
              },
              {
                "min": 60000001,
                "max": null,
                "required_bond_amount": 500000,
                "bond_currency": "USD",
                "notes": "Maximum funded loan bond for volume above $60M."
              }
            ],
            "citations": "Mo. Rev. Stat. § 443.849; Missouri Division of Finance",
            "regulatory_notes": "Bond amount is based on prior year funded loan volume. Filed through NMLS; renews annually."
          },
          {
            "license_name": "Missouri Mortgage Company License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "tier_variable": "loan_volume_serviced",
            "tier_variable_description": "Aggregate dollar amount of residential mortgage loans serviced in the prior calendar year",
            "tier_variable_period": "Prior Calendar Year",
            "tiers": [
              {
                "min": 0,
                "max": 7500000,
                "required_bond_amount": 50000,
                "bond_currency": "USD",
                "notes": "Minimum bond requirement for companies servicing up to $7.5M in loans."
              },
              {
                "min": 7500001,
                "max": 15000000,
                "required_bond_amount": 100000,
                "bond_currency": "USD",
                "notes": "Bond increases to $100,000 for serviced volume between $7.5M and $15M."
              },
              {
                "min": 15000001,
                "max": 22500000,
                "required_bond_amount": 150000,
                "bond_currency": "USD",
                "notes": "Bond increases to $150,000 for serviced volume between $15M and $22.5M."
              },
              {
                "min": 22500001,
                "max": 30000000,
                "required_bond_amount": 200000,
                "bond_currency": "USD",
                "notes": "Bond increases to $200,000 for serviced volume between $22.5M and $30M."
              },
              {
                "min": 30000001,
                "max": 45000000,
                "required_bond_amount": 300000,
                "bond_currency": "USD",
                "notes": "Bond increases to $300,000 for serviced volume between $30M and $45M."
              },
              {
                "min": 45000001,
                "max": 60000000,
                "required_bond_amount": 400000,
                "bond_currency": "USD",
                "notes": "Bond increases to $400,000 for serviced volume between $45M and $60M."
              },
              {
                "min": 60000001,
                "max": null,
                "required_bond_amount": 500000,
                "bond_currency": "USD",
                "notes": "Maximum serviced loan bond for volume above $60M."
              }
            ],
            "citations": "Mo. Rev. Stat. § 443.849; Missouri Division of Finance",
            "regulatory_notes": "Bond amount is based on prior year serviced loan volume. Filed through NMLS; renews annually."
          }
        ]
      },
      {
        "state_code": "MT",
        "state_name": "Montana",
        "licenses": [
          {
            "license_name": "Montana Mortgage Broker License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "tier_variable": "loan_volume",
            "tier_variable_description": "Aggregate annual dollar amount of residential mortgage loans originated or brokered in Montana",
            "tier_variable_period": "Prior Calendar Year",
            "tiers": [
              {
                "min": 0,
                "max": 50000000,
                "required_bond_amount": 25000,
                "bond_currency": "USD",
                "notes": "New applicants or entities with less than one year of Montana business, and companies with annual Montana loan production less than $50,000,000, must maintain a $25,000 bond."
              },
              {
                "min": 50000001,
                "max": 100000000,
                "required_bond_amount": 50000,
                "bond_currency": "USD",
                "notes": "Companies with aggregate annual Montana loan production between $50,000,001 and $100,000,000 must maintain a $50,000 bond."
              },
              {
                "min": 100000001,
                "max": null,
                "required_bond_amount": 100000,
                "bond_currency": "USD",
                "notes": "Companies with aggregate annual Montana loan production greater than $100,000,000 must maintain a $100,000 bond."
              }
            ],
            "citations": "Mont. Code Ann. § 32-9-123; Division of Banking and Financial Institutions",
            "regulatory_notes": "Bond amount is based on aggregate annual loan production in Montana for the prior calendar year. New applicants or entities with less than one year of Montana business default to the lowest tier. Bonds are filed via NMLS and renewed annually."
          },
          {
            "license_name": "Montana Mortgage Lender License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "tier_variable": "loan_volume",
            "tier_variable_description": "Aggregate annual dollar amount of residential mortgage loans originated or funded in Montana",
            "tier_variable_period": "Prior Calendar Year",
            "tiers": [
              {
                "min": 0,
                "max": 50000000,
                "required_bond_amount": 25000,
                "bond_currency": "USD",
                "notes": "New applicants or entities with less than one year of Montana business, and companies with annual Montana loan production less than $50,000,000, must maintain a $25,000 bond."
              },
              {
                "min": 50000001,
                "max": 100000000,
                "required_bond_amount": 50000,
                "bond_currency": "USD",
                "notes": "Companies with aggregate annual Montana loan production between $50,000,001 and $100,000,000 must maintain a $50,000 bond."
              },
              {
                "min": 100000001,
                "max": null,
                "required_bond_amount": 100000,
                "bond_currency": "USD",
                "notes": "Companies with aggregate annual Montana loan production greater than $100,000,000 must maintain a $100,000 bond."
              }
            ],
            "citations": "Mont. Code Ann. § 32-9-123; Division of Banking and Financial Institutions",
            "regulatory_notes": "Bond amount is based on aggregate annual loan production in Montana for the prior calendar year. New applicants or entities with less than one year of Montana business default to the lowest tier. Bonds are filed via NMLS and renewed annually."
          }
        ]
      },
      {
        "state_code": "NE",
        "state_name": "Nebraska",
        "licenses": [
          {
            "license_name": "Nebraska Mortgage Banker License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "tier_variable": "loan_volume",
            "tier_variable_description": "Aggregate closed residential mortgage loan volume in Nebraska",
            "tier_variable_period": "Prior Calendar Year",
            "tiers": [
              {
                "min": 0,
                "max": 5000000,
                "required_bond_amount": 100000,
                "bond_currency": "USD",
                "notes": "Companies with aggregate closed loan volume up to $5,000,000 must maintain a $100,000 surety bond."
              },
              {
                "min": 5000001,
                "max": 10000000,
                "required_bond_amount": 125000,
                "bond_currency": "USD",
                "notes": "Companies with aggregate closed loan volume between $5,000,001 and $10,000,000 must maintain a $125,000 surety bond."
              },
              {
                "min": 10000001,
                "max": 25000000,
                "required_bond_amount": 150000,
                "bond_currency": "USD",
                "notes": "Companies with aggregate closed loan volume between $10,000,001 and $25,000,000 must maintain a $150,000 surety bond."
              },
              {
                "min": 25000001,
                "max": null,
                "required_bond_amount": 200000,
                "bond_currency": "USD",
                "notes": "Companies with aggregate closed loan volume exceeding $25,000,001 must maintain a $200,000 surety bond."
              }
            ],
            "citations": "Neb. Rev. Stat. § 45-709; Nebraska Department of Banking and Finance",
            "regulatory_notes": "Bond amount is based on the prior calendar year's aggregate closed residential mortgage loan volume in Nebraska. Bonds are filed via NMLS (ESB) and renewed annually."
          }
        ]
      },
      {
        "state_code": "NV",
        "state_name": "Nevada",
        "licenses": [
          {
            "license_name": "Nevada Mortgage Company License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "tier_variable": "loan_volume",
            "tier_variable_description": "Aggregate residential mortgage loan volume in Nevada",
            "tier_variable_period": "Prior Calendar Year",
            "tiers": [
              {
                "min": 0,
                "max": 20000000,
                "required_bond_amount": 50000,
                "bond_currency": "USD",
                "notes": "Companies with aggregate Nevada residential mortgage loan volume up to $20,000,000 must maintain a $50,000 surety bond."
              },
              {
                "min": 20000001,
                "max": null,
                "required_bond_amount": 75000,
                "bond_currency": "USD",
                "notes": "Companies with aggregate Nevada residential mortgage loan volume exceeding $20,000,000 must maintain a $75,000 surety bond."
              }
            ],
            "citations": "Nev. Rev. Stat. § 645B.042; Nevada Division of Mortgage Lending",
            "regulatory_notes": "Bond is based on the prior calendar year's aggregate residential mortgage loan volume. Must be filed via NMLS and renewed annually."
          }
        ]
      },
      {
        "state_code": "NH",
        "state_name": "New Hampshire",
        "licenses": [
          {
            "license_name": "New Hampshire Mortgage Banker License",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "required_bond_amount": 100000,
            "bond_currency": "USD",
            "tier_variable": null,
            "tier_variable_description": null,
            "tier_variable_period": null,
            "citations": "N.H. Rev. Stat. § 397-A:6; New Hampshire Banking Department",
            "regulatory_notes": "All licensed mortgage bankers must maintain a fixed $100,000 surety bond filed through NMLS. Ensures compliance with state lending laws and protects consumers from financial harm."
          },
          {
            "license_name": "New Hampshire Mortgage Broker License",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "required_bond_amount": 50000,
            "bond_currency": "USD",
            "tier_variable": null,
            "tier_variable_description": null,
            "tier_variable_period": null,
            "citations": "N.H. Rev. Stat. § 397-A:6; New Hampshire Banking Department",
            "regulatory_notes": "All licensed mortgage brokers must maintain a fixed $50,000 surety bond filed through NMLS. Ensures compliance with New Hampshire Mortgage Broker licensing requirements and protects consumers from broker misconduct."
          }
        ]
      },
      {
        "state_code": "NJ",
        "state_name": "New Jersey",
        "licenses": [
          {
            "license_name": "Correspondent Residential Mortgage Lender License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 150000,
            "bond_currency": "USD",
            "tier_variable": "AggregateLoanVolume",
            "tier_variable_description": "Aggregate loan volume in the preceding 12 months",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": 0,
            "tier_max_value": 50000000,
            "tier_unit": "USD",
            "citations": "N.J. Rev. Stat. § 17:11C-51; New Jersey Department of Banking & Insurance",
            "regulatory_notes": "Required for business entities originating, negotiating, or acquiring residential mortgage loans as correspondent lenders. Correspondent lenders may not retain loans in portfolio or service beyond 90 days."
          },
          {
            "license_name": "Correspondent Residential Mortgage Lender License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 200000,
            "bond_currency": "USD",
            "tier_variable": "AggregateLoanVolume",
            "tier_variable_description": "Aggregate loan volume in the preceding 12 months",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": 50000001,
            "tier_max_value": 75000000,
            "tier_unit": "USD",
            "citations": "N.J. Rev. Stat. § 17:11C-51; New Jersey Department of Banking & Insurance",
            "regulatory_notes": "Required for business entities originating, negotiating, or acquiring residential mortgage loans as correspondent lenders. Correspondent lenders may not retain loans in portfolio or service beyond 90 days."
          },
          {
            "license_name": "Correspondent Residential Mortgage Lender License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 250000,
            "bond_currency": "USD",
            "tier_variable": "AggregateLoanVolume",
            "tier_variable_description": "Aggregate loan volume in the preceding 12 months",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": 75000001,
            "tier_max_value": 100000000,
            "tier_unit": "USD",
            "citations": "N.J. Rev. Stat. § 17:11C-51; New Jersey Department of Banking & Insurance",
            "regulatory_notes": "Required for business entities originating, negotiating, or acquiring residential mortgage loans as correspondent lenders. Correspondent lenders may not retain loans in portfolio or service beyond 90 days."
          },
          {
            "license_name": "Correspondent Residential Mortgage Lender License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 300000,
            "bond_currency": "USD",
            "tier_variable": "AggregateLoanVolume",
            "tier_variable_description": "Aggregate loan volume in the preceding 12 months",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": 100000001,
            "tier_max_value": null,
            "tier_unit": "USD",
            "citations": "N.J. Rev. Stat. § 17:11C-51; New Jersey Department of Banking & Insurance",
            "regulatory_notes": "Required for business entities originating, negotiating, or acquiring residential mortgage loans as correspondent lenders. Correspondent lenders may not retain loans in portfolio or service beyond 90 days."
          },
          {
            "license_name": "New Jersey Residential Mortgage Broker License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 150000,
            "bond_currency": "USD",
            "tier_variable": "AggregateLoanVolume",
            "tier_variable_description": "Aggregate loan volume in the preceding 12 months",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": 0,
            "tier_max_value": 50000000,
            "tier_unit": "USD",
            "citations": "N.J. Rev. Stat. § 17:11C-51; New Jersey Department of Banking & Insurance",
            "regulatory_notes": "Required for mortgage brokers taking or negotiating residential mortgage loans, including first and second mortgages on New Jersey property."
          },
          {
            "license_name": "New Jersey Residential Mortgage Broker License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 200000,
            "bond_currency": "USD",
            "tier_variable": "AggregateLoanVolume",
            "tier_variable_description": "Aggregate loan volume in the preceding 12 months",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": 50000001,
            "tier_max_value": 75000000,
            "tier_unit": "USD",
            "citations": "N.J. Rev. Stat. § 17:11C-51; New Jersey Department of Banking & Insurance",
            "regulatory_notes": "Required for mortgage brokers taking or negotiating residential mortgage loans, including first and second mortgages on New Jersey property."
          },
          {
            "license_name": "New Jersey Residential Mortgage Broker License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 250000,
            "bond_currency": "USD",
            "tier_variable": "AggregateLoanVolume",
            "tier_variable_description": "Aggregate loan volume in the preceding 12 months",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": 75000001,
            "tier_max_value": 100000000,
            "tier_unit": "USD",
            "citations": "N.J. Rev. Stat. § 17:11C-51; New Jersey Department of Banking & Insurance",
            "regulatory_notes": "Required for mortgage brokers taking or negotiating residential mortgage loans, including first and second mortgages on New Jersey property."
          },
          {
            "license_name": "New Jersey Residential Mortgage Broker License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 300000,
            "bond_currency": "USD",
            "tier_variable": "AggregateLoanVolume",
            "tier_variable_description": "Aggregate loan volume in the preceding 12 months",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": 100000001,
            "tier_max_value": null,
            "tier_unit": "USD",
            "citations": "N.J. Rev. Stat. § 17:11C-51; New Jersey Department of Banking & Insurance",
            "regulatory_notes": "Required for mortgage brokers taking or negotiating residential mortgage loans, including first and second mortgages on New Jersey property."
          },
          {
            "license_name": "New Jersey Residential Mortgage Lender License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 150000,
            "bond_currency": "USD",
            "tier_variable": "AggregateLoanVolume",
            "tier_variable_description": "Aggregate loan volume in the preceding 12 months",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": 0,
            "tier_max_value": 50000000,
            "tier_unit": "USD",
            "citations": "N.J. Rev. Stat. § 17:11C-51; New Jersey Department of Banking & Insurance",
            "regulatory_notes": "Required for entities engaged in making, negotiating, or acquiring residential mortgage loans, including first and second mortgages on New Jersey property."
          },
          {
            "license_name": "New Jersey Residential Mortgage Lender License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 200000,
            "bond_currency": "USD",
            "tier_variable": "AggregateLoanVolume",
            "tier_variable_description": "Aggregate loan volume in the preceding 12 months",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": 50000001,
            "tier_max_value": 75000000,
            "tier_unit": "USD",
            "citations": "N.J. Rev. Stat. § 17:11C-51; New Jersey Department of Banking & Insurance",
            "regulatory_notes": "Required for entities engaged in making, negotiating, or acquiring residential mortgage loans, including first and second mortgages on New Jersey property."
          },
          {
            "license_name": "New Jersey Residential Mortgage Lender License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 250000,
            "bond_currency": "USD",
            "tier_variable": "AggregateLoanVolume",
            "tier_variable_description": "Aggregate loan volume in the preceding 12 months",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": 75000001,
            "tier_max_value": 100000000,
            "tier_unit": "USD",
            "citations": "N.J. Rev. Stat. § 17:11C-51; New Jersey Department of Banking & Insurance",
            "regulatory_notes": "Required for entities engaged in making, negotiating, or acquiring residential mortgage loans, including first and second mortgages on New Jersey property."
          },
          {
            "license_name": "New Jersey Residential Mortgage Lender License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 300000,
            "bond_currency": "USD",
            "tier_variable": "AggregateLoanVolume",
            "tier_variable_description": "Aggregate loan volume in the preceding 12 months",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": 100000001,
            "tier_max_value": null,
            "tier_unit": "USD",
            "citations": "N.J. Rev. Stat. § 17:11C-51; New Jersey Department of Banking & Insurance",
            "regulatory_notes": "Required for entities engaged in making, negotiating, or acquiring residential mortgage loans, including first and second mortgages on New Jersey property."
          }
        ]
      },
      {
        "state_code": "NM",
        "state_name": "New Mexico",
        "licenses": [
          {
            "license_name": "New Mexico Mortgage Loan Company License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 50000,
            "bond_currency": "USD",
            "tier_variable": "AggregateLoanVolume",
            "tier_variable_description": "Aggregate loan volume in the preceding 12 months",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": 0,
            "tier_max_value": 3000000,
            "tier_unit": "USD",
            "citations": "N.M. Stat. Ann. § 58-21B-6; New Mexico Financial Institutions Division",
            "regulatory_notes": "Paper bond only — requires manual submission. Applies to any company or sole proprietor engaged in mortgage loan origination, brokering, or funding for compensation or gain."
          },
          {
            "license_name": "New Mexico Mortgage Loan Company License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 100000,
            "bond_currency": "USD",
            "tier_variable": "AggregateLoanVolume",
            "tier_variable_description": "Aggregate loan volume in the preceding 12 months",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": 3000001,
            "tier_max_value": 9999999,
            "tier_unit": "USD",
            "citations": "N.M. Stat. Ann. § 58-21B-6; New Mexico Financial Institutions Division",
            "regulatory_notes": "Paper bond only — requires manual submission. Applies to any company or sole proprietor engaged in mortgage loan origination, brokering, or funding for compensation or gain."
          },
          {
            "license_name": "New Mexico Mortgage Loan Company License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 150000,
            "bond_currency": "USD",
            "tier_variable": "AggregateLoanVolume",
            "tier_variable_description": "Aggregate loan volume in the preceding 12 months",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": 10000000,
            "tier_max_value": null,
            "tier_unit": "USD",
            "citations": "N.M. Stat. Ann. § 58-21B-6; New Mexico Financial Institutions Division",
            "regulatory_notes": "Paper bond only — requires manual submission. Applies to any company or sole proprietor engaged in mortgage loan origination, brokering, or funding for compensation or gain."
          }
        ]
      },
      {
        "state_code": "NY",
        "state_name": "New York",
        "licenses": [
          {
            "license_name": "New York Mortgage Banker License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 50000,
            "bond_currency": "USD",
            "tier_variable": "AggregateNYLoanVolume",
            "tier_variable_description": "Aggregate New York residential mortgage loan volume in the preceding 12 months",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": 0,
            "tier_max_value": 9999999,
            "tier_unit": "USD",
            "citations": "N.Y. Banking Law § 590; New York State Department of Financial Services",
            "regulatory_notes": "Required for companies making three or more residential mortgage loans per year or more than five in two years. Applies to 1–4 family owner-occupied residential properties."
          },
          {
            "license_name": "New York Mortgage Banker License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 100000,
            "bond_currency": "USD",
            "tier_variable": "AggregateNYLoanVolume",
            "tier_variable_description": "Aggregate New York residential mortgage loan volume in the preceding 12 months",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": 10000000,
            "tier_max_value": 29999999,
            "tier_unit": "USD",
            "citations": "N.Y. Banking Law § 590; New York State Department of Financial Services",
            "regulatory_notes": "Required for companies making three or more residential mortgage loans per year or more than five in two years. Applies to 1–4 family owner-occupied residential properties."
          },
          {
            "license_name": "New York Mortgage Banker License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 150000,
            "bond_currency": "USD",
            "tier_variable": "AggregateNYLoanVolume",
            "tier_variable_description": "Aggregate New York residential mortgage loan volume in the preceding 12 months",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": 30000000,
            "tier_max_value": 99999999,
            "tier_unit": "USD",
            "citations": "N.Y. Banking Law § 590; New York State Department of Financial Services",
            "regulatory_notes": "Required for companies making three or more residential mortgage loans per year or more than five in two years. Applies to 1–4 family owner-occupied residential properties."
          },
          {
            "license_name": "New York Mortgage Banker License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 250000,
            "bond_currency": "USD",
            "tier_variable": "AggregateNYLoanVolume",
            "tier_variable_description": "Aggregate New York residential mortgage loan volume in the preceding 12 months",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": 100000000,
            "tier_max_value": 199999999,
            "tier_unit": "USD",
            "citations": "N.Y. Banking Law § 590; New York State Department of Financial Services",
            "regulatory_notes": "Required for companies making three or more residential mortgage loans per year or more than five in two years. Applies to 1–4 family owner-occupied residential properties."
          },
          {
            "license_name": "New York Mortgage Banker License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 350000,
            "bond_currency": "USD",
            "tier_variable": "AggregateNYLoanVolume",
            "tier_variable_description": "Aggregate New York residential mortgage loan volume in the preceding 12 months",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": 200000000,
            "tier_max_value": 299999999,
            "tier_unit": "USD",
            "citations": "N.Y. Banking Law § 590; New York State Department of Financial Services",
            "regulatory_notes": "Required for companies making three or more residential mortgage loans per year or more than five in two years. Applies to 1–4 family owner-occupied residential properties."
          },
          {
            "license_name": "New York Mortgage Banker License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 500000,
            "bond_currency": "USD",
            "tier_variable": "AggregateNYLoanVolume",
            "tier_variable_description": "Aggregate New York residential mortgage loan volume in the preceding 12 months",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": 300000000,
            "tier_max_value": null,
            "tier_unit": "USD",
            "citations": "N.Y. Banking Law § 590; New York State Department of Financial Services",
            "regulatory_notes": "Required for companies making three or more residential mortgage loans per year or more than five in two years. Applies to 1–4 family owner-occupied residential properties."
          },
          {
            "license_name": "New York Mortgage Broker Registration",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 10000,
            "bond_currency": "USD",
            "tier_variable": "NumberOfNYApplications",
            "tier_variable_description": "Total number of New York mortgage loan applications reported on the annual Volume of Operations Report (VOOR)",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": 0,
            "tier_max_value": 24,
            "tier_unit": "count",
            "citations": "N.Y. Banking Law § 591-a; New York State Department of Financial Services",
            "regulatory_notes": "Required for all mortgage brokers registered in New York. Bond amount is based on the number of applications filed annually as reported in the VOOR."
          },
          {
            "license_name": "New York Mortgage Broker Registration",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 25000,
            "bond_currency": "USD",
            "tier_variable": "NumberOfNYApplications",
            "tier_variable_description": "Total number of New York mortgage loan applications reported on the annual Volume of Operations Report (VOOR)",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": 25,
            "tier_max_value": 99,
            "tier_unit": "count",
            "citations": "N.Y. Banking Law § 591-a; New York State Department of Financial Services",
            "regulatory_notes": "Required for all mortgage brokers registered in New York. Bond amount is based on the number of applications filed annually as reported in the VOOR."
          },
          {
            "license_name": "New York Mortgage Broker Registration",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 50000,
            "bond_currency": "USD",
            "tier_variable": "NumberOfNYApplications",
            "tier_variable_description": "Total number of New York mortgage loan applications reported on the annual Volume of Operations Report (VOOR)",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": 100,
            "tier_max_value": 299,
            "tier_unit": "count",
            "citations": "N.Y. Banking Law § 591-a; New York State Department of Financial Services",
            "regulatory_notes": "Required for all mortgage brokers registered in New York. Bond amount is based on the number of applications filed annually as reported in the VOOR."
          },
          {
            "license_name": "New York Mortgage Broker Registration",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 75000,
            "bond_currency": "USD",
            "tier_variable": "NumberOfNYApplications",
            "tier_variable_description": "Total number of New York mortgage loan applications reported on the annual Volume of Operations Report (VOOR)",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": 300,
            "tier_max_value": 599,
            "tier_unit": "count",
            "citations": "N.Y. Banking Law § 591-a; New York State Department of Financial Services",
            "regulatory_notes": "Required for all mortgage brokers registered in New York. Bond amount is based on the number of applications filed annually as reported in the VOOR."
          },
          {
            "license_name": "New York Mortgage Broker Registration",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 100000,
            "bond_currency": "USD",
            "tier_variable": "NumberOfNYApplications",
            "tier_variable_description": "Total number of New York mortgage loan applications reported on the annual Volume of Operations Report (VOOR)",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": 600,
            "tier_max_value": null,
            "tier_unit": "count",
            "citations": "N.Y. Banking Law § 591-a; New York State Department of Financial Services",
            "regulatory_notes": "Required for all mortgage brokers registered in New York. Bond amount is based on the number of applications filed annually as reported in the VOOR (600 or more applications)."
          }
        ]
      },
      {
        "state_code": "NC",
        "state_name": "North Carolina",
        "licenses": [
          {
            "license_name": "North Carolina Mortgage Broker License",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "required_bond_amount": 75000,
            "bond_currency": "USD",
            "tier_variable": null,
            "tier_variable_description": "Fixed bond amount required for licensure",
            "tier_variable_period": null,
            "tier_min_value": null,
            "tier_max_value": null,
            "tier_unit": null,
            "citations": "N.C. Gen. Stat. § 53-244.103; § 53-244.104",
            "regulatory_notes": "Required for any person or entity acting as a mortgage broker for compensation or gain. Must remain active for the duration of licensure and be filed through the NMLS."
          },
          {
            "license_name": "North Carolina Mortgage Lender License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 150000,
            "bond_currency": "USD",
            "tier_variable": "LoanVolumePrior12Months",
            "tier_variable_description": "Aggregate funded mortgage loan volume in the prior 12 months",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": 0,
            "tier_max_value": 10000000,
            "tier_unit": "USD",
            "citations": "N.C. Gen. Stat. § 53-244.103; § 53-244.104",
            "regulatory_notes": "Required for entities engaged in closing, funding, or committing to fund mortgage loans. Bond must remain active throughout licensure."
          },
          {
            "license_name": "North Carolina Mortgage Lender License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 250000,
            "bond_currency": "USD",
            "tier_variable": "LoanVolumePrior12Months",
            "tier_variable_description": "Aggregate funded mortgage loan volume in the prior 12 months",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": 10000001,
            "tier_max_value": 50000000,
            "tier_unit": "USD",
            "citations": "N.C. Gen. Stat. § 53-244.103; § 53-244.104",
            "regulatory_notes": "Required for entities engaged in closing, funding, or committing to fund mortgage loans. Bond must remain active throughout licensure."
          },
          {
            "license_name": "North Carolina Mortgage Lender License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 500000,
            "bond_currency": "USD",
            "tier_variable": "LoanVolumePrior12Months",
            "tier_variable_description": "Aggregate funded mortgage loan volume in the prior 12 months",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": 50000001,
            "tier_max_value": null,
            "tier_unit": "USD",
            "citations": "N.C. Gen. Stat. § 53-244.103; § 53-244.104",
            "regulatory_notes": "Required for entities engaged in closing, funding, or committing to fund mortgage loans. Bond must remain active throughout licensure."
          },
          {
            "license_name": "North Carolina Reverse Mortgage Lender License",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "required_bond_amount": 100000,
            "bond_currency": "USD",
            "tier_variable": null,
            "tier_variable_description": "Fixed bond amount required for lenders engaging in reverse mortgage lending",
            "tier_variable_period": null,
            "tier_min_value": null,
            "tier_max_value": null,
            "tier_unit": null,
            "citations": "N.C. Gen. Stat. § 53-244.103; 21 NCAC 03B .0206",
            "regulatory_notes": "Lenders must hold a North Carolina Mortgage Lender License and add reverse mortgages as an authorized activity. The $100,000 bond must be filed and maintained in NMLS while offering reverse mortgage products."
          }
        ]
      },
      {
        "state_code": "ND",
        "state_name": "North Dakota",
        "licenses": [
          {
            "license_name": "North Dakota Money Broker License",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "required_bond_amount": 50000,
            "bond_currency": "USD",
            "tier_variable": null,
            "tier_variable_description": "Fixed bond amount required for residential money brokers",
            "tier_variable_period": null,
            "tier_min_value": null,
            "tier_max_value": null,
            "tier_unit": null,
            "citations": "N.D. Cent. Code § 13-04.1-04; N.D. Admin. Code § 13-02-01-06",
            "regulatory_notes": "Required for entities or individuals engaged in arranging or negotiating residential mortgage loans for compensation. Protects consumers against broker misconduct."
          },
          {
            "license_name": "North Dakota Residential Mortgage Lender License",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "required_bond_amount": 50000,
            "bond_currency": "USD",
            "tier_variable": null,
            "tier_variable_description": "Fixed bond amount required for residential mortgage lenders",
            "tier_variable_period": null,
            "tier_min_value": null,
            "tier_max_value": null,
            "tier_unit": null,
            "citations": "N.D. Cent. Code § 13-04.1-04; N.D. Admin. Code § 13-02-01-06",
            "regulatory_notes": "Required by the North Dakota Department of Financial Institutions for lenders engaged in residential mortgage activities. Must be maintained continuously while licensed."
          }
        ]
      },
      {
        "state_code": "OH",
        "state_name": "Ohio",
        "licenses": [
          {
            "license_name": "Ohio Residential Mortgage Lending Act Certificate of Registration",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 50000,
            "bond_currency": "USD",
            "tier_variable": "aggregate_loan_volume_originated_prior_calendar_year",
            "tier_variable_description": "Total dollar amount of residential mortgage loans originated in the prior calendar year.",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": 0,
            "tier_max_value": 9999999,
            "tier_unit": "USD",
            "citations": "Ohio Rev. Code § 1322.07; Ohio Admin. Code 1301:8-7-02",
            "regulatory_notes": "Required for mortgage brokers and lenders licensed under the Residential Mortgage Lending Act. Must maintain active bond coverage based on prior-year loan volume."
          },
          {
            "license_name": "Ohio Residential Mortgage Lending Act Certificate of Registration",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 60000,
            "bond_currency": "USD",
            "tier_variable": "aggregate_loan_volume_originated_prior_calendar_year",
            "tier_variable_description": "Total dollar amount of residential mortgage loans originated in the prior calendar year.",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": null,
            "tier_max_value": null,
            "tier_unit": "USD",
            "citations": "Ohio Rev. Code § 1322.07; Ohio Admin. Code 1301:8-7-02",
            "regulatory_notes": "Bond level determined by 0.50% of aggregate loan amount; applies to entities whose aggregate residential loan production justifies a $60,000 bond."
          },
          {
            "license_name": "Ohio Residential Mortgage Lending Act Certificate of Registration",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 70000,
            "bond_currency": "USD",
            "tier_variable": "aggregate_loan_volume_originated_prior_calendar_year",
            "tier_variable_description": "Total dollar amount of residential mortgage loans originated in the prior calendar year.",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": null,
            "tier_max_value": null,
            "tier_unit": "USD",
            "citations": "Ohio Rev. Code § 1322.07; Ohio Admin. Code 1301:8-7-02",
            "regulatory_notes": "Bond level determined by 0.50% of aggregate loan amount; applies to entities whose loan volume aligns with this bond range."
          },
          {
            "license_name": "Ohio Residential Mortgage Lending Act Certificate of Registration",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 80000,
            "bond_currency": "USD",
            "tier_variable": "aggregate_loan_volume_originated_prior_calendar_year",
            "tier_variable_description": "Total dollar amount of residential mortgage loans originated in the prior calendar year.",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": null,
            "tier_max_value": null,
            "tier_unit": "USD",
            "citations": "Ohio Rev. Code § 1322.07; Ohio Admin. Code 1301:8-7-02",
            "regulatory_notes": "Bond level determined by 0.50% of aggregate loan amount; must be filed through NMLS and applies to lenders with mid-range loan production."
          },
          {
            "license_name": "Ohio Residential Mortgage Lending Act Certificate of Registration",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 90000,
            "bond_currency": "USD",
            "tier_variable": "aggregate_loan_volume_originated_prior_calendar_year",
            "tier_variable_description": "Total dollar amount of residential mortgage loans originated in the prior calendar year.",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": null,
            "tier_max_value": null,
            "tier_unit": "USD",
            "citations": "Ohio Rev. Code § 1322.07; Ohio Admin. Code 1301:8-7-02",
            "regulatory_notes": "Bond level determined by 0.50% of aggregate loan amount; required based on total prior-year loan volume."
          },
          {
            "license_name": "Ohio Residential Mortgage Lending Act Certificate of Registration",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 100000,
            "bond_currency": "USD",
            "tier_variable": "aggregate_loan_volume_originated_prior_calendar_year",
            "tier_variable_description": "Total dollar amount of residential mortgage loans originated in the prior calendar year.",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": null,
            "tier_max_value": null,
            "tier_unit": "USD",
            "citations": "Ohio Rev. Code § 1322.07; Ohio Admin. Code 1301:8-7-02",
            "regulatory_notes": "Bond level determined by 0.50% of aggregate loan amount; standard threshold bond level for mid-size lenders."
          },
          {
            "license_name": "Ohio Residential Mortgage Lending Act Certificate of Registration",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 110000,
            "bond_currency": "USD",
            "tier_variable": "aggregate_loan_volume_originated_prior_calendar_year",
            "tier_variable_description": "Total dollar amount of residential mortgage loans originated in the prior calendar year.",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": null,
            "tier_max_value": null,
            "tier_unit": "USD",
            "citations": "Ohio Rev. Code § 1322.07; Ohio Admin. Code 1301:8-7-02",
            "regulatory_notes": "Bond level determined by 0.50% of aggregate loan amount; incremental tier level for larger aggregate volume."
          },
          {
            "license_name": "Ohio Residential Mortgage Lending Act Certificate of Registration",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 120000,
            "bond_currency": "USD",
            "tier_variable": "aggregate_loan_volume_originated_prior_calendar_year",
            "tier_variable_description": "Total dollar amount of residential mortgage loans originated in the prior calendar year.",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": null,
            "tier_max_value": null,
            "tier_unit": "USD",
            "citations": "Ohio Rev. Code § 1322.07; Ohio Admin. Code 1301:8-7-02",
            "regulatory_notes": "Bond level determined by 0.50% of aggregate loan amount; applies to lenders with higher-than-average loan volume."
          },
          {
            "license_name": "Ohio Residential Mortgage Lending Act Certificate of Registration",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 130000,
            "bond_currency": "USD",
            "tier_variable": "aggregate_loan_volume_originated_prior_calendar_year",
            "tier_variable_description": "Total dollar amount of residential mortgage loans originated in the prior calendar year.",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": null,
            "tier_max_value": null,
            "tier_unit": "USD",
            "citations": "Ohio Rev. Code § 1322.07; Ohio Admin. Code 1301:8-7-02",
            "regulatory_notes": "Bond level determined by 0.50% of aggregate loan amount; required for lenders with large loan production portfolios."
          },
          {
            "license_name": "Ohio Residential Mortgage Lending Act Certificate of Registration",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 140000,
            "bond_currency": "USD",
            "tier_variable": "aggregate_loan_volume_originated_prior_calendar_year",
            "tier_variable_description": "Total dollar amount of residential mortgage loans originated in the prior calendar year.",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": null,
            "tier_max_value": null,
            "tier_unit": "USD",
            "citations": "Ohio Rev. Code § 1322.07; Ohio Admin. Code 1301:8-7-02",
            "regulatory_notes": "Bond level determined by 0.50% of aggregate loan amount; upper-tier bond for high-volume entities."
          },
          {
            "license_name": "Ohio Residential Mortgage Lending Act Certificate of Registration",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "required_bond_amount": 150000,
            "bond_currency": "USD",
            "tier_variable": "aggregate_loan_volume_originated_prior_calendar_year",
            "tier_variable_description": "Total dollar amount of residential mortgage loans originated in the prior calendar year.",
            "tier_variable_period": "prior_calendar_year",
            "tier_min_value": null,
            "tier_max_value": null,
            "tier_unit": "USD",
            "citations": "Ohio Rev. Code § 1322.07; Ohio Admin. Code 1301:8-7-02",
            "regulatory_notes": "Bond level determined by 0.50% of aggregate loan amount; maximum required bond level for lenders with very high production volume."
          },
          {
            "license_name": "Ohio Third Party Processing and/or Underwriting Company Exemption",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "required_bond_amount": 50000,
            "bond_currency": "USD",
            "tier_variable": null,
            "tier_variable_description": "Fixed bond amount required for exempt third-party processors and underwriters.",
            "tier_variable_period": null,
            "tier_min_value": null,
            "tier_max_value": null,
            "tier_unit": null,
            "citations": "Ohio Rev. Code § 1322.07; Ohio Admin. Code 1301:8-7-02",
            "regulatory_notes": "Required by the Ohio Division of Financial Institutions. Ensures compliance for independent processors and underwriters performing clerical or support functions under the Residential Mortgage Lending Act."
          }
        ]
      },
      {
        "state_code": "OK",
        "state_name": "Oklahoma",
        "licenses": [
          {
            "license_name": "Oklahoma Mortgage Lender License",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "required_bond_amount": 100000,
            "bond_currency": "USD",
            "tier_variable": null,
            "tier_variable_description": "Fixed bond amount required for mortgage lender license.",
            "tier_variable_period": null,
            "tier_min_value": null,
            "tier_max_value": null,
            "tier_unit": null,
            "citations": "Okla. Admin. Code § 160:10-3-1 et seq.; Okla. Stat. tit. 59, § 2082",
            "regulatory_notes": "Required by the Oklahoma Department of Consumer Credit. Applies to all entities engaging in mortgage lending activities including origination, servicing, or taking applications. Typical annual premium ~$600; no credit check required."
          }
        ]
      },
      {
        "state_code": "OR",
        "state_name": "Oregon",
        "licenses": [
          {
            "license_name": "Oregon Mortgage Lending License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "tier_variable": "Aggregate OR Loan Volume in Preceding 12 Months",
            "tier_variable_description": "Total dollar amount of residential mortgage loans closed in Oregon during the prior 12-month period.",
            "tier_variable_period": "Prior 12 Months",
            "tiers": [
              {
                "required_bond_amount": 50000,
                "bond_currency": "USD",
                "tier_min_value": 0,
                "tier_max_value": 9999999,
                "tier_unit": "USD",
                "regulatory_notes": "New applicants must file a $50,000 electronic surety bond via NMLS. Renewal bond amount is based on loan volume in the preceding 12 months."
              },
              {
                "required_bond_amount": 75000,
                "bond_currency": "USD",
                "tier_min_value": 10000000,
                "tier_max_value": 24999999,
                "tier_unit": "USD",
                "regulatory_notes": "Applies to lenders whose Oregon loan volume falls within this range."
              },
              {
                "required_bond_amount": 100000,
                "bond_currency": "USD",
                "tier_min_value": 25000000,
                "tier_max_value": 49999999,
                "tier_unit": "USD",
                "regulatory_notes": "Mid-tier bond requirement based on Oregon loan production."
              },
              {
                "required_bond_amount": 150000,
                "bond_currency": "USD",
                "tier_min_value": 50000000,
                "tier_max_value": 99999999,
                "tier_unit": "USD",
                "regulatory_notes": "High-volume bond tier for lenders closing more than $50M annually."
              },
              {
                "required_bond_amount": 200000,
                "bond_currency": "USD",
                "tier_min_value": 100000000,
                "tier_max_value": null,
                "tier_unit": "USD",
                "regulatory_notes": "Maximum required bond amount for lenders with over $100M in Oregon loan volume."
              }
            ],
            "citations": "Or. Rev. Stat. § 86A.095; Or. Admin. R. 441-860-0070"
          }
        ]
      },
      {
        "state_code": "PA",
        "state_name": "Pennsylvania",
        "licenses": [
          {
            "license_name": "Pennsylvania Mortgage Broker License",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "fixed_bond_amount": 100000,
            "bond_currency": "USD",
            "regulatory_notes": "Paper bond only (popup reminder). Required annually for mortgage brokers who collect advance fees as part of the mortgage origination process. Typical premium approximately $600 per year.",
            "citations": "7 Pa. Cons. Stat. § 6131; 10 Pa. Code § 46.1"
          },
          {
            "license_name": "Pennsylvania Sponsor of Mortgage Originators",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "tier_variable": "Annual Originator Volume",
            "tier_variable_description": "Total dollar amount of residential mortgage loans originated in Pennsylvania by sponsored mortgage loan originators during the prior period.",
            "tier_variable_period": "Prior 12 Months",
            "tiers": [
              {
                "required_bond_amount": 100000,
                "bond_currency": "USD",
                "tier_min_value": 0,
                "tier_max_value": 29999999,
                "tier_unit": "USD",
                "regulatory_notes": "Paper bond only (popup reminder). Minimum bond tier for sponsors with aggregate Pennsylvania production up to $29,999,999."
              },
              {
                "required_bond_amount": 200000,
                "bond_currency": "USD",
                "tier_min_value": 30000000,
                "tier_max_value": 99999999,
                "tier_unit": "USD",
                "regulatory_notes": "Paper bond only (popup reminder). Applies to sponsors whose sponsored originators collectively originate between $30M and $99,999,999 in Pennsylvania loans annually."
              },
              {
                "required_bond_amount": 300000,
                "bond_currency": "USD",
                "tier_min_value": 100000000,
                "tier_max_value": 249999999,
                "tier_unit": "USD",
                "regulatory_notes": "Paper bond only (popup reminder). Higher bond tier for sponsors with collective Pennsylvania loan volume between $100M and $249,999,999."
              },
              {
                "required_bond_amount": 500000,
                "bond_currency": "USD",
                "tier_min_value": 250000000,
                "tier_max_value": null,
                "tier_unit": "USD",
                "regulatory_notes": "Paper bond only (popup reminder). Maximum bond tier for sponsors with over $250M in annual Pennsylvania-originated mortgage loan volume."
              }
            ],
            "citations": "7 Pa. Cons. Stat. § 6131; 10 Pa. Code § 46.1"
          }
        ]
      },
      {
        "state_code": "RI",
        "state_name": "Rhode Island",
        "licenses": [
          {
            "license_name": "Rhode Island Lender License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "tiers": [
              {
                "required_bond_amount": 20000,
                "bond_currency": "USD",
                "regulatory_notes": "Mid-level bond tier. Premium approximately $120 annually. Regulator may adjust bond amount at discretion under Rhode Island lending statutes."
              }
            ],
            "citations": "R.I. Gen. Laws § 19-14-5; § 19-14-7"
          },
          {
            "license_name": "Rhode Island Loan Broker License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "tier_variable": "Number of Locations",
            "tier_variable_description": "Bond amount is based on the number of physical broker locations operating in Rhode Island.",
            "tier_variable_period": "Current Year",
            "tiers": [
              {
                "required_bond_amount": 20000,
                "bond_currency": "USD",
                "tier_min_value": 0,
                "tier_max_value": 3,
                "tier_unit": "locations",
                "regulatory_notes": "Applies to brokers operating fewer than 4 locations. Annual premium approximately $100."
              },
              {
                "required_bond_amount": 30000,
                "bond_currency": "USD",
                "tier_min_value": 4,
                "tier_max_value": 7,
                "tier_unit": "locations",
                "regulatory_notes": "Applies to brokers operating 4–7 locations. Bond amount is $20,000 base plus $10,000 adjustment."
              },
              {
                "required_bond_amount": 45000,
                "bond_currency": "USD",
                "tier_min_value": 8,
                "tier_max_value": null,
                "tier_unit": "locations",
                "regulatory_notes": "Maximum bond tier for brokers with 8 or more locations. Bond amount is $20,000 base plus $25,000 adjustment. Annual premium approximately $270."
              }
            ],
            "citations": "R.I. Gen. Laws § 19-14-5; § 19-14-7"
          }
        ]
      },
      {
        "state_code": "SC",
        "state_name": "South Carolina",
        "licenses": [
          {
            "license_name": "South Carolina Mortgage Lender / Servicer License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "tier_variable": "Aggregate Loan Volume",
            "tier_variable_description": "Total South Carolina loan volume reported on the Mortgage Call Report.",
            "tier_variable_period": "Prior Calendar Year",
            "tiers": [
              {
                "required_bond_amount": 50000,
                "bond_currency": "USD",
                "tier_min_value": 0,
                "tier_max_value": 49999999,
                "tier_unit": "USD",
                "regulatory_notes": "Required by SC-BFI for lenders/servicers with less than $50M in annual SC loan volume. Annual premium ~ $150."
              },
              {
                "required_bond_amount": 100000,
                "bond_currency": "USD",
                "tier_min_value": 50000000,
                "tier_max_value": 249999999,
                "tier_unit": "USD",
                "regulatory_notes": "Required for lenders/servicers with SC loan volume between $50M–$249.9M. Annual premium ~ $600."
              },
              {
                "required_bond_amount": 150000,
                "bond_currency": "USD",
                "tier_min_value": 250000000,
                "tier_max_value": null,
                "tier_unit": "USD",
                "regulatory_notes": "Required for lenders/servicers with SC loan volume of $250M or more. Annual premium ~ $900."
              }
            ],
            "citations": "S.C. Code Ann. § 37-22-140; § 34-21-80"
          },
          {
            "license_name": "South Carolina-DCA Mortgage Broker License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "tier_variable": "Aggregate Loan Volume",
            "tier_variable_description": "Total mortgage loan volume originated in the preceding calendar year.",
            "tier_variable_period": "Prior Calendar Year",
            "tiers": [
              {
                "required_bond_amount": 25000,
                "bond_currency": "USD",
                "tier_min_value": 0,
                "tier_max_value": 49999999,
                "tier_unit": "USD",
                "regulatory_notes": "Required for brokers with less than $50M in aggregate loan volume. Annual premium ~ $150."
              },
              {
                "required_bond_amount": 40000,
                "bond_currency": "USD",
                "tier_min_value": 50000000,
                "tier_max_value": 99999999,
                "tier_unit": "USD",
                "regulatory_notes": "Required for brokers with loan volume between $50M–$99.9M. Annual premium ~ $240."
              },
              {
                "required_bond_amount": 55000,
                "bond_currency": "USD",
                "tier_min_value": 100000000,
                "tier_max_value": null,
                "tier_unit": "USD",
                "regulatory_notes": "Required for brokers with $100M+ in annual loan volume. Annual premium ~ $330."
              }
            ],
            "citations": "S.C. Code Ann. § 40-58-40"
          }
        ]
      },
      {
        "state_code": "SD",
        "state_name": "South Dakota",
        "licenses": [
          {
            "license_name": "South Dakota Mortgage Brokerage License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "tier_variable": "Aggregate Loan Volume",
            "tier_variable_description": "Total funded mortgage loan volume in South Dakota during the preceding calendar year.",
            "tier_variable_period": "Prior Calendar Year",
            "tiers": [
              {
                "required_bond_amount": 25000,
                "bond_currency": "USD",
                "tier_min_value": 0,
                "tier_max_value": 25000000,
                "tier_unit": "USD",
                "regulatory_notes": "Required for brokers with South Dakota loan volume under $25M. Annual premium ~ $150."
              },
              {
                "required_bond_amount": 35000,
                "bond_currency": "USD",
                "tier_min_value": 25000001,
                "tier_max_value": 100000000,
                "tier_unit": "USD",
                "regulatory_notes": "Required for brokers with South Dakota loan volume between $25M–$100M. Annual premium ~ $210."
              },
              {
                "required_bond_amount": 50000,
                "bond_currency": "USD",
                "tier_min_value": 100000001,
                "tier_max_value": null,
                "tier_unit": "USD",
                "regulatory_notes": "Required for brokers with South Dakota loan volume exceeding $100M. Annual premium ~ $300."
              }
            ],
            "citations": "SDCL § 54-14-17; SD Division of Banking Rules"
          },
          {
            "license_name": "South Dakota Mortgage Lender License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "tier_variable": "Aggregate Loan Volume",
            "tier_variable_description": "Total funded mortgage loan volume in South Dakota during the preceding calendar year.",
            "tier_variable_period": "Prior Calendar Year",
            "tiers": [
              {
                "required_bond_amount": 50000,
                "bond_currency": "USD",
                "tier_min_value": 0,
                "tier_max_value": 49999999,
                "tier_unit": "USD",
                "regulatory_notes": "Required for lenders with South Dakota loan volume under $50M. Annual premium ~ $150."
              },
              {
                "required_bond_amount": 100000,
                "bond_currency": "USD",
                "tier_min_value": 50000000,
                "tier_max_value": 249999999,
                "tier_unit": "USD",
                "regulatory_notes": "Required for lenders with South Dakota loan volume between $50M–$249.9M. Annual premium ~ $600."
              },
              {
                "required_bond_amount": 150000,
                "bond_currency": "USD",
                "tier_min_value": 250000000,
                "tier_max_value": null,
                "tier_unit": "USD",
                "regulatory_notes": "Required for lenders with South Dakota loan volume exceeding $250M. Annual premium ~ $900."
              }
            ],
            "citations": "SDCL § 54-14-17; SD Division of Banking Rules"
          }
        ]
      },
      {
        "state_code": "TN",
        "state_name": "Tennessee",
        "licenses": [
          {
            "license_name": "Tennessee Mortgage License (Lender)",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "tier_variable": "Not Applicable",
            "tier_variable_description": "Fixed statutory bond requirement.",
            "tier_variable_period": "Not Applicable",
            "tiers": [
              {
                "required_bond_amount": 200000,
                "bond_currency": "USD",
                "tier_min_value": null,
                "tier_max_value": null,
                "tier_unit": "Not Applicable",
                "regulatory_notes": "Required of all Tennessee mortgage lenders. Annual premium approximately $1,200."
              }
            ],
            "citations": "Tenn. Code Ann. § 45-13-203; Tenn. Comp. R. & Regs. 0180-17-.03"
          },
          {
            "license_name": "Tennessee Mortgage License (Broker)",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "tier_variable": "Not Applicable",
            "tier_variable_description": "Fixed statutory bond requirement.",
            "tier_variable_period": "Not Applicable",
            "tiers": [
              {
                "required_bond_amount": 90000,
                "bond_currency": "USD",
                "tier_min_value": null,
                "tier_max_value": null,
                "tier_unit": "Not Applicable",
                "regulatory_notes": "Required of all Tennessee mortgage brokers. Annual premium approximately $540."
              }
            ],
            "citations": "Tenn. Code Ann. § 45-13-203; Tenn. Comp. R. & Regs. 0180-17-.03"
          }
        ]
      },
      {
        "state_code": "VT",
        "state_name": "Vermont",
        "licenses": [
          {
            "license_name": "Vermont Lender License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "tier_variable": "Annual Origination Volume",
            "tier_variable_description": "Total dollar amount of residential mortgage loans originated in Vermont during the preceding calendar year.",
            "tier_variable_period": "Prior Calendar Year",
            "tiers": [
              {
                "required_bond_amount": 50000,
                "bond_currency": "USD",
                "tier_min_value": 0,
                "tier_max_value": 1000000,
                "tier_unit": "USD",
                "regulatory_notes": "Required of all Vermont mortgage lenders with origination volume up to $1 million. Annual premium approximately $300."
              },
              {
                "required_bond_amount": 100000,
                "bond_currency": "USD",
                "tier_min_value": 1000001,
                "tier_max_value": 15000000,
                "tier_unit": "USD",
                "regulatory_notes": "Required of all Vermont mortgage lenders with origination volume between $1 million and $15 million. Annual premium approximately $600."
              },
              {
                "required_bond_amount": 150000,
                "bond_currency": "USD",
                "tier_min_value": 15000001,
                "tier_max_value": null,
                "tier_unit": "USD",
                "regulatory_notes": "Required of all Vermont mortgage lenders with origination volume exceeding $15 million. Annual premium approximately $900."
              }
            ],
            "citations": "8 V.S.A. § 2203; § 2209"
          },
          {
            "license_name": "Vermont Mortgage Broker License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "tier_variable": "Annual Origination Volume",
            "tier_variable_description": "Total dollar amount of residential mortgage loans originated in Vermont during the preceding calendar year.",
            "tier_variable_period": "Prior Calendar Year",
            "tiers": [
              {
                "required_bond_amount": 25000,
                "bond_currency": "USD",
                "tier_min_value": 0,
                "tier_max_value": 2000000,
                "tier_unit": "USD",
                "regulatory_notes": "Required of all Vermont mortgage brokers with origination volume up to $2 million. Annual premium approximately $150."
              },
              {
                "required_bond_amount": 50000,
                "bond_currency": "USD",
                "tier_min_value": 2000001,
                "tier_max_value": 5000000,
                "tier_unit": "USD",
                "regulatory_notes": "Required of all Vermont mortgage brokers with origination volume between $2 million and $5 million. Annual premium approximately $300."
              },
              {
                "required_bond_amount": 75000,
                "bond_currency": "USD",
                "tier_min_value": 5000001,
                "tier_max_value": 15000000,
                "tier_unit": "USD",
                "regulatory_notes": "Required of all Vermont mortgage brokers with origination volume between $5 million and $15 million. Annual premium approximately $450."
              },
              {
                "required_bond_amount": 100000,
                "bond_currency": "USD",
                "tier_min_value": 15000001,
                "tier_max_value": null,
                "tier_unit": "USD",
                "regulatory_notes": "Required of all Vermont mortgage brokers with origination volume exceeding $15 million. Annual premium approximately $600."
              }
            ],
            "citations": "8 V.S.A. § 2203; § 2209"
          }
        ]
      },
      {
        "state_code": "VA",
        "state_name": "Virginia",
        "licenses": [
          {
            "license_name": "Virginia Lender License",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "tier_variable": "Not Applicable",
            "tier_variable_description": "Flat bond requirement applicable to all licensees.",
            "tier_variable_period": "Not Applicable",
            "tiers": [
              {
                "required_bond_amount": 50000,
                "bond_currency": "USD",
                "tier_min_value": null,
                "tier_max_value": null,
                "tier_unit": "Not Applicable",
                "regulatory_notes": "Bond not required for current mortgage broker licensees applying for dual authority if an active broker bond is already in place. Annual premium approximately $300."
              }
            ],
            "citations": "Va. Code § 6.2-1604; 10VAC5-160-15"
          },
          {
            "license_name": "Virginia Broker License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "tier_variable": "Annual Loan Volume",
            "tier_variable_description": "Total dollar amount of residential mortgage loans originated in Virginia during the preceding calendar year.",
            "tier_variable_period": "Prior Calendar Year",
            "tiers": [
              {
                "required_bond_amount": 25000,
                "bond_currency": "USD",
                "tier_min_value": 0,
                "tier_max_value": 5000000,
                "tier_unit": "USD",
                "regulatory_notes": "Minimum bond amount for Virginia mortgage brokers. Annual premium approximately $150."
              },
              {
                "required_bond_amount": 50000,
                "bond_currency": "USD",
                "tier_min_value": 5000001,
                "tier_max_value": 20000000,
                "tier_unit": "USD",
                "regulatory_notes": "Bond requirement for brokers originating between $5 million and $20 million. Annual premium approximately $300."
              },
              {
                "required_bond_amount": 75000,
                "bond_currency": "USD",
                "tier_min_value": 20000001,
                "tier_max_value": 50000000,
                "tier_unit": "USD",
                "regulatory_notes": "Bond requirement for brokers originating between $20 million and $50 million. Annual premium approximately $450."
              },
              {
                "required_bond_amount": 100000,
                "bond_currency": "USD",
                "tier_min_value": 50000001,
                "tier_max_value": 100000000,
                "tier_unit": "USD",
                "regulatory_notes": "Bond requirement for brokers originating between $50 million and $100 million. Annual premium approximately $600."
              },
              {
                "required_bond_amount": 150000,
                "bond_currency": "USD",
                "tier_min_value": 100000001,
                "tier_max_value": null,
                "tier_unit": "USD",
                "regulatory_notes": "Bond requirement for brokers originating more than $100 million. Annual premium approximately $900."
              }
            ],
            "citations": "Va. Code § 6.2-1604"
          }
        ]
      },
      {
        "state_code": "WA",
        "state_name": "Washington",
        "licenses": [
          {
            "license_name": "Washington Consumer Loan Company License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "tier_variable": "Annual Loan Volume",
            "tier_variable_description": "Total dollar amount of loans originated in Washington during the preceding calendar year.",
            "tier_variable_period": "Prior Calendar Year",
            "tiers": [
              {
                "required_bond_amount": 30000,
                "bond_currency": "USD",
                "tier_min_value": 0,
                "tier_max_value": 20000000,
                "tier_unit": "USD",
                "regulatory_notes": "Minimum bond requirement for Washington consumer loan licensees. Annual premium approximately $180."
              },
              {
                "required_bond_amount": 50000,
                "bond_currency": "USD",
                "tier_min_value": 20000001,
                "tier_max_value": 40000000,
                "tier_unit": "USD",
                "regulatory_notes": "Bond requirement for companies with origination volume between $20 million and $40 million. Annual premium approximately $300."
              },
              {
                "required_bond_amount": 100000,
                "bond_currency": "USD",
                "tier_min_value": 40000001,
                "tier_max_value": 50000000,
                "tier_unit": "USD",
                "regulatory_notes": "Bond requirement for companies with origination volume between $40 million and $50 million. Annual premium approximately $600."
              },
              {
                "required_bond_amount": 150000,
                "bond_currency": "USD",
                "tier_min_value": 50000001,
                "tier_max_value": null,
                "tier_unit": "USD",
                "regulatory_notes": "Maximum bond requirement for Washington consumer loan companies. Annual premium approximately $900."
              }
            ],
            "citations": "RCW 31.04.045; WAC 208-620-320"
          },
          {
            "license_name": "Washington Mortgage Broker License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "tier_variable": "Annual Loan Volume",
            "tier_variable_description": "Total dollar amount of mortgage loans originated in Washington during the preceding calendar year.",
            "tier_variable_period": "Prior Calendar Year",
            "tiers": [
              {
                "required_bond_amount": 20000,
                "bond_currency": "USD",
                "tier_min_value": 0,
                "tier_max_value": 20000000,
                "tier_unit": "USD",
                "regulatory_notes": "Minimum bond requirement for Washington mortgage brokers. Annual premium approximately $120."
              },
              {
                "required_bond_amount": 40000,
                "bond_currency": "USD",
                "tier_min_value": 20000001,
                "tier_max_value": 40000000,
                "tier_unit": "USD",
                "regulatory_notes": "Bond requirement for brokers originating between $20 million and $40 million. Annual premium approximately $240."
              },
              {
                "required_bond_amount": 60000,
                "bond_currency": "USD",
                "tier_min_value": 40000001,
                "tier_max_value": null,
                "tier_unit": "USD",
                "regulatory_notes": "Maximum bond requirement for Washington mortgage brokers. Annual premium approximately $360."
              }
            ],
            "citations": "RCW 19.146.205; WAC 208-660-175"
          }
        ]
      },
      {
        "state_code": "WV",
        "state_name": "West Virginia",
        "licenses": [
          {
            "license_name": "West Virginia Mortgage Broker License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "tier_variable": "Annual Loan Origination Volume",
            "tier_variable_description": "Total dollar amount of mortgage loans originated in West Virginia during the preceding calendar year.",
            "tier_variable_period": "Prior Calendar Year",
            "tiers": [
              {
                "required_bond_amount": 50000,
                "bond_currency": "USD",
                "tier_min_value": 0,
                "tier_max_value": 3000000,
                "tier_unit": "USD",
                "regulatory_notes": "Minimum bond requirement for West Virginia mortgage brokers. Annual premium approximately $300."
              },
              {
                "required_bond_amount": 75000,
                "bond_currency": "USD",
                "tier_min_value": 3000001,
                "tier_max_value": 10000000,
                "tier_unit": "USD",
                "regulatory_notes": "Bond requirement for brokers with origination volume between $3 million and $10 million. Annual premium approximately $450."
              },
              {
                "required_bond_amount": 100000,
                "bond_currency": "USD",
                "tier_min_value": 10000001,
                "tier_max_value": null,
                "tier_unit": "USD",
                "regulatory_notes": "Standard maximum bond requirement for West Virginia mortgage brokers. Annual premium approximately $600."
              }
            ],
            "citations": "W. Va. Code §31-17-8; W. Va. Code R. §106-5-3"
          },
          {
            "license_name": "West Virginia Mortgage Broker License (Table-Funded Lender Status)",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "tier_variable": "Not Applicable",
            "tier_variable_description": "Not Applicable.",
            "tier_variable_period": "Not Applicable",
            "tiers": [
              {
                "required_bond_amount": 150000,
                "bond_currency": "USD",
                "tier_min_value": null,
                "tier_max_value": null,
                "tier_unit": "Not Applicable",
                "regulatory_notes": "Increased bond requirement for brokers acting as table-funded lenders. Annual premium approximately $900."
              }
            ],
            "citations": "W. Va. Code §31-17-8; W. Va. Code R. §106-5-3"
          },
          {
            "license_name": "West Virginia Mortgage Lender License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "tier_variable": "Annual Loan Origination Volume",
            "tier_variable_description": "Total dollar amount of mortgage loans originated in West Virginia during the preceding calendar year.",
            "tier_variable_period": "Prior Calendar Year",
            "tiers": [
              {
                "required_bond_amount": 100000,
                "bond_currency": "USD",
                "tier_min_value": 0,
                "tier_max_value": 3000000,
                "tier_unit": "USD",
                "regulatory_notes": "Minimum bond requirement for West Virginia mortgage lenders. Annual premium approximately $600."
              },
              {
                "required_bond_amount": 150000,
                "bond_currency": "USD",
                "tier_min_value": 3000001,
                "tier_max_value": 10000000,
                "tier_unit": "USD",
                "regulatory_notes": "Bond requirement for lenders with origination volume between $3 million and $10 million. Annual premium approximately $900."
              },
              {
                "required_bond_amount": 250000,
                "bond_currency": "USD",
                "tier_min_value": 10000001,
                "tier_max_value": null,
                "tier_unit": "USD",
                "regulatory_notes": "Maximum bond requirement for West Virginia mortgage lenders. Annual premium approximately $1,500."
              }
            ],
            "citations": "W. Va. Code §31-17-8; W. Va. Code R. §106-5-3"
          },
          {
            "license_name": "West Virginia Mortgage Lender License (Lenders Who Also Service Loans)",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "tier_variable": "Not Applicable",
            "tier_variable_description": "Not Applicable.",
            "tier_variable_period": "Not Applicable",
            "tiers": [
              {
                "required_bond_amount": 200000,
                "bond_currency": "USD",
                "tier_min_value": null,
                "tier_max_value": null,
                "tier_unit": "Not Applicable",
                "regulatory_notes": "Bond requirement for lenders that service mortgage loans in addition to origination. Annual premium approximately $1,200."
              }
            ],
            "citations": "W. Va. Code §31-17-8; W. Va. Code R. §106-5-3"
          }
        ]
      },
      {
        "state_code": "WI",
        "state_name": "Wisconsin",
        "licenses": [
          {
            "license_name": "Wisconsin Mortgage Banker License",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "tier_variable": "Not Applicable",
            "tier_variable_description": "Not Applicable.",
            "tier_variable_period": "Not Applicable",
            "tiers": [
              {
                "required_bond_amount": 300000,
                "bond_currency": "USD",
                "tier_min_value": null,
                "tier_max_value": null,
                "tier_unit": "Not Applicable",
                "regulatory_notes": "Mortgage bankers must maintain a $300,000 surety bond filed through NMLS. Annual premium approximately $1,800. Bonds exceeding $250,000 are subject to underwriting approval; financials and credit authorization may be required."
              }
            ],
            "citations": "Wis. Stat. § 224.72; Wis. Admin. Code DFI-Bkg 43.03"
          },
          {
            "license_name": "Wisconsin Mortgage Broker License",
            "entity_type": "Company",
            "bond_logic_type": "fixed",
            "tier_variable": "Not Applicable",
            "tier_variable_description": "Not Applicable.",
            "tier_variable_period": "Not Applicable",
            "tiers": [
              {
                "required_bond_amount": 120000,
                "bond_currency": "USD",
                "tier_min_value": null,
                "tier_max_value": null,
                "tier_unit": "Not Applicable",
                "regulatory_notes": "Mortgage brokers must maintain a $120,000 surety bond filed electronically through NMLS. Annual premium approximately $720. The bond protects consumers from financial harm resulting from broker misconduct or noncompliance."
              }
            ],
            "citations": "Wis. Stat. § 224.72; Wis. Admin. Code DFI-Bkg 43.03"
          }
        ]
      },
      {
        "state_code": "WY",
        "state_name": "Wyoming",
        "licenses": [
          {
            "license_name": "Wyoming Mortgage Broker License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "tier_variable": "Aggregate Loan Volume",
            "tier_variable_description": "Total residential mortgage loan volume completed in the prior calendar year.",
            "tier_variable_period": "Annual",
            "tiers": [
              {
                "required_bond_amount": 25000,
                "bond_currency": "USD",
                "tier_min_value": 0,
                "tier_max_value": 3000000,
                "tier_unit": "USD",
                "regulatory_notes": "Bond requirement for mortgage brokers completing less than $3,000,000 in residential mortgage loan volume."
              },
              {
                "required_bond_amount": 50000,
                "bond_currency": "USD",
                "tier_min_value": 3000000,
                "tier_max_value": 10000000,
                "tier_unit": "USD",
                "regulatory_notes": "Bond requirement for mortgage brokers completing between $3,000,000 and $10,000,000 in residential mortgage loan volume."
              },
              {
                "required_bond_amount": 100000,
                "bond_currency": "USD",
                "tier_min_value": 10000000,
                "tier_max_value": null,
                "tier_unit": "USD",
                "regulatory_notes": "Bond requirement for mortgage brokers completing more than $10,000,000 in residential mortgage loan volume."
              }
            ],
            "citations": "Wyo. Stat. § 40-23-113(b)"
          },
          {
            "license_name": "Wyoming Mortgage Lender/Broker License",
            "entity_type": "Company",
            "bond_logic_type": "tiered",
            "tier_variable": "Aggregate Loan Volume",
            "tier_variable_description": "Total residential mortgage loan volume completed in the prior calendar year.",
            "tier_variable_period": "Annual",
            "tiers": [
              {
                "required_bond_amount": 25000,
                "bond_currency": "USD",
                "tier_min_value": 0,
                "tier_max_value": 3000000,
                "tier_unit": "USD",
                "regulatory_notes": "Bond requirement for mortgage lenders/brokers completing less than $3,000,000 in residential mortgage loan volume."
              },
              {
                "required_bond_amount": 50000,
                "bond_currency": "USD",
                "tier_min_value": 3000000,
                "tier_max_value": 10000000,
                "tier_unit": "USD",
                "regulatory_notes": "Bond requirement for mortgage lenders/brokers completing between $3,000,000 and $10,000,000 in residential mortgage loan volume."
              },
              {
                "required_bond_amount": 100000,
                "bond_currency": "USD",
                "tier_min_value": 10000000,
                "tier_max_value": null,
                "tier_unit": "USD",
                "regulatory_notes": "Bond requirement for mortgage lenders/brokers completing more than $10,000,000 in residential mortgage loan volume."
              }
            ],
            "citations": "Wyo. Stat. § 40-23-113(b)"
          }
        ]
      }
      // Add more states here...
    ]

    // Helper function to parse range strings (e.g., "$0–$50,000,000" or "Over $50,000,000")
    const parseRange = (range: string | undefined): { min?: number, max?: number } => {
      if (!range) return {}
      
      // Check for range with currency symbols and commas (e.g., "$0–$99,999,999")
      const currencyDashMatch = range.match(/\$(\d{1,3}(?:,\d{3})*(?:\.\d+)?)\s*[–-]\s*\$(\d{1,3}(?:,\d{3})*(?:\.\d+)?)/)
      if (currencyDashMatch) {
        const min = parseFloat((currencyDashMatch[1] ?? '').replace(/,/g, ''))
        const max = parseFloat((currencyDashMatch[2] ?? '').replace(/,/g, ''))
        if (!isNaN(min) && !isNaN(max)) {
          return { min, max }
        }
      }
      
      // Remove currency symbols and spaces for other parsing
      const cleanRange = range.replace(/[$,\s]/g, '')
      
      // Check for "Over" or ">" prefix
      if (cleanRange.toLowerCase().startsWith('over') || cleanRange.startsWith('>')) {
        const numStr = cleanRange.replace(/^over|^>/i, '').trim()
        const num = parseFloat(numStr)
        if (!isNaN(num)) {
          return { min: num + 1, max: undefined }
        }
      }
      
      // Check for "≥" prefix
      if (cleanRange.startsWith('≥')) {
        const numStr = cleanRange.replace(/^≥/, '').trim()
        const num = parseFloat(numStr)
        if (!isNaN(num)) {
          return { min: num, max: undefined }
        }
      }
      
      // Check for range with dash/en-dash/em-dash (without currency symbols)
      const dashMatch = cleanRange.match(/^(\d+(?:\.\d+)?)[–-](\d+(?:\.\d+)?)$/)
      if (dashMatch) {
        const min = parseFloat(dashMatch[1] ?? '')
        const max = parseFloat(dashMatch[2] ?? '')
        if (!isNaN(min) && !isNaN(max)) {
          return { min, max }
        }
      }
      
      // Check for "<" prefix
      if (cleanRange.startsWith('<')) {
        const numStr = cleanRange.replace(/^</, '').trim()
        const num = parseFloat(numStr)
        if (!isNaN(num)) {
          return { min: 0, max: num - 1 }
        }
      }
      
      return {}
    }

    // Convert your structure to BondRequirement format
    const requirements: BondRequirement[] = []
    
    stateRequirements.forEach((state) => {
      // Group licenses by license_name to handle Louisiana-style (same license, multiple entries for tiers)
      const licenseGroups = new Map<string, typeof state.licenses>()
      
      state.licenses.forEach((license) => {
        const key = license.license_name
        if (!licenseGroups.has(key)) {
          licenseGroups.set(key, [])
        }
        licenseGroups.get(key)!.push(license)
      })
      
      licenseGroups.forEach((licenseEntries, licenseName) => {
        // If multiple entries with same name and tiered type, check if they should be combined or kept separate
        // Louisiana style: same license, multiple entries for tiers (combine)
        // Missouri style: same license, different tier_variable values (keep separate)
        // New Jersey style: same license, tier_min_value/tier_max_value at license level (combine into tiers)
        const isLouisianaStyle = licenseEntries.length > 1 && 
          licenseEntries.every(l => l.bond_logic_type === 'tiered' && l.required_bond_amount !== undefined && !l.tier_variable && !l.tier_min_value)
        
        // Missouri style: same license name but different tier_variable values - keep as separate requirements
        const isMissouriStyle = licenseEntries.length > 1 && 
          licenseEntries.every(l => l.bond_logic_type === 'tiered' && l.tier_variable && !l.tier_min_value) &&
          new Set(licenseEntries.map(l => l.tier_variable)).size === licenseEntries.length
        
        // New Jersey style: same license name, tier_min_value/tier_max_value at license level - combine into one requirement with tiers
        const isNewJerseyStyle = licenseEntries.length > 1 && 
          licenseEntries.every(l => l.bond_logic_type === 'tiered' && l.tier_min_value !== undefined && l.tier_max_value !== undefined && l.required_bond_amount !== undefined)
        
        if (isNewJerseyStyle) {
          // New Jersey style: combine multiple entries into one requirement with tiers
          const firstEntry = licenseEntries[0]!

          // Convert tier_variable to metric object
          let licenseMetric: any = null
          if (firstEntry.tier_variable) {
            // Map various tier_variable values to metric keys
            let metricKey = firstEntry.tier_variable
            if (firstEntry.tier_variable === 'AggregateLoanVolume' || firstEntry.tier_variable === 'AggregateNYLoanVolume') {
              metricKey = 'aggregate_loan_volume_prior_calendar_year'
            } else if (firstEntry.tier_variable === 'aggregate_loan_volume_originated_prior_calendar_year') {
              metricKey = 'aggregate_loan_volume_prior_calendar_year' // Ohio style
            } else if (firstEntry.tier_variable === 'LoanVolume' || firstEntry.tier_variable === 'LoanVolumePrior12Months') {
              metricKey = firstEntry.tier_variable === 'LoanVolumePrior12Months' ? 'loan_volume_prior_calendar_year' : 'LoanVolume'
            } else if (firstEntry.tier_variable === 'NumberOfNYApplications') {
              metricKey = 'number_of_ny_applications'
            } else if (firstEntry.tier_variable === 'loan_volume') {
              metricKey = 'loan_volume'
            }
            
            licenseMetric = {
              key: metricKey,
              label: firstEntry.tier_variable_description || '',
              period: firstEntry.tier_variable_period || '',
              source_system: firstEntry.source_system || 'NMLS',
              basis: firstEntry.basis || 'Calendar'
            }
          }
          
          const requirement: BondRequirement = {
            licenseType: licenseName,
            licenseName: licenseName,
            bond_logic_type: 'tiered',
            isFixed: false,
            metric: licenseMetric,
            citations: firstEntry.citations || undefined,
            regulatory_notes: firstEntry.regulatory_notes || undefined,
            tierThresholds: licenseEntries.map((entry, index) => {
              // Handle Ohio-style: when tier_min_value/tier_max_value are null, calculate from bond amount (0.50% rule)
              // If bond is $50K, that's $10M loan volume (50,000 / 0.005 = 10,000,000)
              // If bond is $60K, that's $12M loan volume, so tier is $10M-$12M
              let minValue = entry.tier_min_value ?? undefined
              let maxValue = entry.tier_max_value ?? undefined
              
              if (minValue === null || minValue === undefined || maxValue === null || maxValue === undefined) {
                // Calculate tier boundaries based on bond amount (0.50% rule)
                const bondAmount = entry.required_bond_amount || 0
                const calculatedVolume = bondAmount / 0.005 // 0.50% = 0.005
                
                if (index === 0) {
                  // First tier: use provided max or calculate from bond
                  minValue = entry.tier_min_value ?? 0
                  maxValue = entry.tier_max_value ?? calculatedVolume
                } else {
                  // Subsequent tiers: use previous tier's max as min, and calculate max from bond
                  const prevEntry = licenseEntries[index - 1]!
                  const prevBondAmount = prevEntry.required_bond_amount || 0
                  const prevCalculatedVolume = prevBondAmount / 0.005
                  
                  minValue = prevCalculatedVolume
                  maxValue = calculatedVolume
                }
              }
              
              return {
                min: minValue ?? 0,
                max: maxValue ?? undefined,
                min_value: minValue ?? undefined,
                max_value: maxValue ?? undefined,
                min_loan_volume: minValue ?? undefined,
                max_loan_volume: maxValue ?? undefined,
                min_volume: minValue ?? undefined,
                max_volume: maxValue ?? undefined,
                bondAmount: entry.required_bond_amount!,
                required_bond_amount: entry.required_bond_amount!,
                citations: entry.citations ?? undefined,
                regulatory_notes: entry.regulatory_notes ?? undefined,
              }
            })
          }
          
          requirements.push(requirement)
        } else if (isMissouriStyle) {
          // Missouri style: create separate requirements for each tier_variable
          licenseEntries.forEach((license, index) => {
            // Convert tier_variable to metric object
            let licenseMetric: any = null
            if (license.tier_variable) {
              licenseMetric = {
                key: license.tier_variable,
                label: license.tier_variable_description || '',
                period: license.tier_variable_period || '',
                source_system: license.source_system || 'NMLS',
                basis: license.basis || 'Calendar'
              }
            }
            
            const requirement: BondRequirement = {
              licenseType: `${license.license_name} (${license.tier_variable})`, // Add tier_variable to differentiate
              licenseName: license.license_name,
              bond_logic_type: license.bond_logic_type,
              isFixed: false,
              metric: licenseMetric,
              citations: license.citations || undefined,
              regulatory_notes: license.regulatory_notes || undefined,
              tierThresholds: license.tiers?.map((tier) => {
                return {
                  min: tier.min ?? tier.min_value ?? tier.min_loan_volume ?? tier.min_volume ?? tier.min_base_amount ?? tier.min_mlo_count ?? undefined,
                  max: tier.max ?? tier.max_value ?? tier.max_loan_volume ?? tier.max_volume ?? tier.max_base_amount ?? tier.max_mlo_count ?? undefined,
                  min_value: tier.min_value ?? tier.min ?? undefined,
                  max_value: tier.max_value ?? tier.max ?? undefined,
                  min_loan_volume: tier.min_loan_volume ?? tier.min ?? undefined,
                  max_loan_volume: tier.max_loan_volume ?? tier.max ?? undefined,
                  min_volume: tier.min_volume ?? tier.min ?? undefined,
                  max_volume: tier.max_volume ?? tier.max ?? undefined,
                  min_base_amount: tier.min_base_amount ?? undefined,
                  max_base_amount: tier.max_base_amount ?? undefined,
                  min_mlo_count: tier.min_mlo_count ?? undefined,
                  max_mlo_count: tier.max_mlo_count ?? undefined,
                  bondAmount: tier.required_bond_amount,
                  required_bond_amount: tier.required_bond_amount,
                  threshold_label: tier.threshold_label ?? tier.range,
                  citations: tier.citations ?? undefined,
                  regulatory_notes: tier.regulatory_notes ?? tier.notes ?? undefined,
                }
              }) || []
            }
            
            requirements.push(requirement)
          })
        } else if (isLouisianaStyle) {
          // Louisiana style: combine multiple entries into one requirement with tiers
          const firstEntry = licenseEntries[0]!
          
          // Convert Louisiana-style metric to standard format
          let licenseMetric = firstEntry.metric
          if (licenseMetric && 'metric_type' in licenseMetric) {
            const metricType = (licenseMetric as any).metric_type
            // Handle "Not Applicable" case (Maine style)
            if (metricType === 'Not Applicable' || metricType === null) {
              licenseMetric = {
                key: null,
                label: "Not Applicable",
                period: "Not Applicable",
                source_system: firstEntry.source_system || 'NMLS',
                basis: firstEntry.basis || 'Calendar'
              }
            } else {
              // Louisiana style: convert metric_type/metric_description/metric_period to key/label/period
              licenseMetric = {
                key: metricType === 'LoanVolume' ? 'loan_volume_prior_calendar_year' : 
                      metricType || null,
                label: (licenseMetric as any).metric_description || '',
                period: (licenseMetric as any).metric_period || '',
                source_system: firstEntry.source_system || 'NMLS',
                basis: firstEntry.basis || 'Calendar'
              }
            }
          }
          
          // Transform licenseMetric to match BondRequirement.metric structure
          let transformedMetric: { key: string | null; label: string; period: string; source_system: string; basis: string } | undefined = undefined
          if (licenseMetric) {
            transformedMetric = {
              key: licenseMetric.key ?? null,
              label: licenseMetric.label || licenseMetric.metric_description || 'Not Applicable',
              period: licenseMetric.period || licenseMetric.metric_period || 'Not Applicable',
              source_system: licenseMetric.source_system || 'NMLS',
              basis: licenseMetric.basis || 'Calendar'
            }
          }
          
          const requirement: BondRequirement = {
            licenseType: licenseName,
            licenseName: licenseName,
            bond_logic_type: 'tiered',
            isFixed: false,
            metric: transformedMetric,
            citations: firstEntry.citations || undefined,
            regulatory_notes: firstEntry.regulatory_notes || undefined,
            tierThresholds: licenseEntries.map((entry) => {
              // Parse metric_range to get tier boundaries
              // Handle Louisiana-style metric structure
              const metricRange = (entry.metric as any)?.metric_range || entry.metric?.metric_range
              const parsedRange = parseRange(metricRange)
              
              return {
                min: parsedRange.min ?? 0,
                max: parsedRange.max ?? undefined,
                min_loan_volume: parsedRange.min ?? 0,
                max_loan_volume: parsedRange.max ?? undefined,
                bondAmount: entry.required_bond_amount!,
                required_bond_amount: entry.required_bond_amount!,
                threshold_label: metricRange,
              }
            })
          }
          
          requirements.push(requirement)
        } else {
          // Standard style: one entry per license
          const license = licenseEntries[0]!

          // Use metric from license level, or from first tier if license doesn't have one (Kansas style)
          // Handle null metric (Kentucky style) - convert to proper metric object if source_system/basis are at license level
          // Handle tier_variable (Minnesota/Missouri/Montana/Nebraska/Nevada/New Jersey/New Mexico/New York style) - convert to metric object
          let licenseMetric = license.metric
          if (license.tier_variable) {
            // Map various tier_variable values to metric keys
            let metricKey = license.tier_variable
            if (license.tier_variable === 'AggregateLoanVolume' || license.tier_variable === 'AggregateNYLoanVolume') {
              metricKey = 'aggregate_loan_volume_prior_calendar_year'
            } else if (license.tier_variable === 'aggregate_loan_volume_originated_prior_calendar_year') {
              metricKey = 'aggregate_loan_volume_prior_calendar_year' // Ohio style
            } else if (license.tier_variable && license.tier_variable.includes('Aggregate') && license.tier_variable.includes('Loan Volume')) {
              metricKey = 'aggregate_loan_volume_prior_calendar_year' // Oregon/South Carolina style: "Aggregate OR Loan Volume in Preceding 12 Months" or "Aggregate Loan Volume"
            } else if (license.tier_variable === 'Annual Originator Volume' || license.tier_variable === 'Annual Origination Volume' || license.tier_variable === 'Annual Loan Volume' || license.tier_variable === 'Annual Loan Origination Volume') {
              metricKey = 'loan_volume_prior_calendar_year' // Pennsylvania/Vermont/Virginia/West Virginia style
            } else if (license.tier_variable === 'Number of Locations') {
              metricKey = 'number_of_locations' // Rhode Island style
            } else if (license.tier_variable === 'LoanVolume' || license.tier_variable === 'LoanVolumePrior12Months') {
              metricKey = license.tier_variable === 'LoanVolumePrior12Months' ? 'loan_volume_prior_calendar_year' : 'LoanVolume'
            } else if (license.tier_variable === 'NumberOfNYApplications') {
              metricKey = 'number_of_ny_applications'
            } else if (license.tier_variable === 'loan_volume') {
              metricKey = 'loan_volume'
            }
            
            // Minnesota/Missouri/Montana/Nebraska/Nevada/New Jersey/New Mexico/New York style: convert tier_variable to metric object
            licenseMetric = {
              key: metricKey,
              label: license.tier_variable_description || '',
              period: license.tier_variable_period || '',
              source_system: license.source_system || 'NMLS',
              basis: license.basis || 'Calendar'
            }
          } else if (licenseMetric === null && (license.source_system || license.basis)) {
            // Kentucky style: metric is null but source_system/basis are at license level
            licenseMetric = {
              key: null,
              label: "Not Applicable",
              period: "Not Applicable",
              source_system: license.source_system || "NMLS",
              basis: license.basis || "Calendar"
            }
          } else if (licenseMetric && 'metric_type' in licenseMetric) {
            const metricType = (licenseMetric as any).metric_type
            // Handle "Not Applicable" case (Maine style)
            if (metricType === 'Not Applicable' || metricType === null) {
              licenseMetric = {
                key: null,
                label: "Not Applicable",
                period: "Not Applicable",
                source_system: license.source_system || 'NMLS',
                basis: license.basis || 'Calendar'
              }
            } else {
              // Louisiana style: convert metric_type/metric_description/metric_period to key/label/period
              licenseMetric = {
                key: metricType === 'LoanVolume' ? 'loan_volume_prior_calendar_year' : 
                      metricType || null,
                label: (licenseMetric as any).metric_description || '',
                period: (licenseMetric as any).metric_period || '',
                source_system: license.source_system || (licenseMetric as any).source_system || 'NMLS',
                basis: license.basis || (licenseMetric as any).basis || 'Calendar'
              }
            }
          }
          licenseMetric = licenseMetric || (license.tiers && license.tiers[0]?.metric) || null
          
          // Transform licenseMetric to match BondRequirement.metric structure
          let transformedMetric: { key: string | null; label: string; period: string; source_system: string; basis: string } | undefined = undefined
          if (licenseMetric) {
            transformedMetric = {
              key: licenseMetric.key ?? null,
              label: licenseMetric.label || licenseMetric.metric_description || 'Not Applicable',
              period: licenseMetric.period || licenseMetric.metric_period || 'Not Applicable',
              source_system: licenseMetric.source_system || 'NMLS',
              basis: licenseMetric.basis || 'Calendar'
            }
          }
          
          const requirement: BondRequirement = {
            licenseType: license.license_name, // Use license_name as the primary identifier
            licenseName: license.license_name,
            bond_logic_type: license.bond_logic_type,
            isFixed: license.bond_logic_type === 'fixed',
            metric: transformedMetric,
            citations: license.citations || (license.tiers && license.tiers[0]?.citations) || undefined,
            regulatory_notes: license.regulatory_notes || (license.tiers && license.tiers[0]?.regulatory_notes) || undefined,
          }

          if (license.bond_logic_type === 'fixed') {
            // Fixed bond - check fixed_bond object (Massachusetts style), fixed_bond_amount (Pennsylvania style), required_bond_amount, bond_amount (legacy), or tiers array (Tennessee style)
            requirement.bondAmount = license.fixed_bond?.required_bond_amount ?? 
                                     (license as any).fixed_bond_amount ??
                                     license.required_bond_amount ?? 
                                     license.bond_amount ?? 
                                     (license.tiers && license.tiers.length === 1 ? license.tiers[0]?.required_bond_amount : undefined) ??
                                     0
          } else if ((license.bond_logic_type?.startsWith('tiered') || license.bond_logic_type === 'tiered') && license.tiers) {
            // Check if this is a "fake tiered" bond (Rhode Island Lender License style: tiered with only one tier and no variable/thresholds)
            const hasVariableOrThresholds = license.tier_variable || license.tiers.some((tier: any) => tier.tier_min_value !== undefined || tier.tier_max_value !== undefined || tier.min !== undefined || tier.max !== undefined)
            if (!hasVariableOrThresholds && license.tiers.length === 1) {
              // Treat as fixed bond
              requirement.isFixed = true
              requirement.bond_logic_type = 'fixed'
              requirement.bondAmount = license.tiers[0]?.required_bond_amount ?? 0
              requirement.regulatory_notes = license.tiers[0]?.regulatory_notes ?? license.regulatory_notes ?? undefined
              requirements.push(requirement)
              return // Skip tier processing
            }
            
            // Handle all tiered bond types (tiered_loan_volume, tiered_total_assets_plus_unpaid_loans, tiered, etc.)
            // Use metric from first tier if license-level metric is not available (Maryland/Kansas style)
            if (!licenseMetric && license.tiers[0]?.metric) {
              const tierMetric = license.tiers[0].metric
              // Transform tier metric to match BondRequirement.metric structure
              requirement.metric = {
                key: tierMetric.key ?? null,
                label: tierMetric.label || 'Not Applicable',
                period: tierMetric.period || 'Not Applicable',
                source_system: tierMetric.source_system || 'NMLS',
                basis: tierMetric.basis || 'Calendar'
              }
            } else if (licenseMetric) {
              // Transform licenseMetric if it exists
              requirement.metric = {
                key: licenseMetric.key ?? null,
                label: licenseMetric.label || licenseMetric.metric_description || 'Not Applicable',
                period: licenseMetric.period || licenseMetric.metric_period || 'Not Applicable',
                source_system: licenseMetric.source_system || 'NMLS',
                basis: licenseMetric.basis || 'Calendar'
              }
            }
            
            requirement.tierThresholds = license.tiers.map((tier, index) => {
              // Parse range if provided (Kansas/Maryland style)
              let parsedRange: { min?: number | undefined; max?: number | undefined } = { min: undefined, max: undefined }
              if (tier.range) {
                parsedRange = parseRange(tier.range)
              }
              
              // Use tier-level metric if available, otherwise fall back to license-level metric
              const tierMetric = tier.metric || licenseMetric
              
              // Handle Minnesota/Missouri style: min_value/max_value/min/max map to min_volume/max_volume
              const minValue = tier.min ?? tier.min_value ?? tier.min_loan_volume ?? tier.min_volume ?? tier.min_base_amount ?? tier.min_mlo_count ?? parsedRange.min ?? undefined
              const maxValue = tier.max ?? tier.max_value ?? tier.max_loan_volume ?? tier.max_volume ?? tier.max_base_amount ?? tier.max_mlo_count ?? parsedRange.max ?? undefined
              
              return {
                // Support loan_volume, volume, base_amount, mlo_count, and value tier structures
                // Also support parsed range values
                min: minValue,
                max: maxValue,
                min_value: tier.min_value ?? tier.min ?? undefined, // Minnesota/Missouri style
                max_value: tier.max_value ?? tier.max ?? undefined, // Minnesota/Missouri style
                min_loan_volume: tier.min_loan_volume ?? tier.min_value ?? tier.min ?? parsedRange.min ?? undefined,
                max_loan_volume: tier.max_loan_volume ?? tier.max_value ?? tier.max ?? parsedRange.max ?? undefined,
                min_volume: tier.min_volume ?? tier.min_value ?? tier.min ?? parsedRange.min ?? undefined,
                max_volume: tier.max_volume ?? tier.max_value ?? tier.max ?? parsedRange.max ?? undefined,
                min_base_amount: tier.min_base_amount ?? undefined,
                max_base_amount: tier.max_base_amount ?? undefined,
                min_mlo_count: tier.min_mlo_count ?? undefined,
                max_mlo_count: tier.max_mlo_count ?? undefined,
                bondAmount: tier.required_bond_amount,
                required_bond_amount: tier.required_bond_amount,
                threshold_label: tier.threshold_label ?? tier.range,
                metric: tierMetric?.key ?? undefined,
                citations: tier.citations ?? undefined,
                regulatory_notes: tier.regulatory_notes ?? tier.notes ?? undefined, // Minnesota uses "notes"
              }
            })
          }

          requirements.push(requirement)
        }
      })
    })

    return requirements
  }

  // Load saved draft and finalized status
  useEffect(() => {
    if (typeof window !== 'undefined' && clientId) {
      const stored = localStorage.getItem(`bond_audit_${clientId}`)
      if (stored) {
        try {
          const data = JSON.parse(stored)
          if (data.uploadedData) setUploadedData(data.uploadedData)
          if (data.auditResults) setAuditResults(data.auditResults)
          if (data.summary) setSummary(data.summary)
          if (data.recommendations) setRecommendations(data.recommendations)
          if (data.isFinalized) {
            setIsFinalized(true)
            setFinalizedAt(data.finalizedAt)
            setActiveView('results')
          } else if (data.uploadedData && data.uploadedData.length > 0) {
            setActiveView('edit')
          }
          if (data.auditId) setAuditId(data.auditId)
        } catch (e) {
          console.error('Error loading saved audit:', e)
        }
      }
      
      // Load pre-configured bond requirements
      const requirements = getPreConfiguredRequirements()
      if (requirements.length > 0) {
        setBondRequirements(requirements)
      }
    }
  }, [clientId])

  // Auto-save draft periodically
  useEffect(() => {
    if (isFinalized) return
    
    const saveDraft = () => {
      if (typeof window !== 'undefined' && clientId && (uploadedData.length > 0 || auditResults.length > 0)) {
        const draftData = {
          auditId,
          uploadedData,
          auditResults,
          summary,
          recommendations,
          isFinalized: false,
          savedAt: new Date().toISOString(),
        }
        localStorage.setItem(`bond_audit_${clientId}`, JSON.stringify(draftData))
      }
    }
    
    const timeoutId = setTimeout(saveDraft, 2000)
    return () => clearTimeout(timeoutId)
  }, [uploadedData, auditResults, summary, recommendations, clientId, auditId, isFinalized])

  // Download CSV Template
  const downloadCSVTemplate = () => {
    const template = [
      'LicenseType,CurrentBondAmount,loan_volume_prior_year,loan_volume_prior_calendar_year,LoanVolume,loan_volume_prior_calendar_year_combination,loan_volume_prior_calendar_year_banker,loan_volume_prior_calendar_year_broker,loan_volume_prior_calendar_year_corr_lender,loan_volume_prior_calendar_year_lender,loan_volume_prior_calendar_year_dual,aggregate_loan_volume_prior_calendar_year,sponsored_mlo_count_current_licensing_year,total_assets_plus_unpaid_loans_prior_fy,loan_volume_brokered,loan_volume_funded,loan_volume_serviced,loan_volume,number_of_ny_applications,number_of_locations,metric_as_of_date,InternalNotes',
      'Alabama Consumer Credit License,50000,15000000,,,,,,,2024-12-31,Example entry',
      'Arizona Mortgage Banker License,75000,,,,,5000000,,2024-12-31,Example entry',
      'Arkansas Combination Mortgage Banker-Broker-Servicer License,150000,,12000000,,,,,2024-12-31,Example entry',
      'California - DFPI Financing Law License,100000,,,,,75000000,,,2024-12-31,Example entry',
      'Colorado Mortgage Company Registration,150000,,,,,,25,,2024-12-31,Example entry',
      'Connecticut Mortgage Broker License,75000,,,,50000000,,,,2024-12-31,Example entry',
      'Connecticut Mortgage Correspondent Lender License,200000,,,,,75000000,,,2024-12-31,Example entry',
      'Connecticut Mortgage Lender License,200000,,,,,75000000,,,2024-12-31,Example entry',
      'Connecticut Mortgage Servicer License,100000,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'Delaware Broker License,25000,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'Delaware Lender License,150000,,,,,60000000,,,2024-12-31,Example entry',
      'District of Columbia Mortgage Broker License,30000,,,2500000,,,,,2024-12-31,Example entry',
      'District of Columbia Mortgage Dual Authority License,30000,,,,,2500000,,,2024-12-31,Example entry',
      'District of Columbia Mortgage Lender License,30000,,,,,2500000,,,2024-12-31,Example entry',
      'Georgia Mortgage Broker/Processor License/Registration,150000,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'Georgia Mortgage Lender License,250000,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'Hawaii Mortgage Servicer License,100000,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'Illinois Exempt Entity Processor Registration,50000,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'Illinois Residential Mortgage License,75000,,30000000,,,,,,2024-12-31,Example entry',
      'Indiana-DFI Mortgage Lending License,100000,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'Indiana-SOS Loan Broker License,60000,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'Indiana-SOS Loan Processing Company Registration,100000,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'Iowa Mortgage Broker License,100000,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'Kansas Mortgage Company License,100000,,,60000000,,,,,2024-12-31,Example entry',
      'Kentucky Mortgage Broker License,50000,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'Kentucky Mortgage Company License,250000,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'Louisiana Residential Mortgage Lending License,25000,,,50000000,,,,,2024-12-31,Example entry (tiered: $0-$99.9M)',
      'Louisiana Residential Mortgage Lending License,50000,,,150000000,,,,,2024-12-31,Example entry (tiered: Over $100M)',
      'Maine Loan Broker License,25000,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'Maine Supervised Lender License,50000,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'Maryland Mortgage Lender License,50000,,,3000000,,,,,2024-12-31,Example entry (tiered: ≤ $5M)',
      'Maryland Mortgage Lender License,100000,,,15000000,,,,,2024-12-31,Example entry (tiered: $5M-$25M)',
      'Maryland Mortgage Lender License,250000,,,75000000,,,,,2024-12-31,Example entry (tiered: $25M-$100M)',
      'Maryland Mortgage Lender License,500000,,,175000000,,,,,2024-12-31,Example entry (tiered: $100M-$250M)',
      'Maryland Mortgage Lender License,750000,,,300000000,,,,,2024-12-31,Example entry (tiered: Over $250M)',
      'Massachusetts Mortgage Broker License,75000,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'Massachusetts Mortgage Lender License,100000,,,30000000,,,,,2024-12-31,Example entry (tiered: $0-$49.9M)',
      'Massachusetts Mortgage Lender License,250000,,,150000000,,,,,2024-12-31,Example entry (tiered: $50M-$249.9M)',
      'Massachusetts Mortgage Lender License,500000,,,300000000,,,,,2024-12-31,Example entry (tiered: Over $250M)',
      'Michigan 1st Mortgage Broker/Lender/Servicer License,125000,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'Michigan 2nd Mortgage Broker/Lender/Servicer License,125000,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'Michigan 1st Mortgage Broker License,25000,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'Michigan 1st Mortgage Broker/Lender License,25000,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'Michigan 2nd Mortgage Broker Registrant,25000,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'Michigan 2nd Mortgage Broker/Lender License,25000,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'Michigan 2nd Mortgage Broker/Lender/Servicer Registrant,125000,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'Minnesota Residential Mortgage Originator License,125000,,,5000000,,,,,2024-12-31,Example entry (tiered: $0-$10M)',
      'Minnesota Residential Mortgage Originator License,150000,,,15000000,,,,,2024-12-31,Example entry (tiered: $10M-$25M)',
      'Minnesota Residential Mortgage Originator License,200000,,,75000000,,,,,2024-12-31,Example entry (tiered: $25M-$100M)',
      'Minnesota Residential Mortgage Originator License,300000,,,150000000,,,,,2024-12-31,Example entry (tiered: Over $100M)',
      'Mississippi Mortgage Broker License,50000,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'Mississippi Mortgage Lender License,250000,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'Missouri Mortgage Company License,50000,10000000,,,,,,,2024-12-31,Example entry (tiered: brokered, $0-$15M)',
      'Missouri Mortgage Company License,100000,5000000,,,,,,,2024-12-31,Example entry (tiered: funded, $7.5M-$15M)',
      'Missouri Mortgage Company License,100000,5000000,,,,,,,2024-12-31,Example entry (tiered: serviced, $7.5M-$15M)',
      'Montana Mortgage Broker License,25000,30000000,,,,,,,2024-12-31,Example entry (tiered: $0-$50M)',
      'Montana Mortgage Broker License,50000,75000000,,,,,,,2024-12-31,Example entry (tiered: $50M-$100M)',
      'Montana Mortgage Broker License,100000,150000000,,,,,,,2024-12-31,Example entry (tiered: Over $100M)',
      'Montana Mortgage Lender License,25000,30000000,,,,,,,2024-12-31,Example entry (tiered: $0-$50M)',
      'Montana Mortgage Lender License,50000,75000000,,,,,,,2024-12-31,Example entry (tiered: $50M-$100M)',
      'Montana Mortgage Lender License,100000,150000000,,,,,,,2024-12-31,Example entry (tiered: Over $100M)',
      'Nebraska Mortgage Banker License,100000,3000000,,,,,,,2024-12-31,Example entry (tiered: $0-$5M)',
      'Nebraska Mortgage Banker License,125000,7500000,,,,,,,2024-12-31,Example entry (tiered: $5M-$10M)',
      'Nebraska Mortgage Banker License,150000,20000000,,,,,,,2024-12-31,Example entry (tiered: $10M-$25M)',
      'Nebraska Mortgage Banker License,200000,30000000,,,,,,,2024-12-31,Example entry (tiered: Over $25M)',
      'Nevada Mortgage Company License,50000,15000000,,,,,,,2024-12-31,Example entry (tiered: $0-$20M)',
      'Nevada Mortgage Company License,75000,25000000,,,,,,,2024-12-31,Example entry (tiered: Over $20M)',
      'New Hampshire Mortgage Banker License,100000,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'New Hampshire Mortgage Broker License,50000,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'Correspondent Residential Mortgage Lender License,150000,,,30000000,,,,,2024-12-31,Example entry (tiered: $0-$50M)',
      'Correspondent Residential Mortgage Lender License,200000,,,60000000,,,,,2024-12-31,Example entry (tiered: $50M-$75M)',
      'Correspondent Residential Mortgage Lender License,250000,,,85000000,,,,,2024-12-31,Example entry (tiered: $75M-$100M)',
      'Correspondent Residential Mortgage Lender License,300000,,,150000000,,,,,2024-12-31,Example entry (tiered: Over $100M)',
      'New Jersey Residential Mortgage Broker License,150000,,,30000000,,,,,2024-12-31,Example entry (tiered: $0-$50M)',
      'New Jersey Residential Mortgage Broker License,200000,,,60000000,,,,,2024-12-31,Example entry (tiered: $50M-$75M)',
      'New Jersey Residential Mortgage Broker License,250000,,,85000000,,,,,2024-12-31,Example entry (tiered: $75M-$100M)',
      'New Jersey Residential Mortgage Broker License,300000,,,150000000,,,,,2024-12-31,Example entry (tiered: Over $100M)',
      'New Jersey Residential Mortgage Lender License,150000,,,30000000,,,,,2024-12-31,Example entry (tiered: $0-$50M)',
      'New Jersey Residential Mortgage Lender License,200000,,,60000000,,,,,2024-12-31,Example entry (tiered: $50M-$75M)',
      'New Jersey Residential Mortgage Lender License,250000,,,85000000,,,,,2024-12-31,Example entry (tiered: $75M-$100M)',
      'New Jersey Residential Mortgage Lender License,300000,,,150000000,,,,,2024-12-31,Example entry (tiered: Over $100M)',
      'New Mexico Mortgage Loan Company License,50000,,,2000000,,,,,2024-12-31,Example entry (tiered: $0-$3M)',
      'New Mexico Mortgage Loan Company License,100000,,,6000000,,,,,2024-12-31,Example entry (tiered: $3M-$9.9M)',
      'New Mexico Mortgage Loan Company License,150000,,,15000000,,,,,2024-12-31,Example entry (tiered: Over $10M)',
      'New York Mortgage Banker License,50000,,,5000000,,,,,2024-12-31,Example entry (tiered: $0-$9.9M)',
      'New York Mortgage Banker License,100000,,,20000000,,,,,2024-12-31,Example entry (tiered: $10M-$29.9M)',
      'New York Mortgage Banker License,150000,,,60000000,,,,,2024-12-31,Example entry (tiered: $30M-$99.9M)',
      'New York Mortgage Banker License,250000,,,150000000,,,,,2024-12-31,Example entry (tiered: $100M-$199.9M)',
      'New York Mortgage Banker License,350000,,,250000000,,,,,2024-12-31,Example entry (tiered: $200M-$299.9M)',
      'New York Mortgage Banker License,500000,,,400000000,,,,,2024-12-31,Example entry (tiered: Over $300M)',
      'New York Mortgage Broker Registration,10000,,,,,,,,,15,2024-12-31,Example entry (tiered: 0-24 applications)',
      'New York Mortgage Broker Registration,25000,,,,,,,,,50,2024-12-31,Example entry (tiered: 25-99 applications)',
      'New York Mortgage Broker Registration,50000,,,,,,,,,200,2024-12-31,Example entry (tiered: 100-299 applications)',
      'New York Mortgage Broker Registration,75000,,,,,,,,,450,2024-12-31,Example entry (tiered: 300-599 applications)',
      'New York Mortgage Broker Registration,100000,,,,,,,,,800,2024-12-31,Example entry (tiered: 600+ applications)',
      'North Carolina Mortgage Broker License,75000,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'North Carolina Mortgage Lender License,150000,,,5000000,,,,,2024-12-31,Example entry (tiered: $0-$10M)',
      'North Carolina Mortgage Lender License,250000,,,30000000,,,,,2024-12-31,Example entry (tiered: $10M-$50M)',
      'North Carolina Mortgage Lender License,500000,,,75000000,,,,,2024-12-31,Example entry (tiered: Over $50M)',
      'North Carolina Reverse Mortgage Lender License,100000,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'North Dakota Money Broker License,50000,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'North Dakota Residential Mortgage Lender License,50000,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'Ohio Residential Mortgage Lending Act Certificate of Registration,50000,,,5000000,,,,,2024-12-31,Example entry (tiered: $0-$9.9M)',
      'Ohio Residential Mortgage Lending Act Certificate of Registration,60000,,,11000000,,,,,2024-12-31,Example entry (tiered: $10M-$12M)',
      'Ohio Residential Mortgage Lending Act Certificate of Registration,70000,,,13000000,,,,,2024-12-31,Example entry (tiered: $12M-$14M)',
      'Ohio Residential Mortgage Lending Act Certificate of Registration,80000,,,15000000,,,,,2024-12-31,Example entry (tiered: $14M-$16M)',
      'Ohio Residential Mortgage Lending Act Certificate of Registration,90000,,,17000000,,,,,2024-12-31,Example entry (tiered: $16M-$18M)',
      'Ohio Residential Mortgage Lending Act Certificate of Registration,100000,,,19000000,,,,,2024-12-31,Example entry (tiered: $18M-$20M)',
      'Ohio Residential Mortgage Lending Act Certificate of Registration,110000,,,21000000,,,,,2024-12-31,Example entry (tiered: $20M-$22M)',
      'Ohio Residential Mortgage Lending Act Certificate of Registration,120000,,,23000000,,,,,2024-12-31,Example entry (tiered: $22M-$24M)',
      'Ohio Residential Mortgage Lending Act Certificate of Registration,130000,,,25000000,,,,,2024-12-31,Example entry (tiered: $24M-$26M)',
      'Ohio Residential Mortgage Lending Act Certificate of Registration,140000,,,27000000,,,,,2024-12-31,Example entry (tiered: $26M-$28M)',
      'Ohio Residential Mortgage Lending Act Certificate of Registration,150000,,,29000000,,,,,2024-12-31,Example entry (tiered: $28M-$30M)',
      'Ohio Third Party Processing and/or Underwriting Company Exemption,50000,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'Oklahoma Mortgage Lender License,100000,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'Oregon Mortgage Lending License,50000,,,5000000,,,,,2024-12-31,Example entry (tiered: $0-$9.9M)',
      'Oregon Mortgage Lending License,75000,,,15000000,,,,,2024-12-31,Example entry (tiered: $10M-$24.9M)',
      'Oregon Mortgage Lending License,100000,,,35000000,,,,,2024-12-31,Example entry (tiered: $25M-$49.9M)',
      'Oregon Mortgage Lending License,150000,,,75000000,,,,,2024-12-31,Example entry (tiered: $50M-$99.9M)',
      'Oregon Mortgage Lending License,200000,,,120000000,,,,,2024-12-31,Example entry (tiered: Over $100M)',
      'Pennsylvania Mortgage Broker License,100000,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'Pennsylvania Sponsor of Mortgage Originators,100000,,,15000000,,,,,2024-12-31,Example entry (tiered: $0-$29.9M)',
      'Pennsylvania Sponsor of Mortgage Originators,200000,,,60000000,,,,,2024-12-31,Example entry (tiered: $30M-$99.9M)',
      'Pennsylvania Sponsor of Mortgage Originators,300000,,,150000000,,,,,2024-12-31,Example entry (tiered: $100M-$249.9M)',
      'Pennsylvania Sponsor of Mortgage Originators,500000,,,300000000,,,,,2024-12-31,Example entry (tiered: Over $250M)',
      'Rhode Island Lender License,20000,,,,,,,,,2024-12-31,Example entry (fixed bond - single tier)',
      'Rhode Island Loan Broker License,20000,,,,,,,,,2,2024-12-31,Example entry (tiered: 0-3 locations)',
      'Rhode Island Loan Broker License,30000,,,,,,,,,5,2024-12-31,Example entry (tiered: 4-7 locations)',
      'Rhode Island Loan Broker License,45000,,,,,,,,,10,2024-12-31,Example entry (tiered: 8+ locations)',
      'South Carolina Mortgage Lender / Servicer License,50000,,,25000000,,,,,2024-12-31,Example entry (tiered: $0-$49.9M)',
      'South Carolina Mortgage Lender / Servicer License,100000,,,150000000,,,,,2024-12-31,Example entry (tiered: $50M-$249.9M)',
      'South Carolina Mortgage Lender / Servicer License,150000,,,300000000,,,,,2024-12-31,Example entry (tiered: Over $250M)',
      'South Carolina-DCA Mortgage Broker License,25000,,,25000000,,,,,2024-12-31,Example entry (tiered: $0-$49.9M)',
      'South Carolina-DCA Mortgage Broker License,40000,,,75000000,,,,,2024-12-31,Example entry (tiered: $50M-$99.9M)',
      'South Carolina-DCA Mortgage Broker License,55000,,,150000000,,,,,2024-12-31,Example entry (tiered: Over $100M)',
      'South Dakota Mortgage Brokerage License,25000,,,15000000,,,,,2024-12-31,Example entry (tiered: $0-$25M)',
      'South Dakota Mortgage Brokerage License,35000,,,60000000,,,,,2024-12-31,Example entry (tiered: $25M-$100M)',
      'South Dakota Mortgage Brokerage License,50000,,,120000000,,,,,2024-12-31,Example entry (tiered: Over $100M)',
      'South Dakota Mortgage Lender License,50000,,,25000000,,,,,2024-12-31,Example entry (tiered: $0-$49.9M)',
      'South Dakota Mortgage Lender License,100000,,,150000000,,,,,2024-12-31,Example entry (tiered: $50M-$249.9M)',
      'South Dakota Mortgage Lender License,150000,,,300000000,,,,,2024-12-31,Example entry (tiered: Over $250M)',
      'Tennessee Mortgage License (Lender),200000,,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'Tennessee Mortgage License (Broker),90000,,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'Vermont Lender License,50000,,,500000,,,,,2024-12-31,Example entry (tiered: $0-$1M)',
      'Vermont Lender License,100000,,,8000000,,,,,2024-12-31,Example entry (tiered: $1M-$15M)',
      'Vermont Lender License,150000,,,20000000,,,,,2024-12-31,Example entry (tiered: Over $15M)',
      'Vermont Mortgage Broker License,25000,,,1000000,,,,,2024-12-31,Example entry (tiered: $0-$2M)',
      'Vermont Mortgage Broker License,50000,,,3500000,,,,,2024-12-31,Example entry (tiered: $2M-$5M)',
      'Vermont Mortgage Broker License,75000,,,10000000,,,,,2024-12-31,Example entry (tiered: $5M-$15M)',
      'Vermont Mortgage Broker License,100000,,,20000000,,,,,2024-12-31,Example entry (tiered: Over $15M)',
      'Virginia Lender License,50000,,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'Virginia Broker License,25000,,,2500000,,,,,2024-12-31,Example entry (tiered: $0-$5M)',
      'Virginia Broker License,50000,,,10000000,,,,,2024-12-31,Example entry (tiered: $5M-$20M)',
      'Virginia Broker License,75000,,,35000000,,,,,2024-12-31,Example entry (tiered: $20M-$50M)',
      'Virginia Broker License,100000,,,75000000,,,,,2024-12-31,Example entry (tiered: $50M-$100M)',
      'Virginia Broker License,150000,,,150000000,,,,,2024-12-31,Example entry (tiered: Over $100M)',
      'Washington Consumer Loan Company License,30000,,,10000000,,,,,2024-12-31,Example entry (tiered: $0-$20M)',
      'Washington Consumer Loan Company License,50000,,,30000000,,,,,2024-12-31,Example entry (tiered: $20M-$40M)',
      'Washington Consumer Loan Company License,100000,,,45000000,,,,,2024-12-31,Example entry (tiered: $40M-$50M)',
      'Washington Consumer Loan Company License,150000,,,60000000,,,,,2024-12-31,Example entry (tiered: Over $50M)',
      'Washington Mortgage Broker License,20000,,,10000000,,,,,2024-12-31,Example entry (tiered: $0-$20M)',
      'Washington Mortgage Broker License,40000,,,30000000,,,,,2024-12-31,Example entry (tiered: $20M-$40M)',
      'Washington Mortgage Broker License,60000,,,50000000,,,,,2024-12-31,Example entry (tiered: Over $40M)',
      'West Virginia Mortgage Broker License,50000,,,1500000,,,,,2024-12-31,Example entry (tiered: $0-$3M)',
      'West Virginia Mortgage Broker License,75000,,,6500000,,,,,2024-12-31,Example entry (tiered: $3M-$10M)',
      'West Virginia Mortgage Broker License,100000,,,15000000,,,,,2024-12-31,Example entry (tiered: Over $10M)',
      'West Virginia Mortgage Broker License (Table-Funded Lender Status),150000,,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'West Virginia Mortgage Lender License,100000,,,1500000,,,,,2024-12-31,Example entry (tiered: $0-$3M)',
      'West Virginia Mortgage Lender License,150000,,,6500000,,,,,2024-12-31,Example entry (tiered: $3M-$10M)',
      'West Virginia Mortgage Lender License,250000,,,15000000,,,,,2024-12-31,Example entry (tiered: Over $10M)',
      'West Virginia Mortgage Lender License (Lenders Who Also Service Loans),200000,,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'Wisconsin Mortgage Banker License,300000,,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'Wisconsin Mortgage Broker License,120000,,,,,,,,,2024-12-31,Example entry (fixed bond)',
      'Wyoming Mortgage Broker License,25000,,,1500000,,,,,2024-12-31,Example entry (tiered: $0-$3M)',
      'Wyoming Mortgage Broker License,50000,,,6500000,,,,,2024-12-31,Example entry (tiered: $3M-$10M)',
      'Wyoming Mortgage Broker License,100000,,,15000000,,,,,2024-12-31,Example entry (tiered: Over $10M)',
      'Wyoming Mortgage Lender/Broker License,25000,,,1500000,,,,,2024-12-31,Example entry (tiered: $0-$3M)',
      'Wyoming Mortgage Lender/Broker License,50000,,,6500000,,,,,2024-12-31,Example entry (tiered: $3M-$10M)',
      'Wyoming Mortgage Lender/Broker License,100000,,,15000000,,,,,2024-12-31,Example entry (tiered: Over $10M)',
      'Alaska Mortgage Broker/Lender License,75000,,,,,,,2024-12-31,Example entry (fixed bond)'
    ].join('\n')

    const blob = new Blob([template], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'bond_audit_template.csv'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  // Validate Bond Record
  const validateRecord = (record: BondRecord, rowIndex: number): ValidationError[] => {
    const errors: ValidationError[] = []
    
    if (!record.licenseType || record.licenseType.trim() === '') {
      errors.push({
        row: rowIndex + 1,
        field: 'LicenseType',
        message: 'License Type is required',
        severity: 'error'
      })
    }
    
    if (isNaN(record.currentBondAmount) || record.currentBondAmount < 0) {
      errors.push({
        row: rowIndex + 1,
        field: 'CurrentBondAmount',
        message: 'Current Bond Amount must be a valid positive number',
        severity: 'error'
      })
    }
    
    if (record.currentBondAmount > 10000000) {
      errors.push({
        row: rowIndex + 1,
        field: 'CurrentBondAmount',
        message: 'Current Bond Amount seems unusually high (>$10M). Please verify.',
        severity: 'warning'
      })
    }
    
    const loanVolume = record.loan_volume_prior_year ?? record.metric1Value
    if (loanVolume !== undefined && (isNaN(loanVolume) || loanVolume < 0)) {
      errors.push({
        row: rowIndex + 1,
        field: 'loan_volume_prior_year',
        message: 'Loan volume (loan_volume_prior_year) must be a valid positive number if provided',
        severity: 'error'
      })
    }
    
    return errors
  }

  // Improved CSV Upload Handler with PapaParse
  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    setIsProcessing(true)
    setProcessingProgress(0)
    setValidationErrors([])

    try {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        transformHeader: (header) => header.trim(),
        complete: (results) => {
          try {
            // Validate required headers
            const requiredHeaders = ['LicenseType', 'CurrentBondAmount']
            const headers = results.meta.fields || []
            const missingHeaders = requiredHeaders.filter(h => !headers.includes(h))
            
            if (missingHeaders.length > 0) {
              alert(`Missing required headers: ${missingHeaders.join(', ')}\n\nFound headers: ${headers.join(', ')}`)
              setIsProcessing(false)
              return
            }

            // Parse and validate records
            const records: BondRecord[] = []
            const allErrors: ValidationError[] = []
            
            results.data.forEach((row: any, index: number) => {
              const record: BondRecord = {
                id: `record_${Date.now()}_${index}`,
                licenseType: (row.LicenseType || '').trim(),
                currentBondAmount: parseFloat(row.CurrentBondAmount || '0'),
              }

              // Add optional fields - support multiple metric types
              // Priority: specific metric fields > Metric1Value (generic)
              // Handle all known metric fields
              const metricFields = [
                'loan_volume_prior_year',
                'loan_volume_prior_calendar_year',
                'LoanVolume',
                'loan_volume_prior_calendar_year_combination',
                'loan_volume_prior_calendar_year_banker',
                'loan_volume_prior_calendar_year_broker',
                'loan_volume_prior_calendar_year_corr_lender',
                'loan_volume_prior_calendar_year_lender',
                'loan_volume_prior_calendar_year_dual',
                'aggregate_loan_volume_prior_calendar_year',
                'sponsored_mlo_count_current_licensing_year',
                'total_assets_plus_unpaid_loans_prior_fy',
                'loan_volume_brokered',
                'loan_volume_funded',
                'loan_volume_serviced',
                'loan_volume',
                'number_of_ny_applications'
              ]
              
              let foundMetric = false
              for (const field of metricFields) {
                if (row[field]) {
                  const value = parseFloat(row[field])
                  if (!isNaN(value)) {
                    (record as any)[field] = value
                    // Also map to metric1Value for backward compatibility (use first found)
                    if (!foundMetric) {
                      record.metric1Value = value
                      foundMetric = true
                    }
                  }
                }
              }
              
              // Fallback to generic Metric1Value if no specific metric found
              if (!foundMetric && row.Metric1Value) {
                record.metric1Value = parseFloat(row.Metric1Value)
                // Default to loan_volume_prior_year for backward compatibility
                record.loan_volume_prior_year = record.metric1Value
              }
              
              // Also handle any other metric fields dynamically
              Object.keys(row).forEach(key => {
                if (key.startsWith('loan_volume_') || key.startsWith('total_assets_') || key.includes('_metric')) {
                  const value = parseFloat(row[key])
                  if (!isNaN(value) && !(key in record)) {
                    (record as any)[key] = value
                  }
                }
              })
              
              // Date fields
              if (row.loan_volume_as_of_date) {
                record.metric1AsOfDate = row.loan_volume_as_of_date.trim()
              } else if (row.Metric1AsOfDate) {
                record.metric1AsOfDate = row.Metric1AsOfDate.trim()
              }
              
              if (row.InternalNotes) {
                record.internalNotes = row.InternalNotes.trim()
              }

              // Validate record
              const errors = validateRecord(record, index)
              if (errors.length > 0) {
                allErrors.push(...errors)
                record.validationErrors = errors.map(e => e.message)
                if (errors.some(e => e.severity === 'error')) {
                  record.status = 'Error'
                }
              }

              if (record.licenseType) {
                records.push(record)
              }
            })

            setValidationErrors(allErrors)
            setUploadedData(records)
            
            // Check for duplicate license types
            const licenseTypes = records.map(r => r.licenseType.toLowerCase())
            const duplicates = licenseTypes.filter((type, index) => licenseTypes.indexOf(type) !== index)
            if (duplicates.length > 0) {
              const duplicateErrors: ValidationError[] = duplicates.map((dup, idx) => ({
                row: licenseTypes.indexOf(dup) + 1,
                field: 'LicenseType',
                message: `Duplicate license type found: ${records.find(r => r.licenseType.toLowerCase() === dup)?.licenseType}`,
                severity: 'warning'
              }))
              setValidationErrors(prev => [...prev, ...duplicateErrors])
            }

            setProcessingProgress(100)
            setActiveView('edit')
            
            if (allErrors.length > 0) {
              const errorCount = allErrors.filter(e => e.severity === 'error').length
              const warningCount = allErrors.filter(e => e.severity === 'warning').length
              alert(`CSV processed with ${errorCount} error(s) and ${warningCount} warning(s). Please review the data before processing the audit.`)
            }
          } catch (error) {
            console.error('Error processing parsed data:', error)
            alert('Error processing CSV data. Please check the file format.')
          } finally {
            setIsProcessing(false)
          }
        },
        error: (error) => {
          console.error('CSV parsing error:', error)
          alert(`Error parsing CSV file: ${error.message}`)
          setIsProcessing(false)
        }
      })
    } catch (error) {
      console.error('Error reading file:', error)
      alert('Error reading CSV file. Please try again.')
      setIsProcessing(false)
    }
  }

  // Helper function to parse requirements from JSON (internal use only)
  // This will be used when you provide the requirements data
  const parseRequirementsFromJSON = (jsonData: any): BondRequirement[] => {
    let requirements: BondRequirement[] = []

    // Handle different JSON structures
    if (Array.isArray(jsonData)) {
      // Direct array of requirements
      requirements = jsonData.map((item: any) => ({
        licenseType: item.licenseType || item.LicenseType || '',
        bondAmount: item.bondAmount || item.BondAmount ? parseFloat(item.bondAmount || item.BondAmount) : undefined,
        isFixed: item.isFixed !== undefined ? item.isFixed : (item.IsFixed === 'true' || item.IsFixed === true),
        version: item.version || item.Version || '1.0',
        effectiveDate: item.effectiveDate || item.EffectiveDate,
        tierThresholds: item.tierThresholds || item.TierThresholds || undefined,
      })).filter((req: BondRequirement) => req.licenseType)
    } else if (jsonData.requirements && Array.isArray(jsonData.requirements)) {
      // Object with 'requirements' array
      requirements = jsonData.requirements.map((item: any) => ({
        licenseType: item.licenseType || item.LicenseType || '',
        bondAmount: item.bondAmount || item.BondAmount ? parseFloat(item.bondAmount || item.BondAmount) : undefined,
        isFixed: item.isFixed !== undefined ? item.isFixed : (item.IsFixed === 'true' || item.IsFixed === true),
        version: item.version || item.Version || '1.0',
        effectiveDate: item.effectiveDate || item.EffectiveDate,
        tierThresholds: item.tierThresholds || item.TierThresholds || undefined,
      })).filter((req: BondRequirement) => req.licenseType)
    } else if (jsonData.states && typeof jsonData.states === 'object') {
      // Object with states as keys (e.g., { "Alabama": [...], "California": [...] })
      requirements = []
      Object.keys(jsonData.states).forEach((state: string) => {
        const stateRequirements = jsonData.states[state]
        if (Array.isArray(stateRequirements)) {
          stateRequirements.forEach((item: any) => {
            requirements.push({
              licenseType: item.licenseType || item.LicenseType || '',
              bondAmount: item.bondAmount || item.BondAmount ? parseFloat(item.bondAmount || item.BondAmount) : undefined,
              isFixed: item.isFixed !== undefined ? item.isFixed : (item.IsFixed === 'true' || item.IsFixed === true),
              version: item.version || item.Version || '1.0',
              effectiveDate: item.effectiveDate || item.EffectiveDate,
              tierThresholds: item.tierThresholds || item.TierThresholds || undefined,
            })
          })
        }
      })
      requirements = requirements.filter((req: BondRequirement) => req.licenseType)
    }

    return requirements
  }

  // Save Draft
  const saveDraft = () => {
    if (isFinalized) {
      alert('This audit has been finalized and cannot be modified.')
      return
    }
    
    if (typeof window !== 'undefined' && clientId) {
      const draftData = {
        auditId,
        uploadedData,
        auditResults,
        summary,
        recommendations,
        isFinalized: false,
        savedAt: new Date().toISOString(),
      }
      localStorage.setItem(`bond_audit_${clientId}`, JSON.stringify(draftData))
      alert('Draft saved successfully!')
    }
  }

  // Save Audit History
  const saveAuditHistory = (entry: BondAuditHistory) => {
    if (typeof window !== 'undefined') {
      const history = JSON.parse(localStorage.getItem('bond_audit_history') || '[]')
      history.push(entry)
      localStorage.setItem('bond_audit_history', JSON.stringify(history))
    }
  }

  // Get Audit History
  const getAuditHistory = (): BondAuditHistory[] => {
    if (typeof window !== 'undefined') {
      const history = JSON.parse(localStorage.getItem('bond_audit_history') || '[]')
      return history.filter((entry: BondAuditHistory) => entry.clientId === clientId)
    }
    return []
  }

  // Process Audit - Uses your bond requirements structure
  const processAudit = async (records: BondRecord[]) => {
    setIsProcessing(true)
    setProcessingProgress(0)
    
    // Simulate processing progress
    const progressInterval = setInterval(() => {
      setProcessingProgress(prev => Math.min(prev + 10, 90))
    }, 100)

    try {
      const results: BondRecord[] = records.map((record, index) => {
        // Match requirement by license name (case-insensitive, flexible matching)
        const requirement = bondRequirements.find(r => {
          const reqName = (r.licenseName || r.licenseType || '').toLowerCase().trim()
          const recordName = record.licenseType.toLowerCase().trim()
          // Exact match or contains match
          return reqName === recordName || reqName.includes(recordName) || recordName.includes(reqName)
        })
        
        let required = 0
        let notes = 'No matching bond requirement found. Please verify license type.'
        
        if (requirement) {
          // Dynamically read metric value based on requirement's metric key
          let metricValue: number | undefined = undefined
          if (requirement.metric?.key) {
            // Read from the specific metric field
            metricValue = (record as any)[requirement.metric.key]
          }
          // Fallback to common metric fields for backward compatibility
          if (metricValue === undefined || metricValue === null) {
            metricValue = record.loan_volume_prior_year ?? 
                         record.loan_volume_prior_calendar_year ?? 
                         record.LoanVolume ?? 
                         record.total_assets_plus_unpaid_loans_prior_fy ??
                         record.sponsored_mlo_count_current_licensing_year ??
                         record.metric1Value
          }
          
          if (requirement.bond_logic_type === 'fixed' || (requirement.isFixed && requirement.bondAmount !== undefined)) {
            // Fixed bond amount
            required = requirement.bondAmount ?? 0
            notes = `Fixed bond requirement: $${required.toLocaleString()}`
            if (requirement.regulatory_notes) {
              notes += `. ${requirement.regulatory_notes}`
            }
            if (requirement.citations) {
              notes += ` Citations: ${requirement.citations}`
            }
          } else if ((requirement.bond_logic_type?.startsWith('tiered') || requirement.bond_logic_type === 'tiered') && requirement.tierThresholds && metricValue !== undefined) {
            // Tiered bond - handle all tiered types (tiered_loan_volume, tiered, tiered_mlo_count, etc.)
            // Find matching tier using min/max values from various tier structures
            // Support min_value/max_value (Minnesota style) and min/max (Missouri style) as well
            const matchingTier = requirement.tierThresholds.find(tier => {
              const min = (tier as any).min ?? (tier as any).min_value ?? tier.min_loan_volume ?? tier.min_volume ?? tier.min_base_amount ?? tier.min_mlo_count ?? tier.min ?? 0
              const max = (tier as any).max ?? (tier as any).max_value ?? tier.max_loan_volume ?? tier.max_volume ?? tier.max_base_amount ?? tier.max_mlo_count ?? tier.max ?? Infinity
              return metricValue! >= min && (max === null || max === undefined || metricValue! <= max)
            })
            
            if (matchingTier) {
              required = matchingTier.required_bond_amount ?? matchingTier.bondAmount ?? 0
              const minLabel = (matchingTier.min_loan_volume ?? matchingTier.min_volume ?? matchingTier.min_base_amount ?? matchingTier.min_mlo_count ?? matchingTier.min ?? 0) !== null && (matchingTier.min_loan_volume ?? matchingTier.min_volume ?? matchingTier.min_base_amount ?? matchingTier.min_mlo_count ?? matchingTier.min ?? 0) !== undefined 
                ? `$${(matchingTier.min_loan_volume ?? matchingTier.min_volume ?? matchingTier.min_base_amount ?? matchingTier.min_mlo_count ?? matchingTier.min ?? 0).toLocaleString()}` 
                : '$0'
              const maxValue = matchingTier ? (matchingTier.max_loan_volume ?? matchingTier.max_volume ?? matchingTier.max_base_amount ?? matchingTier.max_mlo_count ?? matchingTier.max) : undefined
              const maxLabel = maxValue === null || maxValue === undefined
                ? 'Unlimited'
                : `$${maxValue.toLocaleString()}`
              
              const metricLabel = requirement.metric?.label || 'metric value'
              notes = `Tiered bond: ${minLabel} - ${maxLabel} based on ${metricLabel} of $${metricValue.toLocaleString()}. Required bond: $${required.toLocaleString()}.`
              if (matchingTier.threshold_label) {
                notes = `Tiered bond: ${matchingTier.threshold_label} based on ${metricLabel} of $${metricValue.toLocaleString()}. Required bond: $${required.toLocaleString()}.`
              }
              if (requirement.regulatory_notes || matchingTier.regulatory_notes) {
                notes += ` ${requirement.regulatory_notes || matchingTier.regulatory_notes}`
              }
              if (requirement.citations || matchingTier.citations) {
                notes += ` Citations: ${requirement.citations || matchingTier.citations}`
              }
            } else {
              const metricLabel = requirement.metric?.label || 'metric value'
              notes = `${metricLabel} of $${metricValue.toLocaleString()} does not match any tier thresholds. Please verify the metric value.`
            }
          } else if (requirement.tierThresholds && metricValue === undefined) {
            const metricLabel = requirement.metric?.label || requirement.metric?.key || 'metric value'
            notes = `Tiered bond requires ${metricLabel} (${requirement.metric?.key || 'N/A'}) but none was provided.`
          } else if (requirement.bondAmount) {
            // Fallback to bondAmount if available
            required = requirement.bondAmount
            notes = `Fixed bond requirement: $${required.toLocaleString()}`
          }
        }
        
        const difference = record.currentBondAmount - required
        const status = record.status === 'Error' ? 'Error' : (required === 0 && !requirement ? 'Error' : (difference >= 0 ? 'Pass' : 'Fail'))
        
        return {
          ...record,
          requiredBondAmount: required,
          difference: difference,
          status: status,
          notes: notes
        }
      })

      clearInterval(progressInterval)
      setProcessingProgress(100)

      setAuditResults(results)
      
      // Calculate summary
      const passed = results.filter(r => r.status === 'Pass').length
      const failed = results.filter(r => r.status === 'Fail').length
      const errors = results.filter(r => r.status === 'Error').length
      const shortfalls = results.filter(r => r.difference && r.difference < 0).map(r => r.difference || 0)
      const largestShortfall = shortfalls.length > 0 ? Math.min(...shortfalls) : 0

      setSummary({
        passed,
        failed,
        errors,
        totalRecords: results.length,
        largestShortfall
      })

      // Generate recommendations
      const recs: Recommendation[] = results
        .filter(r => r.status === 'Fail' && r.difference && r.difference < 0)
        .map(r => {
          const shortfall = Math.abs(r.difference || 0)
          const priority: 'High' | 'Medium' | 'Low' = shortfall >= 50000 ? 'High' : shortfall >= 25000 ? 'Medium' : 'Low'
          return {
            licenseType: r.licenseType,
            currentAmount: r.currentBondAmount,
            requiredAmount: r.requiredBondAmount || 0,
            shortfall: r.difference || 0,
            recommendation: `Increase bond from $${r.currentBondAmount.toLocaleString()} to $${(r.requiredBondAmount || 0).toLocaleString()}. This is a shortfall of $${(r.difference || 0).toLocaleString()}.`,
            priority
          }
        })
        .sort((a, b) => a.shortfall - b.shortfall)

      setRecommendations(recs)
      setActiveView('results')
    } catch (error) {
      console.error('Error processing audit:', error)
      alert('Error processing audit. Please try again.')
    } finally {
      setIsProcessing(false)
      setProcessingProgress(0)
    }
  }

  // Finalize Audit
  const finalizeAudit = async () => {
    if (!summary || auditResults.length === 0) {
      alert('Please process the audit before finalizing.')
      return
    }

    if (!user) {
      alert('You must be logged in to finalize an audit.')
      return
    }

    const finalizedTimestamp = new Date().toISOString()
    const finalizedDate = new Date().toISOString().split('T')[0]
    const fileName = `State_License_Bond_Audit_${client?.name?.replace(/\s+/g, '_') || 'report'}_Finalized_${finalizedDate}.pdf`

    try {
      // Generate PDF
      await generatePDFReport()
      
      setIsFinalized(true)
      setFinalizedAt(finalizedTimestamp)
      
      // Save finalized audit
      if (typeof window !== 'undefined') {
        const finalizedData = {
          auditId,
          uploadedData,
          auditResults,
          summary,
          recommendations,
          isFinalized: true,
          finalizedAt: finalizedTimestamp,
          finalizedBy: `${user.firstName} ${user.lastName}`,
          finalizedByUserId: user.id,
          fileName,
        }
        localStorage.setItem(`bond_audit_${clientId}`, JSON.stringify(finalizedData))
        
        // Save to history
        const historyEntry: BondAuditHistory = {
          id: `history_${Date.now()}`,
          clientId,
          auditId,
          finalizedAt: finalizedTimestamp,
          finalizedBy: `${user.firstName} ${user.lastName}`,
          finalizedByUserId: user.id,
          fileName,
          summary,
          totalRecords: auditResults.length,
        }
        saveAuditHistory(historyEntry)
        
        // Save to client's audit files
        const auditFiles = JSON.parse(localStorage.getItem(`audit_files_${clientId}`) || '[]')
        auditFiles.push({
          id: `file_${Date.now()}`,
          name: fileName,
          type: 'Bond Audit',
          finalizedAt: finalizedTimestamp,
          size: 'N/A',
          path: `audits/${fileName}`,
        })
        localStorage.setItem(`audit_files_${clientId}`, JSON.stringify(auditFiles))
      }
      
      alert(`Audit finalized successfully!\n\nFinalized: ${new Date(finalizedTimestamp).toLocaleString()}\nFile: ${fileName}\n\nThe audit is now locked and cannot be modified.`)
    } catch (error) {
      console.error('Error finalizing audit:', error)
      alert('Error finalizing audit. Please try again.')
    }
  }

  // Edit Record
  const handleEditRecord = (recordId: string) => {
    if (isFinalized) {
      alert('This audit has been finalized and cannot be modified.')
      return
    }
    setEditingRecordId(recordId)
  }

  const handleSaveEdit = (updatedRecord: BondRecord) => {
    if (isFinalized) return
    
    setUploadedData(prev => prev.map(r => r.id === updatedRecord.id ? updatedRecord : r))
    setEditingRecordId(null)
    
    // Re-validate
    const errors = validateRecord(updatedRecord, uploadedData.findIndex(r => r.id === updatedRecord.id))
    setValidationErrors(prev => {
      const filtered = prev.filter(e => e.row !== uploadedData.findIndex(r => r.id === updatedRecord.id) + 1)
      return [...filtered, ...errors]
    })
  }

  const handleCancelEdit = () => {
    setEditingRecordId(null)
  }

  const handleAddRecord = () => {
    if (isFinalized) {
      alert('This audit has been finalized and cannot be modified.')
      return
    }
    
    const newRecord: BondRecord = {
      id: `record_${Date.now()}`,
      licenseType: '',
      currentBondAmount: 0,
    }
    setUploadedData(prev => [...prev, newRecord])
    setEditingRecordId(newRecord.id!)
  }

  const handleDeleteRecord = (recordId: string) => {
    if (isFinalized) {
      alert('This audit has been finalized and cannot be modified.')
      return
    }
    
    if (confirm('Are you sure you want to delete this record?')) {
      setUploadedData(prev => prev.filter(r => r.id !== recordId))
      setAuditResults(prev => prev.filter(r => r.id !== recordId))
    }
  }

  // Filtered and sorted results
  const getFilteredAndSortedResults = () => {
    let filtered = [...auditResults]
    
    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(r => 
        r.licenseType.toLowerCase().includes(searchTerm.toLowerCase())
      )
    }
    
    // Apply status filter
    if (statusFilter !== 'All') {
      filtered = filtered.filter(r => r.status === statusFilter)
    }
    
    // Apply sorting
    filtered.sort((a, b) => {
      let aVal: any, bVal: any
      
      switch (sortField) {
        case 'licenseType':
          aVal = a.licenseType.toLowerCase()
          bVal = b.licenseType.toLowerCase()
          break
        case 'currentBondAmount':
          aVal = a.currentBondAmount
          bVal = b.currentBondAmount
          break
        case 'requiredBondAmount':
          aVal = a.requiredBondAmount || 0
          bVal = b.requiredBondAmount || 0
          break
        case 'difference':
          aVal = a.difference || 0
          bVal = b.difference || 0
          break
        case 'status':
          aVal = a.status || ''
          bVal = b.status || ''
          break
        default:
          return 0
      }
      
      if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1
      if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1
      return 0
    })
    
    return filtered
  }

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(field)
      setSortDirection('asc')
    }
  }

  // Export to CSV
  const exportToCSV = () => {
    if (auditResults.length === 0) return

    const filteredResults = getFilteredAndSortedResults()
    const headers = ['License Type', 'Current', 'Required', 'Difference', 'Status', 'Notes']
    const rows = filteredResults.map(r => [
      r.licenseType,
      r.currentBondAmount.toString(),
      (r.requiredBondAmount || 0).toString(),
      (r.difference || 0).toString(),
      r.status || '',
      r.notes || ''
    ])

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `bond_audit_${client?.name || 'report'}_${new Date().toISOString().split('T')[0]}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  // Generate PDF Report
  const generatePDFReport = async () => {
    if (!summary || auditResults.length === 0) return

    const reportDate = new Date().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    })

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

    const htmlContent = `
      <div style="margin-bottom: 30px;">
        <div style="text-align: center; border-bottom: 3px solid #000; padding-bottom: 15px; margin-bottom: 30px;">
          <h1 style="font-size: 24pt; font-weight: bold; margin: 0 0 10px 0; text-transform: uppercase;">State License & Bond Audit</h1>
          <div style="font-size: 14pt; font-weight: normal; margin: 0;">${client?.name || 'Company Name'}</div>
        </div>

        <div style="text-align: right; font-size: 10pt; margin-bottom: 30px; color: #333;">
          <div><strong>Report Generated:</strong> ${reportDate}</div>
          ${finalizedAt ? `<div><strong>Finalized:</strong> ${new Date(finalizedAt).toLocaleString()}</div>` : ''}
        </div>

        <!-- Audit Summary -->
        <div style="margin-bottom: 30px;">
          <div style="font-size: 16pt; font-weight: bold; text-transform: uppercase; border-bottom: 2px solid #000; padding-bottom: 5px; margin-bottom: 15px;">Audit Summary</div>
          <div style="display: grid; grid-template-columns: repeat(5, 1fr); gap: 15px; margin-bottom: 30px;">
            <div style="text-align: center; padding: 15px; border: 2px solid #22c55e; background: #f0fdf4;">
              <div style="font-size: 24pt; font-weight: bold; color: #22c55e; margin-bottom: 5px;">${summary.passed}</div>
              <div style="font-size: 10pt; text-transform: uppercase;">Passed</div>
            </div>
            <div style="text-align: center; padding: 15px; border: 2px solid #ef4444; background: #fef2f2;">
              <div style="font-size: 24pt; font-weight: bold; color: #ef4444; margin-bottom: 5px;">${summary.failed}</div>
              <div style="font-size: 10pt; text-transform: uppercase;">Failed</div>
            </div>
            <div style="text-align: center; padding: 15px; border: 2px solid #eab308; background: #fefce8;">
              <div style="font-size: 24pt; font-weight: bold; color: #eab308; margin-bottom: 5px;">${summary.errors}</div>
              <div style="font-size: 10pt; text-transform: uppercase;">Errors</div>
            </div>
            <div style="text-align: center; padding: 15px; border: 2px solid #035F9E; background: #eff6ff;">
              <div style="font-size: 24pt; font-weight: bold; color: #035F9E; margin-bottom: 5px;">${summary.totalRecords}</div>
              <div style="font-size: 10pt; text-transform: uppercase;">Total Records</div>
            </div>
            <div style="text-align: center; padding: 15px; border: 2px solid #ef4444; background: #fef2f2;">
              <div style="font-size: 24pt; font-weight: bold; color: #ef4444; margin-bottom: 5px;">$${Math.abs(summary.largestShortfall).toLocaleString()}</div>
              <div style="font-size: 10pt; text-transform: uppercase;">Largest Shortfall</div>
            </div>
          </div>
        </div>

        <!-- Recommendations -->
        ${recommendations.length > 0 ? `
        <div style="margin-bottom: 30px;">
          <div style="font-size: 16pt; font-weight: bold; text-transform: uppercase; border-bottom: 2px solid #000; padding-bottom: 5px; margin-bottom: 15px;">
            <span style="color: #ef4444;">●</span> Recommendations
          </div>
          ${recommendations.map(rec => `
            <div style="margin-bottom: 15px; padding: 10px; background: #f9f9f9; border-left: 4px solid #ef4444;">
              <div style="font-weight: bold; margin-bottom: 5px;">${rec.licenseType}</div>
              <div style="font-size: 10pt;">${rec.recommendation}</div>
            </div>
          `).join('')}
        </div>
        ` : ''}

        <!-- Detailed Audit Report -->
        <div style="margin-bottom: 30px;">
          <div style="font-size: 16pt; font-weight: bold; text-transform: uppercase; border-bottom: 2px solid #000; padding-bottom: 5px; margin-bottom: 15px;">Detailed Audit Report</div>
          <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px;">
            <thead>
              <tr style="background: #f0f0f0; border-bottom: 2px solid #000;">
                <th style="padding: 10px; text-align: left; font-weight: bold; border: 1px solid #ddd;">LICENSE TYPE</th>
                <th style="padding: 10px; text-align: right; font-weight: bold; border: 1px solid #ddd;">CURRENT</th>
                <th style="padding: 10px; text-align: right; font-weight: bold; border: 1px solid #ddd;">REQUIRED</th>
                <th style="padding: 10px; text-align: right; font-weight: bold; border: 1px solid #ddd;">DIFFERENCE</th>
                <th style="padding: 10px; text-align: center; font-weight: bold; border: 1px solid #ddd;">STATUS</th>
                <th style="padding: 10px; text-align: left; font-weight: bold; border: 1px solid #ddd;">NOTES</th>
              </tr>
            </thead>
            <tbody>
              ${auditResults.map(result => `
                <tr style="border-bottom: 1px solid #ddd;">
                  <td style="padding: 8px; border: 1px solid #ddd;">${result.licenseType}</td>
                  <td style="padding: 8px; border: 1px solid #ddd; text-align: right;">$${result.currentBondAmount.toLocaleString()}</td>
                  <td style="padding: 8px; border: 1px solid #ddd; text-align: right;">$${(result.requiredBondAmount || 0).toLocaleString()}</td>
                  <td style="padding: 8px; border: 1px solid #ddd; text-align: right; color: ${(result.difference || 0) >= 0 ? '#22c55e' : '#ef4444'};">
                    $${(result.difference || 0).toLocaleString()}
                  </td>
                  <td style="padding: 8px; border: 1px solid #ddd; text-align: center;">
                    ${result.status === 'Pass' ? '✓ Pass' : result.status === 'Fail' ? '✗ Fail' : '⚠ Error'}
                  </td>
                  <td style="padding: 8px; border: 1px solid #ddd;">${(result.notes || '').replace(/"/g, '&quot;')}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `

    reportContainer.innerHTML = htmlContent
    document.body.appendChild(reportContainer)

    try {
      // Load logo if available - try branding logo first, then fallback to client.logo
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
          await new Promise<void>((resolve) => {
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
              } catch (e) {}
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
              } catch (e) {}
              resolve()
            }
          })
        } catch (e) {}
      }

      const canvas = await html2canvas(reportContainer, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
      })

      const imgData = canvas.toDataURL('image/png')
      const imgWidth = 7.0
      const imgHeight = (canvas.height * imgWidth) / canvas.width
      const pageHeight = 11.0 - 1.5
      const pageWidth = 8.5

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'in',
        format: 'letter',
      })

      const addHeaderFooter = (pdf: jsPDF, pageNumber: number, totalPages: number, title: string, logoDataUrl: string | null, pageWidth: number) => {
        pdf.setDrawColor(0, 0, 0)
        pdf.setLineWidth(0.003)
        pdf.line(0.75, 0.75, pageWidth - 0.75, 0.75)
        
        pdf.setFontSize(14)
        pdf.setFont('helvetica', 'bold')
        pdf.setTextColor(0, 0, 0)
        pdf.text(title, pageWidth / 2, 0.95, { align: 'center' })
        
        if (logoDataUrl) {
          try {
            const logoWidth = 0.8
            const logoHeight = 0.8
            const logoX = pageWidth - 0.75 - logoWidth
            const logoY = 0.75
            pdf.addImage(logoDataUrl, 'PNG', logoX, logoY, logoWidth, logoHeight)
          } catch (e) {}
        }
      }

      let heightLeft = imgHeight
      let position = 1.2

      addHeaderFooter(pdf, 1, 0, 'State License & Bond Audit', logoDataUrl, pageWidth)
      pdf.addImage(imgData, 'PNG', 0.75, position, imgWidth, imgHeight)
      heightLeft -= (pageHeight - position + 0.75)

      let pageNum = 1
      while (heightLeft > 0) {
        pdf.addPage()
        pageNum++
        addHeaderFooter(pdf, pageNum, 0, 'State License & Bond Audit', logoDataUrl, pageWidth)
        position = heightLeft - imgHeight + 0.75
        pdf.addImage(imgData, 'PNG', 0.75, 0.75, imgWidth, -heightLeft)
        heightLeft -= pageHeight
      }

      const totalPages = pdf.getNumberOfPages()
      for (let i = 1; i <= totalPages; i++) {
        pdf.setPage(i)
        pdf.setFontSize(9)
        pdf.setFont('helvetica', 'normal')
        pdf.setTextColor(100, 100, 100)
        pdf.text(`Page ${i} of ${totalPages}`, pageWidth / 2, 10.5, { align: 'center' })
      }

      document.body.removeChild(reportContainer)

      const fileName = finalizedAt 
        ? `State_License_Bond_Audit_${client?.name?.replace(/\s+/g, '_') || 'report'}_Finalized_${new Date(finalizedAt).toISOString().split('T')[0]}.pdf`
        : `State_License_Bond_Audit_${client?.name?.replace(/\s+/g, '_') || 'report'}_${new Date().toISOString().split('T')[0]}.pdf`
      pdf.save(fileName)
    } catch (error) {
      console.error('Error generating PDF:', error)
      if (document.body.contains(reportContainer)) {
        document.body.removeChild(reportContainer)
      }
      alert('Error generating PDF. Please try again.')
    }
  }

  const renderUploadView = () => (
    <div className="space-y-6">
      {/* CSV Upload */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md border-2 border-dashed border-gray-300 dark:border-gray-600 p-12">
        <div className="text-center">
          <FileSpreadsheet className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Upload Bond Data</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 mb-6 max-w-2xl mx-auto">
            Upload a CSV file to begin the audit. The file must contain <code className="bg-gray-100 dark:bg-gray-700 px-1 py-0.5 rounded">LicenseType</code> and <code className="bg-gray-100 dark:bg-gray-700 px-1 py-0.5 rounded">CurrentBondAmount</code>. 
            For tiered bonds, include the appropriate metric field based on the bond type:
            <ul className="list-disc list-inside mt-2 space-y-1">
              <li><code className="bg-gray-100 dark:bg-gray-700 px-1 py-0.5 rounded">loan_volume_prior_year</code> for loan volume-based tiers</li>
              <li><code className="bg-gray-100 dark:bg-gray-700 px-1 py-0.5 rounded">total_assets_plus_unpaid_loans_prior_fy</code> for asset-based tiers</li>
            </ul>
            The <code className="bg-gray-100 dark:bg-gray-700 px-1 py-0.5 rounded">LicenseType</code> should match the exact license name (e.g., &quot;Alabama Consumer Credit License&quot; or &quot;Arizona Mortgage Banker License&quot;).
          </p>
          
          <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-4 mb-6 w-full max-w-4xl mx-auto overflow-x-auto">
            <code className="text-xs text-gray-700 dark:text-gray-300 font-mono whitespace-nowrap">
              LicenseType,CurrentBondAmount,loan_volume_prior_year,loan_volume_prior_calendar_year,LoanVolume,loan_volume_prior_calendar_year_combination,loan_volume_prior_calendar_year_banker,loan_volume_prior_calendar_year_broker,loan_volume_prior_calendar_year_corr_lender,loan_volume_prior_calendar_year_lender,loan_volume_prior_calendar_year_dual,aggregate_loan_volume_prior_calendar_year,sponsored_mlo_count_current_licensing_year,total_assets_plus_unpaid_loans_prior_fy,loan_volume_brokered,loan_volume_funded,loan_volume_serviced,loan_volume,number_of_ny_applications,number_of_locations,metric_as_of_date,InternalNotes
            </code>
          </div>

          {!isClientViewer && (
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={downloadCSVTemplate}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
              >
                <FileDown className="w-4 h-4" />
                Download Template
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessing}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Upload className="w-5 h-5" />
                {isProcessing ? `Processing... ${processingProgress}%` : 'Select CSV File'}
              </button>
            </div>
          )}
          
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            onChange={handleFileUpload}
            className="hidden"
          />
        </div>
      </div>

      {/* Resume Draft */}
      {uploadedData.length > 0 && !isFinalized && (
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-blue-900 dark:text-blue-300">
                Draft found with {uploadedData.length} record(s)
              </p>
              <p className="text-xs text-blue-700 dark:text-blue-400 mt-1">
                Click &quot;Edit Data&quot; to continue working on your draft
              </p>
            </div>
            {!isClientViewer && (
              <button
                onClick={() => setActiveView('edit')}
                className="px-4 py-2 text-sm font-medium bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
              >
                Edit Data
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )

  const renderEditView = () => {
    if (isFinalized) {
      return (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-6 text-center">
          <Lock className="w-12 h-12 text-yellow-600 dark:text-yellow-400 mx-auto mb-4" />
          <p className="text-lg font-semibold text-yellow-900 dark:text-yellow-300 mb-2">
            This audit has been finalized
          </p>
          <p className="text-sm text-yellow-700 dark:text-yellow-400">
            Finalized: {finalizedAt ? new Date(finalizedAt).toLocaleString() : 'N/A'}
          </p>
          <button
            onClick={() => setActiveView('results')}
            className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
          >
            View Results
          </button>
        </div>
      )
    }

    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Edit Bond Data</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
              Review and edit uploaded data before processing the audit
            </p>
          </div>
          <div className="flex gap-2">
            {!isClientViewer && (
              <button
                onClick={saveDraft}
                className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
              >
                <Save className="w-4 h-4" />
                Save Draft
              </button>
            )}
            <button
              onClick={() => setActiveView('upload')}
              className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Upload
            </button>
          </div>
        </div>

        {/* Validation Errors Summary */}
        {validationErrors.length > 0 && (
          <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <AlertCircle className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
              <h3 className="font-semibold text-yellow-900 dark:text-yellow-300">
                Validation Issues ({validationErrors.length})
              </h3>
            </div>
            <div className="space-y-1 max-h-40 overflow-y-auto">
              {validationErrors.slice(0, 10).map((error, idx) => (
                <div key={idx} className="text-sm text-yellow-800 dark:text-yellow-300">
                  Row {error.row}, {error.field}: {error.message}
                </div>
              ))}
              {validationErrors.length > 10 && (
                <div className="text-sm text-yellow-700 dark:text-yellow-400 italic">
                  ... and {validationErrors.length - 10} more
                </div>
              )}
            </div>
          </div>
        )}

        {/* Data Table */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">
              Bond Records ({uploadedData.length})
            </h3>
            {!isClientViewer && (
              <button
                onClick={handleAddRecord}
                className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add Record
              </button>
            )}
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900/50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">License Type</th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">Current Bond</th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">Loan Volume (Prior Year)</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">Loan Volume Date</th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">Notes</th>
                  <th className="px-6 py-3 text-center text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {uploadedData.map((record) => (
                  editingRecordId === record.id ? (
                    <EditRecordRow
                      key={record.id}
                      record={record}
                      onSave={handleSaveEdit}
                      onCancel={handleCancelEdit}
                    />
                  ) : (
                    <tr key={record.id} className={record.validationErrors && record.validationErrors.length > 0 ? 'bg-yellow-50 dark:bg-yellow-900/10' : ''}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        {record.licenseType || <span className="text-red-500 italic">Required</span>}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900 dark:text-white">
                        ${record.currentBondAmount.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900 dark:text-white">
                        {(record.loan_volume_prior_year ?? record.metric1Value) ? `$${(record.loan_volume_prior_year ?? record.metric1Value ?? 0).toLocaleString()}` : '—'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-white">
                        {record.metric1AsOfDate || '—'}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400 max-w-xs truncate">
                        {record.internalNotes || '—'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        {!isClientViewer && (
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => handleEditRecord(record.id!)}
                              className="p-1.5 text-blue-600 hover:text-blue-800 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-colors"
                              title="Edit"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleDeleteRecord(record.id!)}
                              className="p-1.5 text-red-600 hover:text-red-800 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  )
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Process Audit Button */}
        {!isClientViewer && (
          <div className="flex justify-end">
            <button
              onClick={() => processAudit(uploadedData)}
              disabled={uploadedData.length === 0 || isProcessing}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
            {isProcessing ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Processing... {processingProgress}%
              </>
            ) : (
              <>
                <CheckCircle className="w-5 h-5" />
                Process Audit
              </>
            )}
            </button>
          </div>
        )}
      </div>
    )
  }

  const renderResultsView = () => {
    const filteredResults = getFilteredAndSortedResults()

    return (
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">State License & Bond Audit</h2>
              {isFinalized && finalizedAt && (
                <div className="flex items-center gap-2 px-3 py-1 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-md">
                  <Lock className="w-4 h-4 text-green-600 dark:text-green-400" />
                  <span className="text-sm font-medium text-green-700 dark:text-green-300">
                    Finalized: {new Date(finalizedAt).toLocaleString()}
                  </span>
                </div>
              )}
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{client?.name}</p>
          </div>
          <div className="flex gap-2">
            {!isFinalized && (
              <button
                onClick={finalizeAudit}
                className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition-colors text-sm font-medium"
              >
                <CheckCircle className="w-4 h-4" />
                Finalize Audit
              </button>
            )}
            <button
              onClick={() => setShowHistoryModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors text-sm font-medium"
            >
              <History className="w-4 h-4" />
              History
            </button>
            <button
              onClick={exportToCSV}
              className="inline-flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors text-sm font-medium"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Export CSV
            </button>
            <button
              onClick={generatePDFReport}
              disabled={!isFinalized}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg transition-colors text-sm font-medium ${
                isFinalized
                  ? 'bg-[#035F9E] hover:bg-blue-700 text-white'
                  : 'bg-gray-300 dark:bg-gray-600 text-gray-500 dark:text-gray-400 cursor-not-allowed'
              }`}
              title={!isFinalized ? 'Please finalize the audit before downloading PDF' : 'Download PDF'}
            >
              <Download className="w-4 h-4" />
              Download PDF
            </button>
          </div>
        </div>

        {/* Audit Summary Cards */}
        {summary && (
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="bg-green-50 dark:bg-green-900/20 border-2 border-green-500 rounded-lg p-4 text-center">
              <div className="text-3xl font-bold text-green-600 dark:text-green-400 mb-1">{summary.passed}</div>
              <div className="text-sm font-semibold text-green-700 dark:text-green-300 uppercase">Passed</div>
            </div>
            <div className="bg-red-50 dark:bg-red-900/20 border-2 border-red-500 rounded-lg p-4 text-center">
              <div className="text-3xl font-bold text-red-600 dark:text-red-400 mb-1">{summary.failed}</div>
              <div className="text-sm font-semibold text-red-700 dark:text-red-300 uppercase">Failed</div>
            </div>
            <div className="bg-yellow-50 dark:bg-yellow-900/20 border-2 border-yellow-500 rounded-lg p-4 text-center">
              <div className="text-3xl font-bold text-yellow-600 dark:text-yellow-400 mb-1">{summary.errors}</div>
              <div className="text-sm font-semibold text-yellow-700 dark:text-yellow-300 uppercase">Errors</div>
            </div>
            <div className="bg-blue-50 dark:bg-blue-900/20 border-2 border-blue-500 rounded-lg p-4 text-center">
              <div className="text-3xl font-bold text-blue-600 dark:text-blue-400 mb-1">{summary.totalRecords}</div>
              <div className="text-sm font-semibold text-blue-700 dark:text-blue-300 uppercase">Total Records</div>
            </div>
            <div className="bg-red-50 dark:bg-red-900/20 border-2 border-red-500 rounded-lg p-4 text-center">
              <div className="text-3xl font-bold text-red-600 dark:text-red-400 mb-1">
                ${Math.abs(summary.largestShortfall).toLocaleString()}
              </div>
              <div className="text-sm font-semibold text-red-700 dark:text-red-300 uppercase">Largest Shortfall</div>
            </div>
          </div>
        )}

        {/* Recommendations */}
        {recommendations.length > 0 && (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
            <div className="flex items-center gap-2 mb-4">
              <AlertCircle className="w-5 h-5 text-red-500" />
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">Recommendations</h3>
            </div>
            <div className="space-y-3">
              {recommendations.map((rec, index) => (
                <div key={index} className={`border-l-4 pl-4 py-2 rounded-r ${
                  rec.priority === 'High' ? 'border-red-500 bg-red-50 dark:bg-red-900/10' :
                  rec.priority === 'Medium' ? 'border-orange-500 bg-orange-50 dark:bg-orange-900/10' :
                  'border-yellow-500 bg-yellow-50 dark:bg-yellow-900/10'
                }`}>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="font-semibold text-gray-900 dark:text-white mb-1">{rec.licenseType}</div>
                      <div className="text-sm text-gray-700 dark:text-gray-300">{rec.recommendation}</div>
                    </div>
                    <span className={`ml-4 px-2 py-1 text-xs font-semibold rounded ${
                      rec.priority === 'High' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300' :
                      rec.priority === 'Medium' ? 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300' :
                      'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
                    }`}>
                      {rec.priority} Priority
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Filters and Search */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search license types..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-gray-500" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
              >
                <option value="All">All Status</option>
                <option value="Pass">Pass</option>
                <option value="Fail">Fail</option>
                <option value="Error">Error</option>
              </select>
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">
              Showing {filteredResults.length} of {auditResults.length} records
            </div>
          </div>
        </div>

        {/* Detailed Audit Report Table */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">Detailed Audit Report</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900/50">
                <tr>
                  <th 
                    className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800"
                    onClick={() => handleSort('licenseType')}
                  >
                    <div className="flex items-center gap-1">
                      LICENSE TYPE
                      {sortField === 'licenseType' && (
                        sortDirection === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />
                      )}
                    </div>
                  </th>
                  <th 
                    className="px-6 py-3 text-right text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800"
                    onClick={() => handleSort('currentBondAmount')}
                  >
                    <div className="flex items-center justify-end gap-1">
                      CURRENT
                      {sortField === 'currentBondAmount' && (
                        sortDirection === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />
                      )}
                    </div>
                  </th>
                  <th 
                    className="px-6 py-3 text-right text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800"
                    onClick={() => handleSort('requiredBondAmount')}
                  >
                    <div className="flex items-center justify-end gap-1">
                      REQUIRED
                      {sortField === 'requiredBondAmount' && (
                        sortDirection === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />
                      )}
                    </div>
                  </th>
                  <th 
                    className="px-6 py-3 text-right text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800"
                    onClick={() => handleSort('difference')}
                  >
                    <div className="flex items-center justify-end gap-1">
                      DIFFERENCE
                      {sortField === 'difference' && (
                        sortDirection === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />
                      )}
                    </div>
                  </th>
                  <th 
                    className="px-6 py-3 text-center text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800"
                    onClick={() => handleSort('status')}
                  >
                    <div className="flex items-center justify-center gap-1">
                      STATUS
                      {sortField === 'status' && (
                        sortDirection === 'asc' ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />
                      )}
                    </div>
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider">
                    NOTES
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {filteredResults.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-sm text-gray-500 dark:text-gray-400">
                      No records match your filters
                    </td>
                  </tr>
                ) : (
                  filteredResults.map((result, index) => (
                    <tr key={result.id || index} className="hover:bg-gray-50 dark:hover:bg-gray-700/50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                        {result.licenseType}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900 dark:text-white">
                        ${result.currentBondAmount.toLocaleString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-right text-gray-900 dark:text-white">
                        ${(result.requiredBondAmount || 0).toLocaleString()}
                      </td>
                      <td className={`px-6 py-4 whitespace-nowrap text-sm text-right font-semibold ${
                        (result.difference || 0) >= 0 
                          ? 'text-green-600 dark:text-green-400' 
                          : 'text-red-600 dark:text-red-400'
                      }`}>
                        ${(result.difference || 0).toLocaleString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        {result.status === 'Pass' ? (
                          <CheckCircle2 className="w-5 h-5 text-green-500 mx-auto" />
                        ) : result.status === 'Fail' ? (
                          <XCircle className="w-5 h-5 text-red-500 mx-auto" />
                        ) : (
                          <AlertCircle className="w-5 h-5 text-yellow-500 mx-auto" />
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400 max-w-md">
                        {result.notes || '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Start New Audit Button */}
        {!isFinalized && (
          <div className="text-center">
            <button
              onClick={() => {
                setActiveView('upload')
                setUploadedData([])
                setAuditResults([])
                setSummary(null)
                setRecommendations([])
                setValidationErrors([])
                if (fileInputRef.current) {
                  fileInputRef.current.value = ''
                }
              }}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#035F9E] hover:bg-blue-700 text-white rounded-lg transition-colors font-medium"
            >
              <ArrowLeft className="w-5 h-5" />
              Start New Audit
            </button>
          </div>
        )}
      </div>
    )
  }

  // Edit Record Row Component
  const EditRecordRow = ({ record, onSave, onCancel }: { record: BondRecord, onSave: (record: BondRecord) => void, onCancel: () => void }) => {
    const [editedRecord, setEditedRecord] = useState<BondRecord>({ ...record })

    return (
      <tr className="bg-blue-50 dark:bg-blue-900/20">
        <td className="px-6 py-4">
          <input
            type="text"
            value={editedRecord.licenseType}
            onChange={(e) => setEditedRecord({ ...editedRecord, licenseType: e.target.value })}
            className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            placeholder="License Type"
          />
        </td>
        <td className="px-6 py-4">
          <input
            type="number"
            value={editedRecord.currentBondAmount}
            onChange={(e) => setEditedRecord({ ...editedRecord, currentBondAmount: parseFloat(e.target.value) || 0 })}
            className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white text-right"
            placeholder="0"
          />
        </td>
        <td className="px-6 py-4">
          <input
            type="number"
            value={editedRecord.loan_volume_prior_year ?? editedRecord.metric1Value ?? ''}
            onChange={(e) => {
              const value = e.target.value ? parseFloat(e.target.value) : undefined
              setEditedRecord({ 
                ...editedRecord, 
                loan_volume_prior_year: value,
                metric1Value: value // Keep both in sync
              })
            }}
            className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white text-right"
            placeholder="Loan volume (USD)"
          />
        </td>
        <td className="px-6 py-4">
          <input
            type="date"
            value={editedRecord.metric1AsOfDate || ''}
            onChange={(e) => setEditedRecord({ ...editedRecord, metric1AsOfDate: e.target.value })}
            className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
          />
        </td>
        <td className="px-6 py-4">
          <input
            type="text"
            value={editedRecord.internalNotes || ''}
            onChange={(e) => setEditedRecord({ ...editedRecord, internalNotes: e.target.value })}
            className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded focus:ring-2 focus:ring-blue-500 dark:bg-gray-700 dark:text-white"
            placeholder="Internal notes"
          />
        </td>
        <td className="px-6 py-4 whitespace-nowrap text-center">
          <div className="flex items-center justify-center gap-2">
            <button
              onClick={() => onSave(editedRecord)}
              className="p-1.5 text-green-600 hover:text-green-800 hover:bg-green-50 dark:hover:bg-green-900/20 rounded transition-colors"
              title="Save"
            >
              <CheckCircle className="w-4 h-4" />
            </button>
            <button
              onClick={onCancel}
              className="p-1.5 text-red-600 hover:text-red-800 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition-colors"
              title="Cancel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </td>
      </tr>
    )
  }

  // History Modal
  const renderHistoryModal = () => {
    const history = getAuditHistory()

    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
          <div className="p-6 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">Audit History</h3>
              <button
                onClick={() => setShowHistoryModal(false)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
          </div>
          <div className="p-6">
            {history.length === 0 ? (
              <div className="text-center py-12">
                <History className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600 dark:text-gray-400">No audit history found</p>
              </div>
            ) : (
              <div className="space-y-4">
                {history.map((entry) => (
                  <div key={entry.id} className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="font-semibold text-gray-900 dark:text-white mb-1">{entry.fileName}</div>
                        <div className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
                          <div>Finalized: {new Date(entry.finalizedAt).toLocaleString()}</div>
                          <div>By: {entry.finalizedBy}</div>
                          <div className="flex items-center gap-4 mt-2">
                            <span className="text-green-600 dark:text-green-400">Passed: {entry.summary.passed}</span>
                            <span className="text-red-600 dark:text-red-400">Failed: {entry.summary.failed}</span>
                            <span>Total: {entry.totalRecords}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto">
      {/* Navigation Tabs */}
      <div className="mb-6 border-b border-gray-200 dark:border-gray-700">
        <nav className="flex gap-6 text-sm">
          <button
            onClick={() => setActiveView('upload')}
            className={`pb-2 border-b-2 transition-colors ${
              activeView === 'upload'
                ? 'border-[#035F9E] text-[#035F9E] dark:text-blue-400 font-semibold'
                : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            Upload
          </button>
          {uploadedData.length > 0 && (
            <button
              onClick={() => setActiveView('edit')}
              className={`pb-2 border-b-2 transition-colors ${
                activeView === 'edit'
                  ? 'border-[#035F9E] text-[#035F9E] dark:text-blue-400 font-semibold'
                  : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              Edit Data
            </button>
          )}
          {auditResults.length > 0 && (
            <button
              onClick={() => setActiveView('results')}
              className={`pb-2 border-b-2 transition-colors ${
                activeView === 'results'
                  ? 'border-[#035F9E] text-[#035F9E] dark:text-blue-400 font-semibold'
                  : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              Results
            </button>
          )}
        </nav>
      </div>

      {/* Main Content */}
      {activeView === 'upload' && renderUploadView()}
      {activeView === 'edit' && renderEditView()}
      {activeView === 'results' && renderResultsView()}

      {/* History Modal */}
      {showHistoryModal && renderHistoryModal()}
    </div>
  )
}
