import { Suspense } from 'react'
import Layout from '@/components/Layout'
import NewLeadPageClient from './NewLeadPageClient'

export default function NewLeadPage() {
  return (
    <Layout>
      <Suspense fallback={
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div style={{ flex: 1, overflowY: 'auto', padding: '24px 32px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '64px 0' }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ width: 40, height: 40, border: '3px solid #E5E7EB', borderTopColor: '#035F9E', borderRadius: '50%', margin: '0 auto 12px', animation: 'spin 0.8s linear infinite' }} />
                <p style={{ color: '#6B7280', fontSize: 14 }}>Loading...</p>
              </div>
            </div>
          </div>
        </div>
      }>
        <NewLeadPageClient />
      </Suspense>
    </Layout>
  )
}
