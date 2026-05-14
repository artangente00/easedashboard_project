'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Layout from '@/components/Layout'
import RegulatoryIntelligenceForm from '../components/RegulatoryIntelligenceForm'
import { useAuth } from '@/context/AuthContext'

export default function NewRegulatoryIntelligencePage() {
  const router = useRouter()
  const { user } = useAuth()
  const isEase =
    user?.isEaseTeam === true ||
    (user?.role && ['super_admin', 'admin', 'team_member'].includes(user.role))

  useEffect(() => {
    if (!isEase) {
      router.push('/regulatory-intelligence')
    }
  }, [isEase, router])

  if (!isEase) return null

  return (
    <Layout>
      <div
        style={{
          backgroundColor: '#FAFBFC',
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Page Header */}
        <div
          style={{
            backgroundColor: 'white',
            borderBottom: '1px solid #E5E7EB',
            padding: '20px 32px',
            flexShrink: 0,
          }}
        >
          <h1 style={{ fontSize: 20, fontWeight: 600, color: '#111827', margin: 0 }}>
            Add Finding
          </h1>
          <p style={{ fontSize: 13, color: '#6B7280', margin: '2px 0 0' }}>
            Add a new regulatory finding to the archive
          </p>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: 32 }}>
          <div style={{ maxWidth: 800, margin: '0 auto' }}>
            <RegulatoryIntelligenceForm
              onCancel={() => router.push('/regulatory-intelligence')}
              onSuccess={() => {}}
            />
          </div>
        </div>
      </div>
    </Layout>
  )
}
