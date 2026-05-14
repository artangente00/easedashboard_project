# EASE Dashboard — Terraform

**Scope (v1):** Manages only the resources that were hand-edited into prod during the invitation + observability + SSO rollouts. Bulk provisioning (VPC, RDS, ECS cluster, ALB, Cognito pool) is still outside Terraform — see `infra/INFRA_SUMMARY.md` for a full inventory.

## Why start small
The original infra was created by hand in the AWS console. Migrating all of it to Terraform in one go is risky. Instead, we Terraform only the bits where drift matters most and expand from there. Today's scope:

- **IAM inline policies** on `ease-dashboard-ecs-task` that we added for Cognito admin + Mailgun secret access (without these two, invitation accept and email-send break — see INFRA_SUMMARY.md §17)
- **SNS** `ease-dashboard-alerts` topic + email subscription (§20)
- **CloudWatch** metric filters + alarms (§20)
- **Cognito OIDC identity provider** for Microsoft + app-client OAuth config (§21)

## State backend

- S3 bucket: `ease-dashboard-terraform-state` (versioned + encrypted)
- DynamoDB lock table: `ease-dashboard-terraform-locks`
- Region: `us-east-1`

Both provisioned manually (bootstrap only happens once).

## First-time setup

```
cd infra/terraform
terraform init
terraform plan   # should show nothing to change if resources were imported
```

## Running

```
terraform plan   # always run before apply, eyeball the diff
terraform apply  # promotes any planned changes
```

## Importing the existing resources

For this bootstrap, resources already exist in AWS. Run `terraform plan` — if Terraform wants to create resources that exist, import them instead:

```
terraform import aws_iam_role_policy.cognito_invitations ease-dashboard-ecs-task:ease-dashboard-cognito-invitations
terraform import aws_iam_role_policy.mailgun_secret      ease-dashboard-ecs-task:ease-dashboard-mailgun-secret
terraform import aws_sns_topic.alerts                    arn:aws:sns:us-east-1:038329057502:ease-dashboard-alerts
# ...etc — full list in `imports.sh`
```

## What's NOT managed (yet)

- VPC / subnets / route tables / security groups (INFRA_SUMMARY.md §2-5)
- RDS instance (§8)
- Cognito user pool itself — only the OIDC identity provider + app client config are managed (§1 vs §21)
- ECS cluster, task defs, services, ALB (§6-7, §13)
- Route 53 records (§15)
- ACM certificate (§12)
- Secrets Manager entries

Next milestone: bring ECS task defs under Terraform so env var changes (like adding `APP_BASE_URL`) go through `plan`/`apply` instead of `register-task-definition` CLI commands.
