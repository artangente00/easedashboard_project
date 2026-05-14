'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'

interface OnboardingStepHeadquartersProps {
  clientId: string | null
  data?: any
  onChange: (data: any) => void
  onNext?: () => void
}

// Shape of the company address as it lives in onboardingData.overview.
// The wizard injects this onto the data prop so we can offer "Same as
// company address" without making this step fetch the overview itself.
interface CompanyAddress {
  streetAddress?: string
  city?: string
  state?: string
  zipCode?: string
}

type HQ = {
  id?: string
  name: string
  address: string
  city: string
  state: string
  zipCode: string
  phone: string
  email: string
  nmlsBranchId: string
  isActive: boolean
}

const EMPTY_HQ: HQ = {
  name: 'Headquarters',
  address: '',
  city: '',
  state: '',
  zipCode: '',
  phone: '',
  email: '',
  nmlsBranchId: '',
  isActive: true,
}

const US_STATES = [
  'AL','AK','AZ','AR','CA','CO','CT','DE','FL','GA','HI','ID','IL','IN','IA',
  'KS','KY','LA','ME','MD','MA','MI','MN','MS','MO','MT','NE','NV','NH','NJ',
  'NM','NY','NC','ND','OH','OK','OR','PA','RI','SC','SD','TN','TX','UT','VT',
  'VA','WA','WV','WI','WY','DC','PR',
]

function normalize(h: any): HQ {
  return {
    id: h?.id,
    name: h?.name || 'Headquarters',
    address: h?.address || '',
    city: h?.city || '',
    state: h?.state || '',
    zipCode: h?.zipCode || h?.zip_code || '',
    phone: h?.phone || '',
    email: h?.email || '',
    nmlsBranchId: h?.nmlsBranchId || h?.nmls_branch_id || '',
    isActive: h?.isActive !== false,
  }
}

export default function OnboardingStepHeadquarters({
  data,
  onChange,
}: OnboardingStepHeadquartersProps) {
  const [hq, setHq] = useState<HQ>(() =>
    normalize((data?.headquarters || [])[0] || {}),
  )
  // F-005: touched-aware error rendering, mirroring Step 2 (Overview). Required-
  // field errors only surface after the user has interacted with the field —
  // no wall of red on initial load.
  const [touched, setTouched] = useState<Record<string, boolean>>({})

  const markTouched = (field: keyof HQ) => {
    setTouched((prev) => (prev[field as string] ? prev : { ...prev, [field as string]: true }))
  }

  const fieldError = (field: keyof HQ): string | undefined => {
    if (!touched[field as string]) return undefined
    const v = String(hq[field] ?? '').trim()
    if (v) return undefined
    switch (field) {
      case 'name': return 'Office name is required.'
      case 'address': return 'Street address is required.'
      case 'city': return 'City is required.'
      case 'state': return 'State is required.'
      case 'zipCode': return 'ZIP code is required.'
      default: return undefined
    }
  }

  // Sync when incoming data changes (e.g., on resume).
  useEffect(() => {
    const incoming = (data?.headquarters || [])[0]
    if (incoming) {
      const n = normalize(incoming)
      setHq((prev) => (JSON.stringify(prev) === JSON.stringify(n) ? prev : n))
    }
  }, [data])

  // Company address from Step 2 (Overview) — wizard passes it via the data
  // prop alongside `headquarters`. Used for the "Same as company address"
  // checkbox below.
  const companyAddress: CompanyAddress = useMemo(
    () => ({
      streetAddress: data?.overview?.streetAddress || '',
      city: data?.overview?.city || '',
      state: data?.overview?.state || '',
      zipCode: data?.overview?.zipCode || '',
    }),
    [data?.overview?.streetAddress, data?.overview?.city, data?.overview?.state, data?.overview?.zipCode],
  )

  const hasCompanyAddress = !!(
    companyAddress.streetAddress &&
    companyAddress.city &&
    companyAddress.state &&
    companyAddress.zipCode
  )

  const matchesCompanyAddress =
    hasCompanyAddress &&
    hq.address === companyAddress.streetAddress &&
    hq.city === companyAddress.city &&
    hq.state === companyAddress.state &&
    hq.zipCode === companyAddress.zipCode

  // Single setter that notifies the wizard (avoids setState-during-render).
  const update = useCallback(
    (patch: Partial<HQ>) => {
      setHq((prev) => {
        const next = { ...prev, ...patch }
        onChange({ headquarters: [next] })
        return next
      })
    },
    [onChange],
  )

  const handleSameAsCompanyToggle = (checked: boolean) => {
    if (checked) {
      update({
        address: companyAddress.streetAddress || '',
        city: companyAddress.city || '',
        state: companyAddress.state || '',
        zipCode: companyAddress.zipCode || '',
      })
    } else {
      // Clear so the user can type a different HQ. Don't auto-clear if user
      // happened to type the exact same thing manually — only clear when
      // they're explicitly toggling off after we filled it in.
      update({ address: '', city: '', state: '', zipCode: '' })
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          Headquarters
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Main office for this company. Required to activate the client — NMLS
          registration ties to this address.
        </p>
      </div>

      {hasCompanyAddress && (
        <label className="flex items-center gap-2 cursor-pointer p-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
          <input
            type="checkbox"
            checked={matchesCompanyAddress}
            onChange={(e) => handleSameAsCompanyToggle(e.target.checked)}
            className="w-4 h-4 text-[#035F9E] rounded"
          />
          <span className="text-sm text-gray-700 dark:text-gray-300">
            Same as company address
          </span>
          <span className="text-xs text-gray-500 dark:text-gray-500 ml-auto">
            {companyAddress.streetAddress}, {companyAddress.city}, {companyAddress.state} {companyAddress.zipCode}
          </span>
        </label>
      )}

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Office Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={hq.name}
            onChange={(e) => update({ name: e.target.value })}
            onBlur={() => markTouched('name')}
            placeholder="Headquarters"
            className="w-full h-10 px-4 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] dark:bg-gray-700 dark:text-white"
          />
          {fieldError('name') && (
            <p className="mt-1 text-sm text-red-500">{fieldError('name')}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Street Address <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={hq.address}
            onChange={(e) => update({ address: e.target.value })}
            onBlur={() => markTouched('address')}
            placeholder="123 Main Street"
            autoComplete="street-address"
            className="w-full h-10 px-4 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] dark:bg-gray-700 dark:text-white"
          />
          {fieldError('address') && (
            <p className="mt-1 text-sm text-red-500">{fieldError('address')}</p>
          )}
        </div>

        <div className="grid grid-cols-12 gap-4">
          <div className="col-span-5">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              City <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={hq.city}
              onChange={(e) => update({ city: e.target.value })}
              onBlur={() => markTouched('city')}
              placeholder="City"
              className="w-full h-10 px-4 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] dark:bg-gray-700 dark:text-white"
            />
            {fieldError('city') && (
              <p className="mt-1 text-sm text-red-500">{fieldError('city')}</p>
            )}
          </div>
          <div className="col-span-3">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              State <span className="text-red-500">*</span>
            </label>
            <select
              value={hq.state}
              onChange={(e) => { update({ state: e.target.value }); markTouched('state') }}
              onBlur={() => markTouched('state')}
              className="w-full h-10 px-4 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] dark:bg-gray-700 dark:text-white"
            >
              <option value="">—</option>
              {US_STATES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            {fieldError('state') && (
              <p className="mt-1 text-sm text-red-500">{fieldError('state')}</p>
            )}
          </div>
          <div className="col-span-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              ZIP Code <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={hq.zipCode}
              onChange={(e) => update({ zipCode: e.target.value })}
              onBlur={() => markTouched('zipCode')}
              maxLength={5}
              placeholder="12345"
              className="w-full h-10 px-4 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] dark:bg-gray-700 dark:text-white"
            />
            {fieldError('zipCode') && (
              <p className="mt-1 text-sm text-red-500">{fieldError('zipCode')}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-12 gap-4">
          <div className="col-span-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Phone
            </label>
            <input
              type="tel"
              value={hq.phone}
              onChange={(e) => update({ phone: e.target.value })}
              placeholder="(555) 123-4567"
              className="w-full h-10 px-4 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] dark:bg-gray-700 dark:text-white"
            />
          </div>
          <div className="col-span-5">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Email
            </label>
            <input
              type="email"
              value={hq.email}
              onChange={(e) => update({ email: e.target.value })}
              placeholder="office@company.com"
              className="w-full h-10 px-4 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] dark:bg-gray-700 dark:text-white"
            />
          </div>
          <div className="col-span-3">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              NMLS Branch ID
            </label>
            <input
              type="text"
              value={hq.nmlsBranchId}
              onChange={(e) => update({ nmlsBranchId: e.target.value })}
              placeholder="(optional)"
              className="w-full h-10 px-4 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] dark:bg-gray-700 dark:text-white"
            />
          </div>
        </div>
      </div>

    </div>
  )
}
