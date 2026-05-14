# SNS topic + metric filters + alarms added during the observability rollout.
# See INFRA_SUMMARY.md §20. Keep the metric-filter `pattern` values EXACTLY
# in sync with the logger strings in
#   backend/app/services/invitation_service.record_delivery_event
# and the webhook signature-verify failure log, or alarms stop firing.

resource "aws_sns_topic" "alerts" {
  name = "ease-dashboard-alerts"
}

resource "aws_sns_topic_subscription" "alerts_email" {
  topic_arn = aws_sns_topic.alerts.arn
  protocol  = "email"
  endpoint  = "tpfund@easeca.com"
  # NOTE: email subscriptions require manual click-confirmation; Terraform
  # can't complete them. After apply, check inbox and click the link.
}

# ─── Metric filters on /ecs/ease-dashboard-api ──────────────────────────

resource "aws_cloudwatch_log_metric_filter" "api_5xx" {
  name           = "ease-api-5xx"
  log_group_name = "/ecs/ease-dashboard-api"
  pattern        = "\"HTTP/1.1\\\" 5\""

  metric_transformation {
    name          = "ApiServer5xx"
    namespace     = "EaseDashboard"
    value         = "1"
    default_value = "0"
    unit          = "None"
  }
}

resource "aws_cloudwatch_log_metric_filter" "invitation_bounces" {
  name           = "ease-invitation-bounces"
  log_group_name = "/ecs/ease-dashboard-api"
  pattern        = "invitation.delivery.bounced"

  metric_transformation {
    name          = "InvitationBounces"
    namespace     = "EaseDashboard"
    value         = "1"
    default_value = "0"
    unit          = "None"
  }
}

resource "aws_cloudwatch_log_metric_filter" "webhook_auth_failures" {
  name           = "ease-webhook-auth-failures"
  log_group_name = "/ecs/ease-dashboard-api"
  pattern        = "\"Mailgun webhook signature verification failed\""

  metric_transformation {
    name          = "WebhookAuthFailures"
    namespace     = "EaseDashboard"
    value         = "1"
    default_value = "0"
    unit          = "None"
  }
}

# ─── Alarms ─────────────────────────────────────────────────────────────

resource "aws_cloudwatch_metric_alarm" "api_5xx_surge" {
  alarm_name          = "ease-api-5xx-surge"
  alarm_description   = "EASE API 5xx responses > 20 in 5 min — possible regression"
  namespace           = "EaseDashboard"
  metric_name         = "ApiServer5xx"
  statistic           = "Sum"
  period              = 300
  evaluation_periods  = 1
  threshold           = 20
  comparison_operator = "GreaterThanThreshold"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.alerts.arn]
  ok_actions          = [aws_sns_topic.alerts.arn]
}

resource "aws_cloudwatch_metric_alarm" "invitation_bounce_spike" {
  alarm_name          = "ease-invitation-bounce-spike"
  alarm_description   = "> 5 invitation emails bounced in 1 hour — check Mailgun domain reputation / recipient servers"
  namespace           = "EaseDashboard"
  metric_name         = "InvitationBounces"
  statistic           = "Sum"
  period              = 3600
  evaluation_periods  = 1
  threshold           = 5
  comparison_operator = "GreaterThanThreshold"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.alerts.arn]
}

resource "aws_cloudwatch_metric_alarm" "webhook_auth_failure_spike" {
  alarm_name          = "ease-webhook-auth-failure-spike"
  alarm_description   = "> 10 Mailgun webhook signature failures in 5 min — config drift or hostile traffic"
  namespace           = "EaseDashboard"
  metric_name         = "WebhookAuthFailures"
  statistic           = "Sum"
  period              = 300
  evaluation_periods  = 1
  threshold           = 10
  comparison_operator = "GreaterThanThreshold"
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.alerts.arn]
}
