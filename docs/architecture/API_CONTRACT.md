# Kainos Delivery Excellence Framework (DEF) — API Contract

**Version:** 1.0
**Status:** Draft — for Platform Engineer and Frontend implementation
**Base URL:** `https://{cloudfront-domain}/api/v1`
**Content-Type:** `application/json` (all requests and responses)
**Authentication:** JWT Bearer token issued by Cognito User Pool (`Authorization: Bearer {access_token}`)
**Date:** April 2026

> This contract defines the REST API implemented by `def-api-handler` Lambda. All endpoints are proxied via CloudFront → API Gateway → Lambda. The Lambda validates the Cognito JWT and enforces RBAC before any handler logic executes. Response shapes are designed for forward compatibility with future Palantir Foundry OSDK or direct data pipeline integration — only Lambda internals change; endpoint URLs and response shapes remain stable.

---

## Table of Contents

1. [Conventions](#1-conventions)
2. [Projects](#2-projects)
3. [Pillar Scores](#3-pillar-scores)
4. [RAIDD Items](#4-raidd-items)
5. [Monthly Self-Audit](#5-monthly-self-audit)
6. [Leadership Reports](#6-leadership-reports)
7. [Leadership Actions](#7-leadership-actions)
8. [Users](#8-users)
9. [AI Endpoints](#9-ai-endpoints)
10. [Platform Config](#10-platform-config)
11. [Error Responses](#11-error-responses)

---

## 1. Conventions

### Routing

CloudFront routes all requests matching the `/api/*` path prefix to the API Gateway origin. The Lambda handler strips `/api/v1` before routing internally. All other paths route to the S3 origin (static SPA assets).

### Authentication

Every request to `/api/v1/*` must include:

```
Authorization: Bearer {cognito_access_token}
```

The Lambda middleware validates the JWT signature against the Cognito JWKS endpoint (cached per Lambda instance). Requests without a valid token receive `401 Unauthorized`. Requests with a valid token but insufficient RBAC role receive `403 Forbidden`.

### Common Response Fields

All mutable resources include:

| Field | Type | Description |
|-------|------|-------------|
| `createdAt` | `string` ISO 8601 UTC | Timestamp of initial creation |
| `updatedAt` | `string` ISO 8601 UTC | Timestamp of most recent modification |

### Score and RAG Fields

DEF pillar scores use a **1–5 integer scale**:

| Score | Label | RAG |
|-------|-------|-----|
| 1 | Critical — immediate action required | 🔴 Red |
| 2 | Poor — significant improvement needed | 🔴 Red |
| 3 | Developing — on track but gaps remain | 🟡 Amber |
| 4 | Good — meeting expectations consistently | 🟢 Green |
| 5 | Exemplary — exceeding expectations | 🟢 Green |

The `ragStatus` field is a derived enum — computed from score, not stored directly:

| Value | Meaning |
|-------|---------|
| `"red"` | Score 1.0–2.49 |
| `"amber"` | Score 2.5–3.49 |
| `"green"` | Score 3.5–5.0 |

The `confidenceBand` field reflects data completeness:

| Value | Meaning |
|-------|---------|
| `"low"` | < 50% of sub-dimensions have verified data — primarily manual input or stale |
| `"medium"` | 50–79% of sub-dimensions have data; mix of manual and integrated |
| `"high"` | ≥ 80% of sub-dimensions have verified data from integrated or recent manual sources |

### HTTP Status Codes

| Code | Meaning |
|------|---------|
| `200` | Success — resource returned or updated |
| `201` | Created — new resource created |
| `202` | Accepted — async operation initiated (e.g. report generation) |
| `400` | Validation error — missing or invalid field |
| `401` | Unauthorised — missing or invalid JWT |
| `403` | Forbidden — valid JWT but insufficient RBAC role for this resource |
| `404` | Not found — resource does not exist |
| `409` | Conflict — resource already exists (e.g. duplicate audit for project/month) |
| `500` | Internal error — unexpected Lambda failure |
| `503` | Service unavailable — AI proxy timeout or Bedrock throttling |

### Pagination

List endpoints that may return large result sets support cursor-based pagination:

| Parameter | Type | Default | Max |
|-----------|------|---------|-----|
| `limit` | `integer` | 50 | 200 |
| `nextToken` | `string` | — | — |

Paginated responses include `nextToken` when more items exist. Pass `nextToken` in the next request to retrieve the next page. When `nextToken` is absent, the result set is complete.

---

## 2. Projects

### GET /projects

Returns a list of projects. Filters are applied server-side via DynamoDB GSI queries. All roles can call this endpoint; results are scoped by RBAC:
- `DeliveryManager`: returns all projects; own projects flagged with `isOwner: true`
- `SectorLeader`: returns all projects in own sector
- `AccountManager`: returns projects for assigned accounts only
- `Admin`: returns all projects

**Query parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `sectorId` | `string` | No | Filter to projects in a specific sector |
| `status` | `string` | No | `"active"`, `"paused"`, `"completed"`, `"archived"` |
| `ownerId` | `string` | No | Filter to projects where specified user is Delivery Manager (Admin only) |
| `search` | `string` | No | Case-insensitive substring match on project `name` and `client` |
| `limit` | `integer` | No | Default 50, max 200 |
| `nextToken` | `string` | No | Pagination cursor |

**Response 200:**

```json
{
  "projects": [
    {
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
      "contractStartDate":   "2025-10-01",
      "contractEndDate":     "2027-03-31",
      "overallScore":        3.4,
      "ragStatus":           "amber",
      "confidenceBand":      "medium",
      "lastAuditMonth":      "2026-03",
      "isOwner":             true,
      "createdAt":           "2025-10-01T09:00:00.000Z",
      "updatedAt":           "2026-04-05T14:30:00.000Z"
    }
  ],
  "total":     18,
  "nextToken": null
}
```

### GET /projects/{id}

Returns a single project with all latest pillar scores embedded.

**Path parameters:** `id` — project id e.g. `def-001`

**Response 200:**

```json
{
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
  "latestPillarScores": [
    {
      "pillarId":       "staff-engagement",
      "pillarName":     "Staff Engagement and Morale",
      "yearMonth":      "2026-04",
      "score":          3.5,
      "ragStatus":      "green",
      "confidenceBand": "medium"
    },
    {
      "pillarId":       "delivery-to-plan",
      "pillarName":     "Delivery to Plan",
      "yearMonth":      "2026-04",
      "score":          3.2,
      "ragStatus":      "amber",
      "confidenceBand": "high"
    },
    {
      "pillarId":       "risk-management",
      "pillarName":     "Risk Management",
      "yearMonth":      "2026-04",
      "score":          2.8,
      "ragStatus":      "amber",
      "confidenceBand": "high"
    }
  ],
  "openRaiddCount":    7,
  "criticalRaiddCount":1,
  "lastAuditStatus":   "submitted",
  "currentMonthAuditStatus": "not-started",
  "createdAt":         "2025-10-01T09:00:00.000Z",
  "updatedAt":         "2026-04-05T14:30:00.000Z"
}
```

**Response 404:**

```json
{ "error": { "code": "NOT_FOUND", "message": "Project 'def-999' not found" } }
```

### POST /projects

Creates a new project. **RBAC:** Admin, SectorLeader only.

**Request body:**

```json
{
  "name":              "DWP Universal Credit Digital Uplift",
  "client":            "Department for Work and Pensions",
  "sectorId":          "central-govt",
  "deliveryManagerId": "u-dm-005",
  "accountManagerId":  "u-am-002",
  "contractStartDate": "2026-05-01",
  "contractEndDate":   "2028-04-30",
  "contractValue":     4200000,
  "currency":          "GBP"
}
```

**Required fields:** `name`, `client`, `sectorId`, `deliveryManagerId`, `contractStartDate`

**Response 201:** Full project object as per `GET /projects/{id}`, with generated `id`, empty `latestPillarScores` array, `openRaiddCount: 0`, `currentMonthAuditStatus: "not-started"`.

### PUT /projects/{id}

Full update of a project's mutable fields. **RBAC:** DM (own project), Admin.

**Request body:** Same shape as POST body. Fields not provided are left unchanged.

**Response 200:** Updated full project object.

### PATCH /projects/{id}/status

Updates only the project status. Appends a change log entry to the audit trail.

**Request body:**

```json
{
  "status":       "paused",
  "statusReason": "Client has requested a 6-week freeze on development pending funding re-approval."
}
```

**Required fields:** `status`
**Valid status values:** `"active"`, `"paused"`, `"completed"`, `"archived"`

**Response 200:**

```json
{
  "id":           "def-001",
  "status":       "paused",
  "statusReason": "Client has requested a 6-week freeze on development pending funding re-approval.",
  "updatedAt":    "2026-04-09T12:00:00.000Z"
}
```

---

## 3. Pillar Scores

### GET /projects/{id}/scores

Returns all pillar score records for a project. Supports filtering by month range and pillar. Includes sub-dimension detail.

**Query parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `pillarId` | `string` | No | Filter to a specific pillar — returns full history for that pillar |
| `from` | `string` YYYY-MM | No | Inclusive start month e.g. `2025-10` |
| `to` | `string` YYYY-MM | No | Inclusive end month e.g. `2026-04` |

**Response 200:**

```json
{
  "projectId": "def-001",
  "scores": [
    {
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
      "calculatedAt": "2026-04-09T08:05:00.000Z"
    },
    {
      "pillarId":       "delivery-to-plan",
      "pillarName":     "Delivery to Plan",
      "yearMonth":      "2026-03",
      "score":          3.5,
      "ragStatus":      "green",
      "confidenceBand": "high",
      "subDimensions": {
        "scheduleVariance":     4,
        "costVariance":         4,
        "qualityDefectRate":    3,
        "featureDeliveryRate":  3,
        "doraMetrics":          3,
        "sprintPredictability": 4
      },
      "calculatedAt": "2026-03-09T09:00:00.000Z"
    }
  ]
}
```

### GET /projects/{id}/scores/{pillarId}

Returns the full score history for a single pillar across all months, plus sub-dimension breakdown and trend.

**Path parameters:**
- `id` — project id
- `pillarId` — pillar id e.g. `delivery-to-plan`, `staff-engagement`, `risk-management`

**Response 200:**

```json
{
  "projectId":  "def-001",
  "pillarId":   "delivery-to-plan",
  "pillarName": "Delivery to Plan",
  "trend": {
    "direction":  "down",
    "delta":      -0.3,
    "periodMonths": 3
  },
  "scores": [
    {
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
      "auditSubmissionId": "aud-2026-04-def-001",
      "calculatedAt":      "2026-04-09T08:05:00.000Z"
    }
  ]
}
```

**Pillar id values:** `staff-engagement`, `delivery-to-plan`, `compliance`, `best-practice`, `account-management`, `value-add`, `social-value`, `risk-management`, `commercial`

### POST /projects/{id}/scores/{pillarId}

Manually submits or overrides a pillar score for a specific month. Used for manually-entered sub-dimension inputs outside of the full audit flow. Triggers the score engine to recalculate the pillar score and update the project overall score. **RBAC:** DM (own project), Admin.

**Request body:**

```json
{
  "yearMonth": "2026-04",
  "subDimensions": {
    "scheduleVariance":     3,
    "costVariance":         4,
    "qualityDefectRate":    3,
    "featureDeliveryRate":  3,
    "doraMetrics":          3,
    "sprintPredictability": 3
  },
  "dataSourceFlags": {
    "scheduleVariance":     "integrated",
    "costVariance":         "manual",
    "qualityDefectRate":    "integrated",
    "featureDeliveryRate":  "integrated",
    "doraMetrics":          "integrated",
    "sprintPredictability": "manual"
  },
  "notes": "Cost variance manually entered from last month's ERP extract. DORA metrics from GitHub Actions integration."
}
```

**Required fields:** `yearMonth`, `subDimensions` (must include all sub-dimensions for the pillar)
**Valid `dataSourceFlags` values:** `"integrated"`, `"manual"`, `"estimated"`

**Response 201:**

```json
{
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
  "calculatedAt": "2026-04-09T08:05:00.000Z"
}
```

---

## 4. RAIDD Items

### GET /projects/{id}/raidd

Returns all RAIDD items for a project. Supports filtering by type, status, and severity.

**Query parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `type` | `string` | No | `"Risk"`, `"Assumption"`, `"Issue"`, `"Dependency"`, `"Decision"` |
| `status` | `string` | No | `"New"`, `"Triage"`, `"Active"`, `"Monitoring"`, `"Resolved"`, `"Accepted"` |
| `priority` | `string` | No | `"Low"`, `"Medium"`, `"High"`, `"Critical"` |
| `minSeverity` | `integer` | No | Minimum severity score (1–25) |
| `limit` | `integer` | No | Default 50, max 200 |

**Response 200:**

```json
{
  "projectId": "def-001",
  "items": [
    {
      "id":             "raidd-001",
      "type":           "Risk",
      "title":          "NHSD API rate limiting may block data ingestion pipeline",
      "impact":         "Delayed data feeds would break SLA for 3 downstream services.",
      "impactScore":    4,
      "likelihoodScore":3,
      "severity":       12,
      "priority":       "High",
      "ownerId":        "u-dm-001",
      "ownerName":      "Alex Thornton",
      "status":         "Active",
      "nextReviewDate": "2026-04-30",
      "hasAiTriage":    true,
      "openActionCount":1,
      "createdAt":      "2026-04-02T09:00:00.000Z",
      "updatedAt":      "2026-04-03T11:00:00.000Z"
    }
  ],
  "total":           7,
  "criticalCount":   1,
  "highCount":       2
}
```

### GET /raidd/{id}

Returns a single RAIDD item with full description, AI triage result, linked actions, and change history.

**Path parameters:** `id` — RAIDD item id

**Response 200:**

```json
{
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
  "linkedArtifacts":  [],
  "aiTriage": {
    "suggestedType":           "Risk",
    "typeConfidence":          0.94,
    "suggestedImpact":         4,
    "suggestedLikelihood":     3,
    "rationale":               "API rate limiting is a well-understood technical constraint with measurable impact on SLA compliance.",
    "duplicateCandidates":     [],
    "suggestedMitigations": [
      "Implement exponential backoff and request queuing in the ingestion pipeline to stay within rate limits.",
      "Raise a contract variation request with NHSD to increase rate limit for batch processing windows.",
      "Cache ingested data locally for 1 hour to reduce real-time API dependency during peak windows."
    ],
    "triageGeneratedAt":  "2026-04-02T09:02:30.000Z",
    "modelVersion":       "claude-3-sonnet-20240229"
  },
  "actions": [
    {
      "id":        "act-001",
      "title":     "Implement request queuing and rate-limit backoff in ingestion pipeline",
      "ownerId":   "u-dm-001",
      "ownerName": "Alex Thornton",
      "dueDate":   "2026-05-01",
      "status":    "InProgress"
    }
  ],
  "history": [
    {
      "timestamp":   "2026-04-02T09:00:00.000Z",
      "userId":      "u-dm-001",
      "userName":    "Alex Thornton",
      "action":      "created",
      "changes":     []
    },
    {
      "timestamp":   "2026-04-03T11:00:00.000Z",
      "userId":      "u-dm-001",
      "userName":    "Alex Thornton",
      "action":      "updated",
      "changes": [
        { "field": "status",     "from": "New",  "to": "Active" },
        { "field": "impactScore","from": 3,       "to": 4 }
      ],
      "aiSuggestionAccepted": true,
      "aiFieldsOverridden":   ["impactScore"]
    }
  ],
  "createdById":  "u-dm-001",
  "createdByName":"Alex Thornton",
  "createdAt":    "2026-04-02T09:00:00.000Z",
  "updatedAt":    "2026-04-03T11:00:00.000Z"
}
```

### POST /projects/{id}/raidd

Creates a new RAIDD item for a project. Automatically triggers async AI triage after creation. **RBAC:** DM (own project), Admin.

**Request body:**

```json
{
  "type":             "Risk",
  "title":            "NHSD API rate limiting may block data ingestion pipeline",
  "description":      "The current NHSD API contract allows 500 requests/minute. Our ingestion pipeline may breach this during peak batch processing windows.",
  "impact":           "Delayed data feeds would break SLA for 3 downstream services.",
  "impactScore":      3,
  "likelihoodScore":  3,
  "ownerId":          "u-dm-001",
  "ownerName":        "Alex Thornton",
  "nextReviewDate":   "2026-04-30",
  "linkedArtifacts":  []
}
```

**Required fields:** `title`, `description`
**Optional fields:** `type` (AI will suggest if omitted), `impactScore`, `likelihoodScore` (AI will suggest if omitted), `ownerId`, `ownerName`, `nextReviewDate`
**Valid `type` values:** `"Risk"`, `"Assumption"`, `"Issue"`, `"Dependency"`, `"Decision"`

**Response 201:** Full RAIDD item as per `GET /raidd/{id}`. The `aiTriage` field may be `null` immediately after creation if async triage has not completed yet. Clients should poll `GET /raidd/{id}` or listen for a WebSocket push notification to retrieve AI suggestions once ready.

### PUT /raidd/{id}

Full update of a RAIDD item. Automatically appends a change history entry with a diff of changed fields. **RBAC:** RAIDD item owner, DM (own project), Admin.

**Request body:**

```json
{
  "type":             "Risk",
  "title":            "NHSD API rate limiting may block data ingestion pipeline",
  "description":      "Updated description after speaking with NHSD technical team...",
  "impact":           "Delayed data feeds would break SLA for 3 downstream services and trigger contractual penalty clauses.",
  "impactScore":      4,
  "likelihoodScore":  3,
  "ownerId":          "u-dm-001",
  "ownerName":        "Alex Thornton",
  "status":           "Active",
  "nextReviewDate":   "2026-04-30"
}
```

**Response 200:** Updated full RAIDD item as per `GET /raidd/{id}`.

### PATCH /raidd/{id}/status

Updates only the status of a RAIDD item. **RBAC:** Item owner, DM (own project), SectorLeader (status = Escalated only), Admin.

**Request body:**

```json
{
  "status": "Monitoring",
  "note":   "Rate limit backoff implemented and deployed to staging. Monitoring for 2 weeks before resolving."
}
```

**Valid status values:** `"New"`, `"Triage"`, `"Active"`, `"Monitoring"`, `"Resolved"`, `"Accepted"`

**Response 200:**

```json
{
  "id":        "raidd-001",
  "status":    "Monitoring",
  "updatedAt": "2026-04-10T09:00:00.000Z"
}
```

### DELETE /raidd/{id}

Soft-deletes a RAIDD item (sets `status = "Archived"` and `isDeleted = true`). Does not remove the DynamoDB item — the full history is retained for audit purposes. **RBAC:** DM (own project), Admin.

**Response 200:**

```json
{ "deleted": true, "id": "raidd-001" }
```

### POST /raidd/{id}/triage

Manually re-triggers AI triage for an existing RAIDD item. Useful after the description has been updated. Invokes `def-ai-proxy` synchronously and returns updated triage suggestions. **RBAC:** DM (own project), Admin.

**Request body:** Empty — no request body required. The Lambda reads the current RAIDD item from DynamoDB.

**Response 200:**

```json
{
  "raidId": "raidd-001",
  "aiTriage": {
    "suggestedType":       "Risk",
    "typeConfidence":      0.96,
    "suggestedImpact":     4,
    "suggestedLikelihood": 3,
    "rationale":           "Updated description confirms API rate limits are contractually fixed. Impact elevated to 4 given SLA breach risk.",
    "duplicateCandidates": [
      {
        "raidId":     "raidd-007",
        "title":      "External API throttling risk for reporting pipeline",
        "similarity": 0.81
      }
    ],
    "suggestedMitigations": [
      "Implement exponential backoff and request queuing in the ingestion pipeline.",
      "Engage NHSD commercial team to negotiate higher rate limit tier.",
      "Introduce local caching layer to reduce API call frequency."
    ],
    "triageGeneratedAt":  "2026-04-10T09:05:00.000Z",
    "modelVersion":       "claude-3-sonnet-20240229"
  }
}
```

### POST /projects/{id}/raidd/{raidId}/actions

Creates a mitigation action linked to a RAIDD item. **RBAC:** DM (own project), SectorLeader, Admin.

**Request body:**

```json
{
  "title":       "Implement request queuing and rate-limit backoff in ingestion pipeline",
  "description": "Add exponential backoff with jitter and a token-bucket rate limiter to the NHSD API client.",
  "ownerId":     "u-dm-001",
  "ownerName":   "Alex Thornton",
  "dueDate":     "2026-05-01"
}
```

**Required fields:** `title`, `ownerId`, `ownerName`, `dueDate`

**Response 201:**

```json
{
  "id":        "act-001",
  "raidId":    "raidd-001",
  "title":     "Implement request queuing and rate-limit backoff in ingestion pipeline",
  "description":"Add exponential backoff with jitter and a token-bucket rate limiter to the NHSD API client.",
  "ownerId":   "u-dm-001",
  "ownerName": "Alex Thornton",
  "dueDate":   "2026-05-01",
  "status":    "NotStarted",
  "createdAt": "2026-04-10T09:00:00.000Z",
  "updatedAt": "2026-04-10T09:00:00.000Z"
}
```

---

## 5. Monthly Self-Audit

### GET /audit-questions

Returns the current active set of audit questions ordered by pillar and sort order. This is reference data, updated infrequently. Responses may be cached by the frontend for the session.

**Query parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `pillarId` | `string` | No | Return questions for a specific pillar only |
| `version` | `string` | No | Return a specific version of the question set e.g. `v1.0`. Defaults to current active version. |

**Response 200:**

```json
{
  "version": "v1.0",
  "questions": [
    {
      "id":              "aq-staff-001",
      "pillarId":        "staff-engagement",
      "pillarName":      "Staff Engagement and Morale",
      "subDimensionId":  "teamEngagementScore",
      "subDimensionName":"Team Engagement Score",
      "sortOrder":       1,
      "questionType":    "likert",
      "question":        "On a scale of 1–5, how would you rate the team's overall engagement and morale this month?",
      "helpText":        "Consider recent pulse survey results, observed team behaviours, 1:1 feedback, and any external stressors.",
      "isRequired":      true
    },
    {
      "id":              "aq-staff-002",
      "pillarId":        "staff-engagement",
      "pillarName":      "Staff Engagement and Morale",
      "subDimensionId":  "attritionRisk",
      "subDimensionName":"Attrition and Retention Risk",
      "sortOrder":       2,
      "questionType":    "yesno",
      "question":        "Is there a current retention risk flagged for any team member on this project?",
      "helpText":        "Flag if any team member has signalled intent to leave, has an offer elsewhere, or has missed two or more 1:1s without explanation.",
      "followUpIfYes":   "Please describe the retention risk and steps being taken.",
      "yesScore":        1,
      "noScore":         5,
      "isRequired":      true
    },
    {
      "id":              "aq-deliv-001",
      "pillarId":        "delivery-to-plan",
      "pillarName":      "Delivery to Plan",
      "subDimensionId":  "scheduleVariance",
      "subDimensionName":"Schedule Variance",
      "sortOrder":       1,
      "questionType":    "likert",
      "question":        "On a scale of 1–5, how confident are you that the next major milestone will be delivered on time and to agreed scope?",
      "helpText":        "1 = Very unlikely without significant scope reduction or extension; 5 = Fully on track with high confidence.",
      "isRequired":      true
    }
  ]
}
```

**Question type values:**

| Type | Input | Scoring |
|------|-------|---------|
| `likert` | Integer 1–5 | Direct: response value = sub-dimension score |
| `yesno` | `"yes"` or `"no"` | Configurable: `yesScore` and `noScore` fields on question |
| `numeric` | Integer or decimal | Threshold mapping: value is mapped to 1–5 score via configured bands |
| `text` | Free text string | No automatic score — DM must also provide a 1–5 rating. Stored as evidence. |
| `multiselect` | Array of option ids | Completion-based: score based on proportion of positive options selected |

### GET /projects/{id}/audits

Returns audit submission history for a project.

**Query parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `from` | `string` YYYY-MM | No | Inclusive start month |
| `to` | `string` YYYY-MM | No | Inclusive end month |
| `limit` | `integer` | No | Default 12, max 36 |

**Response 200:**

```json
{
  "projectId": "def-001",
  "audits": [
    {
      "id":            "aud-2026-04-def-001",
      "yearMonth":     "2026-04",
      "status":        "submitted",
      "completionRate":1.0,
      "overallScore":  3.4,
      "ragStatus":     "amber",
      "submittedById": "u-dm-001",
      "submittedAt":   "2026-04-09T08:00:00.000Z"
    },
    {
      "id":            "aud-2026-03-def-001",
      "yearMonth":     "2026-03",
      "status":        "submitted",
      "completionRate":0.95,
      "overallScore":  3.6,
      "ragStatus":     "green",
      "submittedById": "u-dm-001",
      "submittedAt":   "2026-03-08T09:15:00.000Z"
    }
  ]
}
```

### GET /projects/{id}/audits/{auditId}

Returns the full detail of a single audit submission including all question responses and calculated pillar scores.

**Response 200:**

```json
{
  "id":              "aud-2026-04-def-001",
  "projectId":       "def-001",
  "yearMonth":       "2026-04",
  "status":          "submitted",
  "completionRate":  1.0,
  "overallScore":    3.4,
  "ragStatus":       "amber",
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
  "responses": {
    "aq-staff-001": { "value": 4,    "score": 4, "notes": null },
    "aq-staff-002": { "value": "no", "score": 5, "notes": null },
    "aq-deliv-001": { "value": 3,    "score": 3, "notes": "Sprint 12 slipped by 2 days due to external API dependency." }
  },
  "submittedById":   "u-dm-001",
  "submittedByName": "Alex Thornton",
  "submittedAt":     "2026-04-09T08:00:00.000Z",
  "updatedAt":       "2026-04-09T08:00:00.000Z"
}
```

### POST /projects/{id}/audits

Submits a monthly self-audit for a project. The Lambda validates completeness, triggers the score engine to calculate pillar scores, and stores the submission. Only one audit per project per month is permitted — a `409 Conflict` is returned if an audit already exists for the specified `yearMonth`. **RBAC:** DM (own project), Admin.

**Request body:**

```json
{
  "yearMonth": "2026-04",
  "responses": {
    "aq-staff-001": { "value": 4,    "notes": null },
    "aq-staff-002": { "value": "no", "notes": null },
    "aq-staff-003": { "value": 3,    "notes": null },
    "aq-deliv-001": { "value": 3,    "notes": "Sprint 12 slipped by 2 days due to external API dependency." },
    "aq-deliv-002": { "value": "yes","notes": null }
  }
}
```

**Required fields:** `yearMonth`, `responses` (must include all required question ids for the current audit version)
**Validation:** Lambda checks that all `isRequired = true` questions have a response. Incomplete audits with missing optional questions return `completionRate < 1.0` and are stored as `status: "draft"` rather than `submitted`.

**Response 201:** Full audit submission as per `GET /projects/{id}/audits/{auditId}`.

**Response 409 (duplicate):**

```json
{
  "error": {
    "code": "CONFLICT",
    "message": "An audit submission already exists for project 'def-001' in month '2026-04'. Use PUT to update a draft or retrieve the existing submission."
  }
}
```

---

## 6. Leadership Reports

### GET /leadership/reports

Returns a list of leadership reports. **RBAC:** SectorLeader (own sector only), Admin (all sectors).

**Query parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `sectorId` | `string` | No | Filter by sector (Admin only; SectorLeader is scoped to own sector automatically) |
| `from` | `string` YYYY-MM | No | Reports generated in or after this month |
| `to` | `string` YYYY-MM | No | Reports generated in or before this month |
| `limit` | `integer` | No | Default 12, max 36 |

**Response 200:**

```json
{
  "reports": [
    {
      "id":            "rep-2026-04-digital-health",
      "sectorId":      "digital-health",
      "sectorName":    "Digital Health",
      "reportMonth":   "2026-04",
      "triggerType":   "scheduled",
      "status":        "ready",
      "generatedById": "u-sl-001",
      "generatedAt":   "2026-04-09T08:30:00.000Z"
    }
  ]
}
```

### GET /leadership/reports/{id}

Returns the full detail of a leadership report including executive summary, pillar heatmap, top at-risk projects, critical RAIDD items, and overdue action summary.

**Response 200:**

```json
{
  "id":              "rep-2026-04-digital-health",
  "sectorId":        "digital-health",
  "sectorName":      "Digital Health",
  "reportMonth":     "2026-04",
  "triggerType":     "scheduled",
  "status":          "ready",
  "generatedById":   "u-sl-001",
  "generatedByName": "Fiona Stewart",
  "executiveSummary":"The Digital Health sector portfolio remains broadly on track with 14 of 18 active projects rated Amber or Green overall...",
  "portfolioSummary": {
    "totalProjects":   18,
    "redCount":        3,
    "amberCount":      11,
    "greenCount":      4,
    "sectorOverallScore": 3.3,
    "sectorRagStatus":   "amber"
  },
  "pillarHeatmap": {
    "staff-engagement":   { "sectorAverage": 3.1, "ragStatus": "amber", "projectCount": 18 },
    "delivery-to-plan":   { "sectorAverage": 3.6, "ragStatus": "amber", "projectCount": 18 },
    "compliance":         { "sectorAverage": 4.1, "ragStatus": "green", "projectCount": 18 },
    "best-practice":      { "sectorAverage": 3.8, "ragStatus": "green", "projectCount": 18 },
    "account-management": { "sectorAverage": 3.5, "ragStatus": "amber", "projectCount": 18 },
    "value-add":          { "sectorAverage": 3.3, "ragStatus": "amber", "projectCount": 18 },
    "social-value":       { "sectorAverage": 4.0, "ragStatus": "green", "projectCount": 18 },
    "risk-management":    { "sectorAverage": 2.9, "ragStatus": "amber", "projectCount": 18 },
    "commercial":         { "sectorAverage": 3.7, "ragStatus": "amber", "projectCount": 18 }
  },
  "topAtRiskProjects": [
    {
      "projectId":    "def-008",
      "projectName":  "DWP Universal Credit Integration",
      "client":       "Department for Work and Pensions",
      "overallScore": 2.1,
      "ragStatus":    "red",
      "pillarScores": {
        "risk-management":  1.8,
        "delivery-to-plan": 2.3
      },
      "primaryConcern": "Critical infrastructure dependency on DWP legacy API — unresolved for 6 weeks.",
      "openCriticalRaiddCount": 1
    }
  ],
  "criticalRaiddItems": [
    {
      "raidId":      "raidd-042",
      "projectId":   "def-008",
      "projectName": "DWP Universal Credit Integration",
      "type":        "Dependency",
      "title":       "DWP legacy API decommission date confirmed as Oct 2026 — no migration path agreed",
      "severity":    20,
      "priority":    "Critical",
      "ownerName":   "James Okafor",
      "daysOpen":    42
    }
  ],
  "actionsOverview": {
    "totalOpen":    12,
    "overdueCount":  4,
    "atRiskCount":   3,
    "closedThisMonth": 5
  },
  "scoreTrend": {
    "sectorOverallScoreLast6Months": [
      { "yearMonth": "2025-11", "score": 3.5 },
      { "yearMonth": "2025-12", "score": 3.4 },
      { "yearMonth": "2026-01", "score": 3.4 },
      { "yearMonth": "2026-02", "score": 3.3 },
      { "yearMonth": "2026-03", "score": 3.3 },
      { "yearMonth": "2026-04", "score": 3.3 }
    ]
  },
  "generatedAt": "2026-04-09T08:30:00.000Z",
  "updatedAt":   "2026-04-09T08:30:00.000Z"
}
```

**Report status values:** `"generating"`, `"ready"`, `"error"`

### POST /leadership/reports/generate

Triggers async generation of a leadership report via Step Functions. Returns immediately with a `reportId` for status polling. **RBAC:** SectorLeader (own sector), Admin.

**Request body:**

```json
{
  "sectorId":    "digital-health",
  "reportMonth": "2026-04",
  "triggerType": "adhoc"
}
```

**Required fields:** `sectorId`, `reportMonth`
**Valid `triggerType` values:** `"scheduled"`, `"adhoc"`, `"escalation"` — defaults to `"adhoc"` if omitted

**Response 202:**

```json
{
  "reportId":    "rep-2026-04-digital-health",
  "status":      "generating",
  "message":     "Report generation initiated. Poll GET /leadership/reports/rep-2026-04-digital-health for status.",
  "estimatedReadyAt": "2026-04-09T08:35:00.000Z"
}
```

---

## 7. Leadership Actions

### GET /leadership/actions

Returns leadership actions. **RBAC:** SectorLeader (own sector), DM (own assigned actions), Admin.

**Query parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `sectorId` | `string` | No | Filter by sector (Admin only) |
| `ownerId` | `string` | No | Filter by assigned owner |
| `status` | `string` | No | `"NotStarted"`, `"InProgress"`, `"AtRisk"`, `"Closed"` |
| `overdue` | `boolean` | No | `true` — return only actions where `dueDate` is past and `status != "Closed"` |
| `priority` | `string` | No | `"Low"`, `"Medium"`, `"High"`, `"Critical"` |
| `limit` | `integer` | No | Default 50, max 200 |

**Response 200:**

```json
{
  "actions": [
    {
      "id":          "act-la-001",
      "reportId":    "rep-2026-04-digital-health",
      "sectorId":    "digital-health",
      "title":       "Agree DWP API migration path and present remediation plan to Sector Leader",
      "ownerId":     "u-dm-008",
      "ownerName":   "James Okafor",
      "dueDate":     "2026-04-30",
      "status":      "InProgress",
      "priority":    "Critical",
      "isOverdue":   false,
      "linkedRaidId":"raidd-042",
      "createdAt":   "2026-04-09T08:30:00.000Z",
      "updatedAt":   "2026-04-10T09:00:00.000Z"
    }
  ],
  "total":       12,
  "overdueCount": 4
}
```

### GET /leadership/actions/{id}

Returns the full detail of a single leadership action.

**Response 200:**

```json
{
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
  "isOverdue":     false,
  "history": [
    {
      "timestamp": "2026-04-09T08:30:00.000Z",
      "userId":    "u-sl-001",
      "userName":  "Fiona Stewart",
      "action":    "created",
      "changes":   []
    },
    {
      "timestamp": "2026-04-10T09:00:00.000Z",
      "userId":    "u-dm-008",
      "userName":  "James Okafor",
      "action":    "updated",
      "changes":   [{ "field": "status", "from": "NotStarted", "to": "InProgress" }]
    }
  ],
  "createdAt":     "2026-04-09T08:30:00.000Z",
  "updatedAt":     "2026-04-10T09:00:00.000Z"
}
```

### POST /leadership/actions

Creates a new leadership action, typically linked to a leadership report or a critical RAIDD item. **RBAC:** SectorLeader, Admin.

**Request body:**

```json
{
  "reportId":    "rep-2026-04-digital-health",
  "sectorId":    "digital-health",
  "title":       "Agree DWP API migration path and present remediation plan to Sector Leader",
  "description": "Work with DWP technical team and Kainos architecture lead to define a migration path...",
  "ownerId":     "u-dm-008",
  "ownerName":   "James Okafor",
  "dueDate":     "2026-04-30",
  "priority":    "Critical",
  "linkedRaidId":"raidd-042"
}
```

**Required fields:** `title`, `ownerId`, `ownerName`, `dueDate`, `sectorId`
**Valid `priority` values:** `"Low"`, `"Medium"`, `"High"`, `"Critical"`

**Response 201:** Full action as per `GET /leadership/actions/{id}`.

### PUT /leadership/actions/{id}

Full update of a leadership action. Appends a change history entry. **RBAC:** SectorLeader, DM (own action), Admin.

**Request body:** Same shape as POST body. All fields are optional — only provided fields are updated.

**Response 200:** Updated full action object.

### PATCH /leadership/actions/{id}/status

Updates only the status of a leadership action. **RBAC:** Action owner, SectorLeader, Admin.

**Request body:**

```json
{
  "status":      "Closed",
  "note":        "Migration plan agreed and approved by Sector Leader. See Confluence page linked in evidenceUrl.",
  "evidenceUrl": "https://kainos.atlassian.net/wiki/spaces/DEF/pages/123456"
}
```

**Valid status values:** `"NotStarted"`, `"InProgress"`, `"AtRisk"`, `"Closed"`

**Response 200:**

```json
{
  "id":          "act-la-001",
  "status":      "Closed",
  "evidenceUrl": "https://kainos.atlassian.net/wiki/spaces/DEF/pages/123456",
  "closedAt":    "2026-04-29T15:00:00.000Z",
  "updatedAt":   "2026-04-29T15:00:00.000Z"
}
```

---

## 8. Users

### GET /users/me

Returns the profile of the currently authenticated user. All authenticated roles.

**Response 200:**

```json
{
  "id":          "u-dm-001",
  "email":       "alex.thornton@kainos.com",
  "name":        "Alex Thornton",
  "role":        "DeliveryManager",
  "sectorId":    "digital-health",
  "sectorName":  "Digital Health",
  "projectIds":  ["def-001", "def-007"],
  "isActive":    true,
  "lastLoginAt": "2026-04-09T07:50:00.000Z"
}
```

### GET /users

Returns all users. **RBAC:** Admin only.

**Query parameters:**

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `role` | `string` | No | `"DeliveryManager"`, `"SectorLeader"`, `"AccountManager"`, `"Admin"` |
| `sectorId` | `string` | No | Filter by sector assignment |
| `isActive` | `boolean` | No | Default `true`; set `false` to include deactivated users |

**Response 200:**

```json
{
  "users": [
    {
      "id":         "u-dm-001",
      "email":      "alex.thornton@kainos.com",
      "name":       "Alex Thornton",
      "role":       "DeliveryManager",
      "sectorId":   "digital-health",
      "sectorName": "Digital Health",
      "projectIds": ["def-001", "def-007"],
      "isActive":   true,
      "createdAt":  "2025-09-15T10:00:00.000Z"
    }
  ],
  "total": 45
}
```

### GET /users/{id}

Returns a single user. **RBAC:** Admin or authenticated user requesting their own record.

**Response 200:** Full user object as per `GET /users/me`.

### POST /users

Creates a new user. Also provisions a Cognito user account and sends a welcome email with temporary password. **RBAC:** Admin only.

**Request body:**

```json
{
  "email":     "new.dm@kainos.com",
  "name":      "New Delivery Manager",
  "role":      "DeliveryManager",
  "sectorId":  "digital-health",
  "projectIds":[]
}
```

**Required fields:** `email`, `name`, `role`, `sectorId`
**Valid `role` values:** `"DeliveryManager"`, `"SectorLeader"`, `"AccountManager"`, `"Admin"`

**Response 201:**

```json
{
  "id":       "u-dm-050",
  "email":    "new.dm@kainos.com",
  "name":     "New Delivery Manager",
  "role":     "DeliveryManager",
  "sectorId": "digital-health",
  "isActive": true,
  "message":  "User created. Welcome email sent to new.dm@kainos.com with temporary Cognito password.",
  "createdAt":"2026-04-09T10:00:00.000Z"
}
```

### PUT /users/{id}

Updates a user's profile, role, sector, or project assignments. **RBAC:** Admin only.

**Request body:**

```json
{
  "name":       "Alex Thornton",
  "role":       "SectorLeader",
  "sectorId":   "digital-health",
  "projectIds": ["def-001", "def-007", "def-012"]
}
```

**Response 200:** Updated full user object.

**Note on role changes:** If `role` changes, the Lambda also updates the user's Cognito group membership. A `DeliveryManager` → `SectorLeader` promotion is audited in the config audit log.

### PATCH /users/{id}/deactivate

Deactivates a user (sets `isActive = false`). Does not delete the Cognito account or any data. The user cannot sign in after deactivation. **RBAC:** Admin only.

**Request body:** Empty — no body required.

**Response 200:**

```json
{ "id": "u-dm-001", "isActive": false, "updatedAt": "2026-04-09T11:00:00.000Z" }
```

---

## 9. AI Endpoints

### POST /ai/chat

Sends a message to the DEF AI assistant. The assistant has knowledge of the DEF framework, pillar definitions, and scoring methodology. Optionally accepts a `projectId` to inject project-specific context (latest scores, open RAIDD items) into the prompt. All authenticated roles.

**Request body:**

```json
{
  "message":   "Which projects in the Digital Health sector have the lowest Risk Management score this month?",
  "sessionId": "session-abc123",
  "projectId": null
}
```

**Required fields:** `message`
**Optional fields:** `sessionId` (maintains conversation history for multi-turn dialogue; generate client-side UUID on first message), `projectId` (injects project context into system prompt)

**Response 200:**

```json
{
  "sessionId": "session-abc123",
  "response":  "Based on the current month's data for the Digital Health sector, the three projects with the lowest Risk Management scores are: def-008 (DWP Universal Credit Integration) at 1.8 (Red), def-013 at 2.2 (Red), and def-015 at 2.6 (Amber). All three have active Critical or High-priority RAIDD items relating to third-party data dependencies. Would you like me to summarise the key risks for any of these projects?",
  "modelVersion":   "claude-3-sonnet-20240229",
  "tokensUsed":     312,
  "generatedAt":    "2026-04-09T10:05:00.000Z"
}
```

**Response 503 (AI proxy unavailable):**

```json
{
  "error": {
    "code":    "AI_UNAVAILABLE",
    "message": "The AI service is temporarily unavailable. Please try again in a few minutes."
  }
}
```

### POST /ai/insights/{projectId}

Generates a narrative insight summary for a specific project based on its score history, audit responses, and open RAIDD items. Results are not cached — each call generates a fresh response. **RBAC:** DM (own project), SectorLeader, Admin.

**Path parameters:** `projectId` — project id

**Request body:**

```json
{
  "periodMonths": 6,
  "focusPillars": ["risk-management", "delivery-to-plan"]
}
```

**Optional fields:** `periodMonths` (default 6; max 12), `focusPillars` (array of pillar ids to emphasise in the insight; if omitted, all pillars are considered)

**Response 200:**

```json
{
  "projectId":   "def-001",
  "projectName": "NHSD National Data Platform — Phase 2",
  "insight":     "Over the past 6 months, the NHSD National Data Platform project has maintained a stable Amber overall rating, with Compliance and Best Practice consistently in the Green band. The primary areas of concern are Risk Management, which declined from 3.5 in November to 2.8 in April, driven by an unresolved API rate-limiting risk (RAIDD-001) that has been active for 6 weeks without a confirmed mitigation timeline. Delivery to Plan showed improvement from 2.9 to 3.2 following the Sprint 12 schedule recovery, though cost variance remains manually entered and not yet verified against the ERP system. Recommended focus areas for the next 30 days: (1) progress the NHSD API contract renegotiation, (2) confirm ERP data feed integration to improve confidence band for commercial and delivery scores.",
  "keyRisks": [
    "RAIDD-001: API rate limiting — active 6 weeks, no confirmed mitigation timeline",
    "Cost variance data relies on manual ERP extracts — low confidence band"
  ],
  "recommendedActions": [
    "Escalate API rate limit renegotiation to Account Manager and NHSD commercial contact",
    "Set up automated ERP data feed to improve commercial pillar confidence band"
  ],
  "periodMonths":    6,
  "modelVersion":    "claude-3-sonnet-20240229",
  "generatedAt":     "2026-04-09T10:10:00.000Z"
}
```

---

## 10. Platform Config

### GET /config

Returns the current platform configuration — pillar definitions, sub-dimension weights, RAG thresholds, sector list, current audit question version, and notification settings. All authenticated roles. Response is cacheable for the user session.

**Response 200:**

```json
{
  "appName":               "Kainos Delivery Excellence Framework",
  "version":               "1.0",
  "auditQuestionVersion":  "v1.0",
  "ragThresholds": {
    "red":   { "min": 1.0, "max": 2.49 },
    "amber": { "min": 2.5, "max": 3.49 },
    "green": { "min": 3.5, "max": 5.0 }
  },
  "scoringScale": {
    "min": 1,
    "max": 5
  },
  "sectors": [
    { "id": "digital-health", "name": "Digital Health",    "isActive": true },
    { "id": "central-govt",   "name": "Central Government","isActive": true },
    { "id": "defence",        "name": "Defence",           "isActive": true },
    { "id": "justice",        "name": "Justice",           "isActive": true }
  ],
  "pillars": [
    {
      "id":           "staff-engagement",
      "name":         "Staff Engagement and Morale",
      "sortOrder":    1,
      "isActive":     true,
      "defaultWeight":1,
      "subDimensions":[
        { "id": "teamEngagementScore",     "name": "Team Engagement Score",          "weight": 1 },
        { "id": "attritionRisk",           "name": "Attrition and Retention Risk",   "weight": 1 },
        { "id": "utilisationIndicators",   "name": "Overtime and Utilisation",       "weight": 1 },
        { "id": "trainingUptake",          "name": "Training and Upskilling Uptake", "weight": 1 },
        { "id": "wellbeingFlags",          "name": "Reported Wellbeing Flags",       "weight": 1 },
        { "id": "managementInterventions", "name": "1:1 Frequency and Interventions","weight": 1 }
      ]
    },
    {
      "id":           "delivery-to-plan",
      "name":         "Delivery to Plan",
      "sortOrder":    2,
      "isActive":     true,
      "defaultWeight":1,
      "subDimensions":[
        { "id": "scheduleVariance",     "name": "Schedule Variance",      "weight": 1 },
        { "id": "costVariance",         "name": "Cost Variance",          "weight": 1 },
        { "id": "qualityDefectRate",    "name": "Quality and Defect Rate","weight": 1 },
        { "id": "featureDeliveryRate",  "name": "Feature Delivery Rate",  "weight": 1 },
        { "id": "doraMetrics",          "name": "DORA Metrics",           "weight": 1 },
        { "id": "sprintPredictability", "name": "Sprint Predictability",  "weight": 1 }
      ]
    }
  ],
  "notificationSettings": {
    "criticalRaiddEscalationHours": 2,
    "overdueActionEscalationDays":  3,
    "weeklyDigestDayOfWeek":        "Monday",
    "weeklyDigestHourUTC":          8
  },
  "updatedAt": "2026-04-01T00:00:00.000Z"
}
```

### PUT /config

Replaces the full platform configuration. The Lambda stores the new config and writes a config audit log entry recording the change, the user, and the diff. **RBAC:** Admin only.

**Request body:** Same shape as GET response (omitting `updatedAt`).

**Required fields:** `ragThresholds`, `sectors`, `pillars`

**Response 200:** Updated config object with new `updatedAt` timestamp.

---

## 11. Error Responses

All error responses use a consistent envelope across all endpoints:

```json
{
  "error": {
    "code":    "VALIDATION_ERROR",
    "message": "Required field 'yearMonth' is missing from the request body.",
    "field":   "yearMonth"
  }
}
```

| Error Code | HTTP Status | When Used |
|------------|-------------|-----------|
| `VALIDATION_ERROR` | 400 | Missing required field, invalid enum value, wrong data type, business rule violation |
| `UNAUTHORISED` | 401 | No `Authorization` header, expired JWT, invalid JWT signature |
| `FORBIDDEN` | 403 | Valid JWT but RBAC role is insufficient for this route or resource |
| `NOT_FOUND` | 404 | Resource id does not exist in DynamoDB |
| `CONFLICT` | 409 | Attempt to create a resource that already exists (e.g. duplicate audit for project/month) |
| `INTERNAL_ERROR` | 500 | Unexpected Lambda exception — details in CloudWatch Logs; request id in `requestId` field |
| `AI_UNAVAILABLE` | 503 | Bedrock throttling or timeout in `def-ai-proxy`; transient — retry after 60 seconds |

The `field` property is present only for `VALIDATION_ERROR` responses and identifies the specific field that failed validation.

The `requestId` property is present on `INTERNAL_ERROR` responses and contains the Lambda request id for CloudWatch log correlation:

```json
{
  "error": {
    "code":      "INTERNAL_ERROR",
    "message":   "An unexpected error occurred. Please contact support if the problem persists.",
    "requestId": "a1b2c3d4-e5f6-7890-abcd-ef1234567890"
  }
}
```
