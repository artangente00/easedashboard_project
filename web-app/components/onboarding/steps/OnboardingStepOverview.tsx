'use client'

import { useState, useEffect } from 'react'

interface OnboardingStepOverviewProps {
  clientId: string | null
  data?: any
  onChange: (data: any) => void
  onNext?: () => void
}

const ENTITY_TYPES = [
  'Corporation',
  'LLC',
  'Partnership',
  'Sole Proprietorship',
  'Other',
]

const NMLS_STATUS_OPTIONS = [
  { value: 'active', label: 'Active — company has an NMLS ID' },
  { value: 'pending', label: 'Pending — application in progress' },
  { value: 'not_filed', label: 'Not yet filed' },
]

const CATEGORY_OPTIONS = [
  { value: '', label: 'Select category…' },
  { value: 'broker', label: 'Broker' },
  { value: 'lender', label: 'Lender' },
  { value: 'servicer', label: 'Servicer' },
  { value: 'other', label: 'Other' },
]

const US_STATES = [
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA',
  'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
  'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
  'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC',
  'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY',
  'DC', 'PR',
]

const MONTHS = [
  { value: '1', label: 'January' },
  { value: '2', label: 'February' },
  { value: '3', label: 'March' },
  { value: '4', label: 'April' },
  { value: '5', label: 'May' },
  { value: '6', label: 'June' },
  { value: '7', label: 'July' },
  { value: '8', label: 'August' },
  { value: '9', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' },
]

const DAYS = Array.from({ length: 31 }, (_, i) => i + 1)

export default function OnboardingStepOverview({
  clientId,
  data,
  onChange,
}: OnboardingStepOverviewProps) {
  const [formData, setFormData] = useState({
    legalName: data?.legalName || '',
    entityType: data?.entityType || '',
    stateOfFormation: data?.stateOfFormation || '',
    dateOfFormation: data?.dateOfFormation || '',
    fiscalYearEndMonth: data?.fiscalYearEndMonth || '',
    fiscalYearEndDay: data?.fiscalYearEndDay || '',
    ein: data?.ein || '',
    dbaName: data?.dbaName || '',
    category: data?.category || '',
    nmlsStatus: data?.nmlsStatus || 'active',
    nmlsId: data?.nmlsId || '',
    streetAddress: data?.streetAddress || '',
    city: data?.city || '',
    state: data?.state || '',
    zipCode: data?.zipCode || '',
    county: data?.county || '',
  })

  const [errors, setErrors] = useState<Record<string, string>>({})
  // Tracks which fields the user has interacted with (focused + blurred).
  // Used to defer "X is required" messages until after the user has had a
  // chance to type. Prevents the wall-of-red on initial step load.
  const [touched, setTouched] = useState<Record<string, boolean>>({})

  const markTouched = (field: string) => {
    setTouched(prev => (prev[field] ? prev : { ...prev, [field]: true }))
  }
  // Helper for error rendering: only show the message after the field has
  // been touched OR after a parent submit forces a full validation pass.
  const showError = (field: string): string | undefined =>
    touched[field] ? errors[field] : undefined
  const [isLookingUpZip, setIsLookingUpZip] = useState(false)

  useEffect(() => {
    if (data) {
      const newFormData = {
        legalName: data.legalName || '',
        entityType: data.entityType || '',
        stateOfFormation: data.stateOfFormation || '',
        dateOfFormation: data.dateOfFormation || '',
        fiscalYearEndMonth: data.fiscalYearEndMonth || '',
        fiscalYearEndDay: data.fiscalYearEndDay || '',
        ein: data.ein || '',
        dbaName: data.dbaName || '',
        category: data.category || '',
        nmlsStatus: data.nmlsStatus || 'active',
        nmlsId: data.nmlsId || '',
        streetAddress: data.streetAddress || '',
        city: data.city || '',
        state: data.state || '',
        zipCode: data.zipCode || '',
        county: data.county || '',
      }
      // Only update if data actually changed
      if (JSON.stringify(newFormData) !== JSON.stringify(formData)) {
        console.log('📝 Overview data loaded:', newFormData)
        setFormData(newFormData)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data])

  const handleChange = (field: string, value: string) => {
    const newData = { ...formData, [field]: value }
    setFormData(newData)
    markTouched(field)
    setErrors({})
    onChange(newData)
  }

  const handleZipCodeChange = async (zipCode: string) => {
    handleChange('zipCode', zipCode)

    // Lookup ZIP code if it's 5 digits
    const cleanZip = zipCode.replace(/\D/g, '').substring(0, 5)
    if (cleanZip.length === 5) {
      setIsLookingUpZip(true)
      try {
        const response = await fetch(`/api/zipcode-lookup?zip=${cleanZip}`)
        if (response.ok) {
          const data = await response.json()
          // Use functional setState so we patch the LATEST form state, not
          // the snapshot captured when the user typed the ZIP. Without this,
          // dropdowns the user touched while the lookup was in flight (e.g.
          // Category, State of Formation) get clobbered back to empty —
          // F-003 in the walkthrough.
          setFormData(prev => {
            const next = {
              ...prev,
              zipCode: cleanZip,
              city: data.city || prev.city,
              state: data.stateAbbreviation || data.state || prev.state,
              county: data.county || prev.county,
            }
            onChange(next)
            return next
          })
        } else {
          // ZIP code not found, but still update the ZIP code field
          console.warn('ZIP code lookup failed:', await response.text())
        }
      } catch (error) {
        console.error('Error looking up ZIP code:', error)
      } finally {
        setIsLookingUpZip(false)
      }
    }
  }

  const validate = () => {
    const newErrors: Record<string, string> = {}
    if (!formData.legalName.trim()) {
      newErrors.legalName = 'Legal name is required'
    }
    if (!formData.entityType) {
      newErrors.entityType = 'Entity type is required'
    }
    if (!formData.stateOfFormation) {
      newErrors.stateOfFormation = 'State of formation is required'
    }
    if (!formData.dateOfFormation) {
      newErrors.dateOfFormation = 'Date of formation is required'
    }
    // NMLS ID is only required when the company already has one filed.
    if (formData.nmlsStatus === 'active' && !formData.nmlsId.trim()) {
      newErrors.nmlsId = 'NMLS ID is required for active NMLS status'
    }
    // Address fields are required
    if (!formData.streetAddress.trim()) {
      newErrors.streetAddress = 'Street address is required'
    }
    if (!formData.city.trim()) {
      newErrors.city = 'City is required'
    }
    if (!formData.state) {
      newErrors.state = 'State is required'
    }
    if (!formData.zipCode.trim()) {
      newErrors.zipCode = 'ZIP code is required'
    }
    if (!formData.county.trim()) {
      newErrors.county = 'County is required'
    }
    // Only surface error messages for fields the user has touched. Keeps
    // the form quiet on first paint instead of throwing up a wall of red
    // (F-002). validate() still returns the true validity, so the parent
    // wizard can use it to gate Next without seeing only-touched errors.
    const visibleErrors = Object.fromEntries(
      Object.entries(newErrors).filter(([k]) => touched[k])
    )
    setErrors(visibleErrors)
    return Object.keys(newErrors).length === 0
  }

  // Don't run validate() on mount — that paints every required field red
  // before the user has typed anything (F-002 in the walkthrough).
  // Instead, gate error rendering on `touched` so messages only appear
  // after the user has interacted with the field.
  // Live re-validation on every keystroke is preserved, but errors for an
  // untouched field are hidden in the JSX below.
  useEffect(() => {
    if (Object.keys(touched).length > 0) {
      validate()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData])

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          Company Overview
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Provide basic information about the company.
        </p>
      </div>

      <div className="space-y-4">
        {/* Row 1: Legal Name (wider) | Entity Type (narrower) | NMLS ID */}
        <div className="grid grid-cols-12 gap-4">
          <div className="col-span-5">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Legal Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.legalName}
              onChange={(e) => handleChange('legalName', e.target.value)}
              placeholder="ABC Mortgage Company, Inc."
              className={`w-full h-10 px-4 border rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white ${
                errors.legalName
                  ? 'border-red-500'
                  : 'border-gray-300 dark:border-gray-600'
              }`}
            />
            {errors.legalName && (
              <p className="mt-1 text-sm text-red-500">{errors.legalName}</p>
            )}
          </div>

          <div className="col-span-3">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Entity Type <span className="text-red-500">*</span>
            </label>
            <select
              value={formData.entityType}
              onChange={(e) => handleChange('entityType', e.target.value)}
              className={`w-full h-10 px-4 border rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white ${
                errors.entityType
                  ? 'border-red-500'
                  : 'border-gray-300 dark:border-gray-600'
              }`}
            >
              <option value="">Select entity type</option>
              {ENTITY_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
            {errors.entityType && (
              <p className="mt-1 text-sm text-red-500">{errors.entityType}</p>
            )}
          </div>

          <div className="col-span-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              NMLS Status {formData.nmlsStatus === 'active' && (
                <span className="text-red-500">*</span>
              )}
            </label>
            <div className="flex gap-2">
              <select
                value={formData.nmlsStatus}
                onChange={(e) => handleChange('nmlsStatus', e.target.value)}
                className="h-10 px-3 border border-gray-300 dark:border-gray-600 rounded-lg dark:bg-gray-700 dark:text-white text-sm"
              >
                {NMLS_STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={formData.nmlsId}
                onChange={(e) => handleChange('nmlsId', e.target.value)}
                placeholder={
                  formData.nmlsStatus === 'active' ? '12345' : 'N/A'
                }
                disabled={formData.nmlsStatus === 'not_filed'}
                className={`flex-1 h-10 px-4 border rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white disabled:opacity-50 disabled:bg-gray-100 ${
                  errors.nmlsId
                    ? 'border-red-500'
                    : 'border-gray-300 dark:border-gray-600'
                }`}
              />
            </div>
            {errors.nmlsId && (
              <p className="mt-1 text-sm text-red-500">{errors.nmlsId}</p>
            )}
          </div>
        </div>

        {/* Row: EIN | DBA Name | Category */}
        <div className="grid grid-cols-12 gap-4">
          <div className="col-span-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              EIN
            </label>
            <input
              type="text"
              value={formData.ein}
              onChange={(e) => handleChange('ein', e.target.value)}
              placeholder="12-3456789"
              className="w-full h-10 px-4 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            />
          </div>
          <div className="col-span-5">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              DBA Name
            </label>
            <input
              type="text"
              value={formData.dbaName}
              onChange={(e) => handleChange('dbaName', e.target.value)}
              placeholder="Primary DBA (optional)"
              className="w-full h-10 px-4 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            />
          </div>
          <div className="col-span-3">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Category
            </label>
            <select
              value={formData.category}
              onChange={(e) => handleChange('category', e.target.value)}
              className="w-full h-10 px-4 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            >
              {CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Address Section */}
        <div className="space-y-4 pt-2 border-t border-gray-200 dark:border-gray-700">
          <h4 className="text-sm font-semibold text-gray-900 dark:text-white">Address</h4>
          
          {/* Street Address */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Street Address <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.streetAddress}
              onChange={(e) => handleChange('streetAddress', e.target.value)}
              placeholder="123 Main Street"
              autoComplete="street-address"
              className={`w-full h-10 px-4 border rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white ${
                errors.streetAddress
                  ? 'border-red-500'
                  : 'border-gray-300 dark:border-gray-600'
              }`}
            />
            {errors.streetAddress && (
              <p className="mt-1 text-sm text-red-500">{errors.streetAddress}</p>
            )}
          </div>

          {/* City, State, ZIP Code, County */}
          <div className="grid grid-cols-12 gap-4">
            <div className="col-span-4">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                City <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.city}
                onChange={(e) => handleChange('city', e.target.value)}
                placeholder="City"
                className={`w-full h-10 px-4 border rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white ${
                  errors.city
                    ? 'border-red-500'
                    : 'border-gray-300 dark:border-gray-600'
                }`}
              />
              {errors.city && (
                <p className="mt-1 text-sm text-red-500">{errors.city}</p>
              )}
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                State <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.state}
                onChange={(e) => handleChange('state', e.target.value)}
                className={`w-full h-10 px-4 border rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white ${
                  errors.state
                    ? 'border-red-500'
                    : 'border-gray-300 dark:border-gray-600'
                }`}
              >
                <option value="">Select...</option>
                {US_STATES.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>
              {errors.state && (
                <p className="mt-1 text-sm text-red-500">{errors.state}</p>
              )}
            </div>

            <div className="col-span-3">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                ZIP Code <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={formData.zipCode}
                  onChange={(e) => handleZipCodeChange(e.target.value)}
                  placeholder="12345"
                  maxLength={5}
                  className={`w-full h-10 px-4 border rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white ${
                    errors.zipCode
                      ? 'border-red-500'
                      : 'border-gray-300 dark:border-gray-600'
                  }`}
                />
                {isLookingUpZip && (
                  <div className="absolute right-3 top-2.5">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-[#035F9E]"></div>
                  </div>
                )}
              </div>
              {errors.zipCode && (
                <p className="mt-1 text-sm text-red-500">{errors.zipCode}</p>
              )}
            </div>

            <div className="col-span-3">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                County <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.county}
                onChange={(e) => handleChange('county', e.target.value)}
                placeholder="Auto-filled from ZIP"
                readOnly
                className={`w-full h-10 px-4 border rounded-lg bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-400 cursor-not-allowed ${
                  errors.county
                    ? 'border-red-500'
                    : 'border-gray-300 dark:border-gray-600'
                }`}
              />
              {errors.county && (
                <p className="mt-1 text-sm text-red-500">{errors.county}</p>
              )}
            </div>
          </div>
        </div>

        {/* Row 2: State of Formation | Date of Formation */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              State of Formation <span className="text-red-500">*</span>
            </label>
            <select
              value={formData.stateOfFormation}
              onChange={(e) => handleChange('stateOfFormation', e.target.value)}
              className={`w-full h-10 px-4 border rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white ${
                errors.stateOfFormation
                  ? 'border-red-500'
                  : 'border-gray-300 dark:border-gray-600'
              }`}
            >
              <option value="">Select state</option>
              {US_STATES.map((state) => (
                <option key={state} value={state}>
                  {state}
                </option>
              ))}
            </select>
            {errors.stateOfFormation && (
              <p className="mt-1 text-sm text-red-500">{errors.stateOfFormation}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Date of Formation <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              required
              value={formData.dateOfFormation}
              onChange={(e) => handleChange('dateOfFormation', e.target.value)}
              onBlur={(e) => {
                if (!e.target.value) {
                  setErrors({ ...errors, dateOfFormation: 'Date of formation is required' })
                } else {
                  const newErrors = { ...errors }
                  delete newErrors.dateOfFormation
                  setErrors(newErrors)
                }
              }}
              onInvalid={(e) => {
                e.preventDefault()
                if (!formData.dateOfFormation) {
                  setErrors({ ...errors, dateOfFormation: 'Date of formation is required' })
                }
              }}
              className={`w-full h-10 px-4 border rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white ${
                errors.dateOfFormation
                  ? 'border-red-500'
                  : 'border-gray-300 dark:border-gray-600'
              }`}
            />
            {errors.dateOfFormation && (
              <p className="mt-1 text-sm text-red-500">{errors.dateOfFormation}</p>
            )}
          </div>
        </div>

        {/* Row 3: Fiscal Year End Month | Fiscal Year End Day */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Fiscal Year End Month
            </label>
            <select
              value={formData.fiscalYearEndMonth}
              onChange={(e) => handleChange('fiscalYearEndMonth', e.target.value)}
              className={`w-full h-10 px-4 border rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white ${
                errors.fiscalYearEndMonth
                  ? 'border-red-500'
                  : 'border-gray-300 dark:border-gray-600'
              }`}
            >
              <option value="">Select...</option>
              {MONTHS.map((month) => (
                <option key={month.value} value={month.value}>
                  {month.label}
                </option>
              ))}
            </select>
            {errors.fiscalYearEndMonth && (
              <p className="mt-1 text-sm text-red-500">{errors.fiscalYearEndMonth}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Fiscal Year End Day
            </label>
            <select
              value={formData.fiscalYearEndDay}
              onChange={(e) => handleChange('fiscalYearEndDay', e.target.value)}
              className={`w-full h-10 px-4 border rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white ${
                errors.fiscalYearEndDay
                  ? 'border-red-500'
                  : 'border-gray-300 dark:border-gray-600'
              }`}
            >
              <option value="">Select...</option>
              {DAYS.map((day) => (
                <option key={day} value={day.toString()}>
                  {day}
                </option>
              ))}
            </select>
            {errors.fiscalYearEndDay && (
              <p className="mt-1 text-sm text-red-500">{errors.fiscalYearEndDay}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

