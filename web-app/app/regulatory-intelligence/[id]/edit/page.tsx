'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Layout from '@/components/Layout'
import RegulatoryIntelligenceForm from '../../components/RegulatoryIntelligenceForm'
import { useAuth } from '@/context/AuthContext'
import type { RegulatoryIntelligence } from '@/lib/regulatory-intelligence/types'

export default function EditRegulatoryIntelligencePage() {
  const params = useParams()
  const id = params.id as string
  const router = useRouter()
  const { user } = useAuth()
  const [record, setRecord] = useState<RegulatoryIntelligence | null>(null)
  const [loading, setLoading] = useState(true)
  const isEase =
    user?.isEaseTeam === true ||
    (user?.role && ['super_admin', 'admin', 'team_member'].includes(user.role))

  useEffect(() => {
    if (!isEase) {
      router.push('/regulatory-intelligence')
      return
    }
    fetchRecord()
  }, [id, isEase, router])

  const fetchRecord = async () => {
    setLoading(true)
    try {
      const response = await fetch(`/api/regulatory-intelligence/${id}`)
      if (response.ok) {
        const data = await response.json()
        setRecord(data)
      } else {
        router.push('/regulatory-intelligence')
      }
    } catch (error) {
      console.error('Error fetching record:', error)
      router.push('/regulatory-intelligence')
    } finally {
      setLoading(false)
    }
  }

  if (!isEase || loading) {
    return (
      <Layout>
        <div
          style={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#FAFBFC',
          }}
        >
          <div style={{ textAlign: 'center' }}>
            <div
              style={{
                width: 32,
                height: 32,
                border: '2px solid #E5E7EB',
                borderTopColor: '#035F9E',
                borderRadius: '50%',
                animation: 'spin 0.8s linear infinite',
                margin: '0 auto 12px',
              }}
            />
            <p style={{ fontSize: 13, color: '#9CA3AF' }}>Loading...</p>
          </div>
        </div>
      </Layout>
    )
  }

  if (!record) return null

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
            Edit Finding
          </h1>
          <p
            style={{
              fontSize: 13,
              color: '#6B7280',
              margin: '2px 0 0',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              maxWidth: 600,
            }}
          >
            {record.title}
          </p>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: 32 }}>
          <div style={{ maxWidth: 800, margin: '0 auto' }}>
            <RegulatoryIntelligenceForm
              record={record}
              onCancel={() => router.push(`/regulatory-intelligence/${id}`)}
              onSuccess={() => {}}
            />
          </div>
        </div>
      </div>
    </Layout>
  )
}
