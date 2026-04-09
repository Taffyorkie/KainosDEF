# Kainos Delivery Excellence Framework (DEF) — System Architecture

**Version:** 1.0
**Status:** Draft — for Tech Lead and Platform Engineer implementation
**Owner:** Solution Architecture
**Environment:** Staging + Production
**Region:** AWS eu-west-2 (London)
**Last Updated:** April 2026

---

## Table of Contents

1. [Overview](#1-overview)
2. [Component Diagram](#2-component-diagram)
3. [Frontend Architecture](#3-frontend-architecture)
4. [Backend Architecture](#4-backend-architecture)
5. [Infrastructure — CDK Stacks](#5-infrastructure--cdk-stacks)
6. [Authentication and RBAC Model](#6-authentication-and-rbac-model)
7. [AI Augmentation Layer](#7-ai-augmentation-layer)
8. [Security in Depth Model](#8-security-in-depth-model)
9. [Data Flow Diagrams](#9-data-flow-diagrams)
10. [Deployment Topology](#10-deployment-topology)
11. [ADR-001 — Single-Table vs Multi-Table DynamoDB](#11-adr-001--single-table-vs-multi-table-dynamodb)
12. [ADR-002 — AWS Bedrock for AI Augmentation](#12-adr-002--aws-bedrock-for-ai-augmentation)

---

## 1. Overview

The Kainos Delivery Excellence Framework (DEF) is a React/TypeScript single-page application (SPA) deployed as a static site on AWS. It is served via Amazon CloudFront backed by Amazon S3, with a REST API implemented via Amazon API Gateway HTTP API v2 connected to AWS Lambda functions. Persistent operational data is stored in Amazon DynamoDB using a single-table design. Artifact and evidence file storage uses a dedicated Amazon S3 bucket. Authentication is provided by Amazon Cognito User Pool with MFA enforcement. AI augmentation — covering RAIDD triage, project insight generation, and executive summary drafting — is powered by AWS Bedrock (Claude 3 Sonnet).

Infrastructure is defined as code using AWS CDK (TypeScript) and deployed via a GitHub Actions CI/CD pipeline.

This architecture directly mirrors the **UHN EAF QI Dashboards baseline** (`docs/architecture/ARCHITECTURE.md` in that repo) to maximise engineering familiarity and reuse of infrastructure patterns. The primary additions over that baseline are: Cognito for production-grade authentication, a dedicated score-engine Lambda, a Bedrock-backed AI proxy Lambda, a Step Functions state machine for async leadership report generation, and an artifact S3 bucket for evidence files.

### Technology Stack Summary

| Layer | Technology |
|-------|------------|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, Kainos Design System tokens |
| Frontend hosting | Amazon S3 (static site, private) + Amazon CloudFront (CDN + edge logic) |
| Web application firewall | AWS WAF WebACL with managed rule groups |
| API layer | Amazon API Gateway HTTP API v2 |
| Backend logic | AWS Lambda — `def-api-handler` (TypeScript, esbuild-bundled) |
| Score calculation | AWS Lambda — `def-score-engine` (stateless scoring service) |
| AI augmentation | AWS Lambda — `def-ai-proxy` → AWS Bedrock (Claude 3 Sonnet) |
| Async orchestration | AWS Step Functions (leadership report generation) |
| Operational data store | Amazon DynamoDB (single-table design, PAY_PER_REQUEST, CMK-encrypted) |
| Artifact/evidence store | Amazon S3 (separate bucket, KMS-encrypted, versioning enabled) |
| Authentication | Amazon Cognito User Pool + OIDC App Client (PKCE flow) |
| Infrastructure as code | AWS CDK (TypeScript) — `DefStagingStack` / `DefProdStack` |
| CI/CD | GitHub Actions |
| Source control | GitHub — `kainos-org/kainos-def` |
| Observability | CloudWatch Logs + CloudWatch Metrics + AWS X-Ray |
| Encryption | AWS KMS (customer-managed key, annual key rotation) |
| AWS region | eu-west-2 (London) |

---

## 2. Component Diagram

### 2a. Runtime Architecture

```mermaid
graph TD
    User[Kainos User - Browser]

    subgraph AWS-Edge
        WAF[AWS WAF WebACL - Managed Rule Groups]
        CF[CloudFront Distribution - def-staging-cdn]
    end

    subgraph AWS-eu-west-2
        S3FE[S3 Bucket - def-staging-frontend - Private]
        OAC[Origin Access Control]
        Cognito[Cognito User Pool - def-users - MFA Required]
        APIGW[API Gateway HTTP v2 - def-staging-api]
        LambdaAPI[Lambda - def-api-handler - Router and RBAC]
        LambdaScore[Lambda - def-score-engine - Score Calculation]
        LambdaAI[Lambda - def-ai-proxy - Bedrock Client]
        SFN[Step Functions - def-report-generator]
        DDB[DynamoDB - def-staging-table - Single Table Design]
        S3ART[S3 Bucket - def-staging-artifacts - Evidence Files]
        Bedrock[AWS Bedrock - Claude 3 Sonnet - eu-west-2]
        KMS[AWS KMS - def-staging-key - CMK]
        CW[CloudWatch Logs and X-Ray Traces]
        SNS[SNS Topic - def-staging-notifications]
    end

    User -->|HTTPS port 443| WAF
    WAF -->|Inspects and allows or blocks| CF
    CF -->|Origin A - static assets via OAC| OAC
    OAC --> S3FE
    CF -->|Origin B - /api/* proxy| APIGW
    APIGW -->|Lambda proxy integration| LambdaAPI
    LambdaAPI -->|Validate JWT via JWKS endpoint| Cognito
    LambdaAPI -->|CRUD operations - GetItem PutItem UpdateItem Query| DDB
    LambdaAPI -->|InvokeFunction - score calculation| LambdaScore
    LambdaScore -->|Read inputs and write scores| DDB
    LambdaAPI -->|InvokeFunction - RAIDD triage and chat| LambdaAI
    LambdaAI -->|InvokeModel API| Bedrock
    LambdaAI -->|Store triage results| DDB
    LambdaAPI -->|StartExecution - async report| SFN
    SFN -->|Orchestrate report steps| LambdaAPI
    SFN -->|Publish notification when ready| SNS
    LambdaAPI -->|Presigned URL generation| S3ART
    LambdaAPI -->|Structured JSON logs and traces| CW
    KMS -->|Encrypts at rest| DDB
    KMS -->|Encrypts at rest| S3ART
```

### 2b. CI/CD Pipeline

```mermaid
graph LR
    Dev[Developer Workstation]
    GH[GitHub - main branch]
    GHA[GitHub Actions Workflow]
    Lint[npm run lint - ESLint and TypeScript check]
    Test[npm test - Vitest unit tests]
    Build[npm run build - Vite production bundle]
    CDKSynth[cdk synth - DefStagingStack]
    CDKDeploy[cdk deploy - DefStagingStack]
    S3Sync[aws s3 sync dist/ to S3]
    CFInval[CloudFront cache invalidation /*]
    E2E[Playwright E2E smoke tests - staging]
    ProdApproval[Manual approval gate - release tag]
    ProdDeploy[cdk deploy - DefProdStack and S3 sync]

    Dev -->|git push to main| GH
    GH -->|on push trigger| GHA
    GHA --> Lint
    Lint --> Test
    Test --> Build
    Build --> CDKSynth
    CDKSynth --> CDKDeploy
    CDKDeploy --> S3Sync
    S3Sync --> CFInval
    CFInval --> E2E
    E2E -->|on release tag v-star| ProdApproval
    ProdApproval --> ProdDeploy
```

---

## 3. Frontend Architecture

### 3.1 Page Structure and Routing

All routes below `/` are protected by an `AuthGuard` component. Unauthenticated users are redirected to `/login`. Role-based access control is enforced at route level by `RBACGuard`, which reads the user's role from `AuthContext` and renders a `403 Forbidden` page when access is denied.

| Route | Page | Primary Purpose | RBAC |
|-------|------|-----------------|------|
| `/login` | Login | Cognito-based sign-in with MFA | All (unauthenticated) |
| `/portfolio` | Portfolio Dashboard | All projects: RAG heatmap, sector filters, top risks | All authenticated |
| `/projects/:projectId` | Project Detail | Single project: all 9 pillar score cards, RAIDD summary widget, audit status | DM (own projects), SectorLeader (sector), AccountManager (assigned accounts), Admin |
| `/projects/:projectId/pillars/:pillarId` | Pillar Detail | Deep-dive on one pillar: sub-dimensions, trend chart, data sources, confidence band | DM (own), SectorLeader, Admin |
| `/projects/:projectId/raidd` | RAIDD Management | RAIDD log: create, AI triage, link actions, filter by type and severity | DM (own), SectorLeader (read + escalate), Admin |
| `/projects/:projectId/raidd/:raidId` | RAIDD Item Detail | Single item: full description, AI suggestions, action list, change history | DM (own), SectorLeader, Admin |
| `/projects/:projectId/audit` | Monthly Self-Audit | Guided audit form for current month — all pillar questions | DM (own), Admin |
| `/projects/:projectId/audit/:auditId` | Past Audit View | Read-only view of a historical audit submission and calculated scores | DM (own), SectorLeader, Admin |
| `/leadership` | Sector Leadership Report | Cross-project executive summary, pillar heatmap, RAIDD highlights, trend charts | SectorLeader, Admin |
| `/leadership/actions` | Leadership Action Tracker | All actions from leadership reports — filter by status, owner, due date | SectorLeader, DM (own assigned actions), Admin |
| `/leadership/actions/:actionId` | Action Detail | Single action: description, evidence, owner, history | SectorLeader, DM (own action), Admin |
| `/admin` | Admin Dashboard | Platform administration overview | Admin only |
| `/admin/users` | User Management | Create, edit, deactivate users; assign roles and project access | Admin only |
| `/admin/projects` | Project Administration | Register projects, assign DMs, configure sector assignment | Admin only |
| `/admin/config` | Platform Configuration | Pillar weights, scoring thresholds, audit question versions, sector list | Admin only |
| `/ai-chat` | AI Chat + Insights | Conversational AI for project queries, DEF framework guidance, data insights | All authenticated |

### 3.2 Context Providers

The React context tree provides globally-accessible state to all child components. Contexts are co-located in `src/context/`.

```
App
├── AuthContext          Current user, Cognito JWT tokens, role claims, RBAC helper methods
├── AppConfigContext     Platform config: pillar definitions, sub-dimensions, scoring thresholds, sectors
├── ProjectContext       Currently selected project (populated on /projects/:projectId routes)
└── AIContext            AI chat session state, conversation history, pending AI requests
```

**`AuthContext`** exposes:
- `currentUser`: `{ id, name, email, role, sectorId, projectIds, cognitoSub }`
- `hasRole(role: Role)`: boolean — checks if current user holds the specified role
- `canAccessProject(projectId: string)`: boolean — RBAC check for project-level resource access
- `getAuthHeader()`: returns `{ Authorization: 'Bearer {accessToken}' }` for API calls
- `signOut()`: Cognito global sign-out + local state clear

**`AppConfigContext`** exposes:
- `pillars`: array of 9 DEF pillar definitions, each with sub-dimensions, weights, and description
- `thresholds`: RAG scoring thresholds — Red: 1–2, Amber: 3, Green: 4–5
- `sectors`: Kainos sector list for filtering and assignment
- `auditVersion`: current audit question set version string

**`ProjectContext`** exposes:
- `project`: full project metadata including latest pillar scores and RAG status
- `refreshProject()`: re-fetch project from API (called after audit submission or score update)

**`AIContext`** exposes:
- `messages`: array of `{ role: 'user' | 'assistant', content: string, timestamp }` for current session
- `sendMessage(text: string, projectContext?: string)`: sends a chat message with optional project context
- `isThinking`: boolean — AI response in flight
- `clearSession()`: resets conversation history

### 3.3 Component Hierarchy

```
src/
├── components/
│   ├── layout/
│   │   ├── AppShell.tsx           Top-level shell: collapsible sidebar + header + main content area
│   │   ├── Sidebar.tsx            Role-aware navigation: menu items shown based on RBAC role
│   │   ├── Header.tsx             Breadcrumb, sector selector, notification bell, user avatar
│   │   └── PageLayout.tsx         Standard page wrapper: title, subtitle, action buttons, children
│   ├── ui/
│   │   ├── PillarCard.tsx         Pillar score card: RAG badge, 1-5 gauge, trend arrow, confidence band
│   │   ├── RAGBadge.tsx           Red / Amber / Green status pill with accessible colour + text label
│   │   ├── ScoreGauge.tsx         Visual 1-5 score gauge with confidence band indicator
│   │   ├── TrendChart.tsx         90/180-day pillar score trend (recharts line chart)
│   │   ├── PortfolioHeatmap.tsx   Project x Pillar RAG heatmap grid for sector-level view
│   │   ├── SectorFilter.tsx       Sector and status filter controls with URL-synced state
│   │   ├── RAIDDTable.tsx         Tabular RAIDD item list: severity sort, type filter, status filter
│   │   ├── RAIDDItemForm.tsx      Create/edit RAIDD item with inline AI suggestion panel
│   │   ├── AITriagePanel.tsx      Displays AI classification, severity, dedup, and mitigation suggestions
│   │   ├── AuditForm.tsx          Monthly self-audit: pillar sections, question types, progress indicator
│   │   ├── AuditProgress.tsx      Completion percentage and section-by-section status indicator
│   │   ├── ActionTracker.tsx      Leadership action table: owner, due date, status, evidence link
│   │   ├── EvidenceUploader.tsx   S3 presigned upload component for audit evidence files
│   │   ├── AIPanel.tsx            Floating AI insight panel: project-level AI summary + chat link
│   │   ├── StatusBadge.tsx        Generic status pill: NotStarted / InProgress / AtRisk / Closed
│   │   └── ConfidenceBand.tsx     Low / Medium / High confidence indicator with tooltip explanation
│   └── guards/
│       ├── AuthGuard.tsx          Redirects to /login if no valid Cognito session
│       └── RBACGuard.tsx          Renders 403 page if user role is insufficient for route
├── pages/
│   ├── Login.tsx
│   ├── Portfolio.tsx
│   ├── ProjectDetail.tsx
│   ├── PillarDetail.tsx
│   ├── RAIDDManagement.tsx
│   ├── RAIDDItemDetail.tsx
│   ├── MonthlyAudit.tsx
│   ├── PastAuditView.tsx
│   ├── LeadershipReport.tsx
│   ├── ActionTracker.tsx
│   ├── ActionDetail.tsx
│   ├── Admin.tsx
│   ├── AdminUsers.tsx
│   ├── AdminProjects.tsx
│   ├── AdminConfig.tsx
│   └── AIChat.tsx
├── context/
│   ├── AuthContext.tsx
│   ├── AppConfigContext.tsx
│   ├── ProjectContext.tsx
│   └── AIContext.tsx
├── hooks/
│   ├── useApi.ts              Typed API client: fetch wrapper with auth header injection and error handling
│   ├── useProject.ts          Project data fetching, caching, and optimistic update helpers
│   ├── useRaidd.ts            RAIDD CRUD operations and AI triage state management
│   ├── useAudit.ts            Audit form state, submission, and historical retrieval
│   └── useLeadership.ts       Leadership report polling and action CRUD operations
├── services/
│   └── api.ts                 Base API client: typed fetch wrapper, 401 redirect, error normalisation
└── data/
    └── mockData.ts            Local dev mock data — no AWS calls in development mode
```

---

## 4. Backend Architecture

### 4.1 Lambda Functions

The DEF backend uses three Lambda functions to separate concerns and allow independent scaling:

| Lambda | Purpose | Memory | Timeout |
|--------|---------|--------|---------|
| `def-api-handler` | Main API router: CRUD for all entities, JWT validation, RBAC enforcement | 512 MB | 30 s |
| `def-score-engine` | Stateless score calculation: raw audit responses and sub-dimension inputs → pillar scores → overall score | 256 MB | 60 s |
| `def-ai-proxy` | AWS Bedrock client: RAIDD triage, insight generation, executive summary, AI chat responses | 512 MB | 120 s |

### 4.2 API Handler Structure

```
lambda/
├── api-handler/
│   ├── index.ts                Lambda entry point: creates router, wires middleware, handles event
│   ├── router.ts               Path-based request routing to sub-handlers
│   ├── middleware/
│   │   ├── auth.ts             JWT validation via Cognito JWKS (cached 5 min); extracts user claims
│   │   ├── rbac.ts             Route-level RBAC gate: returns 403 before handler executes if denied
│   │   └── logging.ts          Structured CloudWatch JSON logging + X-Ray trace segments per request
│   ├── handlers/
│   │   ├── projects.ts         GET/POST/PUT/PATCH/DELETE for projects + sub-item queries
│   │   ├── pillarScores.ts     GET pillar score history, POST score submission, trigger score engine
│   │   ├── raidd.ts            CRUD for RAIDD items + history sub-items + AI triage invocation
│   │   ├── audit.ts            GET audit questions, GET/POST audit submissions per project
│   │   ├── leadership.ts       GET leadership reports, POST generate (triggers Step Functions)
│   │   ├── actions.ts          CRUD for leadership actions + status transitions
│   │   ├── users.ts            CRUD for user profiles, role assignments, project access lists
│   │   ├── config.ts           GET/PUT platform configuration with config audit log
│   │   └── ai.ts               POST AI chat + POST project insights: proxies to def-ai-proxy Lambda
│   └── services/
│       ├── dynamodb.ts         DynamoDB DocumentClient wrapper with typed helper methods
│       ├── s3.ts               S3 presigned URL generation for artifact upload and download
│       └── lambda.ts           InvokeFunction helper for def-score-engine and def-ai-proxy
├── score-engine/
│   ├── index.ts                Handler: receives score request event, returns calculated scores
│   ├── calculator.ts           Core orchestrator: routes inputs to pillar modules, aggregates overall score
│   ├── pillars/
│   │   ├── staffEngagement.ts  Sub-dimension scoring for Pillar 1 — Staff Engagement and Morale
│   │   ├── deliveryToPlan.ts   Sub-dimension scoring for Pillar 2 — Delivery to Plan
│   │   ├── compliance.ts       Sub-dimension scoring for Pillar 3 — Compliance
│   │   ├── bestPractice.ts     Sub-dimension scoring for Pillar 4 — Best Practice
│   │   ├── accountManagement.ts  Pillar 5 — Account Management
│   │   ├── valueAdd.ts         Pillar 6 — Value Add
│   │   ├── socialValue.ts      Pillar 7 — Social Value
│   │   ├── riskManagement.ts   Pillar 8 — Risk Management
│   │   └── commercial.ts       Pillar 9 — Commercial
│   └── confidence.ts           Confidence band calculation: Low/Medium/High from data completeness
└── ai-proxy/
    ├── index.ts                Handler: routes to triage, insights, executive-summary, or chat
    ├── triage.ts               RAIDD AI triage: classify type, suggest severity, detect duplicates, suggest mitigations
    ├── insights.ts             Project insight narrative generation from score trends and RAIDD data
    ├── summary.ts              Executive summary generation for leadership reports
    ├── chat.ts                 Conversational AI with DEF platform context and optional project context injection
    └── prompts/
        ├── triagePrompt.ts     System prompt for RAIDD classification and severity assessment
        ├── insightPrompt.ts    System prompt for project-level narrative insight generation
        ├── summaryPrompt.ts    System prompt for sector executive summary generation
        └── chatPrompt.ts       System prompt for DEF assistant conversational mode
```

### 4.3 API Gateway Route Map

API Gateway HTTP API v2 with a `$default` stage. All `/api/v1/*` paths proxy to `def-api-handler`. A JWT authorizer validates the Cognito access token on every request.

| Method | Path | Handler Module | RBAC Notes |
|--------|------|----------------|------------|
| `GET` | `/api/v1/projects` | `projects.list` | All roles; DM sees own projects highlighted |
| `GET` | `/api/v1/projects/{id}` | `projects.get` | DM (own), SectorLeader, AccountManager, Admin |
| `POST` | `/api/v1/projects` | `projects.create` | Admin, SectorLeader only |
| `PUT` | `/api/v1/projects/{id}` | `projects.update` | DM (own project), Admin |
| `PATCH` | `/api/v1/projects/{id}/status` | `projects.updateStatus` | DM (own), Admin |
| `GET` | `/api/v1/projects/{id}/scores` | `pillarScores.list` | As project detail |
| `GET` | `/api/v1/projects/{id}/scores/{pillarId}` | `pillarScores.get` | As project detail |
| `POST` | `/api/v1/projects/{id}/scores/{pillarId}` | `pillarScores.submit` | DM (own), Admin; triggers score engine |
| `GET` | `/api/v1/projects/{id}/raidd` | `raidd.list` | DM (own), SectorLeader (read), Admin |
| `POST` | `/api/v1/projects/{id}/raidd` | `raidd.create` | DM (own), Admin |
| `GET` | `/api/v1/raidd/{id}` | `raidd.get` | DM (own project), SectorLeader, Admin |
| `PUT` | `/api/v1/raidd/{id}` | `raidd.update` | Owner, DM (own project), Admin |
| `PATCH` | `/api/v1/raidd/{id}/status` | `raidd.updateStatus` | Owner, DM, SectorLeader, Admin |
| `DELETE` | `/api/v1/raidd/{id}` | `raidd.delete` | Soft delete — DM (own), Admin |
| `POST` | `/api/v1/raidd/{id}/triage` | `raidd.triggerTriage` | DM (own), Admin; invokes AI proxy |
| `GET` | `/api/v1/audit-questions` | `audit.getQuestions` | All authenticated; returns current version |
| `GET` | `/api/v1/projects/{id}/audits` | `audit.list` | DM (own), SectorLeader, Admin |
| `GET` | `/api/v1/projects/{id}/audits/{auditId}` | `audit.get` | DM (own), SectorLeader, Admin |
| `POST` | `/api/v1/projects/{id}/audits` | `audit.submit` | DM (own), Admin; triggers score engine |
| `GET` | `/api/v1/leadership/reports` | `leadership.list` | SectorLeader (own sector), Admin |
| `GET` | `/api/v1/leadership/reports/{id}` | `leadership.get` | SectorLeader (own sector), Admin |
| `POST` | `/api/v1/leadership/reports/generate` | `leadership.generate` | SectorLeader, Admin; triggers Step Functions |
| `GET` | `/api/v1/leadership/actions` | `actions.list` | SectorLeader, DM (own actions), Admin |
| `GET` | `/api/v1/leadership/actions/{id}` | `actions.get` | SectorLeader, DM (own action), Admin |
| `POST` | `/api/v1/leadership/actions` | `actions.create` | SectorLeader, Admin |
| `PUT` | `/api/v1/leadership/actions/{id}` | `actions.update` | SectorLeader, DM (own action), Admin |
| `PATCH` | `/api/v1/leadership/actions/{id}/status` | `actions.updateStatus` | Action owner, SectorLeader, Admin |
| `GET` | `/api/v1/users` | `users.list` | Admin only |
| `GET` | `/api/v1/users/me` | `users.me` | All authenticated |
| `GET` | `/api/v1/users/{id}` | `users.get` | Admin or self |
| `POST` | `/api/v1/users` | `users.create` | Admin only |
| `PUT` | `/api/v1/users/{id}` | `users.update` | Admin only |
| `POST` | `/api/v1/ai/chat` | `ai.chat` | All authenticated |
| `POST` | `/api/v1/ai/insights/{projectId}` | `ai.insights` | DM (own), SectorLeader, Admin |
| `GET` | `/api/v1/config` | `config.get` | All authenticated |
| `PUT` | `/api/v1/config` | `config.update` | Admin only; writes config audit log |

---

## 5. Infrastructure — CDK Stacks

The CDK project lives in the `infra/` directory of the DEF repository. A `stageName` property (`staging` or `prod`) drives environment-specific resource naming.

```
infra/
├── bin/
│   └── app.ts                      CDK entry: instantiates DefStagingStack and DefProdStack
├── lib/
│   ├── def-stack.ts                Orchestrating stack: instantiates all constructs
│   └── constructs/
│       ├── frontend.ts             S3 bucket + CloudFront distribution + OAC + WAF WebACL
│       ├── api.ts                  API Gateway HTTP API + def-api-handler Lambda + IAM role
│       ├── score-engine.ts         def-score-engine Lambda + IAM role (DynamoDB read/write subset)
│       ├── ai-proxy.ts             def-ai-proxy Lambda + Bedrock IAM policy + DynamoDB write
│       ├── database.ts             DynamoDB table + 3 GSIs + KMS CMK + PITR enabled
│       ├── auth.ts                 Cognito User Pool + App Client + MFA policy + groups
│       ├── artifacts.ts            S3 artifact bucket + KMS encryption + versioning + lifecycle rules
│       └── step-functions.ts       Step Functions state machine for async report generation + SNS
├── lambda/
│   ├── api-handler/                (see section 4.2)
│   ├── score-engine/
│   └── ai-proxy/
├── seed/
│   ├── seed.ts                     DynamoDB seed data loader — runs post-deploy for staging
│   └── seed-data.json              Pilot sector data: projects, users, audit questions, sample RAIDD items
├── cdk.json
├── package.json
└── tsconfig.json
```

### 5.1 DynamoDB Table CDK Definition

```typescript
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as cdk from 'aws-cdk-lib';

const table = new dynamodb.Table(this, 'DefTable', {
  tableName:            `def-${stageName}-table`,
  billingMode:          dynamodb.BillingMode.PAY_PER_REQUEST,
  partitionKey:         { name: 'PK', type: dynamodb.AttributeType.STRING },
  sortKey:              { name: 'SK', type: dynamodb.AttributeType.STRING },
  removalPolicy:        cdk.RemovalPolicy.RETAIN,
  pointInTimeRecovery:  true,                              // Required — project data must be recoverable
  encryption:           dynamodb.TableEncryption.CUSTOMER_MANAGED,
  encryptionKey:        kmsKey,
  stream:               dynamodb.StreamViewType.NEW_AND_OLD_IMAGES, // For future event-driven score recalculation
});

// GSI1 — entity type and relationship queries (sector→project, project→RAIDD, project→audit)
table.addGlobalSecondaryIndex({
  indexName:      'GSI1',
  partitionKey:   { name: 'GSI1PK', type: dynamodb.AttributeType.STRING },
  sortKey:        { name: 'GSI1SK', type: dynamodb.AttributeType.STRING },
  projectionType: dynamodb.ProjectionType.ALL,
});

// GSI2 — status and date-range queries (project status, RAIDD status, sector reports, user roles)
table.addGlobalSecondaryIndex({
  indexName:      'GSI2',
  partitionKey:   { name: 'GSI2PK', type: dynamodb.AttributeType.STRING },
  sortKey:        { name: 'GSI2SK', type: dynamodb.AttributeType.STRING },
  projectionType: dynamodb.ProjectionType.ALL,
});

// GSI3 — owner/user queries (DM projects, action owners, RAIDD action assignees)
table.addGlobalSecondaryIndex({
  indexName:      'GSI3',
  partitionKey:   { name: 'GSI3PK', type: dynamodb.AttributeType.STRING },
  sortKey:        { name: 'GSI3SK', type: dynamodb.AttributeType.STRING },
  projectionType: dynamodb.ProjectionType.ALL,
});
```

---

## 6. Authentication and RBAC Model

### 6.1 Authentication Flow

```mermaid
sequenceDiagram
    participant User as Kainos User - Browser
    participant CF as CloudFront
    participant Cognito as Cognito User Pool - def-users
    participant APIGW as API Gateway
    participant Lambda as def-api-handler

    User->>CF: GET /login
    CF-->>User: Login SPA assets from S3
    User->>Cognito: POST credentials - username + password
    Cognito-->>User: Challenge - TOTP MFA code required
    User->>Cognito: POST MFA code
    Cognito-->>User: JWT access_token + id_token - 1 hour TTL
    User->>CF: GET /api/v1/projects - Authorization Bearer access_token
    CF->>APIGW: Proxy with Authorization header
    APIGW->>Lambda: Invoke with JWT in event headers
    Lambda->>Cognito: Fetch JWKS - cached 5 minutes per warm instance
    Lambda->>Lambda: Validate JWT signature and expiry
    Lambda->>Lambda: Extract role claim from id_token custom attributes
    Lambda->>Lambda: Enforce route-level RBAC gate
    Lambda->>Lambda: Enforce resource-level ownership check
    Lambda-->>User: 200 OK with data or 403 Forbidden
```

### 6.2 Cognito Configuration

| Setting | Value |
|---------|-------|
| User Pool name | `def-users` |
| MFA | Required for all users (TOTP preferred; SMS fallback) |
| Password policy | Minimum 12 characters; uppercase, lowercase, number, symbol required |
| Access token TTL | 1 hour |
| Refresh token TTL | 30 days |
| User attributes | `email`, `name`, `custom:role`, `custom:sectorId`, `custom:projectIds` (comma-separated) |
| Cognito Groups | `DeliveryManagers`, `SectorLeaders`, `AccountManagers`, `Admins` |
| App client | Single app client with PKCE flow (public client — no client secret) |
| Token endpoint | Used for refresh token exchange |
| OIDC federation | Configurable post-MVP for Kainos enterprise IdP (Azure AD / Okta) |

### 6.3 RBAC Role Definitions

| Permission | DeliveryManager | SectorLeader | AccountManager | Admin |
|------------|----------------|--------------|----------------|-------|
| View portfolio (all projects) | Read — own projects highlighted | Read all in own sector | Read — assigned accounts only | Read all |
| View project detail | Read + Write own projects | Read all in sector | Read commercial pillars only | Read + Write all |
| Pillar detail | Read + Write own | Read all in sector | Read commercial + account pillars | Read + Write all |
| RAIDD — view | Own projects | All in sector | Commercial RAIDD items | All |
| RAIDD — create/edit | Own projects | Read + escalate only | No | All |
| Monthly self-audit | Own projects only | No | No | All |
| Leadership reports | View own project rows | View + Generate for own sector | View commercial sections | View + Generate all |
| Leadership actions | View + Update own assigned actions | View + Create + Update all sector actions | View commercial actions | All |
| User management | No | No | No | Full CRUD |
| Platform config | No | No | No | Full access |
| AI chat | Yes | Yes | Yes | Yes |
| AI insights per project | Own projects | All in sector | Assigned accounts | All |

### 6.4 Lambda RBAC Enforcement

RBAC is enforced in two places to implement defence-in-depth:

1. **Route guard** (`middleware/rbac.ts`): checks that the user's role permits the HTTP verb and path pattern. Returns `403` before the handler module executes.
2. **Resource guard** (within each handler): verifies the user can access the specific resource. For example, a `DeliveryManager` can write to `/projects/{id}` only if `project.deliveryManagerId === user.id`.

```typescript
// Route-level RBAC guard — middleware/rbac.ts (illustrative)
const ROUTE_PERMISSIONS: Record<string, Role[]> = {
  'POST /projects':                      [Role.Admin, Role.SectorLeader],
  'PUT /projects/:id':                   [Role.Admin, Role.DeliveryManager],
  'POST /leadership/reports/generate':   [Role.Admin, Role.SectorLeader],
  'POST /leadership/actions':            [Role.Admin, Role.SectorLeader],
  'GET /users':                          [Role.Admin],
  'POST /users':                         [Role.Admin],
  'PUT /config':                         [Role.Admin],
};
```

---

## 7. AI Augmentation Layer

### 7.1 Architecture Overview

```mermaid
graph TD
    FE[Frontend - RAIDDItemForm or AIChat page]
    APIHandler[def-api-handler Lambda - API proxy]
    AIProxy[def-ai-proxy Lambda - Bedrock client]
    Bedrock[AWS Bedrock - Claude 3 Sonnet - eu-west-2]
    DDB[DynamoDB - def-staging-table]

    FE -->|POST /api/v1/raidd/id/triage| APIHandler
    FE -->|POST /api/v1/ai/chat| APIHandler
    FE -->|POST /api/v1/ai/insights/projectId| APIHandler
    APIHandler -->|InvokeFunction - sync or async| AIProxy
    AIProxy -->|Query existing items for dedup context| DDB
    AIProxy -->|InvokeModel - claude-3-sonnet-20240229| Bedrock
    Bedrock -->|Structured JSON response| AIProxy
    AIProxy -->|Store aiTriage attribute on RAIDD item| DDB
    AIProxy -->|Return suggestions to caller| APIHandler
    APIHandler -->|200 OK with AI suggestions for user review| FE
```

### 7.2 AI Features — Feature Map

| Feature | Trigger | Bedrock Input | Output |
|---------|---------|---------------|--------|
| RAIDD auto-classification | On RAIDD item creation (async, non-blocking) | Item title + description + RAIDD type definitions system prompt | Suggested type with confidence score |
| RAIDD severity suggestion | On RAIDD item creation | Item description + project pillar scores + severity rubric | Suggested impact (1–5) + likelihood (1–5) + derived severity (1–25) with rationale |
| RAIDD deduplication | On RAIDD item creation | New item text + summaries of existing open RAIDD items | List of potentially duplicate items with similarity confidence |
| RAIDD mitigation suggestions | On `POST /raidd/{id}/triage` | Item + project context + historical mitigation patterns from playbook | 2–3 suggested mitigations with suggested owner roles |
| Leadership executive summary | On leadership report generation (Step Functions step) | All project RAG scores + top RAIDD items + overdue action count + sector name | One-paragraph executive summary suitable for director-level audience |
| Project insights | On `POST /ai/insights/{projectId}` | 6-month score history + audit response trends + RAIDD summary | Narrative insight: key trends, emerging risks, recommended focus areas |
| AI chat | On `POST /ai/chat` | System prompt with DEF framework context + conversation history + user query | Conversational response; may reference project data if projectId provided in context |

### 7.3 AI Safety and Governance

- **Explainability**: All AI suggestions are labelled as "AI-suggested — review before saving" in the UI. Users must explicitly confirm or override each suggestion before it is persisted.
- **No autonomous write**: `def-ai-proxy` never writes RAIDD item fields directly. It stores the raw `aiTriage` attribute as a separate nested attribute, which the DM reviews and applies via a standard `PUT /raidd/{id}` call.
- **PII minimisation**: Before constructing Bedrock prompts, the Lambda strips or pseudonymises personal names and client names from free-text inputs according to the DEF data handling policy.
- **Audit trail**: Every AI triage action is logged: what was suggested by the model, which suggestions were accepted, which were overridden, and by whom. Stored as a `RAIDD_AUDIT` sub-item in DynamoDB.
- **Model version pinning**: Bedrock model ID (`claude-3-sonnet-20240229`) is a CDK environment variable. Updating the model requires a deliberate deployment and review step.
- **Prompt injection protection**: User-supplied free text is inserted as a quoted `<user_input>` XML block within the prompt, separated from system instructions to limit prompt injection risk.

---

## 8. Security in Depth Model

### 8.1 Transport Security

| Control | Implementation |
|---------|----------------|
| HTTPS enforcement | CloudFront redirects all HTTP → HTTPS with 301. TLS 1.2 minimum policy (`TLSv1.2_2021`). |
| HSTS | `Strict-Transport-Security: max-age=31536000; includeSubDomains` on all CloudFront responses. |
| Certificate (staging) | AWS-managed `*.cloudfront.net` certificate. |
| Certificate (production) | ACM certificate in `us-east-1` (required by CloudFront) for custom `def.kainos.com` domain. |
| HTTP/2 | Enabled by default on CloudFront — reduces connection overhead. |

### 8.2 S3 Origin Access Control

The frontend S3 bucket is entirely private (`BlockPublicAccess.BLOCK_ALL`). CloudFront accesses S3 exclusively via **Origin Access Control (OAC)** — the AWS-recommended mechanism superseding OAI. Bucket policy allows only `s3:GetObject` from the specific CloudFront distribution ARN.

The artifact S3 bucket is accessed via **presigned URLs** generated by `def-api-handler` after RBAC checks. URLs expire in 15 minutes. No direct public access is permitted.

### 8.3 AWS WAF

WAF WebACL associated with the CloudFront distribution. Default action: `ALLOW`. Managed rule groups (action: `BLOCK`):

| Rule Group | Purpose |
|------------|---------|
| `AWSManagedRulesCommonRuleSet` | OWASP Top 10: SQLi, XSS, scanner detection, request size limits |
| `AWSManagedRulesKnownBadInputsRuleSet` | Log4j, Java deserialisation, path traversal |
| `AWSManagedRulesAmazonIpReputationList` | Known malicious IP reputation blocking |

### 8.4 IAM Least Privilege

| Lambda | DynamoDB | S3 | Lambda Invoke | Bedrock | Logs |
|--------|----------|----|---------------|---------|------|
| `def-api-handler` | Full CRUD on `def-{stage}-table` + all GSI indexes | `s3:GetObject`, `s3:PutObject` on `def-{stage}-artifacts` for presigned URL generation | Invoke `def-score-engine` + `def-ai-proxy` | None | `logs:CreateLogGroup`, `logs:PutLogEvents` |
| `def-score-engine` | `GetItem` + `Query` (read inputs); `PutItem` + `UpdateItem` (write scores) on `def-{stage}-table` | None | None | None | `logs:PutLogEvents` |
| `def-ai-proxy` | `UpdateItem` on RAIDD items only (write `aiTriage` attribute) | None | None | `bedrock:InvokeModel` on `arn:aws:bedrock:eu-west-2::foundation-model/anthropic.claude-3-sonnet-*` | `logs:PutLogEvents` |

### 8.5 Encryption at Rest

- DynamoDB: Customer-managed KMS key (`def-{stage}-key`), annual key rotation enabled.
- S3 artifact bucket: Same KMS key for SSE-KMS.
- CloudWatch Logs: KMS encryption on sensitive log groups (`/aws/lambda/def-api-handler`, `/aws/lambda/def-ai-proxy`).

### 8.6 CORS Policy

API Gateway CORS configuration restricted to the CloudFront origin:

```
Allow-Origin:  https://{cloudfront-distribution-id}.cloudfront.net
Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS
Allow-Headers: Content-Type, Authorization
Max-Age:       300
```

When the custom domain `def.kainos.com` is configured, `Allow-Origin` must be updated to match.

### 8.7 Audit Logging

| Layer | Mechanism | Retention |
|-------|-----------|-----------|
| AWS API calls | CloudTrail — all management and data events | 1 year |
| Lambda invocations | CloudWatch Logs — structured JSON per request | 90 days staging; 1 year production |
| Distributed traces | AWS X-Ray — all Lambda invocations with subsegments | 30 days |
| Data mutations | Application audit log — DynamoDB `CHANGELOG` sub-items per entity | Retained with entity; 7 years minimum |
| AI triage actions | DynamoDB `RAIDD_AUDIT` sub-items — suggestion accepted/overridden | Retained with RAIDD item |
| Config changes | DynamoDB `CONFIG_AUDIT` items via GSI2 | 90 days in table; archive to S3 via Streams |

---

## 9. Data Flow Diagrams

### 9.1 Monthly Self-Audit Submission and Score Calculation

```mermaid
sequenceDiagram
    participant DM as Delivery Manager
    participant CF as CloudFront
    participant APIGW as API Gateway
    participant Lambda as def-api-handler
    participant ScoreEngine as def-score-engine
    participant DDB as DynamoDB

    DM->>CF: GET /api/v1/audit-questions
    CF->>APIGW: Proxy - no cache
    APIGW->>Lambda: Invoke
    Lambda->>DDB: Query GSI1PK = ENTITY_TYPE#AUDIT_QUESTION
    DDB-->>Lambda: 20 questions across 9 pillar sections
    Lambda-->>DM: 200 JSON - audit form rendered in browser

    note over DM: DM completes all questions across pillar sections

    DM->>CF: POST /api/v1/projects/def-001/audits
    note over DM: yearMonth = 2026-04 plus 20 question responses
    CF->>APIGW: Proxy
    APIGW->>Lambda: Invoke with JWT
    Lambda->>Lambda: Validate JWT and confirm DM owns project def-001
    Lambda->>DDB: PutItem AuditSubmission - status draft
    Lambda->>ScoreEngine: InvokeFunction - calculate scores from audit responses
    ScoreEngine->>ScoreEngine: Map each response to sub-dimension score via question mapping
    ScoreEngine->>ScoreEngine: Compute weighted pillar score for each of 9 pillars
    ScoreEngine->>ScoreEngine: Compute confidence band per pillar from data completeness
    ScoreEngine->>ScoreEngine: Compute overall project health score as weighted pillar average
    ScoreEngine->>DDB: PutItem PillarScore for each pillar - SCORE#2026-04#staff-engagement etc
    ScoreEngine->>DDB: UpdateItem PROJECT#def-001 METADATA - overall score and ragStatus
    ScoreEngine-->>Lambda: Score result - 9 pillar scores and overall score
    Lambda->>DDB: UpdateItem AuditSubmission - status submitted and embed calculated scores
    Lambda-->>DM: 201 Created - audit ID and pillar score summary returned
```

### 9.2 RAIDD Item Creation with AI Triage

```mermaid
sequenceDiagram
    participant DM as Delivery Manager
    participant CF as CloudFront
    participant APIGW as API Gateway
    participant Lambda as def-api-handler
    participant AIProxy as def-ai-proxy
    participant Bedrock as AWS Bedrock - Claude 3 Sonnet
    participant DDB as DynamoDB

    DM->>CF: POST /api/v1/projects/def-001/raidd
    note over DM: title + description + initial impact assessment + owner
    CF->>APIGW: Proxy
    APIGW->>Lambda: Invoke with JWT
    Lambda->>Lambda: Validate JWT and confirm ownership
    Lambda->>DDB: PutItem RAIDDItem - status New - no aiTriage yet
    Lambda->>AIProxy: InvokeFunction - async - RAIDD triage request
    AIProxy->>DDB: Query GSI1PK = PROJECT#def-001 - fetch existing RAIDD summaries for dedup
    AIProxy->>Bedrock: InvokeModel - type classification + severity + dedup + mitigations prompt
    Bedrock-->>AIProxy: JSON - suggestedType and confidence - impactScore - likelihoodScore - duplicates - mitigations
    AIProxy->>DDB: UpdateItem RAIDDItem raidd-001 - set aiTriage attribute with full suggestion payload
    AIProxy-->>Lambda: AI triage complete
    Lambda-->>DM: 201 Created - RAIDD item ID and aiTriage suggestions returned for user review

    note over DM: User reviews AI suggestions in RAIDDItemForm - may accept or override each field

    DM->>CF: PUT /api/v1/raidd/raidd-001
    note over DM: confirmed type - adjusted severity - selected mitigation - status Triage
    CF->>APIGW: Proxy
    APIGW->>Lambda: Invoke with JWT
    Lambda->>DDB: UpdateItem RAIDDItem raidd-001 - apply confirmed fields - status Triage
    Lambda->>DDB: PutItem RAIDD#raidd-001 HISTORY entry - diff of changes + userId
    Lambda-->>DM: 200 OK - updated RAIDD item returned
```

### 9.3 Leadership Report Generation

```mermaid
sequenceDiagram
    participant SL as Sector Leader
    participant CF as CloudFront
    participant APIGW as API Gateway
    participant Lambda as def-api-handler
    participant SFN as Step Functions - def-report-generator
    participant AIProxy as def-ai-proxy
    participant Bedrock as AWS Bedrock
    participant DDB as DynamoDB
    participant SNS as SNS - def-notifications

    SL->>CF: POST /api/v1/leadership/reports/generate
    note over SL: sectorId = digital-health and reportMonth = 2026-04
    CF->>APIGW: Proxy
    APIGW->>Lambda: Invoke with JWT
    Lambda->>Lambda: Validate JWT - SectorLeader for digital-health sector
    Lambda->>DDB: PutItem REPORT#rep-2026-04-01 - status Generating
    Lambda->>SFN: StartExecution - pass reportId and sectorId
    Lambda-->>SL: 202 Accepted - reportId for status polling

    SFN->>Lambda: Step 1 - Gather projects
    Lambda->>DDB: Query GSI1PK = SECTOR#digital-health - all project metadata with scores
    DDB-->>Lambda: 18 projects with latest pillar scores and ragStatus

    SFN->>Lambda: Step 2 - Gather critical RAIDD items
    Lambda->>DDB: Query GSI2PK = RAIDD_STATUS#Active - filter by sector project IDs
    DDB-->>Lambda: Critical and High severity RAIDD items

    SFN->>Lambda: Step 3 - Gather overdue actions
    Lambda->>DDB: Query GSI1PK = ENTITY_TYPE#ACTION - filter dueDate past and status not Closed
    DDB-->>Lambda: Overdue action list with owners

    SFN->>AIProxy: Step 4 - Generate executive summary
    AIProxy->>Bedrock: InvokeModel - executive summary prompt with aggregated data
    Bedrock-->>AIProxy: One-paragraph executive summary
    AIProxy-->>SFN: Summary text

    SFN->>Lambda: Step 5 - Assemble and store report
    Lambda->>DDB: UpdateItem REPORT#rep-2026-04-01 - status Ready - all sections populated
    Lambda->>SNS: Publish notification - report ready for SL review
    SNS-->>SL: Email or Slack notification

    SL->>CF: GET /api/v1/leadership/reports/rep-2026-04-01
    CF->>APIGW: Proxy
    APIGW->>Lambda: Invoke
    Lambda->>DDB: GetItem REPORT#rep-2026-04-01 SK=METADATA
    DDB-->>Lambda: Full report JSON
    Lambda-->>SL: 200 OK - full leadership report rendered in browser
```

---

## 10. Deployment Topology

### 10.1 Environment Summary

| Environment | Trigger | CDK Stack | Hosting | Notes |
|-------------|---------|-----------|---------|-------|
| **Local Dev** | `npm run dev` | — | Vite dev server on localhost:5173 | Mock data only — no AWS calls; Cognito bypassed with demo user context |
| **Staging** | Push to `main` branch | `DefStagingStack` | S3 + CloudFront | Auto-deployed via GitHub Actions; pilot sector seed data loaded post-deploy |
| **Production** | Release tag `v*.*.*` + manual approval | `DefProdStack` | S3 + CloudFront | Manual approval gate in GitHub Actions; no test/seed data; custom domain required |

### 10.2 GitHub Actions Secrets Required

| Secret Name | Purpose |
|-------------|---------|
| `AWS_ACCESS_KEY_ID` | IAM access key for GitHub Actions deploy user (or use OIDC role ARN) |
| `AWS_SECRET_ACCESS_KEY` | IAM secret key — replace with OIDC federation for production |
| `AWS_ACCOUNT_ID` | Target AWS account number for CDK bootstrap |
| `CF_STAGING_DISTRIBUTION_ID` | CloudFront staging distribution ID for cache invalidation |
| `CF_PROD_DISTRIBUTION_ID` | CloudFront production distribution ID for cache invalidation |

> **Recommended:** Migrate to GitHub Actions OIDC federation before production go-live. This eliminates long-lived static credentials and uses short-lived tokens scoped to the specific repository and branch.

### 10.3 Observability Configuration

| Signal | Tool | Staging Retention | Production Retention |
|--------|------|-------------------|----------------------|
| Application logs | CloudWatch Logs — structured JSON per request | 30 days | 1 year |
| Distributed traces | AWS X-Ray — Lambda + DynamoDB subsegments | 30 days | 30 days |
| Metrics | CloudWatch Metrics — Lambda error rate, duration, DDB consumed capacity | 15 months | 15 months |
| Alarms | CloudWatch Alarms → SNS → Slack | Lambda error rate > 1%; DDB throttling; AI proxy timeout rate > 5% | Same + PagerDuty for Sev1 |
| Cost anomalies | AWS Cost Anomaly Detection | Alert to ops Slack channel | Alert to FinOps and delivery lead |

---

## 11. ADR-001 — Single-Table vs Multi-Table DynamoDB

**Date:** April 2026
**Status:** Accepted
**Deciders:** Solution Architect, Tech Lead
**Review Date:** When production traffic exceeds 10,000 operations/day or RAIDD items exceed 50,000 across all projects

### Context

The DEF platform manages multiple entity types: Projects, PillarScores, RAIDD items (and their History sub-items), AuditSubmissions, AuditQuestions, LeadershipReports, LeadershipActions, Users, and AppConfig. DynamoDB offers both single-table (all entities in one table) and multi-table (one table per entity type or logical grouping) design approaches.

### Decision

A **single-table design** is used for the MVP, following the same pattern as the UHN EAF QI Dashboards baseline. All entity types share one table (`def-{stage}-table`), distinguished by namespaced `PK` prefixes and an `entityType` attribute. Three GSIs cover all required access patterns.

**Rationale:**
- Mirrors QI Dashboards baseline, reducing engineering onboarding and code complexity.
- Enables efficient composite queries: all pillar scores for a project are fetched in a single `Query(PK = PROJECT#def-001, begins_with(SK, "SCORE#"))` call.
- On-demand billing means no per-table capacity planning is required at MVP scale.
- PITR is enabled per the production data recovery requirement.

**When to migrate to multi-table (post-MVP):**
- When audit submissions scale to millions of records per year and require independent TTL (e.g. 7-year contract retention for project data vs 30-day config audit expiry).
- When DynamoDB Streams processing diverges per entity type (e.g. real-time score recalculation on RAIDD updates vs batch archival for audit submissions).
- When different product teams require independent IAM policies scoped to specific entity types.
- When RAIDD item history volume reaches multi-GB scale and benefits from dedicated provisioned capacity.

---

## 12. ADR-002 — AWS Bedrock for AI Augmentation

**Date:** April 2026
**Status:** Accepted
**Deciders:** Solution Architect, Tech Lead, Delivery Excellence Product Lead
**Review Date:** 6 months post-launch or when AI usage cost exceeds £500/month

### Context

The DEF RAIDD tool and leadership reporting require AI capabilities: natural language classification, severity assessment, semantic deduplication, executive summary generation, and a conversational assistant. Options evaluated: OpenAI API (direct), Azure OpenAI Service, AWS Bedrock, self-hosted open-weight models on EC2/ECS.

### Decision

**AWS Bedrock with Claude 3 Sonnet** is selected for all AI augmentation features.

**Rationale:**
- **Data residency**: Bedrock processes data within `eu-west-2` (London) — critical for commercially sensitive delivery data. No data crosses to US regions.
- **No model training on customer data**: AWS contractually commits that input/output data is not used to train foundation models.
- **IAM-native access**: Bedrock access controlled via IAM `bedrock:InvokeModel` policy — no external API keys required; aligns with least-privilege model.
- **Billing consolidation**: Pay-per-use pricing on the existing Kainos AWS bill; no separate vendor contract or legal review required for MVP.
- **Structured JSON output**: Claude 3 Sonnet has strong instruction-following for structured JSON response tasks (RAIDD triage classification, severity scoring).
- **AWS ecosystem integration**: Bedrock integrates natively with Lambda, CloudWatch, and X-Ray — observable and auditable without additional tooling.

**Constraints and mitigations:**
- Bedrock model availability in `eu-west-2` must be confirmed and model access requested in the AWS console before the first deployment.
- If Claude 3 Sonnet is not available in `eu-west-2` at launch time, use `us-east-1` as temporary fallback with a Data Transfer Impact Assessment documented and signed off by the responsible commercial director.
- Bedrock latency for longer prompts (executive summary generation) may exceed 30 seconds; the AI proxy Lambda has a 120-second timeout and the Step Functions integration is used for async report generation to avoid blocking the user.
