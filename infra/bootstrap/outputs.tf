# Copy TF_STATE_BUCKET and AWS_REGION into GitHub:
# repo Settings > Secrets and variables > Actions > Variables.
# Then create an access key for each user (IAM > Users > Security credentials).

output "TF_STATE_BUCKET" {
  value = aws_s3_bucket.state.bucket
}

output "AWS_REGION" {
  value = var.aws_region
}

output "plan_user" {
  value = aws_iam_user.plan.name
}

output "deploy_user" {
  value = aws_iam_user.deploy.name
}
