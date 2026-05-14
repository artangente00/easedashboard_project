'use client'

import { useState, useEffect, useRef } from 'react'
import { Plus, X, Trash2, Upload, Loader2, Image as ImageIcon } from 'lucide-react'

interface OnboardingStepBrandingProps {
  clientId: string | null
  data?: any
  onChange: (data: any) => void
  onNext?: () => void
}

// US States for jurisdiction selection (matching BrandingDBAsView)
const US_STATES = [
  { code: 'AL', name: 'Alabama' },
  { code: 'AK', name: 'Alaska' },
  { code: 'AZ', name: 'Arizona' },
  { code: 'AR', name: 'Arkansas' },
  { code: 'CA', name: 'California' },
  { code: 'CO', name: 'Colorado' },
  { code: 'CT', name: 'Connecticut' },
  { code: 'DE', name: 'Delaware' },
  { code: 'DC', name: 'District of Columbia' },
  { code: 'FL', name: 'Florida' },
  { code: 'GA', name: 'Georgia' },
  { code: 'HI', name: 'Hawaii' },
  { code: 'ID', name: 'Idaho' },
  { code: 'IL', name: 'Illinois' },
  { code: 'IN', name: 'Indiana' },
  { code: 'IA', name: 'Iowa' },
  { code: 'KS', name: 'Kansas' },
  { code: 'KY', name: 'Kentucky' },
  { code: 'LA', name: 'Louisiana' },
  { code: 'ME', name: 'Maine' },
  { code: 'MD', name: 'Maryland' },
  { code: 'MA', name: 'Massachusetts' },
  { code: 'MI', name: 'Michigan' },
  { code: 'MN', name: 'Minnesota' },
  { code: 'MS', name: 'Mississippi' },
  { code: 'MO', name: 'Missouri' },
  { code: 'MT', name: 'Montana' },
  { code: 'NE', name: 'Nebraska' },
  { code: 'NV', name: 'Nevada' },
  { code: 'NH', name: 'New Hampshire' },
  { code: 'NJ', name: 'New Jersey' },
  { code: 'NM', name: 'New Mexico' },
  { code: 'NY', name: 'New York' },
  { code: 'NC', name: 'North Carolina' },
  { code: 'ND', name: 'North Dakota' },
  { code: 'OH', name: 'Ohio' },
  { code: 'OK', name: 'Oklahoma' },
  { code: 'OR', name: 'Oregon' },
  { code: 'PA', name: 'Pennsylvania' },
  { code: 'RI', name: 'Rhode Island' },
  { code: 'SC', name: 'South Carolina' },
  { code: 'SD', name: 'South Dakota' },
  { code: 'TN', name: 'Tennessee' },
  { code: 'TX', name: 'Texas' },
  { code: 'UT', name: 'Utah' },
  { code: 'VT', name: 'Vermont' },
  { code: 'VA', name: 'Virginia' },
  { code: 'WA', name: 'Washington' },
  { code: 'WV', name: 'West Virginia' },
  { code: 'WI', name: 'Wisconsin' },
  { code: 'WY', name: 'Wyoming' },
]

export default function OnboardingStepBranding({
  clientId,
  data,
  onChange,
}: OnboardingStepBrandingProps) {
  const [brandingData, setBrandingData] = useState({
    legalName: data?.legalName || '',
    primaryDba: data?.primaryDba || '',
    primaryWebsite: data?.primaryWebsiteUrl || data?.primaryWebsite || '',
    primaryLogoUrl: data?.primaryLogoUrl || '',
    dbas: data?.dbas || [],
  })
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const logoFileInputRef = useRef<HTMLInputElement>(null)
  
  // Track if we've loaded initial data to prevent overwriting user changes
  const [hasLoadedInitialData, setHasLoadedInitialData] = useState(false)

  useEffect(() => {
    if (clientId && !hasLoadedInitialData) {
      // Load existing branding from onboarding endpoint (which includes branding data)
      fetch(`/api/clients/${clientId}/onboarding`)
        .then((res) => res.json())
        .then((json) => {
          if (json.client) {
            const branding = json.client.branding
            if (branding) {
              const transformedData = {
                legalName: branding.legal_name || '',
                primaryDba: branding.primary_dba || '',
                primaryWebsite: branding.primary_website || '',
                primaryLogoUrl: branding.primary_logo_url || '',
                dbas: (branding.dbas || []).map((dba: any) => ({
                  dbaName: dba.dba_name || dba.dbaName || '',
                  nmlsId: dba.nmls_id || dba.nmlsId || '',
                  stateJurisdictions: dba.state_jurisdictions || dba.stateJurisdictions || [],
                  isPrimary: dba.is_primary || dba.isPrimary || false,
                  isActive: dba.is_active !== undefined ? dba.is_active : (dba.isActive !== undefined ? dba.isActive : true),
                  notes: dba.notes || '',
                })),
              }
              setBrandingData(transformedData)
              onChange({ brandingData: transformedData })
              setHasLoadedInitialData(true)
            }
          }
        })
        .catch(console.error)
    } else if (data && !hasLoadedInitialData) {
      // Handle data from wizard (could be data.brandingData or data.branding)
      const brandingDataFromProps = data.brandingData || data.branding || data
      const transformedData = {
        legalName: brandingDataFromProps.legalName || brandingDataFromProps.legal_name || '',
        primaryDba: brandingDataFromProps.primaryDba || brandingDataFromProps.primary_dba || '',
        primaryWebsite: brandingDataFromProps.primaryWebsite || brandingDataFromProps.primaryWebsiteUrl || brandingDataFromProps.primary_website || '',
        primaryLogoUrl: brandingDataFromProps.primaryLogoUrl || brandingDataFromProps.primary_logo_url || '',
        dbas: brandingDataFromProps.dbas || [],
      }
      setBrandingData(transformedData)
      // Trigger onChange to ensure data is saved
      onChange({ brandingData: transformedData })
      setHasLoadedInitialData(true)
    }
  }, [clientId]) // Only depend on clientId to prevent overwriting user changes

  const handleChange = (field: string, value: any) => {
    const newData = { ...brandingData, [field]: value }
    setBrandingData(newData)
    // Always call onChange to trigger auto-save
    onChange({ brandingData: newData })
  }

  const handleAddDba = () => {
    const newDbas = [...brandingData.dbas, { 
      dbaName: '', 
      nmlsId: '', 
      stateJurisdictions: [],
      isPrimary: false,
      isActive: true,
      notes: ''
    }]
    handleChange('dbas', newDbas)
  }

  const handleUpdateDba = (index: number, field: string, value: any) => {
    const newDbas = [...brandingData.dbas]
    newDbas[index] = { ...newDbas[index], [field]: value }
    handleChange('dbas', newDbas)
  }

  const handleRemoveDba = (index: number) => {
    const newDbas = brandingData.dbas.filter((_: any, i: number) => i !== index)
    handleChange('dbas', newDbas)
  }

  const toggleStateJurisdiction = (index: number, stateCode: string) => {
    const dba = brandingData.dbas[index]
    const current = dba.stateJurisdictions || []
    const updated = current.includes(stateCode)
      ? current.filter((s: string) => s !== stateCode)
      : [...current, stateCode]
    handleUpdateDba(index, 'stateJurisdictions', updated)
  }

  const handleLogoFileSelect = () => {
    logoFileInputRef.current?.click()
  }

  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!clientId) {
      alert('Please complete the Overview step first to create the client.')
      return
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml']
    if (!allowedTypes.includes(file.type)) {
      alert('Invalid file type. Only image files (JPEG, PNG, GIF, WebP, SVG) are allowed.')
      return
    }

    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024 // 5MB
    if (file.size > maxSize) {
      alert('File size too large. Maximum size is 5MB.')
      return
    }

    try {
      setUploadingLogo(true)
      const formData = new FormData()
      formData.append('file', file)

      const response = await fetch(`/api/clients/${clientId}/branding/logo`, {
        method: 'POST',
        body: formData,
      })

      if (response.ok) {
        const responseData = await response.json()
        const newData = {
          ...brandingData,
          primaryLogoUrl: responseData.logoUrl,
        }
        setBrandingData(newData)
        onChange({ brandingData: newData })
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to upload logo')
      }
    } catch (error) {
      console.error('Error uploading logo:', error)
      alert('Failed to upload logo')
    } finally {
      setUploadingLogo(false)
      // Reset file input
      if (logoFileInputRef.current) {
        logoFileInputRef.current.value = ''
      }
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          Branding & DBAs
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Provide branding information and DBA (Doing Business As) names.
        </p>
      </div>

      {/* Primary Branding Section */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6">
        <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Primary Branding</h4>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Legal Name
            </label>
            <input
              type="text"
              value={brandingData.legalName}
              onChange={(e) => handleChange('legalName', e.target.value)}
              placeholder="ABC Mortgage Company, Inc."
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Primary DBA
            </label>
            <input
              type="text"
              value={brandingData.primaryDba}
              onChange={(e) => handleChange('primaryDba', e.target.value)}
              placeholder="ABC Lending"
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Primary Website
            </label>
            <input
              type="url"
              value={brandingData.primaryWebsite}
              onChange={(e) => handleChange('primaryWebsite', e.target.value)}
              placeholder="https://www.example.com"
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Primary Logo
            </label>
            <div className="space-y-2">
              {brandingData.primaryLogoUrl ? (
                <div className="flex items-center gap-3">
                  <img 
                    src={brandingData.primaryLogoUrl} 
                    alt="Logo" 
                    className="h-16 w-auto object-contain border border-gray-200 dark:border-gray-700 rounded" 
                  />
                  <button
                    type="button"
                    onClick={handleLogoFileSelect}
                    disabled={uploadingLogo}
                    className="flex items-center gap-2 px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {uploadingLogo ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Uploading...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4" />
                        <span>Replace</span>
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleLogoFileSelect}
                  disabled={uploadingLogo}
                  className="flex items-center gap-2 px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 dark:bg-gray-700 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {uploadingLogo ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Uploading...</span>
                    </>
                  ) : (
                    <>
                      <ImageIcon className="w-4 h-4" />
                      <span>Upload Logo</span>
                    </>
                  )}
                </button>
              )}
              <input
                ref={logoFileInputRef}
                type="file"
                accept="image/jpeg,image/jpg,image/png,image/gif,image/webp,image/svg+xml"
                onChange={handleLogoFileChange}
                className="hidden"
              />
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Supported formats: JPEG, PNG, GIF, WebP, SVG. Max size: 5MB
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* DBAs / Trade Names Section */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <div className="flex justify-between items-center">
            <h4 className="text-lg font-semibold text-gray-900 dark:text-white">DBAs / Trade Names</h4>
            <button
              onClick={handleAddDba}
              className="flex items-center gap-2 bg-[#035F9E] hover:bg-[#024a7a] text-white px-4 py-2 rounded-lg transition-colors"
            >
              <Plus className="w-5 h-5" />
              <span>Add DBA</span>
            </button>
          </div>
        </div>

        <div className="p-6">
          {brandingData.dbas.length === 0 ? (
            <div className="text-center py-8 text-gray-500 dark:text-gray-400">
              No DBAs found. Click "Add DBA" to create one.
            </div>
          ) : (
            <div className="space-y-4">
              {brandingData.dbas.map((dba: any, index: number) => (
                <div
                  key={index}
                  className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg space-y-4"
                >
                  <div className="flex justify-between items-start">
                    <h5 className="font-medium text-gray-900 dark:text-white">DBA #{index + 1}</h5>
                    <button
                      onClick={() => handleRemoveDba(index)}
                      className="text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        DBA Name *
                      </label>
                      <input
                        type="text"
                        value={dba.dbaName || dba.dba_name || ''}
                        onChange={(e) => handleUpdateDba(index, 'dbaName', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white text-sm"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                        NMLS ID
                      </label>
                      <input
                        type="text"
                        value={dba.nmlsId || dba.nmls_id || ''}
                        onChange={(e) => handleUpdateDba(index, 'nmlsId', e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      State / Jurisdiction
                    </label>
                    <div className="border border-gray-300 dark:border-gray-600 rounded-lg p-3 max-h-48 overflow-y-auto">
                      <div className="grid grid-cols-3 gap-2">
                        {US_STATES.map((state) => (
                          <label key={state.code} className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={(dba.stateJurisdictions || []).includes(state.code)}
                              onChange={() => toggleStateJurisdiction(index, state.code)}
                              className="rounded border-gray-300 text-[#035F9E] focus:ring-[#035F9E]"
                            />
                            <span className="text-sm text-gray-700 dark:text-gray-300">
                              {state.code} - {state.name}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-6">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={dba.isPrimary || dba.is_primary || false}
                        onChange={(e) => handleUpdateDba(index, 'isPrimary', e.target.checked)}
                        className="rounded border-gray-300 text-[#035F9E] focus:ring-[#035F9E]"
                      />
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Primary?</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={dba.isActive !== undefined ? dba.isActive : (dba.is_active !== undefined ? dba.is_active : true)}
                        onChange={(e) => handleUpdateDba(index, 'isActive', e.target.checked)}
                        className="rounded border-gray-300 text-[#035F9E] focus:ring-[#035F9E]"
                      />
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Active?</span>
                    </label>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      Notes
                    </label>
                    <textarea
                      value={dba.notes || ''}
                      onChange={(e) => handleUpdateDba(index, 'notes', e.target.value)}
                      rows={3}
                      className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-[#035F9E] focus:border-transparent dark:bg-gray-700 dark:text-white text-sm"
                    />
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
