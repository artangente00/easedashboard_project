import { Suspense } from 'react'
import Layout from '@/components/Layout'
import LicensingQueueClient from './LicensingQueueClient'

export default function LicensingQueuePage() {
  return (
    <Layout>
      <Suspense fallback={<div style={{ padding: 32, color: '#6B7280' }}>Loading...</div>}>
        <LicensingQueueClient />
      </Suspense>
    </Layout>
  )
}
