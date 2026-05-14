'use client'
import CCCView from '@/components/CCCView'

export default function ComplianceCommandCenter({ clientId }: { clientId: string; client?: any }) {
  return <CCCView clientId={clientId} embedded={true} />
}
