# ------------------------------------------------------------------
# Emails me when the contact form fails. Visitors only see an error if their
# message couldn't be saved, so this is how I find out about a failed email.
#
# Alerts go through SNS rather than SES, so they still arrive if SES is the
# problem. SNS sends a confirmation link on the first apply: it must be clicked.
# ------------------------------------------------------------------

resource "aws_sns_topic" "alerts" {
  name = "${local.name}-alerts"
}

resource "aws_sns_topic_subscription" "alerts_email" {
  topic_arn = aws_sns_topic.alerts.arn
  protocol  = "email"
  endpoint  = var.notification_email
}

# Counts the markers logged by backend/src/contact.ts ("?" means "any of these").
resource "aws_cloudwatch_log_metric_filter" "contact_failures" {
  name           = "${local.name}-contact-failures"
  log_group_name = aws_cloudwatch_log_group.fn["contact"].name
  pattern        = "?CONTACT_EMAIL_FAILED ?CONTACT_SAVE_FAILED"

  metric_transformation {
    name      = "ContactFailures"
    namespace = local.name
    value     = "1"
  }
}

resource "aws_cloudwatch_metric_alarm" "contact_failures" {
  alarm_name          = "${local.name}-contact-failures"
  alarm_description   = "A contact-form message failed to save or email. Saved messages are in the ${aws_dynamodb_table.messages.name} DynamoDB table; details are in the ${aws_cloudwatch_log_group.fn["contact"].name} logs."
  namespace           = aws_cloudwatch_log_metric_filter.contact_failures.metric_transformation[0].namespace
  metric_name         = aws_cloudwatch_log_metric_filter.contact_failures.metric_transformation[0].name
  statistic           = "Sum"
  period              = 300
  evaluation_periods  = 1
  comparison_operator = "GreaterThanOrEqualToThreshold"
  threshold           = 1
  treat_missing_data  = "notBreaching"
  alarm_actions       = [aws_sns_topic.alerts.arn]
}
