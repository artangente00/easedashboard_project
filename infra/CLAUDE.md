# EASE Dashboard v2 — AWS Infrastructure Agent

## Mission
Set up the AWS infrastructure for EASE Dashboard using AWS CLI. This is an enterprise compliance platform — it needs production-grade infra from day one.

## AWS Account: 038329057502 (us-east-1)
## Domain: easecompliance.ai (registered, may still be propagating)

## What to Build (in order)

### 1. Cognito User Pool
```
Pool name: ease-dashboard-users
Groups: super_admin, admin, team_member, client_admin, client_viewer
App client: ease-dashboard-app (no secret for SPA)
Hosted UI domain: auth.easecompliance.ai (or ease-dashboard.auth.us-east-1.amazoncognito.com)
Password policy: 12 char min, uppercase, lowercase, number, special
MFA: optional (TOTP)
Token validity: access=24hr, refresh=30d, id=24hr
Custom attributes: organization_id (string), role (string)
```

### 2. RDS PostgreSQL
```
Engine: PostgreSQL 17
Instance: db.t4g.medium (can scale later)
DB name: ease_dashboard
Master user: easeadmin
Storage: 50GB gp3, auto-scaling to 200GB
Multi-AZ: yes
Encryption: yes (KMS)
Backup: 7 days retention
DB subnet group: use existing private subnets or create new
Security group: allow 5432 from ECS tasks only
Identifier: ease-dashboard-db
```

### 3. VPC (check if existing LicensingHound VPC can be shared, otherwise create new)
```
CIDR: 10.1.0.0/16 (different from LicensingHound if separate)
Public subnets: 2 (for ALB)
Private subnets: 2 (for ECS, NAT)
Isolated subnets: 2 (for RDS, Redis)
NAT Gateway: 1 (cost optimization)
```

### 4. ECR Repositories
```
ease-dashboard-api
ease-dashboard-frontend
ease-dashboard-worker
```

### 5. ECS Cluster
```
Cluster name: ease-dashboard
Capacity: Fargate
```

### 6. S3 Bucket
```
Bucket: ease-dashboard-documents-038329057502
Encryption: SSE-KMS
Versioning: enabled
Lifecycle: move to IA after 90 days
Block public access: all
CORS: allow easecompliance.ai
```

### 7. SQS Queues (6 pairs — main + DLQ)
```
ease-scrape-regulatory-feed / ease-scrape-regulatory-feed-dlq
ease-process-inbound-email / ease-process-inbound-email-dlq
ease-sync-training-data / ease-sync-training-data-dlq
ease-monitor-license-renewals / ease-monitor-license-renewals-dlq
ease-run-audit-scan / ease-run-audit-scan-dlq
ease-generate-compliance-report / ease-generate-compliance-report-dlq
Visibility: 300s, DLQ maxReceiveCount: 3
```

### 8. ElastiCache Redis
```
Engine: Redis 7
Node type: cache.t4g.micro
Cluster name: ease-dashboard-cache
Subnet group: isolated subnets
```

### 9. Route 53 (once domain is active)
- Check if hosted zone was auto-created
- If not, create hosted zone for easecompliance.ai

### 10. Output a summary file
Write infra/INFRA_SUMMARY.md with all resource IDs, ARNs, endpoints, and connection strings.

## Rules
- Use AWS CLI only (no Terraform yet — we'll add IaC later)
- Tag EVERYTHING: Project=ease-dashboard, Environment=production, ManagedBy=chloe
- Use the existing AWS credentials (already configured)
- Generate a strong random password for RDS (save it to the summary)
- Do NOT delete or modify any LicensingHound resources
- If a VPC already exists that can be reused, prefer that over creating a new one

## When done
Run: openclaw system event --text "Done: AWS infrastructure provisioned — Cognito, RDS, ECS, S3, SQS, Redis, ECR all ready" --mode now
