# ------------------------------------------------------------------
# One-time setup, run locally with your own AWS credentials:
#   - S3 bucket for Terraform state (used by infra/main)
#   - IAM users that GitHub Actions signs in as
# ------------------------------------------------------------------

terraform {
  required_version = ">= 1.10"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

provider "aws" {
  region = var.aws_region
  default_tags {
    tags = { Project = var.project_name, ManagedBy = "terraform-bootstrap" }
  }
}

data "aws_caller_identity" "current" {}

locals {
  state_bucket = "${var.project_name}-tfstate-${data.aws_caller_identity.current.account_id}"
}

# ---------------- Terraform state bucket ----------------

resource "aws_s3_bucket" "state" {
  bucket = local.state_bucket
  lifecycle {
    prevent_destroy = true
  }
}

resource "aws_s3_bucket_versioning" "state" {
  bucket = aws_s3_bucket.state.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "state" {
  bucket = aws_s3_bucket.state.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_s3_bucket_public_access_block" "state" {
  bucket                  = aws_s3_bucket.state.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

# ---------------- GitHub Actions IAM users ----------------
# The AWS free plan blocks IAM identity providers, so GitHub OIDC isn't available.
# Instead, GitHub Actions signs in as one of two IAM users. Create an access key for
# each in the console and store it as GitHub *environment* secrets (see README):
#   - plan user   -> "plan" environment       (pull requests, read-only)
#   - deploy user -> "production" environment  (main branch only)
# Keys are created by hand, not here, so they never end up in Terraform state.

# Read/write access to the state bucket (plan needs to write the lock file).
data "aws_iam_policy_document" "state_access" {
  statement {
    actions   = ["s3:ListBucket"]
    resources = [aws_s3_bucket.state.arn]
  }
  statement {
    actions   = ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"]
    resources = ["${aws_s3_bucket.state.arn}/*"]
  }
}

# --- Plan user: pull requests. Read-only, so a PR can never change anything. ---

resource "aws_iam_user" "plan" {
  name = "${var.project_name}-github-plan"
}

resource "aws_iam_user_policy_attachment" "plan_readonly" {
  user       = aws_iam_user.plan.name
  policy_arn = "arn:aws:iam::aws:policy/ReadOnlyAccess"
}

resource "aws_iam_user_policy" "plan_state" {
  name   = "terraform-state"
  user   = aws_iam_user.plan.name
  policy = data.aws_iam_policy_document.state_access.json
}

# --- Deploy user: pushes to main. Runs terraform apply and uploads the site. ---
# Terraform has to create IAM roles, Lambda, CloudFront, etc., so this user is broad.
# Its key lives only in the "production" GitHub environment, which only main can use.

resource "aws_iam_user" "deploy" {
  name = "${var.project_name}-github-deploy"
}

resource "aws_iam_user_policy_attachment" "deploy_admin" {
  user       = aws_iam_user.deploy.name
  policy_arn = "arn:aws:iam::aws:policy/AdministratorAccess"
}
