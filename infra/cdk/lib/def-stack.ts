// NOTE: Run 'cdk bootstrap aws://{account}/eu-west-2' once before first deploy.
//       AWS credentials required — set AWS_ACCESS_KEY_ID + AWS_SECRET_ACCESS_KEY.
//       See infra/DEPLOY.md for full step-by-step instructions.
//
// Stack: DefStack
// Region: eu-west-2 (London)
// Purpose: Kainos Delivery Excellence Framework — QA prototype
//
// Construct hierarchy:
//   DefStack
//   ├── DatabaseConstruct  — DynamoDB single-table (def-qa-table) with GSI1 + GSI2
//   ├── ApiConstruct       — Lambda (Node.js 20) + API Gateway REST API
//   └── FrontendConstruct  — S3 bucket + CloudFront (OAC)

import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import { DatabaseConstruct } from './database';
import { ApiConstruct } from './api';
import { FrontendConstruct } from './frontend';

export interface DefStackProps extends cdk.StackProps {
  /** Optional custom domain (e.g. 'def-qa.kainos.com'). Requires certificateArn. */
  domainName?: string;
  /** ACM certificate ARN in us-east-1 for the custom domain. */
  certificateArn?: string;
}

export class DefStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: DefStackProps) {
    super(scope, id, props);

    // ── 1. Database ───────────────────────────────────────────────────────────
    // Creates def-qa-table with GSI1 (entity queries) + GSI2 (config audit log)
    // RemovalPolicy: RETAIN — table survives 'cdk destroy'. NEVER change to DESTROY.
    const database = new DatabaseConstruct(this, 'Database');

    // ── 2. API ────────────────────────────────────────────────────────────────
    // Creates def-api-handler Lambda (Node.js 20) + def-qa-api REST API
    // Lambda has least-privilege IAM role scoped to def-qa-table ARN only
    const api = new ApiConstruct(this, 'Api', {
      table: database.table,
    });

    // ── 3. Frontend ───────────────────────────────────────────────────────────
    // Creates def-qa-frontend-{account}-{region} S3 bucket (private, versioned)
    // CloudFront distribution with OAC
    // Custom domain: enabled when CUSTOM_DOMAIN + CERTIFICATE_ARN are set in pipeline env.
    new FrontendConstruct(this, 'Frontend', {
      apiUrl: api.apiUrl,
      domainName:     props?.domainName     || undefined,
      certificateArn: props?.certificateArn || undefined,
    });
  }
}
