# EASE Dashboard — AWS Infrastructure Summary

**Account:** 038329057502
**Region:** us-east-1
**Date Provisioned:** 2026-02-26
**Tags on all resources:** `Project=ease-dashboard`, `Environment=production`, `ManagedBy=chloe`

---

## 1. Cognito User Pool

| Resource | Value |
|----------|-------|
| Pool ID | `us-east-1_Viy84suk7` |
| Pool ARN | `arn:aws:cognito-idp:us-east-1:038329057502:userpool/us-east-1_Viy84suk7` |
| App Client ID | `1kqcci0kp7aui928t4peb2lghg` |
| App Client Name | `ease-dashboard-app` |
| Hosted UI Domain | `https://ease-dashboard.auth.us-east-1.amazoncognito.com` |
| MFA | Optional (TOTP) |
| Password Policy | 12 char min, upper + lower + number + symbol |
| Custom Attributes | `custom:organization_id`, `custom:role` |
| Groups | `super_admin`, `admin`, `team_member`, `client_admin`, `client_viewer` |
| Token Validity | Access: 24hr, ID: 24hr, Refresh: 30d |

---

## 2. VPC Networking

| Resource | Value |
|----------|-------|
| VPC ID | `vpc-043c7c09d96a5ec71` |
| CIDR | `10.2.0.0/16` |
| Internet Gateway | `igw-03276179956796a99` |
| NAT Gateway | `nat-05f7603e15300542a` |
| Elastic IP | `eipalloc-079043f457ba5fbed` |

### Subnets

| Name | Subnet ID | CIDR | AZ | Tier |
|------|-----------|------|----|------|
| ease-dashboard-public-1a | `subnet-0faac7cdee97c1385` | 10.2.1.0/24 | us-east-1a | Public |
| ease-dashboard-public-1b | `subnet-07579fbea055a5165` | 10.2.2.0/24 | us-east-1b | Public |
| ease-dashboard-private-1a | `subnet-0cb9db2eaea4378f0` | 10.2.10.0/24 | us-east-1a | Private |
| ease-dashboard-private-1b | `subnet-007fec31b0604c4c1` | 10.2.11.0/24 | us-east-1b | Private |
| ease-dashboard-isolated-1a | `subnet-00889c66e0fb5e637` | 10.2.20.0/24 | us-east-1a | Isolated |
| ease-dashboard-isolated-1b | `subnet-05814b3e33b007cd4` | 10.2.21.0/24 | us-east-1b | Isolated |

### Route Tables

| Name | Route Table ID | Routes |
|------|---------------|--------|
| ease-dashboard-public-rt | `rtb-02d642038acb9fc9a` | 0.0.0.0/0 → IGW |
| ease-dashboard-private-rt | `rtb-0dbe1cc40ae8d351d` | 0.0.0.0/0 → NAT |
| ease-dashboard-isolated-rt | `rtb-0b4b5a0583fe6f8fe` | Local only (no internet) |

### Security Groups

| Name | SG ID | Inbound Rules |
|------|-------|---------------|
| ease-dashboard-alb | `sg-0091ea9d588cce54d` | 80/tcp from 0.0.0.0/0, 443/tcp from 0.0.0.0/0 |
| ease-dashboard-ecs-tasks | `sg-00424b6658d40047b` | 3000/tcp from ALB SG, 8080/tcp from ALB SG |
| ease-dashboard-rds | `sg-04f3ce2bd28e309c6` | 5432/tcp from ECS SG only |
| ease-dashboard-redis | `sg-09c18068b12bc8cbd` | 6379/tcp from ECS SG only |

---

## 3. RDS PostgreSQL

| Resource | Value |
|----------|-------|
| Identifier | `ease-dashboard-db` |
| ARN | `arn:aws:rds:us-east-1:038329057502:db:ease-dashboard-db` |
| Engine | PostgreSQL 17.6 |
| Instance Class | db.t4g.medium |
| DB Name | `ease_dashboard` |
| Master User | `easeadmin` |
| Master Password | `<ROTATE-AND-STORE-IN-SECRETS-MANAGER>` |
| Endpoint | `ease-dashboard-db.co98uum24e3s.us-east-1.rds.amazonaws.com` |
| Port | 5432 |
| Multi-AZ | Yes |
| Storage | 50GB gp3, auto-scaling to 200GB |
| Encryption | KMS (`alias/ease-dashboard-rds`, key `527d6165-c390-4327-bdc7-5fc9b7311817`) |
| Backup Retention | 7 days |
| DB Subnet Group | `ease-dashboard-db-subnets` (isolated subnets) |

**Connection String (template):**
```
postgresql://easeadmin:<ROTATE-AND-STORE-IN-SECRETS-MANAGER>@ease-dashboard-db.co98uum24e3s.us-east-1.rds.amazonaws.com:5432/ease_dashboard
```

---

## 4. ECR Repositories

| Repository | URI |
|------------|-----|
| ease-dashboard-api | `038329057502.dkr.ecr.us-east-1.amazonaws.com/ease-dashboard-api` |
| ease-dashboard-frontend | `038329057502.dkr.ecr.us-east-1.amazonaws.com/ease-dashboard-frontend` |
| ease-dashboard-worker | `038329057502.dkr.ecr.us-east-1.amazonaws.com/ease-dashboard-worker` |

All repos have **scan-on-push** enabled and **KMS encryption**.

---

## 5. ECS Cluster

| Resource | Value |
|----------|-------|
| Cluster Name | `ease-dashboard` |
| Cluster ARN | `arn:aws:ecs:us-east-1:038329057502:cluster/ease-dashboard` |
| Capacity Providers | FARGATE, FARGATE_SPOT |
| Default Strategy | FARGATE (weight=1, base=1) |

---

## 6. S3 Bucket

| Resource | Value |
|----------|-------|
| Bucket Name | `ease-dashboard-documents-038329057502` |
| ARN | `arn:aws:s3:::ease-dashboard-documents-038329057502` |
| Encryption | SSE-KMS (bucket key enabled) |
| Versioning | Enabled |
| Public Access | All blocked |
| Lifecycle | Standard → Standard-IA after 90 days |
| CORS | Allows easecompliance.ai |

---

## 7. SQS Queues

All queues: VisibilityTimeout=300s, DLQ maxReceiveCount=3

| Main Queue | DLQ |
|------------|-----|
| `ease-scrape-regulatory-feed` | `ease-scrape-regulatory-feed-dlq` |
| `ease-process-inbound-email` | `ease-process-inbound-email-dlq` |
| `ease-sync-training-data` | `ease-sync-training-data-dlq` |
| `ease-monitor-license-renewals` | `ease-monitor-license-renewals-dlq` |
| `ease-run-audit-scan` | `ease-run-audit-scan-dlq` |
| `ease-generate-compliance-report` | `ease-generate-compliance-report-dlq` |

**Queue URL pattern:** `https://sqs.us-east-1.amazonaws.com/038329057502/<queue-name>`

---

## 8. ElastiCache Redis

| Resource | Value |
|----------|-------|
| Cluster ID | `ease-dashboard-cache` |
| ARN | `arn:aws:elasticache:us-east-1:038329057502:cluster:ease-dashboard-cache` |
| Engine | Redis 7.1 |
| Node Type | cache.t4g.micro |
| Endpoint | `ease-dashboard-cache.38nbhc.0001.use1.cache.amazonaws.com` |
| Port | 6379 |
| Subnet Group | `ease-dashboard-cache-subnets` (isolated subnets) |

---

## 9. Route 53

| Resource | Value |
|----------|-------|
| Domain | `easecompliance.ai` |
| Hosted Zone ID | `Z0621999WW7QMWNEJX4T` |
| Status | Auto-created by Route53 Registrar |

---

## 10. KMS Keys

| Alias | Key ID | Usage |
|-------|--------|-------|
| `alias/ease-dashboard-rds` | `527d6165-c390-4327-bdc7-5fc9b7311817` | RDS encryption |

---

## Quick Reference — Environment Variables

```bash
# Cognito
COGNITO_USER_POOL_ID=us-east-1_Viy84suk7
COGNITO_CLIENT_ID=1kqcci0kp7aui928t4peb2lghg
COGNITO_DOMAIN=https://ease-dashboard.auth.us-east-1.amazoncognito.com

# Database (update endpoint when RDS is ready)
DATABASE_URL=postgresql://easeadmin:<ROTATE-AND-STORE-IN-SECRETS-MANAGER>@ease-dashboard-db.co98uum24e3s.us-east-1.rds.amazonaws.com:5432/ease_dashboard

# Redis (update endpoint when cache is ready)
REDIS_URL=redis://ease-dashboard-cache.38nbhc.0001.use1.cache.amazonaws.com:6379

# S3
S3_BUCKET=ease-dashboard-documents-038329057502

# ECR
ECR_API=038329057502.dkr.ecr.us-east-1.amazonaws.com/ease-dashboard-api
ECR_FRONTEND=038329057502.dkr.ecr.us-east-1.amazonaws.com/ease-dashboard-frontend
ECR_WORKER=038329057502.dkr.ecr.us-east-1.amazonaws.com/ease-dashboard-worker

# ECS
ECS_CLUSTER=ease-dashboard

# VPC
VPC_ID=vpc-043c7c09d96a5ec71
PUBLIC_SUBNETS=subnet-0faac7cdee97c1385,subnet-07579fbea055a5165
PRIVATE_SUBNETS=subnet-0cb9db2eaea4378f0,subnet-007fec31b0604c4c1
ISOLATED_SUBNETS=subnet-00889c66e0fb5e637,subnet-05814b3e33b007cd4

# Security Groups
ALB_SG=sg-0091ea9d588cce54d
ECS_SG=sg-00424b6658d40047b
RDS_SG=sg-04f3ce2bd28e309c6
REDIS_SG=sg-09c18068b12bc8cbd

# SQS Queue URLs
SQS_SCRAPE_REGULATORY=https://sqs.us-east-1.amazonaws.com/038329057502/ease-scrape-regulatory-feed
SQS_PROCESS_EMAIL=https://sqs.us-east-1.amazonaws.com/038329057502/ease-process-inbound-email
SQS_SYNC_TRAINING=https://sqs.us-east-1.amazonaws.com/038329057502/ease-sync-training-data
SQS_MONITOR_RENEWALS=https://sqs.us-east-1.amazonaws.com/038329057502/ease-monitor-license-renewals
SQS_AUDIT_SCAN=https://sqs.us-east-1.amazonaws.com/038329057502/ease-run-audit-scan
SQS_COMPLIANCE_REPORT=https://sqs.us-east-1.amazonaws.com/038329057502/ease-generate-compliance-report
```

---

## Pending Actions

- [x] Update `DATABASE_URL` with RDS endpoint (done: `ease-dashboard-db.co98uum24e3s.us-east-1.rds.amazonaws.com`)
- [x] Update `REDIS_URL` with ElastiCache endpoint (done: `ease-dashboard-cache.38nbhc.0001.use1.cache.amazonaws.com`)
- [ ] Configure custom domain `auth.easecompliance.ai` for Cognito (requires ACM certificate)
- [ ] Create ACM certificate for `*.easecompliance.ai` and `easecompliance.ai`
- [ ] Set up ALB with HTTPS listener
- [ ] Create ECS task definitions and services
- [ ] Store RDS password in AWS Secrets Manager (recommended)

---

## 11. ALB (Application Load Balancer)

| Resource | Value |
|----------|-------|
| ALB Name | `ease-dashboard-alb` |
| ALB ARN | `arn:aws:elasticloadbalancing:us-east-1:038329057502:loadbalancer/app/ease-dashboard-alb/953a2e9f7d664476` |
| DNS Name | `ease-dashboard-alb-1635243192.us-east-1.elb.amazonaws.com` |
| HTTPS Listener | Port 443, TLS 1.3, ACM cert |
| HTTP Listener | Port 80, redirects to HTTPS |
| API Target Group | `ease-dashboard-api-tg` (port 8000, /api/* + /health) |
| Frontend Target Group | `ease-dashboard-frontend-tg` (port 3000, default) |

## 12. ACM Certificate

| Resource | Value |
|----------|-------|
| ARN | `arn:aws:acm:us-east-1:038329057502:certificate/5846e0c0-5422-47fc-8562-9efc2429196c` |
| Domains | `easecompliance.ai`, `*.easecompliance.ai` |
| Status | ISSUED |

## 13. ECS Services

| Service | Task Definition | Desired Count |
|---------|----------------|---------------|
| ease-dashboard-api | ease-dashboard-api:1 | 1 |
| ease-dashboard-frontend | ease-dashboard-frontend:1 | 1 |

## 14. IAM Roles

| Role | ARN |
|------|-----|
| Execution Role | `arn:aws:iam::038329057502:role/ease-dashboard-ecs-execution` |
| Task Role | `arn:aws:iam::038329057502:role/ease-dashboard-ecs-task` (S3 + SQS + Cognito) |

## 15. Route 53 DNS

| Record | Type | Target |
|--------|------|--------|
| easecompliance.ai | A (alias) | ease-dashboard-alb |
| *.easecompliance.ai | A (alias) | ease-dashboard-alb |

## 16. GitHub Secrets (EASE-Compliance-Advisors/EASE-Dashboard_V2)

- AWS_ACCESS_KEY_ID ✅
- AWS_SECRET_ACCESS_KEY ✅

## 17. ECS Task Role — inline policies

Attached to `ease-dashboard-ecs-task` (role ARN in §14).

| Policy name | Purpose | Added |
|---|---|---|
| ease-dashboard-permissions | S3 documents, SQS, `cognito-idp:AdminGetUser` + `ListUsers` | provisioning |
| ease-dashboard-s3-documents | Legacy `ease-dashboard-documents` bucket access | provisioning |
| ease-dashboard-ssm-access | `ssm:GetParameter*` on `/ease-dashboard/*` | provisioning |
| ease-dashboard-ssm-talentlms | TalentLMS API key SSM param | provisioning |
| NMLSPipelineAccess | NMLS S3 + SQS pipeline | provisioning |
| **ease-dashboard-cognito-invitations** | `AdminCreateUser` / `AdminSetUserPassword` / `AdminAddUserToGroup` / `AdminDeleteUser` on the pool — required by invitation accept flow | **2026-04-22 (PR #93)** |
| **ease-dashboard-mailgun-secret** | `secretsmanager:GetSecretValue` on `ease-dashboard/mailgun*` — required by `mailgun_service` | **2026-04-22 (PR #93)** |

> ⚠️ These are inline policies, not Terraform-managed. If this role is ever
> recreated (e.g. via a future IaC migration), the two invitation-related
> policies above MUST be re-attached or the invitation accept + email flows
> break. The `/healthz/deep` preflight (§19) catches this on next deploy.

## 18. Task definition env vars — non-obvious

Manually set on `ease-dashboard-api` (container `api`) via the task def, not via
GitHub Secrets. Preserved across deploys (because the workflow re-registers
the task def from the current container definitions) but not in source control.

| Var | Value | Added | Consumer |
|---|---|---|---|
| APP_BASE_URL | `https://easecompliance.ai` | 2026-04-22 | `app/services/invitation_service.py` — builds accept-link URLs in Mailgun emails |

## 19. Deploy preflight — `/healthz/deep`

Added 2026-04-22. Runs as the last step of `.github/workflows/deploy.yml` after
`update-service` returns, and fails the deploy if any external dependency is
misconfigured.

Checks (see `backend/app/api/v1/endpoints/health_deep.py`):
- `env.required` — required env vars are set
- `db.ping` — DB reachable
- `db.rls.invitations` — expected RLS policies present + RLS forced
- `cognito.write` — `AdminCreateUser` + `AdminDeleteUser` IAM proven via a
  sentinel user cycle (creates then deletes `preflight-sentinel+<uuid>@example.invalid`)
- `secrets.mailgun` — Secrets Manager IAM + key format check
- `mailgun.auth` — API key works for the configured sending domain
- `s3.head_bucket` — S3 bucket reachable

Endpoint is unauthenticated (so CI can probe without a JWT); response contains
no PII. 200 on all-pass, 503 on any fail. Body always includes the full check
list, so operators can see failure latency + details without reading backend
logs.

## 20. Observability — SNS + CloudWatch alarms

Added 2026-04-22.

### SNS topic
`arn:aws:sns:us-east-1:038329057502:ease-dashboard-alerts`

Subscribers:
- tpfund@easeca.com (email — **requires click-confirmation on first subscribe**)

Add more subscribers with:
```
aws sns subscribe --topic-arn arn:aws:sns:us-east-1:038329057502:ease-dashboard-alerts \
  --protocol email --notification-endpoint <address>
```

### CloudWatch metric filters on `/ecs/ease-dashboard-api`

| Filter name | Pattern | Metric | Catches |
|---|---|---|---|
| `ease-api-5xx` | `"HTTP/1.1\" 5"` | `EaseDashboard/ApiServer5xx` | Any 5xx response — general health regression preflight can't cover |
| `ease-invitation-bounces` | `invitation.delivery.bounced` | `EaseDashboard/InvitationBounces` | Mailgun permanent_fail webhook events — deliverability regression |
| `ease-webhook-auth-failures` | `"Mailgun webhook signature verification failed"` | `EaseDashboard/WebhookAuthFailures` | Bad HMAC on invitation webhook — config drift OR hostile traffic |

These patterns are coupled to logger strings in `invitation_service.record_delivery_event` and `invitations.py` — don't rename them without updating the filter patterns.

### CloudWatch alarms → SNS

| Alarm | Condition | Means |
|---|---|---|
| `ease-api-5xx-surge` | `ApiServer5xx > 20` over 5 min | Regression; may indicate IAM drift preflight missed (e.g. a permission needed only on a specific code path) |
| `ease-invitation-bounce-spike` | `InvitationBounces > 5` over 1 hour | Mailgun domain reputation problem OR recipient-side mail server rejecting |
| `ease-webhook-auth-failure-spike` | `WebhookAuthFailures > 10` over 5 min | Either the Mailgun webhook signing key has rotated and the secret is stale, or someone is probing our webhook endpoint |

All alarms fire to `ease-dashboard-alerts`. `ease-api-5xx-surge` also fires OK-state so the email confirms resolution.

`--treat-missing-data notBreaching` on all three: no data = not alarming (prevents false alarms during low-traffic windows).

## 21. Microsoft (Entra) SSO via Cognito OIDC

Added 2026-04-22.

### Microsoft side (existing app reused)

App registration **"EASE Compliance Calendar"** in the EASE Entra tenant
(`003bdbc1-0eb6-498e-aa06-899f7137447d`).
- Client ID: `b05f69b7-0cec-485a-9949-7b297fa2b2d3`
- Client secret stored in ECS task env `MICROSOFT_CLIENT_SECRET` + in the Cognito
  OIDC provider config (pasted when `create-identity-provider` was called).
- Redirect URI added for Cognito: `https://ease-dashboard.auth.us-east-1.amazoncognito.com/oauth2/idpresponse`
- Delegated permissions already granted: `User.Read`, `offline_access`, plus
  Calendars/OnlineMeetings used by the calendar integration. The calendar
  feature continues to use its own redirect URI; SSO uses a second redirect URI
  on the same app registration.

### Cognito side

- User pool: `us-east-1_Viy84suk7`
- Identity provider `Microsoft` (OIDC) created, issuer = `https://login.microsoftonline.com/003bdbc1-0eb6-498e-aa06-899f7137447d/v2.0`
- Attribute mapping: email → email, name → name, username → sub
- App client `1kqcci0kp7aui928t4peb2lghg`:
  - SupportedIdentityProviders: `COGNITO`, `Microsoft`
  - AllowedOAuthFlows: `code`
  - AllowedOAuthScopes: `openid`, `profile`, `email`
  - CallbackURLs: `https://easecompliance.ai/api/auth/sso-callback`
  - LogoutURLs: `https://easecompliance.ai/login`

### Frontend flow

1. Login page button "Sign in with Microsoft" → `GET {cognito-domain}/oauth2/authorize?identity_provider=Microsoft&...`
2. Cognito hosted UI redirects to Microsoft → user authenticates
3. Microsoft → Cognito → `https://easecompliance.ai/api/auth/sso-callback?code=...`
4. `sso-callback` route:
   - Exchanges code for tokens at `{cognito-domain}/oauth2/token`
   - Decodes id_token for email + sub
   - Looks up `public_users` by email — **user must already exist (pre-invited)**
   - Hands tokens to `/api/auth/session` to set HttpOnly cookies
   - Redirects to `/dashboard`
5. On any failure, redirects to `/login?sso_error=<reason>` which the page surfaces to the user.

### Known v1 limitations

- First-time Microsoft sign-in by a non-invited user shows "not provisioned"
  rather than auto-creating the public_users row. Raises the bar slightly for
  onboarding but prevents unknown M365 users from gaining access automatically.
- No account linking: a user who exists in public_users via email+password
  invite will be found by email lookup when they SSO, but Cognito will create
  a separate federated identity under the covers. This is fine — we key the
  app on `public_users.email`, not on the Cognito sub.
