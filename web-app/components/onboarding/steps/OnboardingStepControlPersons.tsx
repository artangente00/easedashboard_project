'use client'

import { useState, useEffect, useCallback } from 'react'
import { Plus, Trash2 } from 'lucide-react'

interface OnboardingStepControlPersonsProps {
  clientId: string | null
  data?: any
  onChange: (data: any) => void
  onNext?: () => void
}

type ControlPerson = {
  id?: string
  personName: string
  nmlsId: string
  title: string
  ownershipPct: string // string in form state; coerced server-side
  roleType: string
  backgroundCheckStatus: string
}

const EMPTY_PERSON: ControlPerson = {
  personName: '',
  nmlsId: '',
  title: '',
  ownershipPct: '',
  roleType: 'Officer',
  backgroundCheckStatus: 'Pending',
}

// Match the values used by CompanyProfileTab/control_persons table — defaults
// are 'Officer' / 'Pending' (capitalized).
const ROLE_TYPES = [
  { value: 'Officer', label: 'Officer' },
  { value: 'Director', label: 'Director' },
  { value: 'Owner', label: 'Owner (10%+)' },
  { value: 'Other', label: 'Other' },
]

const BG_CHECK_STATUSES = [
  { value: 'Pending', label: 'Pending' },
  { value: 'In Progress', label: 'In progress' },
  { value: 'Cleared', label: 'Cleared' },
  { value: 'Flagged', label: 'Flagged — review needed' },
]

function normalize(p: any): ControlPerson {
  return {
    id: p?.id,
    personName:
      p?.personName ?? p?.person_name ?? p?.fullName ?? p?.full_name ?? '',
    nmlsId: p?.nmlsId ?? p?.nmls_id ?? '',
    title: p?.title ?? '',
    ownershipPct:
      p?.ownershipPct != null
        ? String(p.ownershipPct)
        : p?.ownership_pct != null
        ? String(p.ownership_pct)
        : '',
    roleType: p?.roleType ?? p?.role_type ?? 'Officer',
    backgroundCheckStatus:
      p?.backgroundCheckStatus ?? p?.background_check_status ?? 'Pending',
  }
}

export default function OnboardingStepControlPersons({
  data,
  onChange,
}: OnboardingStepControlPersonsProps) {
  const [persons, setPersons] = useState<ControlPerson[]>(() =>
    Array.isArray(data?.controlPersons)
      ? data.controlPersons.map(normalize)
      : Array.isArray(data?.control_persons)
      ? data.control_persons.map(normalize)
      : [],
  )

  // Resume sync.
  useEffect(() => {
    const incoming = Array.isArray(data?.controlPersons)
      ? data.controlPersons
      : Array.isArray(data?.control_persons)
      ? data.control_persons
      : null
    if (incoming) {
      const n = incoming.map(normalize)
      setPersons((prev) =>
        JSON.stringify(prev) === JSON.stringify(n) ? prev : n,
      )
    }
  }, [data])

  const update = useCallback(
    (next: ControlPerson[]) => {
      setPersons(next)
      onChange({ controlPersons: next })
    },
    [onChange],
  )

  function addPerson() {
    update([...persons, { ...EMPTY_PERSON }])
  }
  function removePerson(idx: number) {
    update(persons.filter((_, i) => i !== idx))
  }
  function patchPerson(idx: number, patch: Partial<ControlPerson>) {
    update(persons.map((p, i) => (i === idx ? { ...p, ...patch } : p)))
  }

  const ownershipTotal = persons.reduce((sum, p) => {
    const n = parseFloat(p.ownershipPct)
    return sum + (Number.isFinite(n) ? n : 0)
  }, 0)

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          Control Persons (MU2)
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Officers, directors, and 10%+ owners disclosed on NMLS MU2 filings.
          Optional during onboarding — finalize before the next exam cycle.
        </p>
      </div>

      <div className="flex items-center justify-between">
        <div className="text-sm text-gray-600 dark:text-gray-400">
          {persons.length} {persons.length === 1 ? 'person' : 'people'}
          {ownershipTotal > 0 && (
            <span className="ml-2 text-gray-500">
              · Total ownership disclosed: {ownershipTotal.toFixed(2)}%
              {ownershipTotal > 100 && (
                <span className="ml-2 text-red-500">
                  exceeds 100% — please review
                </span>
              )}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={addPerson}
          className="flex items-center gap-2 px-4 py-2 bg-[#035F9E] hover:bg-[#024a7a] text-white rounded-lg transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Control Person
        </button>
      </div>

      {persons.length === 0 ? (
        <div className="text-center py-12 text-gray-500 dark:text-gray-400 border-2 border-dashed border-gray-200 dark:border-gray-700 rounded-lg">
          No control persons added. Click <strong>Add Control Person</strong> to
          start.
        </div>
      ) : (
        <div className="space-y-4">
          {persons.map((p, idx) => (
            <div
              key={p.id ?? idx}
              className="border border-gray-200 dark:border-gray-700 rounded-lg p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Person {idx + 1}
                </div>
                <button
                  type="button"
                  onClick={() => removePerson(idx)}
                  className="p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"
                  aria-label="Remove"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-12 gap-3">
                <div className="col-span-5">
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={p.personName}
                    onChange={(e) => patchPerson(idx, { personName: e.target.value })}
                    placeholder="Jane Smith"
                    className="w-full h-9 px-3 text-sm border border-gray-300 dark:border-gray-600 rounded dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div className="col-span-4">
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    value={p.title}
                    onChange={(e) => patchPerson(idx, { title: e.target.value })}
                    placeholder="Chief Executive Officer"
                    className="w-full h-9 px-3 text-sm border border-gray-300 dark:border-gray-600 rounded dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div className="col-span-3">
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    NMLS ID
                  </label>
                  <input
                    type="text"
                    value={p.nmlsId}
                    onChange={(e) => patchPerson(idx, { nmlsId: e.target.value })}
                    placeholder="(if any)"
                    className="w-full h-9 px-3 text-sm border border-gray-300 dark:border-gray-600 rounded dark:bg-gray-700 dark:text-white"
                  />
                </div>

                <div className="col-span-4">
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Role Type
                  </label>
                  <select
                    value={p.roleType}
                    onChange={(e) =>
                      patchPerson(idx, { roleType: e.target.value })
                    }
                    className="w-full h-9 px-3 text-sm border border-gray-300 dark:border-gray-600 rounded dark:bg-gray-700 dark:text-white"
                  >
                    {ROLE_TYPES.map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-span-3">
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Ownership %
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={0.01}
                    value={p.ownershipPct}
                    onChange={(e) =>
                      patchPerson(idx, { ownershipPct: e.target.value })
                    }
                    placeholder="0.00"
                    className="w-full h-9 px-3 text-sm border border-gray-300 dark:border-gray-600 rounded dark:bg-gray-700 dark:text-white"
                  />
                </div>
                <div className="col-span-5">
                  <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Background Check
                  </label>
                  <select
                    value={p.backgroundCheckStatus}
                    onChange={(e) =>
                      patchPerson(idx, {
                        backgroundCheckStatus: e.target.value,
                      })
                    }
                    className="w-full h-9 px-3 text-sm border border-gray-300 dark:border-gray-600 rounded dark:bg-gray-700 dark:text-white"
                  >
                    {BG_CHECK_STATUSES.map((s) => (
                      <option key={s.value} value={s.value}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
