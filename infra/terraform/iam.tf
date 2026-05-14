# Inline IAM policies that were hand-added to ease-dashboard-ecs-task during
# the invitation rollout. Both are REQUIRED — losing them breaks the
# invitation accept flow and email sending. See INFRA_SUMMARY.md §17.

resource "aws_iam_role_policy" "cognito_invitations" {
  name = "ease-dashboard-cognito-invitations"
  role = local.ecs_task_role

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid    = "CognitoAdminForInvitations"
        Effect = "Allow"
        Action = [
          "cognito-idp:AdminCreateUser",
          "cognito-idp:AdminSetUserPassword",
          "cognito-idp:AdminAddUserToGroup",
          "cognito-idp:AdminDeleteUser",
        ]
        Resource = [
          "arn:aws:cognito-idp:${local.region}:${local.account_id}:userpool/${local.cognito_pool}",
          "arn:aws:cognito-idp:${local.region}:${local.account_id}:userpool/${local.cognito_staging_pool}",
        ]
      },
    ]
  })
}

resource "aws_iam_role_policy" "mailgun_secret" {
  name = "ease-dashboard-mailgun-secret"
  role = local.ecs_task_role

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid      = "MailgunSecretRead"
        Effect   = "Allow"
        Action   = "secretsmanager:GetSecretValue"
        Resource = "arn:aws:secretsmanager:${local.region}:${local.account_id}:secret:ease-dashboard/mailgun*"
      },
    ]
  })
}

# Fireflies.ai API key + webhook secret. Needed so fireflies_service can
# fetch the key at runtime (boto3 → Secrets Manager). Applied out-of-band
# via `aws iam put-role-policy` on 2026-04-23 to unblock huddle sync; this
# resource just brings the live state under Terraform management.
resource "aws_iam_role_policy" "fireflies_secret" {
  name = "ease-dashboard-fireflies-secret"
  role = local.ecs_task_role

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid      = "FirefliesSecretsRead"
        Effect   = "Allow"
        Action   = "secretsmanager:GetSecretValue"
        Resource = "arn:aws:secretsmanager:${local.region}:${local.account_id}:secret:ease-dashboard/fireflies*"
      },
    ]
  })
}
