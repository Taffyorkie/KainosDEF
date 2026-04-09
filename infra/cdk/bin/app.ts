#!/usr/bin/env node
// Kainos DEF — CDK App Entry Point
// NOTE: Run 'cdk bootstrap aws://{account}/eu-west-2' once before first deploy.
//       AWS credentials must be configured via environment variables or AWS CLI profile.

import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { DefStack } from '../lib/def-stack';

const app = new cdk.App();

// Custom domain: set CUSTOM_DOMAIN + CERTIFICATE_ARN env vars (or GitHub Secrets) to activate.
// Leave unset for the auto-generated CloudFront URL deploy (no custom domain).
const customDomain   = process.env.CUSTOM_DOMAIN   || undefined;
const certificateArn = process.env.CERTIFICATE_ARN || undefined;

new DefStack(app, 'DefStack', {
  env: {
    // CDK_DEFAULT_ACCOUNT is set automatically from AWS CLI credentials at synthesis time.
    // Override by setting CDK_DEFAULT_ACCOUNT env var in GitHub Actions secrets.
    // CDK_DEFAULT_ACCOUNT is set in GitHub Actions via STS GetCallerIdentity step.
    account: process.env.CDK_DEFAULT_ACCOUNT || process.env.CDK_DEFAULT_ACCOUNT,
    // Region is pinned to eu-west-2 (London) per architecture decision — do not change.
    region: 'eu-west-2',
  },
  domainName:    customDomain,
  certificateArn,
  description:
    'Kainos DEF — QA prototype (S3+CloudFront, API Gateway, Lambda, DynamoDB). ' +
    'eu-west-2 (London). See docs/architecture/ARCHITECTURE.md.',

  // Resource tags applied to ALL resources in this stack — required for Kainos cost tracking.
  tags: {
    Project:      'Kainos-DEF',
    Environment:  'QA',
    ServiceOwner: 'Platform-Engineer',
    ManagedBy:    'CDK',
    CostCentre:   'Delivery-Excellence',
    Region:       'eu-west-2',
  },
});

app.synth();
