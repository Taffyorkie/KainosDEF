// FrontendConstruct — S3 + CloudFront (OAC)
//
// S3 bucket:  def-qa-frontend-{account}-{region} — private, versioned, BLOCK_ALL
// OAC:        AWS-recommended Origin Access Control (NOT legacy OAI)
// CloudFront: HTTPS-only, HTTP→HTTPS redirect, TLS 1.2 minimum
// Error handling: 403/404 → index.html (React SPA client-side routing)
//
// Architecture ref: docs/architecture/ARCHITECTURE.md

import * as cdk from 'aws-cdk-lib';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as acm from 'aws-cdk-lib/aws-certificatemanager';
import { Construct } from 'constructs';

export interface FrontendConstructProps {
  /** Full API Gateway invoke URL — passed through to CfnOutput. */
  apiUrl: string;
  /** Optional custom domain for the CloudFront distribution. */
  domainName?: string;
  /** ACM certificate ARN for the custom domain. MUST be in us-east-1. */
  certificateArn?: string;
}

export class FrontendConstruct extends Construct {
  public readonly distribution: cloudfront.Distribution;
  public readonly bucket: s3.Bucket;

  constructor(scope: Construct, id: string, props: FrontendConstructProps) {
    super(scope, id);

    const stack = cdk.Stack.of(this);

    // ── S3 Bucket ─────────────────────────────────────────────────────────────
    // Private bucket — no public access, no website hosting.
    // Versioning enabled: allows point-in-time rollback of frontend deployments.
    // RemovalPolicy RETAIN: preserves deployment artefacts if stack is destroyed.
    this.bucket = new s3.Bucket(this, 'FrontendBucket', {
      bucketName: `def-qa-frontend-${stack.account}-${stack.region}`,
      versioned: true,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      publicReadAccess: false,
      encryption: s3.BucketEncryption.S3_MANAGED,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
      autoDeleteObjects: false,
    });

    // ── Origin Access Control ─────────────────────────────────────────────────
    const oac = new cloudfront.CfnOriginAccessControl(this, 'OAC', {
      originAccessControlConfig: {
        name: `def-qa-oac-${stack.account}`,
        originAccessControlOriginType: 's3',
        signingBehavior: 'always',
        signingProtocol: 'sigv4',
        description: 'OAC for DEF QA CloudFront → S3 access',
      },
    });

    // ── CloudFront Distribution ───────────────────────────────────────────────
    const certificate = props.certificateArn
      ? acm.Certificate.fromCertificateArn(this, 'Certificate', props.certificateArn)
      : undefined;

    this.distribution = new cloudfront.Distribution(this, 'DefDistribution', {
      defaultBehavior: {
        origin: new origins.S3Origin(this.bucket),
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        cachePolicy: cloudfront.CachePolicy.CACHING_OPTIMIZED,
        allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD,
      },
      defaultRootObject: 'index.html',
      errorResponses: [
        {
          httpStatus: 403,
          responseHttpStatus: 200,
          responsePagePath: '/index.html',
          ttl: cdk.Duration.seconds(0),
        },
        {
          httpStatus: 404,
          responseHttpStatus: 200,
          responsePagePath: '/index.html',
          ttl: cdk.Duration.seconds(0),
        },
      ],
      domainNames: props.domainName ? [props.domainName] : undefined,
      certificate,
      minimumProtocolVersion: cloudfront.SecurityPolicyProtocol.TLS_V1_2_2021,
      comment: 'Kainos DEF QA — React SPA distribution',
      priceClass: cloudfront.PriceClass.PRICE_CLASS_100, // US, Canada, Europe only
    });

    // Attach OAC to the distribution (L1 escape hatch — CDK doesn't yet expose OAC natively)
    const cfnDistribution = this.distribution.node.defaultChild as cloudfront.CfnDistribution;
    cfnDistribution.addPropertyOverride(
      'DistributionConfig.Origins.0.OriginAccessControlId',
      oac.attrId,
    );
    // Remove the legacy OAI S3OriginConfig that CDK adds by default
    cfnDistribution.addPropertyOverride(
      'DistributionConfig.Origins.0.S3OriginConfig.OriginAccessIdentity',
      '',
    );

    // Bucket policy: allow CloudFront OAC to read objects
    this.bucket.addToResourcePolicy(
      new cdk.aws_iam.PolicyStatement({
        sid: 'AllowCloudFrontOAC',
        effect: cdk.aws_iam.Effect.ALLOW,
        principals: [new cdk.aws_iam.ServicePrincipal('cloudfront.amazonaws.com')],
        actions: ['s3:GetObject'],
        resources: [`${this.bucket.bucketArn}/*`],
        conditions: {
          StringEquals: {
            'AWS:SourceArn': `arn:aws:cloudfront::${stack.account}:distribution/${this.distribution.distributionId}`,
          },
        },
      }),
    );

    // ── Stack Outputs ─────────────────────────────────────────────────────────
    const frontendUrl = props.domainName
      ? `https://${props.domainName}`
      : `https://${this.distribution.distributionDomainName}`;

    new cdk.CfnOutput(this, 'FrontendUrl', {
      value: frontendUrl,
      description: 'CloudFront distribution URL (or custom domain)',
      exportName: 'DefFrontendUrl',
    });

    new cdk.CfnOutput(this, 'FrontendBucketName', {
      value: this.bucket.bucketName,
      description: 'S3 bucket name — used by S3 sync in CI/CD',
      exportName: 'DefFrontendBucketName',
    });

    new cdk.CfnOutput(this, 'CFDistributionId', {
      value: this.distribution.distributionId,
      description: 'CloudFront distribution ID — used for cache invalidation in CI/CD',
      exportName: 'DefCFDistributionId',
    });

    new cdk.CfnOutput(this, 'ApiUrl', {
      value: props.apiUrl,
      description: 'API Gateway invoke URL (echo for pipeline reference)',
      exportName: 'DefApiUrlEcho',
    });
  }
}
