# Staging Environment — Setup Plan

## Status (as of 2026-04-22)

### Provisioned
- **RDS**: `ease-dashboard-staging-db` (db.t4g.micro, Postgres 17.6, 20GB gp3, encrypted, private subnets, same SG as prod `sg-04f3ce2bd28e309c6`, single-AZ). Master password stored in Secrets Manager at `ease-dashboard/staging-db-password` (JSON `{"password":"..."}`). Initial DB name `ease_dashboard_staging`. Expect availability ~10 min after creation.
- **Cognito**:
  - User Pool `us-east-1_or6HqBkEg` (name `ease-dashboard-staging`)
  - App Client `1opd40cvnfrsrgmlt5d5th23bn` (no secret, USER_PASSWORD + SRP + REFRESH auth flows)
  - 5 groups: `super_admin`, `admin`, `team_member`, `client_admin`, `client_viewer`
  - MFA OFF (prod is OPTIONAL)
  - Password policy: 8+ chars, upper/lower/number/symbol (prod is 12)

### Still to build

1. **ECS task definitions** for staging — copies of `ease-dashboard-api`, `ease-dashboard-frontend`, `ease-dashboard-worker` with:
   - `DATABASE_URL` pointed at staging RDS
   - `COGNITO_USER_POOL_ID` = `us-east-1_or6HqBkEg`
   - `COGNITO_APP_CLIENT_ID` = `1opd40cvnfrsrgmlt5d5th23bn`
   - `APP_BASE_URL` = `https://staging.easecompliance.ai`
   - `APP_ENV` = `staging`
   - `SENTRY_ENV` = `staging`
   - Sentry DSNs: can share prod DSNs but with environment tag = `staging`, OR create separate staging Sentry projects.
   - Mailgun: share prod domain initially; filter events in webhook by checking `v:app_env == 'staging'` to avoid cross-environment pollution. Long-term: separate Mailgun sandbox.

2. **ECS services** — on the same cluster `ease-dashboard`. Name them `ease-dashboard-staging-api`, `ease-dashboard-staging-frontend`, `ease-dashboard-staging-worker`. Desired count = 1 each.

3. **ALB routing** — option A: reuse the prod ALB, add a listener rule on 443 that matches host header `staging.easecompliance.ai` and forwards to staging target groups. Option B: separate ALB (~$16/mo extra; cleaner isolation). **Recommend A** for cost, isolation is managed by the host rule.

4. **Route 53** — add `staging.easecompliance.ai` A-alias record pointing at the same ALB as prod. `*.easecompliance.ai` ACM cert already covers this.

5. **Migrations** — run `alembic upgrade head` against staging DB once ECS task can reach it. Simplest path: re-use the existing ECS migration step in `deploy.yml` but override `DATABASE_URL` when branch is `staging`.

6. **Deploy workflow** — `.github/workflows/deploy.yml` currently triggers on push to `main`. Add `staging` branch trigger + a `target: staging | production` selector logic that:
   - Picks different ECS task def families (`ease-dashboard-staging-api` vs `ease-dashboard-api`)
   - Picks different ECS services
   - Different image tags (`staging-${sha}` vs `${sha}`)

7. **GitHub Actions secrets** — if staging uses distinct Mailgun/Stripe/etc. creds, add a second set of secrets namespaced as `STAGING_*`. If sharing creds, no new secrets needed.

## Proposed rollout order

1. Let RDS come up + run migrations against it (one-off ECS task with overridden DATABASE_URL)
2. Register staging task defs
3. Create ECS services
4. Add ALB listener rule + target groups + health checks
5. Add DNS record
6. Point browser at `staging.easecompliance.ai`, verify login page loads + `/healthz/deep` returns 200
7. Update deploy.yml to handle `staging` branch
8. Create `staging` git branch from current main
9. Push change, verify staging redeploys, prod untouched

Estimated time if pairing: ~2-3 hours of focused work.

## Cost

- RDS db.t4g.micro single-AZ: ~$13/mo
- ALB listener rule: $0 (free rules on existing ALB)
- No extra ECS cost beyond Fargate per-vCPU-hour of the staging tasks (~$10-15/mo for 1 task each, 0.25 vCPU)
- Cognito: $0 (MAU-based pricing, staging traffic is dev-only)
- Sentry: $0 if sharing prod projects with `environment=staging` tag

**Total: ~$25-30/mo.**

## Files / refs

- `infra/INFRA_SUMMARY.md` — prod inventory
- `infra/terraform/` — IaC for IAM + SNS + CloudWatch (v1); staging should eventually be modeled as Terraform workspaces or a separate state file
- Secrets Manager: `ease-dashboard/staging-db-password`
