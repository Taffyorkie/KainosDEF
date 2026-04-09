# Kainos Delivery Excellence Framework (DEF) — DynamoDB Database Schema

**Version:** 1.0
**Status:** Draft — for Platform Engineer implementation
**Table:** `def-staging-table` / `def-prod-table` (single-table design)
**Region:** AWS eu-west-2 (London)
**Billing mode:** PAY_PER_REQUEST (on-demand)
**Date:** April 2026

---

## Table of Contents

1. [Design Approach](#1-design-approach)
2. [Table Definition](#2-table-definition)
3. [Key Schema and GSI Definitions](#3-key-schema-and-gsi-definitions)
4. [Entity Key Patterns](#4-entity-key-patterns)
5. [Access Patterns Mapped to GSIs](#5-access-patterns-mapped-to-gsis)
6. [Example Item JSON](#6-example-item-json)
7. [Capacity and Operations Recommendations](#7-capacity-and-operations-recommendations)
8. [Production Migration Notes](#8-production-migration-notes)

---

## 1. Design Approach

### Single-Table vs Multi-Table

A **single-table design** is used for the MVP. All entity types share one DynamoDB table, distinguished by a namespaced partition key prefix and an `entityType` attribute.

**Rationale for single-table:**

- Mirrors the UHN EAF QI Dashboards baseline, minimising onboarding cost for engineers already familiar with that pattern.
- Enables efficient composite queries — all RAIDD items for a project are retrieved in a single `Query(GSI1PK = PROJECT#def-001, begins_with(GSI1SK, "RAIDD#"))` call with one DynamoDB round trip. All pillar scores for a project and month are retrieved in a single `Query(PK = PROJECT#def-001, begins_with(SK, "SCORE#2026-04"))`.
- Aligns with DynamoDB single-table design best practice (Rick Houlihan / Alex DeBrie pattern).
- On-demand billing means no per-table capacity allocation or over-provisioning is required at MVP scale.
- Three GSIs cover all required access patterns across all entity types.

**Entity types in this table:**

| Entity Type | PK Prefix | Description |
|-------------|-----------|-------------|
| `PROJECT` | `PROJECT#` | Project metadata, team, sector assignment |
| `PROJECT_OWNER` | `PROJECT#` | Owner sub-item enabling DM → projects lookup |
| `PILLAR_SCORE` | `PROJECT#` | Monthly pillar scores stored as project sub-items |
| `RAIDD_ITEM` | `RAIDD#` | Risks, Assumptions, Issues, Dependencies, Decisions |
| `RAIDD_HISTORY` | `RAIDD#` | Change history sub-items per RAIDD item |
| `RAIDD_ACTION` | `RAIDD#` | Mitigation actions linked to a RAIDD item |
| `AUDIT_SUBMISSION` | `AUDIT#` | Monthly self-audit submissions per project |
| `AUDIT_QUESTION` | `AUDIT_Q#` | Audit question definitions (reference data) |
| `LEADERSHIP_REPORT` | `REPORT#` | Generated leadership report per sector per month |
| `LEADERSHIP_ACTION` | `ACTION#` | Actions arising from leadership reports |
| `USER` | `USER#` | User profile, role, sector and project assignments |
| `APP_CONFIG` | `CONFIG#` | Platform-wide configuration (single item) |
| `CONFIG_AUDIT` | `CONFIG_AUDIT#` | Config change audit log entries |

**When to consider multi-table at production scale:**

- When audit submissions grow to millions of records per year and require independent TTL configuration (e.g. 7-year contract retention for project data vs 30-day config audit entry expiry).
- When RAIDD item history volume diverges sufficiently to require independent DynamoDB Streams processing.
- When different product teams need independent IAM policies scoped to individual entity types.
- When score data at full Kainos portfolio scale (hundreds of projects × 9 pillars × 36+ months of history) reaches multi-GB scale and warrants a dedicated table with targeted provisioned capacity.

---

## 2. Table Definition

### Table Name: `def-{stageName}-table`

```
Billing mode:    PAY_PER_REQUEST (on-demand)
Partition key:   PK  (String)
Sort key:        SK  (String)
GSI count:       3
Encryption:      Customer-managed KMS key (def-{stageName}-key)
PITR:            Enabled — project data must be recoverable (unlike QA prototype baseline)
Streams:         NEW_AND_OLD_IMAGES — enables future event-driven score recalculation
Removal policy:  RETAIN (CDK) — never accidentally deleted on cdk destroy
```

### CDK Definition

```typescript
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as kms       from 'aws-cdk-lib/aws-kms';
import * as cdk       from 'aws-cdk-lib';

const kmsKey = new kms.Key(this, 'DefTableKey', {
  alias:          `alias/def-${stageName}-table`,
  enableKeyRotation: true,
  removalPolicy:  cdk.RemovalPolicy.RETAIN,
});

const table = new dynamodb.Table(this, 'DefTable', {
  tableName:           `def-${stageName}-table`,
  billingMode:         dynamodb.BillingMode.PAY_PER_REQUEST,
  partitionKey:        { name: 'PK', type: dynamodb.AttributeType.STRING },
  sortKey:             { name: 'SK', type: dynamodb.AttributeType.STRING },
  removalPolicy:       cdk.RemovalPolicy.RETAIN,
  pointInTimeRecovery: true,
  encryption:          dynamodb.TableEncryption.CUSTOMER_MANAGED,
  encryptionKey:       kmsKey,
  stream:              dynamodb.StreamViewType.NEW_AND_OLD_IMAGES,
});

// GSI1 — entity type and relationship queries
table.addGlobalSecondaryIndex({
  indexName:      'GSI1',
  partitionKey:   { name: 'GSI1PK', type: dynamodb.AttributeType.STRING },
  sortKey:        { name: 'GSI1SK', type: dynamodb.AttributeType.STRING },
  projectionType: dynamodb.ProjectionType.ALL,
});

// GSI2 — status and date-range queries
table.addGlobalSecondaryIndex({
  indexName:      'GSI2',
  partitionKey:   { name: 'GSI2PK', type: dynamodb.AttributeType.STRING },
  sortKey:        { name: 'GSI2SK', type: dynamodb.AttributeType.STRING },
  projectionType: dynamodb.ProjectionType.ALL,
});

// GSI3 — owner/user queries
table.addGlobalSecondaryIndex({
  indexName:      'GSI3',
  partitionKey:   { name: 'GSI3PK', type: dynamodb.AttributeType.STRING },
  sortKey:        { name: 'GSI3SK', type: dynamodb.AttributeType.STRING },
  projectionType: dynamodb.ProjectionType.ALL,
});
```

---

## 3. Key Schema and GSI Definitions

### Primary Table Keys

| Attribute | Type | Purpose |
|-----------|------|---------|
| `PK` | String | Entity namespace and id: `PROJECT#def-001`, `RAIDD#raidd-001`, `USER#u-001` |
| `SK` | String | Sub-type discriminator or composite key: `METADATA`, `SCORE#2026-04#staff-engagement`, `HISTORY#2026-04-09T10:00:00.000Z` |

The `PK` prefix establishes the entity type namespace. All sub-items belonging to the same logical entity share the same `PK` — for example all pillar scores for project `def-001` share `PK = PROJECT#def-001`, and all history entries for RAIDD item `raidd-001` share `PK = RAIDD#raidd-001`. This enables single-round-trip composite queries.

### GSI1 — Entity Type and Relationship Queries

| Attribute | Type | Purpose |
|-----------|------|---------|
| `GSI1PK` | String | Entity type or relationship dimension: `SECTOR#{sectorId}`, `PROJECT#{projectId}`, `ENTITY_TYPE#{type}` |
| `GSI1SK` | String | Sort dimension: `PROJECT#{id}`, `RAIDD#{createdAt}`, `AUDIT#{yearMonth}`, `SORT#{sortOrder:03d}` |

**Used for:** Projects by sector; RAIDD items by project; audit submissions by project; audit questions by pillar; all leadership actions list; all users list.

**Projection type:** `ALL` — all attributes projected. Avoids additional `GetItem` calls in the Lambda handler.

### GSI2 — Status and Date-Range Queries

| Attribute | Type | Purpose |
|-----------|------|---------|
| `GSI2PK` | String | Status or categorical dimension: `STATUS#{status}`, `RAIDD_STATUS#{status}`, `SECTOR#{sectorId}`, `ROLE#{role}`, `AUDIT#config` |
| `GSI2SK` | String | Sort dimension — ISO 8601 timestamp or entity id for range queries: `PROJECT#{id}`, `RAIDD#{id}`, `REPORT#{generatedAt}`, `USER#{id}` |

**Used for:** Projects by status; RAIDD items by status (triage queue); leadership reports by sector; users by role; config audit log chronological queries.

### GSI3 — Owner and User Queries

| Attribute | Type | Purpose |
|-----------|------|---------|
| `GSI3PK` | String | Owner dimension: `OWNER#{userId}` |
| `GSI3SK` | String | Entity type + sort key: `PROJECT#{id}`, `ACTION#{dueDate}#{id}`, `RAIDD_ACTION#{dueDate}#{id}` |

**Used for:** All projects assigned to a Delivery Manager; all leadership actions assigned to a user; all RAIDD mitigation actions assigned to a user.

---

## 4. Entity Key Patterns

### 4.1 Project — METADATA Item

Enables lookup by id, by sector, and by status.

| Key | Pattern | Example |
|-----|---------|---------|
| `PK` | `PROJECT#{id}` | `PROJECT#def-001` |
| `SK` | `METADATA` | `METADATA` |
| `GSI1PK` | `SECTOR#{sectorId}` | `SECTOR#digital-health` |
| `GSI1SK` | `PROJECT#{id}` | `PROJECT#def-001` |
| `GSI2PK` | `STATUS#{status}` | `STATUS#active` |
| `GSI2SK` | `PROJECT#{id}` | `PROJECT#def-001` |

A single `Query(PK = PROJECT#def-001)` returns the METADATA item plus all pillar score sub-items, making project detail retrieval efficient.

### 4.2 Project — OWNER Item

A second item per project enables querying all projects assigned to a specific Delivery Manager via GSI3. This follows the same two-item-per-entity pattern as the QI Dashboards project METADATA + SCOPE items.

| Key | Pattern | Example |
|-----|---------|---------|
| `PK` | `PROJECT#{id}` | `PROJECT#def-001` |
| `SK` | `OWNER#{deliveryManagerId}` | `OWNER#u-dm-001` |
| `GSI3PK` | `OWNER#{deliveryManagerId}` | `OWNER#u-dm-001` |
| `GSI3SK` | `PROJECT#{id}` | `PROJECT#def-001` |

### 4.3 Pillar Score (Project Sub-Item)

Pillar scores are stored as sub-items of the project, co-located under the same `PK`. This allows fetching all pillar scores for a project in a single Query with no additional round trips.

| Key | Pattern | Example |
|-----|---------|---------|
| `PK` | `PROJECT#{projectId}` | `PROJECT#def-001` |
| `SK` | `SCORE#{yearMonth}#{pillarId}` | `SCORE#2026-04#staff-engagement` |
| `GSI1PK` | — not populated — | |
| `GSI1SK` | — not populated — | |

**Querying scores:**
- All pillar scores for a project: `Query(PK = PROJECT#def-001, begins_with(SK, "SCORE#"))`
- Scores for a specific month: `Query(PK = PROJECT#def-001, begins_with(SK, "SCORE#2026-04"))`
- Scores for a specific pillar over time: `Query(PK = PROJECT#def-001, begins_with(SK, "SCORE#"))` — filter by `pillarId` attribute in Lambda (acceptable at MVP scale; max 9 pillars × 36 months = 324 items)

The `yearMonth` format is `YYYY-MM` (e.g. `2026-04`), which sorts lexicographically in DynamoDB, enabling date-range queries with `between` or `begins_with`.

### 4.4 RAIDD Item — METADATA

| Key | Pattern | Example |
|-----|---------|---------|
| `PK` | `RAIDD#{id}` | `RAIDD#raidd-001` |
| `SK` | `METADATA` | `METADATA` |
| `GSI1PK` | `PROJECT#{projectId}` | `PROJECT#def-001` |
| `GSI1SK` | `RAIDD#{createdAt}` | `RAIDD#2026-04-09T10:00:00.000Z` |
| `GSI2PK` | `RAIDD_STATUS#{status}` | `RAIDD_STATUS#Active` |
| `GSI2SK` | `RAIDD#{id}` | `RAIDD#raidd-001` |

Querying `GSI1PK = PROJECT#def-001` with `begins_with(GSI1SK, "RAIDD#")` returns all RAIDD items for the project ordered chronologically. Client-side sorting by `severity` (descending) is applied in the Lambda handler — acceptable at MVP scale (typically <200 items per project).

### 4.5 RAIDD Item — HISTORY Sub-Items

| Key | Pattern | Example |
|-----|---------|---------|
| `PK` | `RAIDD#{id}` | `RAIDD#raidd-001` |
| `SK` | `HISTORY#{isoTimestamp}` | `HISTORY#2026-04-10T14:30:00.000Z` |
| `GSI1PK` | — not populated — | |

A single `Query(PK = RAIDD#raidd-001)` returns the METADATA item plus all HISTORY entries in one round trip. The Lambda handler assembles them into a single RAIDD item response with an ordered change history.

### 4.6 RAIDD Item — ACTION Sub-Items

Mitigation actions are stored as sub-items of their parent RAIDD item, and also indexed under the action owner via GSI3.

| Key | Pattern | Example |
|-----|---------|---------|
| `PK` | `RAIDD#{raidId}` | `RAIDD#raidd-001` |
| `SK` | `ACTION#{actionId}` | `ACTION#act-001` |
| `GSI3PK` | `OWNER#{ownerId}` | `OWNER#u-dm-001` |
| `GSI3SK` | `RAIDD_ACTION#{dueDate}#{actionId}` | `RAIDD_ACTION#2026-05-01#act-001` |

The `dueDate` format is `YYYY-MM-DD`, enabling chronological sort and overdue detection via `GSI3SK < today` filter.

### 4.7 Audit Submission

| Key | Pattern | Example |
|-----|---------|---------|
| `PK` | `AUDIT#{id}` | `AUDIT#aud-2026-04-def-001` |
| `SK` | `METADATA` | `METADATA` |
| `GSI1PK` | `PROJECT#{projectId}` | `PROJECT#def-001` |
| `GSI1SK` | `AUDIT#{yearMonth}` | `AUDIT#2026-04` |

Querying `GSI1PK = PROJECT#def-001` with `begins_with(GSI1SK, "AUDIT#")` returns all audits for the project, ordered by month. Latest audit: add `ScanIndexForward: false` and `Limit: 1`.

The id format `aud-{yearMonth}-{projectId}` enforces one audit per project per month — a `PutItem` with `ConditionExpression: attribute_not_exists(PK)` prevents duplicate submissions for the same project/month combination.

### 4.8 Audit Question (Reference Data)

| Key | Pattern | Example |
|-----|---------|---------|
| `PK` | `AUDIT_Q#{id}` | `AUDIT_Q#aq-staff-001` |
| `SK` | `METADATA` | `METADATA` |
| `GSI1PK` | `ENTITY_TYPE#AUDIT_QUESTION` | `ENTITY_TYPE#AUDIT_QUESTION` |
| `GSI1SK` | `PILLAR#{pillarId}#SORT#{sortOrder:03d}` | `PILLAR#staff-engagement#SORT#001` |

Querying `GSI1PK = ENTITY_TYPE#AUDIT_QUESTION` returns all questions ordered by pillar and sort order. Filtering `begins_with(GSI1SK, "PILLAR#staff-engagement")` returns only Staff Engagement questions.

The zero-padded sort order in `GSI1SK` ensures questions are returned in the correct display sequence within each pillar section without client-side re-sorting.

### 4.9 Leadership Report

| Key | Pattern | Example |
|-----|---------|---------|
| `PK` | `REPORT#{id}` | `REPORT#rep-2026-04-digital-health` |
| `SK` | `METADATA` | `METADATA` |
| `GSI1PK` | `ENTITY_TYPE#REPORT` | `ENTITY_TYPE#REPORT` |
| `GSI1SK` | `REPORT#{generatedAt}` | `REPORT#2026-04-09T08:00:00.000Z` |
| `GSI2PK` | `SECTOR#{sectorId}` | `SECTOR#digital-health` |
| `GSI2SK` | `REPORT#{generatedAt}` | `REPORT#2026-04-09T08:00:00.000Z` |

Latest report for a sector: `Query(GSI2PK = SECTOR#digital-health, begins_with(GSI2SK, "REPORT#"), ScanIndexForward: false, Limit: 1)`.

### 4.10 Leadership Action

| Key | Pattern | Example |
|-----|---------|---------|
| `PK` | `ACTION#{id}` | `ACTION#act-la-001` |
| `SK` | `METADATA` | `METADATA` |
| `GSI1PK` | `ENTITY_TYPE#ACTION` | `ENTITY_TYPE#ACTION` |
| `GSI1SK` | `ACTION#{dueDate}#{id}` | `ACTION#2026-05-01#act-la-001` |
| `GSI3PK` | `OWNER#{ownerId}` | `OWNER#u-dm-001` |
| `GSI3SK` | `ACTION#{dueDate}#{id}` | `ACTION#2026-05-01#act-la-001` |

Querying `GSI1PK = ENTITY_TYPE#ACTION` with a `GSI1SK < today` range filter identifies all overdue actions for the sector leadership view. The `dueDate` prefix in `GSI1SK` enables lexicographic date comparison.

**Note:** Leadership actions (`ACTION#` prefix) are distinct from RAIDD mitigation actions (RAIDD sub-items with `SK = ACTION#`). The `entityType` attribute on each item distinguishes them.

### 4.11 User

| Key | Pattern | Example |
|-----|---------|---------|
| `PK` | `USER#{id}` | `USER#u-dm-001` |
| `SK` | `METADATA` | `METADATA` |
| `GSI1PK` | `ENTITY_TYPE#USER` | `ENTITY_TYPE#USER` |
| `GSI1SK` | `USER#{id}` | `USER#u-dm-001` |
| `GSI2PK` | `ROLE#{role}` | `ROLE#DeliveryManager` |
| `GSI2SK` | `USER#{id}` | `USER#u-dm-001` |

`Query(GSI1PK = ENTITY_TYPE#USER)` returns all users for admin management. `Query(GSI2PK = ROLE#SectorLeader)` returns all Sector Leaders for notification and report-generation permissions checks.

### 4.12 App Config

| Key | Pattern |
|-----|---------|
| `PK` | `CONFIG#DEF` |
| `SK` | `METADATA` |

Single item — always accessed by exact `GetItem(PK = CONFIG#DEF, SK = METADATA)`. No GSI required. Holds pillar definitions, sub-dimension weight configurations, scoring thresholds, sector list, current audit question version, and notification settings.

### 4.13 Config Audit Log

| Key | Pattern | Example |
|-----|---------|---------|
| `PK` | `CONFIG_AUDIT#{id}` | `CONFIG_AUDIT#ca-001` |
| `SK` | `METADATA` | `METADATA` |
| `GSI2PK` | `AUDIT#config` | `AUDIT#config` |
| `GSI2SK` | `{isoTimestamp}` | `2026-04-09T10:00:00.000Z` |

`Query(GSI2PK = AUDIT#config, ScanIndexForward: false)` returns config changes newest-first for the admin audit log view.

---

## 5. Access Patterns Mapped to GSIs

| # | Access Pattern | Operation | Key Expression | Index |
|---|----------------|-----------|----------------|-------|
| 1 | Get single project | GetItem | `PK = "PROJECT#{id}"`, `SK = "METADATA"` | Primary |
| 2 | Get all projects in a sector | Query | `GSI1PK = "SECTOR#{sectorId}"` | GSI1 |
| 3 | Get projects by status | Query | `GSI2PK = "STATUS#{status}"` | GSI2 |
| 4 | Get all projects for a Delivery Manager | Query | `GSI3PK = "OWNER#{userId}"`, `begins_with(GSI3SK, "PROJECT#")` | GSI3 |
| 5 | Get all pillar scores for a project | Query | `PK = "PROJECT#{id}"`, `begins_with(SK, "SCORE#")` | Primary |
| 6 | Get pillar scores for a project in a specific month | Query | `PK = "PROJECT#{id}"`, `begins_with(SK, "SCORE#{yearMonth}")` | Primary |
| 7 | Get all RAIDD items for a project | Query | `GSI1PK = "PROJECT#{id}"`, `begins_with(GSI1SK, "RAIDD#")` | GSI1 |
| 8 | Get single RAIDD item + full history | Query | `PK = "RAIDD#{id}"` — returns METADATA, HISTORY, ACTION sub-items | Primary |
| 9 | Get RAIDD items by status (triage queue) | Query | `GSI2PK = "RAIDD_STATUS#{status}"` | GSI2 |
| 10 | Get RAIDD mitigation actions for an owner | Query | `GSI3PK = "OWNER#{userId}"`, `begins_with(GSI3SK, "RAIDD_ACTION#")` | GSI3 |
| 11 | Get all audit questions ordered by pillar and sort | Query | `GSI1PK = "ENTITY_TYPE#AUDIT_QUESTION"` sorted by `GSI1SK` asc | GSI1 |
| 12 | Get audit questions for a specific pillar | Query | `GSI1PK = "ENTITY_TYPE#AUDIT_QUESTION"`, `begins_with(GSI1SK, "PILLAR#{pillarId}")` | GSI1 |
| 13 | Get latest audit submission for a project | Query | `GSI1PK = "PROJECT#{id}"`, `begins_with(GSI1SK, "AUDIT#")`, `ScanIndexForward: false`, `Limit: 1` | GSI1 |
| 14 | Get audit history for a project | Query | `GSI1PK = "PROJECT#{id}"`, `begins_with(GSI1SK, "AUDIT#")` | GSI1 |
| 15 | Get single audit submission detail | GetItem | `PK = "AUDIT#{id}"`, `SK = "METADATA"` | Primary |
| 16 | Get latest leadership report for a sector | Query | `GSI2PK = "SECTOR#{sectorId}"`, `begins_with(GSI2SK, "REPORT#")`, `ScanIndexForward: false`, `Limit: 1` | GSI2 |
| 17 | Get leadership report history for a sector | Query | `GSI2PK = "SECTOR#{sectorId}"`, `begins_with(GSI2SK, "REPORT#")` | GSI2 |
| 18 | Get all open leadership actions (overdue check) | Query + filter | `GSI1PK = "ENTITY_TYPE#ACTION"`, filter `status != "Closed"` | GSI1 |
| 19 | Get overdue leadership actions | Query | `GSI1PK = "ENTITY_TYPE#ACTION"`, `GSI1SK between "ACTION#0000-00-00" and "ACTION#{today}"`, filter `status != "Closed"` | GSI1 |
| 20 | Get leadership actions for an owner | Query | `GSI3PK = "OWNER#{userId}"`, `begins_with(GSI3SK, "ACTION#")` | GSI3 |
| 21 | Get all users | Query | `GSI1PK = "ENTITY_TYPE#USER"` | GSI1 |
| 22 | Get users by role | Query | `GSI2PK = "ROLE#{role}"` | GSI2 |
| 23 | Get app config | GetItem | `PK = "CONFIG#DEF"`, `SK = "METADATA"` | Primary |
| 24 | Get config audit log (newest first) | Query | `GSI2PK = "AUDIT#config"`, `ScanIndexForward: false` | GSI2 |

> **Note on portfolio scan (access pattern 2 vs full-table scan):** A full-table scan for "all projects" is acceptable in prototype with <50 projects and <500 KB data. At production scale with hundreds of projects, always use `GSI1PK = "SECTOR#{sectorId}"` per sector and union results in the Lambda handler. Do not rely on full-table scans in production.

---

## 6. Example Item JSON

All items include `PK`, `SK`, `entityType`, and applicable GSI keys. Attribute names use camelCase throughout.

### 6.1 Project — METADATA Item

```json
{
  "PK":                  "PROJECT#def-001",
  "SK":                  "METADATA",
  "GSI1PK":              "SECTOR#digital-health",
  "GSI1SK":              "PROJECT#def-001",
  "GSI2PK":              "STATUS#active",
  "GSI2SK":              "PROJECT#def-001",
  "entityType":          "PROJECT",
  "id":                  "def-001",
  "name":                "NHSD National Data Platform — Phase 2",
  "client":              "NHS England",
  "sectorId":            "digital-health",
  "sectorName":          "Digital Health",
  "deliveryManagerId":   "u-dm-001",
  "deliveryManagerName": "Alex Thornton",
  "accountManagerId":    "u-am-001",
  "accountManagerName":  "Priya Nair",
  "status":              "active",
  "statusReason":        null,
  "contractStartDate":   "2025-10-01",
  "contractEndDate":     "2027-03-31",
  "contractValue":       2800000,
  "currency":            "GBP",
  "overallScore":        3.4,
  "ragStatus":           "amber",
  "confidenceBand":      "medium",
  "lastAuditMonth":      "2026-03",
  "createdAt":           "2025-10-01T09:00:00.000Z",
  "updatedAt":           "2026-04-05T14:30:00.000Z"
}
```

### 6.2 Project — OWNER Item

```json
{
  "PK":               "PROJECT#def-001",
  "SK":               "OWNER#u-dm-001",
  "GSI3PK":           "OWNER#u-dm-001",
  "GSI3SK":           "PROJECT#def-001",
  "entityType":       "PROJECT_OWNER",
  "projectId":        "def-001",
  "deliveryManagerId":"u-dm-001"
}
```

### 6.3 Pillar Score (Project Sub-Item)

```json
{
  "PK":             "PROJECT#def-001",
  "SK":             "SCORE#2026-04#delivery-to-plan",
  "entityType":     "PILLAR_SCORE",
  "projectId":      "def-001",
  "pillarId":       "delivery-to-plan",
  "pillarName":     "Delivery to Plan",
  "yearMonth":      "2026-04",
  "score":          3.2,
  "ragStatus":      "amber",
  "confidenceBand": "high",
  "subDimensions": {
    "scheduleVariance":     3,
    "costVariance":         4,
    "qualityDefectRate":    3,
    "featureDeliveryRate":  3,
    "doraMetrics":          3,
    "sprintPredictability": 3
  },
  "subDimensionWeights": {
    "scheduleVariance":     1,
    "costVariance":         1,
    "qualityDefectRate":    1,
    "featureDeliveryRate":  1,
    "doraMetrics":          1,
    "sprintPredictability": 1
  },
  "dataSourceFlags": {
    "scheduleVariance":     "integrated",
    "costVariance":         "manual",
    "qualityDefectRate":    "integrated",
    "featureDeliveryRate":  "integrated",
    "doraMetrics":          "integrated",
    "sprintPredictability": "manual"
  },
  "auditSubmissionId": "aud-2026-04-def-001",
  "calculatedAt":      "2026-04-09T08:05:00.000Z",
  "calculatedBy":      "def-score-engine"
}
```

### 6.4 RAIDD Item — METADATA

```json
{
  "PK":               "RAIDD#raidd-001",
  "SK":               "METADATA",
  "GSI1PK":           "PROJECT#def-001",
  "GSI1SK":           "RAIDD#2026-04-02T09:00:00.000Z",
  "GSI2PK":           "RAIDD_STATUS#Active",
  "GSI2SK":           "RAIDD#raidd-001",
  "entityType":       "RAIDD_ITEM",
  "id":               "raidd-001",
  "projectId":        "def-001",
  "type":             "Risk",
  "title":            "NHSD API rate limiting may block data ingestion pipeline",
  "description":      "The current NHSD API contract allows 500 requests/minute. Our ingestion pipeline may breach this during peak batch processing windows, causing data latency of up to 4 hours and downstream pipeline failures.",
  "impact":           "Delayed data feeds would break SLA for 3 downstream services and trigger contractual penalty clauses.",
  "impactScore":      4,
  "likelihoodScore":  3,
  "severity":         12,
  "priority":         "High",
  "ownerId":          "u-dm-001",
  "ownerName":        "Alex Thornton",
  "status":           "Active",
  "nextReviewDate":   "2026-04-30",
  "linkedArtifacts": [],
  "aiTriage": {
    "suggestedType":       "Risk",
    "typeConfidence":      0.94,
    "suggestedImpact":     4,
    "suggestedLikelihood": 3,
    "rationale":           "API rate limiting is a well-understood technical constraint with measurable impact on SLA compliance. Categorised as Risk rather than Dependency as the constraint is within a contractual agreement that could be renegotiated.",
    "duplicateCandidates": [],
    "suggestedMitigations": [
      "Implement exponential backoff and request queuing in the ingestion pipeline to stay within rate limits.",
      "Raise a contract variation request with NHSD to increase rate limit for batch processing windows.",
      "Cache ingested data locally for 1 hour to reduce real-time API dependency during peak windows."
    ],
    "triageGeneratedAt":   "2026-04-02T09:02:30.000Z",
    "modelVersion":        "claude-3-sonnet-20240229"
  },
  "createdById":  "u-dm-001",
  "createdByName":"Alex Thornton",
  "createdAt":    "2026-04-02T09:00:00.000Z",
  "updatedAt":    "2026-04-03T11:00:00.000Z"
}
```

### 6.5 RAIDD Item — HISTORY Sub-Item

```json
{
  "PK":          "RAIDD#raidd-001",
  "SK":          "HISTORY#2026-04-03T11:00:00.000Z",
  "entityType":  "RAIDD_HISTORY",
  "raidId":      "raidd-001",
  "timestamp":   "2026-04-03T11:00:00.000Z",
  "userId":      "u-dm-001",
  "userName":    "Alex Thornton",
  "action":      "updated",
  "changes": [
    { "field": "status",    "from": "New",    "to": "Active" },
    { "field": "impactScore","from": 3,       "to": 4 },
    { "field": "ownerId",   "from": null,     "to": "u-dm-001" }
  ],
  "aiSuggestionAccepted": true,
  "aiFieldsOverridden":   ["impactScore"]
}
```

### 6.6 RAIDD Item — ACTION Sub-Item

```json
{
  "PK":          "RAIDD#raidd-001",
  "SK":          "ACTION#act-001",
  "GSI3PK":      "OWNER#u-dm-001",
  "GSI3SK":      "RAIDD_ACTION#2026-05-01#act-001",
  "entityType":  "RAIDD_ACTION",
  "id":          "act-001",
  "raidId":      "raidd-001",
  "title":       "Implement request queuing and rate-limit backoff in ingestion pipeline",
  "description": "Add exponential backoff with jitter and a token-bucket rate limiter to the NHSD API client in the ingestion service.",
  "ownerId":     "u-dm-001",
  "ownerName":   "Alex Thornton",
  "dueDate":     "2026-05-01",
  "status":      "InProgress",
  "evidenceUrl": null,
  "createdAt":   "2026-04-03T11:00:00.000Z",
  "updatedAt":   "2026-04-03T11:00:00.000Z"
}
```

### 6.7 Audit Submission

```json
{
  "PK":              "AUDIT#aud-2026-04-def-001",
  "SK":              "METADATA",
  "GSI1PK":          "PROJECT#def-001",
  "GSI1SK":          "AUDIT#2026-04",
  "entityType":      "AUDIT_SUBMISSION",
  "id":              "aud-2026-04-def-001",
  "projectId":       "def-001",
  "yearMonth":       "2026-04",
  "status":          "submitted",
  "submittedById":   "u-dm-001",
  "submittedByName": "Alex Thornton",
  "completionRate":  1.0,
  "pillarScores": {
    "staff-engagement":   3.5,
    "delivery-to-plan":   3.2,
    "compliance":         4.0,
    "best-practice":      3.8,
    "account-management": 3.0,
    "value-add":          3.5,
    "social-value":       4.0,
    "risk-management":    2.8,
    "commercial":         3.3
  },
  "overallScore":    3.4,
  "responses": {
    "aq-staff-001": { "value": "yes",  "score": 5, "notes": null },
    "aq-staff-002": { "value": "no",   "score": 1, "notes": "One engineer at resignation risk — active conversation underway." },
    "aq-staff-003": { "value": 3,      "score": 3, "notes": null },
    "aq-deliv-001": { "value": 3,      "score": 3, "notes": "Sprint 12 slipped by 2 days due to external API dependency." },
    "aq-deliv-002": { "value": "yes",  "score": 5, "notes": null }
  },
  "submittedAt":     "2026-04-09T08:00:00.000Z",
  "updatedAt":       "2026-04-09T08:00:00.000Z"
}
```

### 6.8 Audit Question

```json
{
  "PK":              "AUDIT_Q#aq-staff-002",
  "SK":              "METADATA",
  "GSI1PK":          "ENTITY_TYPE#AUDIT_QUESTION",
  "GSI1SK":          "PILLAR#staff-engagement#SORT#002",
  "entityType":      "AUDIT_QUESTION",
  "id":              "aq-staff-002",
  "pillarId":        "staff-engagement",
  "pillarName":      "Staff Engagement and Morale",
  "subDimensionId":  "attritionRisk",
  "subDimensionName":"Attrition and Retention Risk",
  "sortOrder":       2,
  "version":         "v1.0",
  "questionType":    "yesno",
  "question":        "Is there a current retention risk flagged for any team member on this project?",
  "helpText":        "Flag if any team member has signalled intent to leave, has an offer elsewhere, or has missed two or more 1:1 sessions without explanation in the last 4 weeks.",
  "yesScore":        1,
  "noScore":         5,
  "followUpIfYes":   "Please describe the retention risk and steps being taken.",
  "isRequired":      true,
  "isActive":        true,
  "createdAt":       "2026-01-01T00:00:00.000Z",
  "updatedAt":       "2026-01-01T00:00:00.000Z"
}
```

### 6.9 Leadership Report

```json
{
  "PK":              "REPORT#rep-2026-04-digital-health",
  "SK":              "METADATA",
  "GSI1PK":          "ENTITY_TYPE#REPORT",
  "GSI1SK":          "REPORT#2026-04-09T08:30:00.000Z",
  "GSI2PK":          "SECTOR#digital-health",
  "GSI2SK":          "REPORT#2026-04-09T08:30:00.000Z",
  "entityType":      "LEADERSHIP_REPORT",
  "id":              "rep-2026-04-digital-health",
  "sectorId":        "digital-health",
  "sectorName":      "Digital Health",
  "reportMonth":     "2026-04",
  "triggerType":     "scheduled",
  "status":          "ready",
  "generatedById":   "u-sl-001",
  "generatedByName": "Fiona Stewart",
  "executiveSummary":"The Digital Health sector portfolio remains broadly on track with 14 of 18 active projects rated Amber or Green overall. Three projects (def-001, def-008, def-015) are rated Red in Risk Management, driven predominantly by third-party API and data access dependencies. Commercial performance is healthy with 16 projects within margin targets; two projects have flagged margin erosion risk requiring immediate account manager review. Staff Engagement remains the sector's lowest-scoring pillar at 3.1 — the People Partner for the sector is reviewing attrition signals across five projects.",
  "topAtRiskProjects": [
    {
      "projectId":   "def-008",
      "projectName": "DWP Universal Credit Integration",
      "overallScore": 2.1,
      "ragStatus":   "red",
      "primaryRisk": "Critical infrastructure dependency on DWP legacy API — unresolved for 6 weeks."
    }
  ],
  "pillarHeatmap": {
    "staff-engagement":   { "sectorAverage": 3.1, "ragStatus": "amber" },
    "delivery-to-plan":   { "sectorAverage": 3.6, "ragStatus": "amber" },
    "compliance":         { "sectorAverage": 4.1, "ragStatus": "green" },
    "best-practice":      { "sectorAverage": 3.8, "ragStatus": "green" },
    "account-management": { "sectorAverage": 3.5, "ragStatus": "amber" },
    "value-add":          { "sectorAverage": 3.3, "ragStatus": "amber" },
    "social-value":       { "sectorAverage": 4.0, "ragStatus": "green" },
    "risk-management":    { "sectorAverage": 2.9, "ragStatus": "amber" },
    "commercial":         { "sectorAverage": 3.7, "ragStatus": "amber" }
  },
  "criticalRaiddItems": [
    {
      "raidId":      "raidd-042",
      "projectId":   "def-008",
      "title":       "DWP legacy API decommission date confirmed as Oct 2026 — no migration path agreed",
      "severity":    20,
      "priority":    "Critical"
    }
  ],
  "overdueActionsCount": 4,
  "generatedAt":     "2026-04-09T08:30:00.000Z",
  "updatedAt":       "2026-04-09T08:30:00.000Z"
}
```

### 6.10 Leadership Action

```json
{
  "PK":            "ACTION#act-la-001",
  "SK":            "METADATA",
  "GSI1PK":        "ENTITY_TYPE#ACTION",
  "GSI1SK":        "ACTION#2026-04-30#act-la-001",
  "GSI3PK":        "OWNER#u-dm-008",
  "GSI3SK":        "ACTION#2026-04-30#act-la-001",
  "entityType":    "LEADERSHIP_ACTION",
  "id":            "act-la-001",
  "reportId":      "rep-2026-04-digital-health",
  "sectorId":      "digital-health",
  "title":         "Agree DWP API migration path and present remediation plan to Sector Leader",
  "description":   "Work with DWP technical team and Kainos architecture lead to define a migration path from the legacy API before October 2026. Document options, risks and recommended approach. Present to Sector Leader for approval by 30 April.",
  "ownerId":       "u-dm-008",
  "ownerName":     "James Okafor",
  "dueDate":       "2026-04-30",
  "status":        "InProgress",
  "priority":      "Critical",
  "linkedRaidId":  "raidd-042",
  "evidenceUrl":   null,
  "escalated":     false,
  "escalatedAt":   null,
  "closedAt":      null,
  "createdAt":     "2026-04-09T08:30:00.000Z",
  "updatedAt":     "2026-04-10T09:00:00.000Z"
}
```

### 6.11 User

```json
{
  "PK":           "USER#u-dm-001",
  "SK":           "METADATA",
  "GSI1PK":       "ENTITY_TYPE#USER",
  "GSI1SK":       "USER#u-dm-001",
  "GSI2PK":       "ROLE#DeliveryManager",
  "GSI2SK":       "USER#u-dm-001",
  "entityType":   "USER",
  "id":           "u-dm-001",
  "cognitoSub":   "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "email":        "alex.thornton@kainos.com",
  "name":         "Alex Thornton",
  "role":         "DeliveryManager",
  "sectorId":     "digital-health",
  "sectorName":   "Digital Health",
  "projectIds":   ["def-001", "def-007"],
  "isActive":     true,
  "lastLoginAt":  "2026-04-09T07:50:00.000Z",
  "createdAt":    "2025-09-15T10:00:00.000Z",
  "updatedAt":    "2026-04-09T07:50:00.000Z"
}
```

### 6.12 App Config

```json
{
  "PK":               "CONFIG#DEF",
  "SK":               "METADATA",
  "entityType":       "APP_CONFIG",
  "appName":          "Kainos Delivery Excellence Framework",
  "version":          "1.0",
  "auditQuestionVersion": "v1.0",
  "ragThresholds": {
    "red":    { "min": 1, "max": 2.49 },
    "amber":  { "min": 2.5, "max": 3.49 },
    "green":  { "min": 3.5, "max": 5 }
  },
  "scoringScale": {
    "min": 1,
    "max": 5,
    "labels": {
      "1": "Critical — immediate action required",
      "2": "Poor — significant improvement needed",
      "3": "Developing — on track but gaps remain",
      "4": "Good — meeting expectations consistently",
      "5": "Exemplary — exceeding expectations"
    }
  },
  "sectors": [
    { "id": "digital-health",   "name": "Digital Health",   "isActive": true },
    { "id": "central-govt",     "name": "Central Government","isActive": true },
    { "id": "defence",          "name": "Defence",           "isActive": true },
    { "id": "justice",          "name": "Justice",           "isActive": true }
  ],
  "pillars": [
    {
      "id": "staff-engagement",
      "name": "Staff Engagement and Morale",
      "sortOrder": 1,
      "isActive": true,
      "defaultWeight": 1,
      "subDimensions": [
        { "id": "teamEngagementScore",       "name": "Team Engagement Score",          "weight": 1 },
        { "id": "attritionRisk",             "name": "Attrition and Retention Risk",   "weight": 1 },
        { "id": "utilisationIndicators",     "name": "Overtime and Utilisation",       "weight": 1 },
        { "id": "trainingUptake",            "name": "Training and Upskilling Uptake", "weight": 1 },
        { "id": "wellbeingFlags",            "name": "Reported Wellbeing Flags",       "weight": 1 },
        { "id": "managementInterventions",   "name": "1:1 Frequency and Interventions","weight": 1 }
      ]
    },
    {
      "id": "delivery-to-plan",
      "name": "Delivery to Plan",
      "sortOrder": 2,
      "isActive": true,
      "defaultWeight": 1,
      "subDimensions": [
        { "id": "scheduleVariance",     "name": "Schedule Variance",           "weight": 1 },
        { "id": "costVariance",         "name": "Cost Variance",               "weight": 1 },
        { "id": "qualityDefectRate",    "name": "Quality and Defect Rate",     "weight": 1 },
        { "id": "featureDeliveryRate",  "name": "Feature Delivery Rate",       "weight": 1 },
        { "id": "doraMetrics",          "name": "DORA Metrics",                "weight": 1 },
        { "id": "sprintPredictability", "name": "Sprint Predictability",       "weight": 1 }
      ]
    }
  ],
  "notificationSettings": {
    "criticalRaiddEscalationHours":   2,
    "overdueActionEscalationDays":    3,
    "weeklyDigestDayOfWeek":          "Monday",
    "weeklyDigestHourUTC":            8,
    "slackWebhookEnabled":            true,
    "emailNotificationsEnabled":      true
  },
  "updatedAt": "2026-04-01T00:00:00.000Z"
}
```

### 6.13 Config Audit Log Entry

```json
{
  "PK":               "CONFIG_AUDIT#ca-001",
  "SK":               "METADATA",
  "GSI2PK":           "AUDIT#config",
  "GSI2SK":           "2026-04-01T10:00:00.000Z",
  "entityType":       "CONFIG_AUDIT",
  "id":               "ca-001",
  "timestamp":        "2026-04-01T10:00:00.000Z",
  "userId":           "u-admin-001",
  "userName":         "Platform Admin",
  "action":           "updated",
  "configEntityType": "ragThresholds",
  "summary":          "RAG threshold amber range updated: lower bound raised from 2.0 to 2.5",
  "changes": [
    { "field": "ragThresholds.amber.min", "from": 2.0, "to": 2.5 },
    { "field": "ragThresholds.red.max",   "from": 1.99, "to": 2.49 }
  ]
}
```

---

## 7. Capacity and Operations Recommendations

### Capacity Mode

**Recommended mode: `PAY_PER_REQUEST` (on-demand) for MVP and early production.**

| Criterion | Detail |
|-----------|--------|
| Traffic predictability | Monthly self-audit submissions create predictable but intermittent burst patterns; on-demand handles this without pre-provisioning. |
| Baseline traffic | MVP pilot with 10–20 projects: < 5,000 operations/day — on-demand is more cost-effective than provisioned minimum. |
| Cost at scale | At full Kainos portfolio (200+ projects), revisit provisioned capacity with auto-scaling for base load; on-demand for burst. |
| Scale events | Monthly close period (last week of month) will see elevated audit submissions — on-demand absorbs without configuration. |

### Additional Settings

| Setting | MVP Value | Rationale |
|---------|-----------|-----------|
| PITR | **Enabled** | Project and RAIDD data must be recoverable. Required from day one — differs from QA prototype baseline. |
| DynamoDB Streams | `NEW_AND_OLD_IMAGES` | Enables future event-driven score recalculation and archival pipelines without a table rebuild. |
| Encryption | Customer-managed KMS key | Required for commercially sensitive project and financial data. |
| TTL | Not configured (MVP) | Apply per-entity TTL post-MVP: 90 days for config audit entries; 7 years for project data. |
| Removal policy | `RETAIN` (CDK) | Never accidentally deleted on `cdk destroy`. |
| Backup | AWS Backup vault | Schedule daily on-demand backups to a separate S3 vault for disaster recovery. |

### Estimated Item Sizes

| Entity | Estimated Item Size | Notes |
|--------|--------------------|----|
| Project METADATA | ~2 KB | Includes embedded score summary |
| Pillar Score | ~500 bytes | 9 items per audit cycle per project |
| RAIDD METADATA | ~3 KB | Includes `aiTriage` nested attribute |
| RAIDD HISTORY | ~300 bytes | One per change event |
| Audit Submission | ~5 KB | Full response map for 20 questions |
| Leadership Report | ~10 KB | Includes heatmap and top-risk summary |
| User | ~500 bytes | |
| App Config | ~8 KB | Full pillar + sub-dimension + sector configuration |

---

## 8. Production Migration Notes

| Concern | MVP Staging | Production Recommendation |
|---------|-------------|--------------------------|
| PITR | Enabled | Maintain enabled; configure AWS Backup vault for additional point-in-time snapshots |
| Streams | Enabled (no consumers) | Wire Lambda consumer for real-time score recalculation on RAIDD updates and audit submissions |
| TTL | Not configured | Apply TTL: `configAuditTtl` = 90 days; `raiddHistoryTtl` = 3 years; project data retained 7 years per legal requirement |
| Multi-table split | All entities in `def-staging-table` | Split `AUDIT_SUBMISSION` to a separate table at >1 M submissions/year; split `RAIDD_HISTORY` at >5 M items |
| GSI hot partitions | Low risk at MVP scale | Monitor `SECTOR#{sectorId}` GSI1 partitions if any sector exceeds 1,000 projects; introduce composite sort key with status prefix |
| App config multi-tenancy | Single item `CONFIG#DEF` | Post-MVP: key becomes `CONFIG#{tenantId}` if the platform is extended to external clients |
| Encryption key rotation | Annual (CDK default) | Review key rotation schedule; ensure Lambda has `kms:GenerateDataKey` and `kms:Decrypt` on the CMK ARN |
| Global tables | Not applicable | Consider DynamoDB Global Tables for disaster recovery if a second AWS region is required |
| Read/write unit cost | On-demand | At 200 projects × 9 pillars × 12 months = 21,600 score writes/year — well within free tier thresholds |
