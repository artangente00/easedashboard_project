#!/bin/bash
# One-time bootstrap: import the resources that already exist in prod so
# `terraform plan` sees them as unchanged rather than proposing to create
# duplicates. Run this ONCE after the first `terraform init`.
#
# Safe to re-run — `terraform import` is idempotent (re-importing an
# already-managed resource is a no-op + error; we can ignore those).

set -e
cd "$(dirname "$0")"

echo "==> Importing IAM inline policies..."
terraform import aws_iam_role_policy.cognito_invitations \
  ease-dashboard-ecs-task:ease-dashboard-cognito-invitations || true
terraform import aws_iam_role_policy.mailgun_secret \
  ease-dashboard-ecs-task:ease-dashboard-mailgun-secret || true

echo "==> Importing SNS topic + subscription..."
terraform import aws_sns_topic.alerts \
  arn:aws:sns:us-east-1:038329057502:ease-dashboard-alerts || true

# The email subscription ARN from AWS has a stable UUID suffix — look it up
# at import time rather than hardcoding.
SUB_ARN=$(aws sns list-subscriptions-by-topic \
  --topic-arn arn:aws:sns:us-east-1:038329057502:ease-dashboard-alerts \
  --query "Subscriptions[?Protocol=='email' && Endpoint=='tpfund@easeca.com'].SubscriptionArn" \
  --output text)
if [ -n "$SUB_ARN" ] && [ "$SUB_ARN" != "PendingConfirmation" ]; then
  terraform import aws_sns_topic_subscription.alerts_email "$SUB_ARN" || true
else
  echo "  SKIP: SNS email subscription is PendingConfirmation or missing"
fi

echo "==> Importing CloudWatch metric filters..."
terraform import aws_cloudwatch_log_metric_filter.api_5xx \
  "/ecs/ease-dashboard-api:ease-api-5xx" || true
terraform import aws_cloudwatch_log_metric_filter.invitation_bounces \
  "/ecs/ease-dashboard-api:ease-invitation-bounces" || true
terraform import aws_cloudwatch_log_metric_filter.webhook_auth_failures \
  "/ecs/ease-dashboard-api:ease-webhook-auth-failures" || true

echo "==> Importing CloudWatch alarms..."
terraform import aws_cloudwatch_metric_alarm.api_5xx_surge ease-api-5xx-surge || true
terraform import aws_cloudwatch_metric_alarm.invitation_bounce_spike ease-invitation-bounce-spike || true
terraform import aws_cloudwatch_metric_alarm.webhook_auth_failure_spike ease-webhook-auth-failure-spike || true

echo "==> Importing Cognito OIDC provider..."
terraform import aws_cognito_identity_provider.microsoft \
  us-east-1_Viy84suk7:Microsoft || true

echo
echo "Done. Now run 'terraform plan' — it should show no proposed changes."
echo "Any diffs mean drift between the code and the AWS console; investigate."
