# DEF Infrastructure — Deployment Guide

## Overview

The Kainos DEF infrastructure is defined using AWS CDK (TypeScript) and deployed to AWS `eu-west-2` (London).

Stack: **DefStack**
- DynamoDB table: `def-qa-table`
- Lambda: `def-api-handler`
- API Gateway: `def-qa-api`
- S3 bucket: `def-qa-frontend-{account}-{region}`
- CloudFront distribution

## Prerequisites

- AWS CLI configured with appropriate credentials
- Node.js 20 (`nvm use`)
- CDK bootstrapped in target account/region (see below)

## First-Time Bootstrap

Run once per AWS account/region:

```bash
cd infra/cdk
npm ci
npx cdk bootstrap aws://{ACCOUNT_ID}/eu-west-2
```

## Local Deploy

```bash
cd infra/cdk
npm ci
cd functions/api-handler && npm ci && cd ../..
npx cdk synth DefStack
npx cdk deploy DefStack --require-approval never
```

## CI/CD (GitHub Actions)

The `deploy-qa.yml` workflow automatically deploys on push to `main`:
1. Quality gate (lint + typecheck + tests)
2. CDK deploy
3. S3 sync
4. CloudFront invalidation
5. Optional DynamoDB seed (set `SEED_DATABASE=true` secret)

### Required GitHub Secrets

| Secret | Description |
|--------|-------------|
| `AWS_ACCESS_KEY_ID` | IAM access key for deploy user |
| `AWS_SECRET_ACCESS_KEY` | IAM secret key for deploy user |
| `CUSTOM_DOMAIN` | (Optional) CloudFront custom domain |
| `CERTIFICATE_ARN` | (Optional) ACM cert ARN in us-east-1 |
| `SEED_DATABASE` | Set to `true` to seed DynamoDB on next deploy |

### Minimum IAM Policy for Deploy User

The IAM user/role used by GitHub Actions needs:
- `cloudformation:*` (for CDK stack operations)
- `s3:*` (for asset bucket + frontend sync)
- `cloudfront:CreateInvalidation` (for cache invalidation)
- `lambda:*` (for function deploy)
- `apigateway:*` (for API Gateway)
- `dynamodb:CreateTable`, `dynamodb:DescribeTable` (for table creation)
- `iam:*` (for role creation — CDK requires this)
- `sts:GetCallerIdentity` (for account ID resolution)

## Seeding DynamoDB

```bash
cd infra/cdk/seed
npm ci
node seed.js --table def-qa-table
```

Or via GitHub Actions: set `SEED_DATABASE=true` secret, trigger a deployment, then remove the secret.

## Stack Outputs

After deploy, the following outputs are available:

| Output | Export Name | Description |
|--------|-------------|-------------|
| Frontend URL | `DefFrontendUrl` | CloudFront URL or custom domain |
| S3 Bucket | `DefFrontendBucketName` | Frontend deployment bucket |
| CF Distribution | `DefCFDistributionId` | CloudFront distribution ID |
| API URL | `DefApiUrl` | API Gateway invoke URL |
| Table Name | `DefTableName` | DynamoDB table name |

## Destroy Stack (⚠️ Caution)

```bash
cd infra/cdk
npx cdk destroy DefStack
```

**Note:** The DynamoDB table and S3 bucket have `RemovalPolicy.RETAIN` — they will NOT be deleted with `cdk destroy`. Delete manually if required.
