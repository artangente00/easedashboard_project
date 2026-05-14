'use client'

import { useParams, useRouter, useSearchParams } from 'next/navigation'
import { useEffect } from 'react'
import Layout from '@/components/Layout'
import Header from '@/components/Header'
import BackButton from '@/components/BackButton'
import { useClients } from '@/context/ClientContext'
import { useAuth } from '@/context/AuthContext'
import BSARiskAssessmentView from '@/components/tools/BSARiskAssessmentView'
import BranchTeamMappingView from '@/components/tools/BranchTeamMappingView'
import BondAuditView from '@/components/tools/BondAuditView'
import MLOTrainingView from '@/components/client/services/MLOTrainingView'
import PolicyManagementView from '@/components/tools/PolicyManagementView'
import ExaminationsView from '@/components/tools/ExaminationsView'
import ComplianceHuddleView from '@/components/tools/ComplianceHuddleView'
import ComplianceCommitteeView from '@/components/tools/ComplianceCommitteeView'
import MortgageCallReportView from '@/components/tools/MortgageCallReportView'
import CompanyLicensingOrdersView from '@/components/tools/CompanyLicensingOrdersView'
import MloLicensingOrdersView from '@/components/tools/MloLicensingOrdersView'
import PipelineManagementServiceOrder from '@/app/pipeline-management/PipelineManagementServiceOrder'
import SuspiciousActivityTrackerView from '@/components/tools/SuspiciousActivityTrackerView'
import ConsumerComplaintTrackerView from '@/components/tools/ConsumerComplaintTrackerView'
import LoCompAuditsView from '@/components/tools/LoCompAuditsView'
import TrainingAuditsView from '@/components/tools/TrainingAuditsView'
import ComplaintAuditsView from '@/components/tools/ComplaintAuditsView'
import VendorManagementView from '@/components/tools/VendorManagementView'
import AuditHoundView from '@/components/tools/AuditHoundView'
import RegisteredAgentServicesView from '@/components/tools/RegisteredAgentServicesView'
import I9AuditsView from '@/components/tools/I9AuditsView'
import LoanAuditsView from '@/components/tools/LoanAuditsView'
import LMSTrainingView from '@/components/tools/LMSTrainingView'
import StateFilingsView from '@/components/tools/StateFilingsView'
import { allServicesList } from '@/components/client/servicesData'

export default function ClientServicePage() {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const clientId = params.id as string
  const serviceId = params.serviceId as string
  const { getClient } = useClients()
  const client = getClient(clientId)
  
  // Get companyOrderId from query parameters
  const companyOrderId = searchParams.get('companyOrderId')

  // All authenticated users can access all clients (role restrictions removed)

  if (!client) {
    return (
      <Layout>
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Client Not Found</h2>
            <p className="text-gray-600 dark:text-gray-400">
              The client you are looking for does not exist.
            </p>
          </div>
        </div>
      </Layout>
    )
  }

  // Get service info from allServicesList
  const service = allServicesList.find(s => s.id === serviceId)
  const title = service?.name || 'Service'
  const description = service?.description

  const renderServiceContent = () => {
    switch (serviceId) {
      case 'bsa-risk':
        return <BSARiskAssessmentView clientId={clientId} />
      case 'branch-team-mapping':
        return <BranchTeamMappingView />
      case 'bond-audit':
        return <BondAuditView clientId={clientId} />
      case 'mlo-training':
        return <MLOTrainingView clientId={clientId} />
      case 'policies-procedures':
        return <PolicyManagementView clientId={clientId} />
      case 'examinations':
        return <ExaminationsView clientId={clientId} />
      case 'compliance-huddle':
        return <ComplianceHuddleView clientId={clientId} />
      case 'compliance-committee':
        return <ComplianceCommitteeView clientId={clientId} />
      case 'mortgage-call-report':
        return <MortgageCallReportView clientId={clientId} />
      case 'company-licensing':
        return <CompanyLicensingOrdersView clientId={clientId} initialOrderId={companyOrderId || undefined} />
      case 'mlo-licensing':
        return <MloLicensingOrdersView clientId={clientId} />
      case 'pipeline-management':
        return <PipelineManagementServiceOrder hideHeader={true} />
      case 'suspicious-activity-tracker':
        return <SuspiciousActivityTrackerView clientId={clientId} />
      case 'consumer-complaint-tracker':
        return <ConsumerComplaintTrackerView clientId={clientId} />
      case 'mlo-compensation-audit':
        return <LoCompAuditsView clientId={clientId} />
      case 'training-audit':
        return <TrainingAuditsView clientId={clientId} />
      case 'consumer-complaint-program-review':
        return <ComplaintAuditsView clientId={clientId} />
      case 'vendor-management-tool':
        return <VendorManagementView clientId={clientId} />
      case 'audit-hound':
        return <AuditHoundView clientId={clientId} />
      case 'registered-agent':
        return <RegisteredAgentServicesView clientId={clientId} />
      case 'i9-audit':
        return <I9AuditsView clientId={clientId} />
      case 'loan-audits':
        return <LoanAuditsView clientId={clientId} />
      case 'lms-training':
        return <LMSTrainingView clientId={clientId} />
      case 'state-filings':
        return <StateFilingsView clientId={clientId} />
      // Future: wire up dedicated components for other services here
      default:
        return (
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8">
            <div className="text-center max-w-2xl mx-auto">
              <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <svg className="w-8 h-8 text-blue-600 dark:text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
              </div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                Build Out {title}
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-6">
                This service page is ready for you to build out. Add workflows, forms, and features specific to this service.
              </p>
              <div className="bg-gray-50 dark:bg-gray-900/50 rounded-lg p-6 text-left">
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                  <strong className="text-gray-900 dark:text-white">Service ID:</strong> {serviceId}
                </p>
                {description && (
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    <strong className="text-gray-900 dark:text-white">Description:</strong> {description}
                  </p>
                )}
              </div>
            </div>
          </div>
        )
    }
  }

  return (
    <Layout>
      <div className="flex-1 flex flex-col overflow-hidden">
        <div style={{ padding: '0 32px' }}><BackButton label="Back to Modules" fallbackHref={`/clients/${clientId}?tab=modules`} /></div>
        <Header
          title={title}
          subtitle={
            description ||
            `Service for ${client.name}`
          }
          logo={client.logo}
          logoAlt={`${client.name} Logo`}
          clientId={clientId}
        />
        <div className={`flex-1 overflow-y-auto ${serviceId === 'suspicious-activity-tracker' ? 'p-4' : 'p-8'}`}>
          <div className={serviceId === 'suspicious-activity-tracker' ? 'w-full space-y-6' : 'max-w-5xl mx-auto space-y-6'}>
            {renderServiceContent()}
          </div>
        </div>
      </div>
    </Layout>
  )
}

