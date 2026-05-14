import { PageErrorBoundary } from '@/components/PageErrorBoundary'
export default function Layout({ children }: { children: React.ReactNode }) {
  return <PageErrorBoundary pageName="Compliance Alerts">{children}</PageErrorBoundary>
}
