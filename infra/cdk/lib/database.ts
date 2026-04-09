// DatabaseConstruct — DynamoDB single-table design
// Table:   def-qa-table
// Billing: PAY_PER_REQUEST (on-demand) — no capacity planning needed at prototype scale
// GSI1:    General-purpose entity lookups (projects, pillars, RAIDD items, audits, actions)
// GSI2:    Config audit log by entity type + ISO timestamp
// See docs/architecture/DATABASE_SCHEMA.md for complete key-pattern documentation

import * as cdk from 'aws-cdk-lib';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import { Construct } from 'constructs';

export class DatabaseConstruct extends Construct {
  /** The DynamoDB table — exposed so ApiConstruct can grant Lambda access via tableArn. */
  public readonly table: dynamodb.Table;

  constructor(scope: Construct, id: string) {
    super(scope, id);

    // ── DynamoDB Table ────────────────────────────────────────────────────────
    this.table = new dynamodb.Table(this, 'DefTable', {
      tableName: 'def-qa-table',

      // On-demand billing: absorbs sporadic prototype traffic with no pre-provisioning.
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,

      // Primary key: PK (entity namespace) + SK (sub-type discriminator)
      // Examples: PK=PROJECT#hmrc-mtd   SK=METADATA
      //           PK=PROJECT#hmrc-mtd   SK=PILLAR#staff-engagement
      //           PK=RAIDD#hmrc-mtd     SK=RISK#001
      partitionKey: { name: 'PK', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'SK', type: dynamodb.AttributeType.STRING },

      // CRITICAL: RETAIN prevents accidental table deletion on 'cdk destroy'.
      // This policy MUST NOT be changed to DESTROY in any environment with data.
      removalPolicy: cdk.RemovalPolicy.RETAIN,

      // SSE with AWS-managed key: no additional cost; adequate for QA prototype.
      // TODO: Upgrade to customer-managed KMS key before production Go-Live
      encryption: dynamodb.TableEncryption.AWS_MANAGED,

      // Point-in-time recovery: DISABLED for prototype.
      // ⚠️  MUST be enabled before any project data is stored. See DEPLOY.md.
      // pointInTimeRecovery: true, // Uncomment before Go-Live
    });

    // ── GSI1: General-purpose secondary index ─────────────────────────────────
    // Partition key: GSI1PK — secondary dimension (entity type, pillar, status, sector)
    // Sort key:      GSI1SK — controls result ordering (sort order int, id, or ISO timestamp)
    // Projection:    ALL — avoids extra GetItem calls in the Lambda handler
    //
    // Example access patterns:
    //   GSI1PK = "ENTITY_TYPE#PROJECT"     → all projects ordered by name
    //   GSI1PK = "SECTOR#government"       → all government sector projects
    //   GSI1PK = "STATUS#red"              → all Red-RAG projects
    //   GSI1PK = "PROJECT#hmrc-mtd"        → all RAIDD items for HMRC MTD project
    this.table.addGlobalSecondaryIndex({
      indexName: 'GSI1',
      partitionKey: { name: 'GSI1PK', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'GSI1SK', type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    // ── GSI2: Config audit log index ──────────────────────────────────────────
    // Partition key: GSI2PK — config entity type (AUDIT#pillar, AUDIT#threshold, AUDIT#user)
    // Sort key:      GSI2SK — ISO 8601 timestamp (enables chronological queries)
    // Projection:    ALL — returns full audit entry without extra lookups
    this.table.addGlobalSecondaryIndex({
      indexName: 'GSI2',
      partitionKey: { name: 'GSI2PK', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'GSI2SK', type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    // ── Stack Outputs ─────────────────────────────────────────────────────────
    new cdk.CfnOutput(this, 'TableName', {
      value: this.table.tableName,
      description: 'DynamoDB table name — used for seed script and Lambda env var',
      exportName: 'DefTableName',
    });

    new cdk.CfnOutput(this, 'TableArn', {
      value: this.table.tableArn,
      description: 'DynamoDB table ARN — used for IAM policy scope verification',
      exportName: 'DefTableArn',
    });
  }
}
