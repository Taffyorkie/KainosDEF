# Kainos Delivery Excellence Framework (DEF) — Data Architecture

**Version:** 1.0
**Status:** Draft — for Data Engineer and Platform Engineer implementation
**Owner:** Solution Architecture
**Region:** AWS eu-west-2 (London)
**Date:** April 2026

---

## Table of Contents

1. [Overview](#1-overview)
2. [Data Categories](#2-data-categories)
3. [Manually Entered Data](#3-manually-entered-data)
4. [System Integration Patterns](#4-system-integration-patterns)
5. [AI-Derived Data](#5-ai-derived-data)
6. [Score Calculation Engine](#6-score-calculation-engine)
7. [Data Retention and Archiving Strategy](#7-data-retention-and-archiving-strategy)
8. [Privacy and GDPR Compliance](#8-privacy-and-gdpr-compliance)
9. [Data Quality and Confidence Model](#9-data-quality-and-confidence-model)

---

## 1. Overview

The DEF platform consumes data from three distinct categories: **manually entered** data (primary for MVP), **system-integrated** data (partial for MVP, full post-MVP), and **AI-derived** data (RAIDD triage, insights, summaries). Understanding which data comes from which source is critical for calculating confidence bands, driving audit-readiness assessments, and ensuring integrity of the 1–5 scoring scale presented to leadership.

### Data Flow Summary

```mermaid
graph TD
    DM[Delivery Manager - Browser]
    SysInt[System Integrations - JIRA, GitHub, Finance, HRIS]
    AI[AWS Bedrock - Claude 3 Sonnet]
    Lambda[def-api-handler + def-score-engine]
    DDB[DynamoDB - def-staging-table - Operational Store]
    S3Raw[S3 - def-raw-data - Integration Landing Zone]
    S3Art[S3 - def-artifacts - Evidence Files]

    DM -->|Monthly audit responses, RAIDD entries, manual scores| Lambda
    SysInt -->|Batch CSV via S3 or webhook events| S3Raw
    S3Raw -->|ETL Lambda - normalise and map| Lambda
    AI -->|Triage suggestions, summaries, insights| Lambda
    Lambda -->|Write normalised operational data| DDB
    Lambda -->|Presigned upload for evidence| S3Art
    DDB -->|Score engine reads inputs| Lambda
    Lambda -->|Pillar scores + confidence bands| DDB
```

### MVP vs Post-MVP Data Sources

| Data Category | MVP | Post-MVP |
|---------------|-----|----------|
| Monthly self-audit responses | Manual — DM input via web form | Retained as primary; supplemented by integrated signals |
| RAIDD items | Manual — DM creates via web form | Semi-automated ingestion from JIRA, Slack, meeting notes (opt-in) |
| Pillar score sub-dimensions | Manual entry or audit-derived | Mix of automated integrations and manual |
| Financial data | Manual ERP extract (CSV upload or copy-paste) | Direct ERP API integration (SAP/Oracle/NetSuite) |
| HRIS / headcount data | Manual DM entry | HRIS API or S3 CSV export from HR system |
| JIRA / project metrics | Manual DM summary | Webhook integration from JIRA for sprint and issue data |
| GitHub / DORA metrics | Manual DM summary | GitHub Actions integration for DORA metric computation |
| CRM / account data | Manual Account Manager entry | Salesforce/Lex CRM integration |
| AI triage and suggestions | AWS Bedrock — auto-triggered | Same; enhanced with playbook integration |
| AI executive summaries | AWS Bedrock — triggered on report generation | Same; enhanced with trend analysis |

---

## 2. Data Categories

### 2.1 Manually Entered Data

Data entered directly by DEF users via the web application. This is the **primary data source for MVP**. Manual data carries a lower confidence band than integrated data, reflecting that it is subjective and unverified.

**Authors:** Delivery Managers (primary), Account Managers (commercial pillar), Admin.

**Characteristics:**
- Subjective — reflects DM's professional assessment, which may not align with objective system metrics
- Potentially stale — monthly cadence means data is always 0–30 days old at point of collection
- Biased — DMs may unconsciously rate their own projects more favourably
- Valuable — DMs hold context that no system can capture (team dynamics, client relationships, qualitative blockers)

### 2.2 System-Integrated Data

Data automatically ingested from external systems — JIRA, GitHub, finance/ERP, HRIS, CRM. This data is objective, timestamped, and verifiable. Integration signals are used to **validate and supplement** manual inputs, improving confidence bands and reducing DM administrative burden.

**Data sources planned:**
- **JIRA / ADO**: sprint velocity, backlog health, open issue counts, SLA breaches
- **GitHub / GitLab**: commit frequency, PR lead times, deployment frequency, branch protection status
- **Finance / ERP**: actuals vs budget, margin performance, invoicing status, DSO
- **HRIS**: headcount, attrition flags, absence rates, utilisation data
- **CRM** (Salesforce / Lex): NPS data, account plan status, relationship cadence, opportunity pipeline
- **CI/CD tools**: build success rates, test coverage trends, release frequency

### 2.3 AI-Derived Data

Data produced by AWS Bedrock (Claude 3 Sonnet) — not entered by a human and not directly imported from a system. AI-derived data includes:
- RAIDD item classification (type, severity, suggested owner)
- Deduplication signals (similarity scores against existing RAIDD items)
- Suggested mitigations (narrative recommendations)
- Executive summaries (leadership report narrative)
- Project insight narratives (trend analysis and recommendations)
- AI chat responses (conversational data — ephemeral, not stored permanently)

AI-derived data is **always explicitly labelled** in the UI and never persisted without user confirmation. It supplements human judgment but does not replace it.

---

## 3. Manually Entered Data

### 3.1 What Delivery Managers Enter

| Data Point | When Entered | Pillar | Form Element |
|------------|-------------|--------|--------------|
| Monthly self-audit responses | Monthly — audit form | All 9 pillars | Likert scale, Yes/No, numeric, free text |
| RAIDD items | As events arise | Risk Management (primarily) | RAIDD creation form |
| RAIDD status updates | On change | Risk Management | Status picker + note |
| Manual financial inputs | Monthly — commercial pillar section | Commercial | Numeric fields (budget, actuals, margin %) |
| Wellbeing flags and notes | Monthly — staff engagement section | Staff Engagement | Free text with optional severity rating |
| Delivery milestone notes | Monthly — delivery section | Delivery to Plan | Free text + date fields |
| Evidence file uploads | On audit submission | Any | S3 presigned upload via `EvidenceUploader` component |
| Project status changes | On project lifecycle events | — | Status picker + reason field |

### 3.2 What Account Managers Enter

| Data Point | When Entered | Pillar |
|------------|-------------|--------|
| Client satisfaction signal | Monthly | Account Management |
| Relationship cadence status | Monthly | Account Management |
| Commercial pipeline notes | Monthly | Account Management, Commercial, Value Add |
| NPS / CSAT input | When available | Account Management |
| Contract health status | Monthly | Commercial |

### 3.3 Monthly Self-Audit Form Design

The audit form is the primary manual data collection mechanism. It is structured as a guided multi-section questionnaire aligned to the 9 DEF pillars.

**Question types and scoring logic:**

| Type | Input | Score Derivation |
|------|-------|-----------------|
| `likert` | Integer 1–5 | Direct: response value = sub-dimension score |
| `yesno` | Yes / No | Configurable per question: positive answer may score 5 (e.g. "Has a pulse survey been done?") or 1 (e.g. "Is there a retention risk?") |
| `numeric` | Integer or decimal | Threshold bands configured per question map the numeric value to a 1–5 score |
| `text` | Free text (qualitative) | No automatic score; DM also provides a 1–5 self-rating; text stored as evidence |
| `multiselect` | Array of option ids | Score based on proportion of "positive" options selected vs total options |

**Scoring example — numeric type (Delivery to Plan: Sev1/Sev2 defects):**

```
Question: "How many Severity 1 or 2 defects were raised in the past month?"
Response: 4

Threshold bands (configured in AppConfig):
  0     → score 5 (Exemplary)
  1-2   → score 4 (Good)
  3-5   → score 3 (Developing)
  6-10  → score 2 (Poor)
  11+   → score 1 (Critical)

→ Response 4 maps to score 3 (Developing)
```

**Completeness and confidence:**

Each audit question carries a `isRequired` flag. If required questions are unanswered at submission:
- The audit is stored as `status: "draft"` rather than `submitted`
- Unanswered required questions reduce the pillar's `confidenceBand` to `"low"`
- Incomplete audits trigger a reminder notification to the DM at 7 days before month-end

---

## 4. System Integration Patterns

For MVP, system integrations are optional and supplementary. The platform is designed to accept integrated data via three patterns: **S3 CSV import**, **webhook push**, and **direct API polling**. All three normalise to the same internal canonical schema before scoring.

### 4.1 Pattern A — S3 CSV Import (MVP Integration Method)

The simplest integration: a source system exports data to a CSV file, which is dropped into the DEF raw data landing S3 bucket. An S3-triggered Lambda processes the file, normalises the data, and writes the relevant sub-dimension inputs to DynamoDB.

**Use cases:** Finance/ERP (monthly cost extract), HRIS (headcount and attrition snapshot), project management tools without webhook support.

```mermaid
graph LR
    ERP[Finance ERP - SAP or Oracle]
    HR[HRIS System]
    S3Raw[S3 - def-raw-data - /imports/projectId/yearMonth/]
    ETLLambda[ETL Lambda - def-data-ingestion]
    DDB[DynamoDB - def-staging-table]
    ScoreEngine[def-score-engine]

    ERP -->|Monthly CSV export - manual or scheduled| S3Raw
    HR -->|Monthly headcount and attrition CSV| S3Raw
    S3Raw -->|S3 ObjectCreated event| ETLLambda
    ETLLambda -->|Parse and validate CSV schema| ETLLambda
    ETLLambda -->|Map fields to sub-dimension inputs| ETLLambda
    ETLLambda -->|Write sub-dimension inputs to DDB| DDB
    ETLLambda -->|Trigger score engine for affected pillars| ScoreEngine
    ScoreEngine -->|Update pillar scores and confidence bands| DDB
```

**CSV naming convention:** `{projectId}/{yearMonth}/{sourceSystem}.csv`
Example: `def-001/2026-04/finance-extract.csv`

**Finance CSV canonical schema:**

```csv
projectId,yearMonth,budgetGBP,actualsCostGBP,forecastCostGBP,marginPct,forecastMarginPct,billedToDateGBP,dsoDays
def-001,2026-04,233333,228500,235000,18.5,16.2,1850000,32
```

**HRIS CSV canonical schema:**

```csv
projectId,yearMonth,headcount,attritionRolling3Month,openVacancies,avgUtilisationPct,trainingDaysCompleted
def-001,2026-04,12,0,1,87.5,4
```

**S3 bucket structure:**

```
def-{stage}-raw-data/
├── imports/
│   ├── {projectId}/
│   │   └── {yearMonth}/
│   │       ├── finance-extract.csv
│   │       ├── hris-snapshot.csv
│   │       └── jira-metrics.csv
│   └── sector/
│       └── {sectorId}/
│           └── {yearMonth}/
│               └── portfolio-snapshot.csv
├── processed/
│   └── {projectId}/{yearMonth}/{sourceSystem}-processed.json
└── failed/
    └── {projectId}/{yearMonth}/{sourceSystem}-error.json
```

Failed files are moved to the `failed/` prefix with an error manifest. An alert is sent to the platform ops Slack channel and the responsible DM is notified to review and resubmit.

### 4.2 Pattern B — Webhook Push (Post-MVP Primary Method)

Source systems push events to the DEF API as they occur. The API Gateway exposes a dedicated `/api/v1/ingest/{sourceSystem}` webhook endpoint that receives events, validates the source system HMAC signature, and enqueues processing via SQS → Lambda.

**Use cases:** JIRA (sprint completed, issue closed, severity escalation), GitHub (release deployed, PR merged, workflow completed), CI/CD platforms.

```mermaid
graph LR
    JIRA[JIRA Cloud - Webhooks]
    GitHub[GitHub - Webhook Events]
    SQS[SQS Queue - def-ingest-queue]
    IngestLambda[Ingest Lambda - def-webhook-handler]
    DDB[DynamoDB - def-staging-table]
    ScoreEngine[def-score-engine]

    JIRA -->|POST /api/v1/ingest/jira - HMAC signed| SQS
    GitHub -->|POST /api/v1/ingest/github - HMAC signed| SQS
    SQS -->|Batch receive - up to 10 messages| IngestLambda
    IngestLambda -->|Validate HMAC signature| IngestLambda
    IngestLambda -->|Map event to sub-dimension delta| IngestLambda
    IngestLambda -->|Write event to DDB as integration signal| DDB
    IngestLambda -->|Trigger score engine if threshold breached| ScoreEngine
```

**Webhook security:** Each registered webhook source is assigned a shared secret. Incoming requests must include an `X-Hub-Signature-256: sha256={hmac}` header computed over the request body with the shared secret. The Lambda rejects any request with a missing or invalid signature with `401 Unauthorized` before processing.

**JIRA event mapping:**

| JIRA Event | DEF Sub-Dimension | Mapping Logic |
|------------|-------------------|---------------|
| Sprint completed | `sprintPredictability` | Velocity delivered vs committed → 1–5 score |
| Severity 1/2 issue created | `qualityDefectRate` | Increment severity count for current month |
| Severity 1/2 issue closed | `qualityDefectRate` | Decrement open count; track resolution time |
| Epic delivered | `featureDeliveryRate` | Mark milestone as delivered; compare against plan |

**GitHub event mapping:**

| GitHub Event | DORA Metric | DEF Sub-Dimension |
|--------------|-------------|-------------------|
| `workflow_run` — deployment to production | Deployment Frequency | `doraMetrics` |
| `pull_request` — merged | Lead Time for Changes | `doraMetrics` |
| `workflow_run` — deployment failure | Change Failure Rate | `doraMetrics` |
| Hotfix PR merged to main | MTTR | `doraMetrics` |

**DORA score mapping:**

DORA metrics are computed monthly as rolling 30-day aggregates and mapped to a 1–5 score:

| DORA Performance Level | Deployment Frequency | Lead Time | MTTR | Change Failure Rate | DEF Score |
|------------------------|---------------------|-----------|------|--------------------|-----------| 
| Elite | Multiple/day | < 1 hour | < 1 hour | < 5% | 5 |
| High | Once/day–week | 1 day–1 week | < 1 day | 5–10% | 4 |
| Medium | Once/week–month | 1 week–1 month | 1 day–1 week | 10–15% | 3 |
| Low | Fewer than once/month | 1–6 months | > 1 week | > 15% | 2 |
| Critical | No deployments | No change tracking | No tracking | — | 1 |

The composite DORA sub-dimension score is the average of the four metric scores, rounded to the nearest integer.

### 4.3 Pattern C — Direct API Polling (Post-MVP, Scheduled)

A scheduled Lambda (triggered by EventBridge Scheduler, daily or weekly) polls external APIs and updates sub-dimension inputs. This pattern is used where the source system does not support webhooks.

**Use cases:** Finance/ERP APIs (real-time margin and forecast), CRM (account health, NPS), compliance tooling (SAST/DAST scan results, penetration test status).

```mermaid
graph LR
    EventBridge[EventBridge Scheduler - daily at 06:00 UTC]
    PollerLambda[Poller Lambda - def-data-poller]
    ERP[ERP API - SAP or Oracle]
    CRM[CRM API - Salesforce]
    Compliance[Security Scan API - SonarQube or Snyk]
    DDB[DynamoDB - def-staging-table]
    ScoreEngine[def-score-engine]

    EventBridge -->|Scheduled trigger| PollerLambda
    PollerLambda -->|GET margin and forecast| ERP
    PollerLambda -->|GET NPS and account health| CRM
    PollerLambda -->|GET vulnerability counts| Compliance
    ERP -->|JSON response| PollerLambda
    CRM -->|JSON response| PollerLambda
    Compliance -->|JSON response| PollerLambda
    PollerLambda -->|Write sub-dimension inputs| DDB
    PollerLambda -->|Trigger score engine for updated pillars| ScoreEngine
```

**API credentials management:** External API credentials (client id, secret, refresh token) are stored in AWS Secrets Manager, not in environment variables. The poller Lambda retrieves credentials at runtime via `secretsmanager:GetSecretValue`. Credentials are rotated by the admin team annually or on personnel change.

### 4.4 Integration Canonical Schema

Regardless of pattern, all ingested data is normalised to a canonical `IntegrationSignal` schema before writing to DynamoDB:

```json
{
  "projectId":       "def-001",
  "yearMonth":       "2026-04",
  "pillarId":        "delivery-to-plan",
  "subDimensionId":  "doraMetrics",
  "source":          "github-webhook",
  "rawValue":        3.25,
  "mappedScore":     3,
  "confidence":      "high",
  "eventTimestamp":  "2026-04-09T10:00:00.000Z",
  "ingestedAt":      "2026-04-09T10:01:30.000Z",
  "traceId":         "ingest-abc123"
}
```

This canonical form is stored as a sub-item in DynamoDB under `PK = PROJECT#{id}`, `SK = SIGNAL#{subDimensionId}#{isoTimestamp}`, enabling the score engine to retrieve all integration signals for a project and month in a single Query.

---

## 5. AI-Derived Data

### 5.1 RAIDD Triage Pipeline

The RAIDD AI triage pipeline runs asynchronously after a new RAIDD item is created. It is implemented in `def-ai-proxy` Lambda.

```mermaid
graph TD
    NewRaidd[New RAIDD item created in DynamoDB - status New]
    APIHandler[def-api-handler - InvokeFunction async]
    AIProxy[def-ai-proxy Lambda]
    ContextFetch[Fetch project context from DDB - scores and existing RAIDD items]
    Bedrock[AWS Bedrock - Claude 3 Sonnet]
    TriageResult[AI Triage Result JSON]
    StoreTriage[Store aiTriage attribute on RAIDD item in DDB]
    UserReview[User Reviews Suggestions in Browser - accepts or overrides]
    FinalUpdate[User confirms via PUT /raidd/id - confirmed fields saved]

    NewRaidd --> APIHandler
    APIHandler --> AIProxy
    AIProxy --> ContextFetch
    ContextFetch --> AIProxy
    AIProxy --> Bedrock
    Bedrock --> TriageResult
    TriageResult --> StoreTriage
    StoreTriage --> UserReview
    UserReview --> FinalUpdate
```

**Triage prompt structure:**

```
SYSTEM:
You are a delivery risk analyst for a UK public sector digital transformation consultancy.
Your task is to triage a RAIDD item and return a structured JSON response.

RAIDD Types:
- Risk: An uncertain event that may affect delivery outcomes
- Assumption: A stated belief upon which plans depend
- Issue: An active problem currently impacting delivery
- Dependency: An external or internal requirement that must be met
- Decision: A governance decision that has been made or needs to be made

Severity = Impact (1-5) x Likelihood (1-5). Range: 1-25.
Priority bands: Low 1-5, Medium 6-11, High 12-19, Critical 20-25.

Existing RAIDD items for deduplication context:
<existing_items>
{serialised list of open RAIDD item titles and ids}
</existing_items>

Project context:
<project_context>
Project: {name} | Sector: {sector} | Overall Score: {score} | Lowest Pillar: {pillar}
</project_context>

USER:
Triage the following RAIDD item and return a JSON response:
<user_input>
Title: {title}
Description: {description}
Initial Impact Assessment: {impact}
</user_input>

Return JSON: { suggestedType, typeConfidence, suggestedImpact, suggestedLikelihood, rationale, duplicateCandidates, suggestedMitigations }
```

**AI output is never trusted blindly.** The Lambda validates the returned JSON against a schema before storing it. If Bedrock returns malformed JSON or a schema validation failure, the triage is stored as `aiTriage: null` and the DM is prompted to assess manually.

### 5.2 Leadership Report Executive Summary

Generated as Step 5 of the Step Functions report generation workflow. The Lambda assembles all project data and passes it to `def-ai-proxy` for executive summary drafting.

**Input to AI:**

```json
{
  "sectorName":      "Digital Health",
  "reportMonth":     "2026-04",
  "totalProjects":   18,
  "redCount":        3,
  "amberCount":      11,
  "greenCount":      4,
  "sectorScore":     3.3,
  "lowestPillar":    { "name": "Risk Management", "score": 2.9 },
  "highestPillar":   { "name": "Compliance", "score": 4.1 },
  "criticalRaiddItems": [{ "title": "...", "projectName": "...", "severity": 20 }],
  "overdueActions":  4,
  "staffEngagementSignal": "Declining — sector average dropped from 3.4 to 3.1 over 3 months"
}
```

**Output:** A single prose paragraph (100–200 words) in a neutral, professional tone suitable for a director-level audience. The summary highlights the overall RAG position, key risks, and recommended focus areas.

**Human review gate:** The generated executive summary is displayed in the leadership report UI with an "Edit" button. The Sector Leader can modify the text before finalising or sharing the report. Any edited version replaces the AI draft; the original AI draft is retained in DynamoDB as `aiGeneratedSummary` for audit purposes.

### 5.3 Project Insight Generation

On-demand — triggered by the DM or SectorLeader via `POST /ai/insights/{projectId}`. The Lambda fetches 6 months of pillar score history, the latest audit responses, and a summary of open RAIDD items, then passes this to Bedrock for a narrative insight.

**Insight is not stored permanently** — it is generated at request time and returned in the API response. If the user wants to save it, they can copy it into a narrative update field on the project.

### 5.4 AI Data Governance

| Control | Implementation |
|---------|----------------|
| User confirmation required | All AI suggestions require explicit user action before being saved to DynamoDB |
| Labelling | All AI-generated content is marked "AI-suggested" in the UI with a Bedrock attribution tooltip |
| Audit trail | Every AI triage event is logged: what was suggested, what was accepted, what was overridden, by whom, and at what timestamp |
| PII minimisation | Staff names and client names are pseudonymised before inclusion in Bedrock prompts |
| No training on customer data | AWS Bedrock contract prohibits use of input/output data for model training |
| Model pinning | Bedrock model ID is a CDK environment variable; changes require a deliberate deployment |

---

## 6. Score Calculation Engine

The score calculation engine is implemented as a stateless AWS Lambda function (`def-score-engine`). It is invoked synchronously by `def-api-handler` after an audit submission or a manual pillar score submission.

### 6.1 Calculation Flow

```mermaid
graph TD
    Input[Score Calculation Request - projectId - yearMonth - pillarId or all]
    FetchInputs[Fetch sub-dimension inputs for project and month from DynamoDB]
    FetchWeights[Fetch pillar and sub-dimension weights from AppConfig]
    SubDimScore[Compute each sub-dimension score - 1 to 5 integer]
    WeightedAvg[Compute weighted average of sub-dimension scores]
    RoundPillar[Round to 1 decimal place - pillar score]
    ConfidenceBand[Compute confidence band from data source flags]
    RAGStatus[Derive ragStatus from score vs thresholds]
    WriteScores[Write PillarScore items to DynamoDB]
    OverallScore[Compute overall project score as average of all active pillar scores]
    UpdateProject[UpdateItem PROJECT#id METADATA with overallScore and ragStatus]

    Input --> FetchInputs
    FetchInputs --> FetchWeights
    FetchWeights --> SubDimScore
    SubDimScore --> WeightedAvg
    WeightedAvg --> RoundPillar
    RoundPillar --> ConfidenceBand
    ConfidenceBand --> RAGStatus
    RAGStatus --> WriteScores
    WriteScores --> OverallScore
    OverallScore --> UpdateProject
```

### 6.2 Sub-Dimension Score Derivation

Each sub-dimension receives a score of 1–5. The derivation depends on the input type:

**From audit response (manual):**
- `likert` type: response value (1–5) is used directly
- `yesno` type: mapped using `yesScore` / `noScore` from the question definition
- `numeric` type: response value mapped through threshold bands defined per question
- `text` type: DM provides an accompanying 1–5 self-rating; text stored separately as evidence

**From integration signal (system):**
- The integration mapping function returns a `mappedScore` (1–5) alongside the raw value
- The mapped score is used as the sub-dimension score
- Integration-derived scores carry higher confidence than manual scores

**Precedence rule:** If both an integration signal and a manual audit response exist for the same sub-dimension in the same month, the **integration signal takes precedence** for the sub-dimension score calculation. The manual response is retained for evidence and context. This rule can be overridden per sub-dimension in AppConfig if the DM's professional judgment should always take priority.

### 6.3 Pillar Score Calculation

```
pillarScore = Σ(subDimensionScore_i × weight_i) / Σ(weight_i)
```

- Default weight for all sub-dimensions is `1` (equal weighting)
- Weights are configurable per sub-dimension in AppConfig (Admin only)
- Score is rounded to one decimal place

**Example (Delivery to Plan with 6 equal-weight sub-dimensions):**

```
scheduleVariance    = 3
costVariance        = 4
qualityDefectRate   = 3
featureDeliveryRate = 3
doraMetrics         = 3
sprintPredictability= 3

pillarScore = (3+4+3+3+3+3) / 6 = 19/6 = 3.17 → 3.2
```

### 6.4 Overall Project Score

```
overallScore = Σ(pillarScore_i × pillarWeight_i) / Σ(pillarWeight_i)
             (where pillarWeight_i is the pillar's defaultWeight from AppConfig)
```

- Default pillar weight is `1` (equal weighting across all 9 pillars)
- Pillar weights can be adjusted in AppConfig to emphasise specific pillars per sector or project type
- Only `isActive = true` pillars are included in the calculation
- If fewer than 5 pillars have scores for the current month, `overallScore` is flagged as `partialScore: true` and the confidence band is reduced to `"low"`

### 6.5 RAG Status Derivation

RAG status is always derived from score at read time using the current thresholds from AppConfig. It is stored alongside the score in DynamoDB for query efficiency, but is recalculated if thresholds change.

```
score 1.0 – 2.49 → ragStatus: "red"
score 2.5 – 3.49 → ragStatus: "amber"
score 3.5 – 5.0  → ragStatus: "green"
```

### 6.6 Confidence Band Calculation

The confidence band reflects how much of the sub-dimension data has been verified from reliable sources.

```
dataSourceScore = Σ(sourceWeight_i) / count(subDimensions)

where sourceWeight_i:
  "integrated"  → 1.0 (fully verified — data comes directly from a system)
  "manual"      → 0.6 (partially verified — professional assessment)
  "estimated"   → 0.3 (low reliability — acknowledged approximation)
  missing       → 0.0 (no data — reduces confidence significantly)

confidenceBand:
  dataSourceScore >= 0.8 → "high"
  dataSourceScore >= 0.5 → "medium"
  dataSourceScore < 0.5  → "low"
```

**Example:**

```
6 sub-dimensions for Delivery to Plan:
scheduleVariance    → "integrated"  (1.0)
costVariance        → "manual"      (0.6)
qualityDefectRate   → "integrated"  (1.0)
featureDeliveryRate → "integrated"  (1.0)
doraMetrics         → "integrated"  (1.0)
sprintPredictability→ "manual"      (0.6)

dataSourceScore = (1.0 + 0.6 + 1.0 + 1.0 + 1.0 + 0.6) / 6 = 5.2 / 6 = 0.867

→ confidenceBand: "high"
```

### 6.7 Score Engine Request/Response Schema

**Request (from `def-api-handler` to `def-score-engine`):**

```json
{
  "projectId":   "def-001",
  "yearMonth":   "2026-04",
  "pillars":     ["delivery-to-plan", "staff-engagement"],
  "source":      "audit-submission",
  "auditId":     "aud-2026-04-def-001",
  "subDimensionInputs": {
    "delivery-to-plan": {
      "scheduleVariance":     { "score": 3, "source": "integrated" },
      "costVariance":         { "score": 4, "source": "manual" },
      "qualityDefectRate":    { "score": 3, "source": "integrated" },
      "featureDeliveryRate":  { "score": 3, "source": "integrated" },
      "doraMetrics":          { "score": 3, "source": "integrated" },
      "sprintPredictability": { "score": 3, "source": "manual" }
    }
  }
}
```

**Response:**

```json
{
  "projectId":  "def-001",
  "yearMonth":  "2026-04",
  "pillarScores": {
    "delivery-to-plan": {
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
      }
    }
  },
  "overallScore":        3.4,
  "overallRagStatus":    "amber",
  "overallConfidence":   "medium",
  "calculatedAt":        "2026-04-09T08:05:00.000Z"
}
```

---

## 7. Data Retention and Archiving Strategy

### 7.1 Retention Periods by Entity

| Entity | DynamoDB Retention | Archive Strategy | Legal Basis |
|--------|-------------------|------------------|-------------|
| Project metadata | Duration of contract + 7 years | Archive to S3 Glacier 1 year post-contract | Contractual obligation + potential litigation period |
| Pillar scores | Duration of contract + 7 years | Archive with project | Contractual obligation |
| RAIDD items | Duration of contract + 7 years | Archive with project | Contractual obligation — risk evidence |
| RAIDD history | Duration of contract + 7 years | Archive with project | Contractual obligation — audit trail |
| Audit submissions | Duration of contract + 7 years | Archive with project | Contractual obligation — compliance evidence |
| Leadership reports | 3 years | Archive to S3 Glacier after 3 years | Business governance record |
| Leadership actions | 3 years | Archive to S3 Glacier after 3 years | Business governance record |
| Users | Deactivation + 1 year | Anonymise then delete | GDPR minimisation principle |
| App config history | 90 days in DynamoDB | Archive to S3 for 3 years | Operational governance |
| Integration signals (raw) | 90 days | Archive to S3 for duration of contract | Operational; referenced by pillar scores |
| Evidence files (S3) | Duration of contract + 7 years | S3 Glacier Deep Archive after 3 years | Same as audit submission |
| AI triage results | Stored with RAIDD item | Same as RAIDD item | Explainability obligation |
| AI chat messages | Session only — ephemeral | Not stored permanently | GDPR minimisation |

### 7.2 Archival Pipeline

DynamoDB data is archived via DynamoDB Streams → Kinesis Firehose → S3 Glacier. This pipeline is activated post-MVP when DynamoDB table size warrants it.

```mermaid
graph LR
    DDB[DynamoDB - def-prod-table - Streams enabled]
    Firehose[Kinesis Data Firehose - def-archive-stream]
    S3Archive[S3 - def-archive - Glacier Instant Retrieval]
    S3DeepArchive[S3 Lifecycle Rule - Glacier Deep Archive after 3 years]

    DDB -->|Stream - NEW_AND_OLD_IMAGES| Firehose
    Firehose -->|Batch writes - compressed JSON - partitioned by date| S3Archive
    S3Archive -->|Lifecycle rule - transition after 3 years| S3DeepArchive
```

**Archive file format:** Newline-delimited JSON (NDJSON), compressed with gzip, partitioned by `year/month/entityType/`.

Example path: `s3://def-archive/2026/04/RAIDD_ITEM/def-001-raidd-items-2026-04.ndjson.gz`

### 7.3 TTL Configuration

DynamoDB TTL is applied post-MVP to automatically expire data that has been archived to S3:

| Entity | TTL Attribute | TTL Value |
|--------|--------------|-----------|
| Config audit log entries | `ttlExpiry` | 90 days from `createdAt` |
| Integration signals | `ttlExpiry` | 90 days from `ingestedAt` |
| AI chat session context | `ttlExpiry` | 24 hours from `createdAt` |

TTL expiry on project data, RAIDD items, and audit submissions is **not applied** — these are retained in DynamoDB for active query performance. Archival is driven by the Streams pipeline rather than TTL-based deletion.

### 7.4 Evidence File Lifecycle (S3)

The `def-{stage}-artifacts` S3 bucket holds evidence files uploaded via the audit form. Lifecycle rules:

```
Day 0:       Object created in Standard storage class
Day 90:      Transition to Standard-IA (Infrequent Access)
Day 365:     Transition to Glacier Instant Retrieval
Day 1825:    Transition to Glacier Deep Archive (5 years)
Day 3650+:   Delete (10 years — aligned to contract + 7 years maximum)
```

S3 versioning is enabled on the bucket. Deleted versions are retained for 30 days before permanent removal.

---

## 8. Privacy and GDPR Compliance

### 8.1 Personal Data Inventory

| Data Element | Category | Lawful Basis | Retention | Subject Rights |
|--------------|----------|--------------|-----------|----------------|
| Kainos staff email addresses | Personal data | Legitimate interest — platform authentication | Deactivation + 1 year | Access, rectification, erasure |
| Kainos staff names (DM, AM, SL) | Personal data | Legitimate interest — governance accountability | With associated records | Access, rectification |
| Individual staff retention risk notes (free text) | Special sensitivity — employment data | Legitimate interest — workforce management | With project record (7 years) | Access, rectification; erasure of identifying detail on request |
| Staff pulse survey scores (if collected) | Personal data if individual-level | Legitimate interest + anonymisation required | Monthly aggregation; individual responses deleted within 30 days | Anonymised — limited subject rights apply |
| Delivery Manager self-assessments | Personal data (professional) | Legitimate interest | With project record (7 years) | Access, rectification |
| AI chat session content | Potentially contains personal data | Legitimate interest + minimisation | Session only — ephemeral | Not retained |

### 8.2 Data Minimisation Principles

1. **Staff pulse surveys**: Individual-level survey responses are aggregated to team-level before storage. Individual scores are not persisted in DynamoDB. Only the team aggregate (e.g. mean score 3.8) is stored against the `teamEngagementScore` sub-dimension.

2. **Retention risk notes**: Free-text notes in the staff engagement section may contain identifiable information about individuals. These are:
   - Accessible only to the DM who entered them, the Sector Leader, and Admin roles
   - Excluded from AI prompt inputs unless the DM explicitly opts in
   - Subject to a 90-day review: if the risk is resolved, the DM should update the note to remove identifiable detail

3. **AI prompt minimisation**: Before constructing prompts, the `def-ai-proxy` Lambda applies a PII filter that replaces staff names with role labels (e.g. "Engineer A") and client names with sector labels (e.g. "Government Department") where the information is not required for triage quality.

4. **RAIDD items**: May contain project-specific commercially sensitive information. RAIDD items are not shared across project boundaries. A DM can only view RAIDD items for projects they are assigned to.

### 8.3 Data Subject Rights Implementation

| Right | Implementation |
|-------|----------------|
| Right of access (SAR) | Admin can export all data associated with a user via `GET /users/{id}` + all project records where user is named. Manual process for MVP. |
| Right to rectification | DM can update their own audit responses (draft status), RAIDD entries, and notes. Admin can update any record. |
| Right to erasure | Users can be deactivated (soft delete). Full PII erasure (name → "Deleted User", email → anonymised) available via Admin function. Associated records (scores, audits) retain anonymised author reference. |
| Right to data portability | Admin export function produces JSON export of all user-associated records. Manual process for MVP. |
| Right to object to automated processing | DEF uses AI suggestions as advisory only. No automated decisions are made without human confirmation. Clearly disclosed in user onboarding. |

### 8.4 DPIA Requirement Assessment

A **Data Protection Impact Assessment (DPIA)** is required before processing begins, due to:
- Systematic processing of employment-related data (staff retention risk, wellbeing flags)
- AI-assisted triage and classification of data relating to individuals' professional performance
- Processing of commercially sensitive delivery performance data that may relate to individuals

The DPIA should be completed by the Kainos Data Protection Officer in collaboration with the DEF product team before the platform goes live with real project data. Relevant contact: `dpo@kainos.com`.

---

## 9. Data Quality and Confidence Model

### 9.1 Completeness Scoring

At the project level, data quality is tracked as an `auditCompletionRate` (0.0–1.0) per month. This is calculated as:

```
completionRate = answered_required_questions / total_required_questions
```

Projects with `completionRate < 0.85` in a given month trigger a reminder notification to the DM. Sector Leaders see a completeness heatmap in the portfolio dashboard, allowing them to identify projects with stale or incomplete data.

### 9.2 Data Staleness

If no audit submission has been received for a project in the current month by the 10th calendar day, the project's `confidenceBand` is automatically downgraded to `"low"` for all pillars for the current month period. This signals to leadership that the scores displayed are from the previous month and may not reflect current status.

Staleness flag logic (computed at query time, not stored):

```
if today > 10th of currentMonth AND lastAuditMonth != currentMonth:
  confidenceBand = "low"
  staleDataWarning = true
```

### 9.3 Data Lineage

Every pillar score item in DynamoDB carries a `dataSourceFlags` map identifying the source of each sub-dimension input. This enables:
- **Explainability**: A DM or auditor can inspect exactly why a score is 3 rather than 4 — which sub-dimension dragged it down and whether that sub-dimension was manually entered or system-derived
- **Trust calibration**: SectorLeaders can identify which scores are highly confident (integrated sources) vs advisory (manual entry)
- **Audit readiness**: The `auditSubmissionId` on each PillarScore links back to the original audit submission, creating a full audit trail from leadership report → pillar score → audit question response → DM who submitted

### 9.4 Benchmark and Trend Analysis

Post-MVP, the platform will introduce sector-level benchmarking: a DM can see how their project's pillar scores compare to the sector median. This requires:
- Aggregated sector statistics computed monthly (median, quartiles, min/max per pillar)
- Stored as a `SECTOR_STATS#${sectorId}#${yearMonth}` item in DynamoDB
- Refreshed by a Step Functions workflow triggered monthly after all projects have submitted their audits
- Surfaced in the Pillar Detail page as a benchmark indicator alongside the project's own score

Privacy consideration: sector benchmark aggregates are computed from ≥5 projects to prevent reverse-identification of individual project scores from aggregate statistics. If a sector has fewer than 5 active projects, benchmarking is suppressed.
