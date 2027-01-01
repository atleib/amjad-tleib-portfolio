# ------------------------------------------------------------------
# Pull request previews: https://preview.<domain>
#
# A second copy of the site hosting (private S3 bucket + CloudFront) that the
# pipeline uploads each pull request to, so it can be tested before merging.
# It shows the most recently built pull request.
#
# The preview uses the live API, so the contact form and visit counter are real.
# Changes to backend/ or infra/ only take effect after merging.
# Only created when var.domain_name is set.
# ------------------------------------------------------------------

locals {
  preview_domain = "preview.${var.domain_name}"
}

resource "aws_s3_bucket" "preview" {
  count         = local.use_domain ? 1 : 0
  bucket        = "${local.name}-preview-${data.aws_caller_identity.current.account_id}"
  force_destroy = true # contents are rebuilt by CI, safe to delete
}

resource "aws_s3_bucket_public_access_block" "preview" {
  count                   = local.use_domain ? 1 : 0
  bucket                  = aws_s3_bucket.preview[0].id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

data "aws_iam_policy_document" "preview_bucket" {
  count = local.use_domain ? 1 : 0
  statement {
    actions   = ["s3:GetObject"]
    resources = ["${aws_s3_bucket.preview[0].arn}/*"]
    principals {
      type        = "Service"
      identifiers = ["cloudfront.amazonaws.com"]
    }
    condition {
      test     = "StringEquals"
      variable = "AWS:SourceArn"
      values   = [aws_cloudfront_distribution.preview[0].arn]
    }
  }
}

resource "aws_s3_bucket_policy" "preview" {
  count      = local.use_domain ? 1 : 0
  bucket     = aws_s3_bucket.preview[0].id
  policy     = data.aws_iam_policy_document.preview_bucket[0].json
  depends_on = [aws_s3_bucket_public_access_block.preview]
}

# Pull requests sign in as the read-only plan user (created in infra/bootstrap).
# This lets it write to the preview bucket, and nothing else.
data "aws_iam_policy_document" "preview_upload" {
  count = local.use_domain ? 1 : 0
  statement {
    actions   = ["s3:ListBucket"]
    resources = [aws_s3_bucket.preview[0].arn]
  }
  statement {
    actions   = ["s3:PutObject", "s3:DeleteObject"]
    resources = ["${aws_s3_bucket.preview[0].arn}/*"]
  }
}

resource "aws_iam_user_policy" "preview_upload" {
  count  = local.use_domain ? 1 : 0
  name   = "preview-upload"
  user   = "${var.project_name}-github-plan"
  policy = data.aws_iam_policy_document.preview_upload[0].json
}

# ---------------- Certificate and DNS ----------------
# Separate from the live site's certificate, so that one is never replaced.

resource "aws_acm_certificate" "preview" {
  count             = local.use_domain ? 1 : 0
  provider          = aws.us_east_1
  domain_name       = local.preview_domain
  validation_method = "DNS"

  lifecycle {
    create_before_destroy = true
  }
}

resource "aws_route53_record" "preview_cert_validation" {
  for_each = local.use_domain ? {
    for o in aws_acm_certificate.preview[0].domain_validation_options : o.domain_name => o
  } : {}

  zone_id         = data.aws_route53_zone.site[0].zone_id
  name            = each.value.resource_record_name
  type            = each.value.resource_record_type
  records         = [each.value.resource_record_value]
  ttl             = 60
  allow_overwrite = true
}

resource "aws_acm_certificate_validation" "preview" {
  count                   = local.use_domain ? 1 : 0
  provider                = aws.us_east_1
  certificate_arn         = aws_acm_certificate.preview[0].arn
  validation_record_fqdns = [for r in aws_route53_record.preview_cert_validation : r.fqdn]
}

resource "aws_route53_record" "preview" {
  for_each = local.use_domain ? toset(["A", "AAAA"]) : toset([])

  zone_id = data.aws_route53_zone.site[0].zone_id
  name    = local.preview_domain
  type    = each.value

  alias {
    name                   = aws_cloudfront_distribution.preview[0].domain_name
    zone_id                = aws_cloudfront_distribution.preview[0].hosted_zone_id
    evaluate_target_health = false
  }
}

# ---------------- CloudFront ----------------

# No caching, so a new upload shows up right away.
data "aws_cloudfront_cache_policy" "disabled" {
  name = "Managed-CachingDisabled"
}

# Keeps the preview out of search results.
resource "aws_cloudfront_response_headers_policy" "preview" {
  count = local.use_domain ? 1 : 0
  name  = "${local.name}-preview"

  custom_headers_config {
    items {
      header   = "X-Robots-Tag"
      value    = "noindex"
      override = true
    }
  }
}

resource "aws_cloudfront_distribution" "preview" {
  count               = local.use_domain ? 1 : 0
  enabled             = true
  is_ipv6_enabled     = true
  comment             = "${local.name} pull request preview"
  default_root_object = "index.html"
  price_class         = "PriceClass_100"
  aliases             = [local.preview_domain]

  origin {
    origin_id                = "s3-preview"
    domain_name              = aws_s3_bucket.preview[0].bucket_regional_domain_name
    origin_access_control_id = aws_cloudfront_origin_access_control.site.id
  }

  default_cache_behavior {
    target_origin_id           = "s3-preview"
    viewer_protocol_policy     = "redirect-to-https"
    allowed_methods            = ["GET", "HEAD"]
    cached_methods             = ["GET", "HEAD"]
    cache_policy_id            = data.aws_cloudfront_cache_policy.disabled.id
    response_headers_policy_id = aws_cloudfront_response_headers_policy.preview[0].id

    function_association {
      event_type   = "viewer-request"
      function_arn = aws_cloudfront_function.rewrite_index.arn
    }
  }

  custom_error_response {
    error_code            = 403
    response_code         = 404
    response_page_path    = "/404.html"
    error_caching_min_ttl = 0
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    acm_certificate_arn      = aws_acm_certificate_validation.preview[0].certificate_arn
    ssl_support_method       = "sni-only"
    minimum_protocol_version = "TLSv1.2_2021"
  }
}
