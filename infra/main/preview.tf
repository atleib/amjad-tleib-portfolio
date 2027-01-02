# ------------------------------------------------------------------
# Pull request previews: https://pr-<number>.preview.<domain>
#
# One private S3 bucket + CloudFront distribution shared by every preview. The
# pipeline uploads each pull request to its own folder (pr-3/, pr-5/, ...) and
# preview-router.js picks the folder from the hostname, so nothing has to be
# created in AWS per pull request. Closing a pull request deletes its folder
# (see .github/workflows/preview-cleanup.yml).
#
# Previews use the live API, so the contact form and visit counter are real.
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

# Safety net in case a cleanup run is missed. Re-running a pull request's
# checks brings its preview back.
resource "aws_s3_bucket_lifecycle_configuration" "preview" {
  count  = local.use_domain ? 1 : 0
  bucket = aws_s3_bucket.preview[0].id

  rule {
    id     = "expire-old-previews"
    status = "Enabled"
    filter {}
    expiration {
      days = 30
    }
  }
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
  domain_name       = "*.${local.preview_domain}"
  validation_method = "DNS"

  lifecycle {
    create_before_destroy = true
  }
}

# AWS validates *.preview.<domain> with the same DNS record as preview.<domain>,
# so the "*." is dropped from the key to keep the existing record in place.
resource "aws_route53_record" "preview_cert_validation" {
  for_each = local.use_domain ? {
    for o in aws_acm_certificate.preview[0].domain_validation_options : trimprefix(o.domain_name, "*.") => o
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
  name    = "*.${local.preview_domain}"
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

# Passes API requests through unchanged, except for the Host header, which API
# Gateway needs to be its own.
data "aws_cloudfront_origin_request_policy" "all_except_host" {
  name = "Managed-AllViewerExceptHostHeader"
}

resource "aws_cloudfront_function" "preview_router" {
  count   = local.use_domain ? 1 : 0
  name    = "${local.name}-preview-router"
  runtime = "cloudfront-js-2.0"
  publish = true
  code    = file("${path.module}/preview-router.js")
}

# Keeps previews out of search results.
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
  aliases             = ["*.${local.preview_domain}"]

  origin {
    origin_id                = "s3-preview"
    domain_name              = aws_s3_bucket.preview[0].bucket_regional_domain_name
    origin_access_control_id = aws_cloudfront_origin_access_control.site.id
  }

  # The API is served from the preview's own address because API Gateway's CORS
  # settings can't list every pr-<number> hostname.
  origin {
    origin_id   = "api"
    domain_name = trimprefix(aws_apigatewayv2_api.api.api_endpoint, "https://")

    custom_origin_config {
      http_port              = 80
      https_port             = 443
      origin_protocol_policy = "https-only"
      origin_ssl_protocols   = ["TLSv1.2"]
    }
  }

  ordered_cache_behavior {
    path_pattern             = "/api/*"
    target_origin_id         = "api"
    viewer_protocol_policy   = "https-only"
    allowed_methods          = ["GET", "HEAD", "OPTIONS", "PUT", "POST", "PATCH", "DELETE"]
    cached_methods           = ["GET", "HEAD"]
    cache_policy_id          = data.aws_cloudfront_cache_policy.disabled.id
    origin_request_policy_id = data.aws_cloudfront_origin_request_policy.all_except_host.id

    function_association {
      event_type   = "viewer-request"
      function_arn = aws_cloudfront_function.preview_router[0].arn
    }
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
      function_arn = aws_cloudfront_function.preview_router[0].arn
    }
  }

  # Shared by all previews: each upload refreshes the copy at the bucket root.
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
