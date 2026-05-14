'use client'
import React from 'react'
import NMLSImportUploader from '@/components/nmls/NMLSImportUploader'
import NMLSImportHistory from '@/components/nmls/NMLSImportHistory'
import NMLSLicenseItems from '@/components/nmls/NMLSLicenseItems'

interface Props {
  clientId: string
}

export default function NMLSImportTab({ clientId }: Props) {
  return (
    <div className="w-full flex flex-col gap-6">
      <NMLSImportUploader clientId={clientId} />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <NMLSImportHistory clientId={clientId} />
        <NMLSLicenseItems clientId={clientId} />
      </div>
    </div>
  )
}
