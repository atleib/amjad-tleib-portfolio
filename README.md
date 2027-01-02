# Amjad Tleib | Portfolio

My personal portfolio site, with About, Work Experience, Projects and Contact sections, plus a serverless backend and fully automated AWS infrastructure.

**Live site:** https://PLACEHOLDER-your-domain.com

## Tech stack

| Layer | Tech |
|---|---|
| Frontend | Next.js (static export), React, TypeScript, Tailwind CSS |
| Hosting | Amazon S3 + CloudFront (Origin Access Control), optional Route 53 + ACM |
| API | API Gateway (HTTP API) + AWS Lambda (Node.js 22, TypeScript) |
| Data | DynamoDB (contact messages, visitor counter), SES (email notifications) |
| Infrastructure as code | Terraform (S3 remote state with native locking) |
| CI/CD | GitHub Actions (scoped IAM keys in protected environments) |
| Testing | Vitest + Testing Library (unit), Playwright (end-to-end) |

## Architecture

```mermaid
flowchart LR
  user([Visitor]) --> cf[CloudFront]
  cf --> s3[(S3: static site)]
  user -- POST /contact, /visits --> apigw[API Gateway]
  apigw --> contact[Lambda: contact]
  apigw --> visits[Lambda: visits]
  contact --> msgs[(DynamoDB: messages)]
  contact --> ses[SES email]
  contact -. failures .-> alarm[CloudWatch alarm + SNS]
  visits --> stats[(DynamoDB: stats)]
  gh[GitHub Actions] --> aws[AWS: terraform apply + s3 sync]
```

## Project structure

```
src/
  app/              Next.js pages (layout, home, 404)
  components/       UI sections and project cards
  data/site.ts      ALL site content: edit this to update the site
  lib/api.ts        Calls to the backend API
public/             Images, resume PDF
backend/            Lambda handlers (TypeScript, bundled with esbuild)
infra/bootstrap/    One-time setup: state bucket + GitHub Actions IAM users
infra/main/         Everything else: S3, CloudFront, API, Lambda, DynamoDB, SES
tests/unit/         Vitest component tests
tests/e2e/          Playwright end-to-end tests
.github/workflows/  CI/CD pipeline
```

## Updating content

Everything on the page comes from `src/data/site.ts`. Each project has a `display`:

| `display` | Use for |
|---|---|
| `link` | Projects with a live site and/or GitHub repo |
| `screenshot` | Projects with one or more images (click to enlarge and browse) |
| `text` | Work projects that can't be shown or linked |

## Local development

```bash
npm install
npm run dev            # http://localhost:3000, live reload while editing
npm run preview        # builds the exact static site that gets deployed, serves it at http://localhost:3000
npm run lint
npm run typecheck
npm test               # unit tests
npm run build && npm run test:e2e   # end-to-end (first time: npx playwright install chromium)

cd backend && npm install && npm test && npm run build
```

To use the real API locally, copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_API_URL` to `terraform output api_url`.

## Deploying (one-time setup)

Prerequisites: an AWS account and Terraform 1.10 or newer. AWS CloudShell works well, since it is already signed in.

**1. Bootstrap** (creates the Terraform state bucket and the two IAM users GitHub Actions signs in as):

```bash
cd infra/bootstrap
terraform init
terraform apply
```

**2. Create an access key for each user.** IAM → Users → `amjad-portfolio-github-plan` → Security credentials → Create access key (use case: *Third-party service*). Repeat for `amjad-portfolio-github-deploy`.

GitHub OIDC would avoid stored keys, but the AWS free plan blocks IAM identity providers. Each key is limited instead: the plan user is read-only, and the deploy key can only be used from `main`.

**3. Create two GitHub environments** (Settings → Environments):

| Environment | Deployment branches | Secrets |
|---|---|---|
| `plan` | any | `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` from the **plan** user |
| `production` | `main` only (Selected branches → `main`) | `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` from the **deploy** user |

**4. Add repository variables** (Settings → Secrets and variables → Actions → **Variables** tab). These aren't secret.

| Variable | Value |
|---|---|
| `AWS_REGION` | from bootstrap output (`us-east-2`; the AWS free plan limits the account to one region) |
| `TF_STATE_BUCKET` | from bootstrap output |
| `NOTIFICATION_EMAIL` | where contact-form messages go |
| `DOMAIN_NAME` | optional, e.g. `amjadtleib.com` (needs a Route 53 hosted zone) |

**5. Push to `main`.** The pipeline tests everything, runs `terraform apply`, builds the site with the API URL, uploads it to S3 and invalidates CloudFront.

**6. Confirm two emails.** On the first apply, `NOTIFICATION_EMAIL` gets a verification link from SES (needed for contact-form emails) and a subscription confirmation from SNS (needed for failure alerts). Click both.

## How the pipeline works

| Event | What runs |
|---|---|
| Pull request | Lint, type-check, unit tests, backend tests, e2e tests, `terraform plan` (read-only IAM user; plan shown in the job summary) |
| Push to `main` | All of the above, then `terraform apply`, build, `s3 sync`, CloudFront invalidation |

Hashed build assets (`/_next/static`) are cached for a year; HTML and images are revalidated on every request so updates appear right away.

## When the contact form fails

A message counts as sent once it's saved to DynamoDB, so a failed notification email never shows the visitor an error. Instead, a CloudWatch alarm emails `NOTIFICATION_EMAIL` through SNS. The message itself is in the `amjad-portfolio-messages` table.

## Costs

Mostly within the AWS free tier for a personal site. Expect roughly $0–1/month (Route 53 hosted zone: $0.50/month, plus the domain if you use one).
