import Layout from '@/components/Layout'
import SupportCenterClient from './SupportCenterClient'
import { PageErrorBoundary } from '@/components/PageErrorBoundary'

export default function SupportCenterPage() {
  return (
    <Layout>
      <PageErrorBoundary pageName="Support Center">
        <SupportCenterClient />
      </PageErrorBoundary>
    </Layout>
  )
}




