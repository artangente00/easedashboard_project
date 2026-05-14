from fastapi import APIRouter

from app.api.v1.endpoints.licensing_programs import router as licensing_programs_router
from app.api.v1.endpoints.obligations import router as obligations_router
from app.api.v1.endpoints.triage import router as triage_router
from app.api.v1.endpoints.work_queues import router as work_queues_router
from app.api.v1.endpoints import users as users_ep
from app.api.v1.endpoints import (
    activity,
    assessments,
    auth,
    client_tier4,
    clients,
    corrective_actions,
    dashboard,
    notifications,
    training,
    documents,
    examinations,
    forms_resources,
    health,
    health_score,
    licenses,
    mcr,
    projects,
    state_filings,
    tasks,
    team_members,
    tickets,
)

api_router = APIRouter()

api_router.include_router(users_ep.router)
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(dashboard.router)
api_router.include_router(notifications.router)
api_router.include_router(training.router)
api_router.include_router(clients.router)
api_router.include_router(licenses.router)
api_router.include_router(tasks.router)
api_router.include_router(tasks.global_tasks_router)
api_router.include_router(tickets.router)
api_router.include_router(projects.router)
api_router.include_router(projects.global_projects_router)
api_router.include_router(team_members.router)
api_router.include_router(documents.router)
api_router.include_router(activity.router)
api_router.include_router(mcr.router)
api_router.include_router(health_score.router)
api_router.include_router(state_filings.router)
api_router.include_router(examinations.router)
api_router.include_router(corrective_actions.router)
api_router.include_router(assessments.router)
api_router.include_router(forms_resources.router)
api_router.include_router(forms_resources.company_router)

# ── Tier-4 client-scoped list endpoints ─────────────────────────────────
# Small GET-only endpoints for tabs/features whose DB tables exist but
# never had a FastAPI route. See backend/app/api/v1/endpoints/client_tier4.py.
api_router.include_router(client_tier4.onboarding_router)
api_router.include_router(client_tier4.closed_loans_router)
api_router.include_router(client_tier4.audit_hound_router)
api_router.include_router(client_tier4.complaint_audits_router)
api_router.include_router(client_tier4.training_audits_router)
api_router.include_router(client_tier4.i9_audits_router)
api_router.include_router(client_tier4.activities_router)
api_router.include_router(client_tier4.service_orders_alias_router)

from app.api.v1.endpoints import revenue
api_router.include_router(revenue.router, prefix="/revenue", tags=["revenue"])

from app.api.v1.endpoints import storage as storage_ep
api_router.include_router(storage_ep.router, prefix="/storage", tags=["storage"])

from app.api.v1.endpoints import alerts as alerts_ep
api_router.include_router(alerts_ep.router)
api_router.include_router(alerts_ep.rules_router)

from app.api.v1.endpoints import mlo_persons as mlo_persons_ep
from app.api.v1.endpoints.licenses_global import router as licenses_global_router
api_router.include_router(mlo_persons_ep.router)

api_router.include_router(triage_router)
api_router.include_router(obligations_router)
api_router.include_router(licensing_programs_router)
api_router.include_router(work_queues_router)

api_router.include_router(licenses_global_router)


from app.api.v1.endpoints import company_profile as company_profile_ep
api_router.include_router(company_profile_ep.router)

from app.api.v1.endpoints import contracts as contracts_ep
api_router.include_router(contracts_ep.router)

from app.api.v1.endpoints import profile_extras as profile_extras_ep
api_router.include_router(profile_extras_ep.router)

from app.api.v1.endpoints import nmls_import as nmls_import_ep
api_router.include_router(nmls_import_ep.router)

from app.api.v1.endpoints import compliance_alerts as compliance_alerts_ep
api_router.include_router(compliance_alerts_ep.router)

from app.api.v1.endpoints import health_check as health_check_ep
api_router.include_router(health_check_ep.router)

from app.api.v1.endpoints import suspicious_activity_reports as sar_ep
api_router.include_router(sar_ep.router)

from app.api.v1.endpoints import consumer_complaints as cc_ep
api_router.include_router(cc_ep.router)

from app.api.v1.endpoints import vendors as vendors_ep
api_router.include_router(vendors_ep.router)

from app.api.v1.endpoints.hr import hr_router as _hr_router, emp_router as _emp_router
api_router.include_router(_hr_router)
api_router.include_router(_emp_router)

from app.api.v1.endpoints import leads as leads_ep
api_router.include_router(leads_ep.router)

from app.api.v1.endpoints import loan_audits as loan_audits_ep
api_router.include_router(loan_audits_ep.router)

from app.api.v1.endpoints import tasks_v2 as tasks_v2_ep
api_router.include_router(tasks_v2_ep.router)

from app.api.v1.endpoints.compliance_huddle import (
    router as compliance_huddle_router,
    fireflies_router,
)
api_router.include_router(compliance_huddle_router)
api_router.include_router(fireflies_router)

from app.api.v1.endpoints.client_policies import router as client_policies_router
api_router.include_router(client_policies_router, prefix="", tags=["policies"])

from app.api.v1.endpoints.cms_index import router as cms_index_router
api_router.include_router(cms_index_router, prefix="", tags=["cms-index"])

from app.api.v1.endpoints.reference import router as reference_router
api_router.include_router(reference_router, prefix="", tags=["reference"])

# ── Elite Registered Agent ──────────────────────────────────────────────
from app.api.v1.endpoints import state_rules as state_rules_ep
api_router.include_router(state_rules_ep.router)

from app.api.v1.endpoints import dba_registrations as dba_ep
api_router.include_router(dba_ep.router)
api_router.include_router(dba_ep.global_router)

from app.api.v1.endpoints import filing_queue as filing_queue_ep
api_router.include_router(filing_queue_ep.router)

from app.api.v1.endpoints import elite_ra as elite_ra_ep
api_router.include_router(elite_ra_ep.router)

from app.api.v1.endpoints import elite_ra_additional as elite_ra_add_ep
api_router.include_router(elite_ra_add_ep.router)

from app.api.v1.endpoints import billing_items as billing_items_ep
api_router.include_router(billing_items_ep.router)

from app.api.v1.endpoints import ra_services as ra_services_ep
api_router.include_router(ra_services_ep.router)

from app.api.v1.endpoints import inbound_email as inbound_email_ep
api_router.include_router(inbound_email_ep.router)

from app.api.v1.endpoints import compliance_explorer as compliance_explorer_ep
api_router.include_router(compliance_explorer_ep.router)

from app.api.v1.endpoints import billing as billing_ep
api_router.include_router(billing_ep.router)

from app.api.v1.endpoints import admin_team as admin_team_ep
api_router.include_router(admin_team_ep.router)

from app.api.v1.endpoints import credentials as credentials_ep
api_router.include_router(credentials_ep.router)

from app.api.v1.endpoints import elite_ra_billing as elite_ra_billing_ep
api_router.include_router(elite_ra_billing_ep.router)

from app.api.v1.endpoints import requirements_config as requirements_config_ep
api_router.include_router(requirements_config_ep.router)

from app.api.v1.endpoints import filings as filings_ep
api_router.include_router(filings_ep.router)

from app.api.v1.endpoints import bonds as bonds_ep
api_router.include_router(bonds_ep.router)

from app.api.v1.endpoints import activity_log as activity_log_ep
api_router.include_router(activity_log_ep.router)

from app.api.v1.endpoints import cascade_preview as cascade_preview_ep
api_router.include_router(cascade_preview_ep.router)

from app.api.v1.endpoints import calendar as calendar_ep
api_router.include_router(calendar_ep.router)

from app.api.v1.endpoints import microsoft_auth as microsoft_auth_ep
api_router.include_router(microsoft_auth_ep.router)

from app.api.v1.endpoints import stripe_customer_match as stripe_match_ep
api_router.include_router(stripe_match_ep.router)

from app.api.v1.endpoints import sos_filings as sos_filings_ep
api_router.include_router(sos_filings_ep.sos_router)
api_router.include_router(sos_filings_ep.pricing_router)
api_router.include_router(sos_filings_ep.volume_router)
api_router.include_router(sos_filings_ep.nocharge_router)

from app.api.v1.endpoints import service_orders as service_orders_ep
api_router.include_router(service_orders_ep.router)

from app.api.v1.endpoints import service_order_billing as service_order_billing_ep
api_router.include_router(service_order_billing_ep.router)
api_router.include_router(service_order_billing_ep.webhook_router)

from app.api.v1.endpoints import billing_rules as billing_rules_ep
api_router.include_router(billing_rules_ep.router)

from app.api.v1.endpoints import nmls_audit as nmls_audit_ep
api_router.include_router(nmls_audit_ep.router)

from app.api.v1.endpoints import ra_renewals as ra_renewals_ep
api_router.include_router(ra_renewals_ep.router)

from app.api.v1.endpoints import invitations as invitations_ep
api_router.include_router(invitations_ep.router)

from app.api.v1.endpoints import health_deep as health_deep_ep
api_router.include_router(health_deep_ep.router)

from app.api.v1.endpoints import onboarding as onboarding_ep
api_router.include_router(onboarding_ep.router)
api_router.include_router(onboarding_ep.catalog_router)
api_router.include_router(onboarding_ep.mismatch_router)
