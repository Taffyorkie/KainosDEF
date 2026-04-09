# Kainos Delivery Excellence Framework (DEF)

> **Delivery assurance and governance for Kainos digital transformation projects**  
> Built on React 18 + TypeScript + Vite + Tailwind CSS + AWS CDK

![Build Status](https://img.shields.io/github/actions/workflow/status/kainos-org/kainos-def/ci.yml?label=Build&style=flat-square)
![Tests](https://img.shields.io/badge/Tests-161%20passing-22c55e?style=flat-square)
![License](https://img.shields.io/badge/Licence-Internal%20Only-1A1A2E?style=flat-square)
![Node Version](https://img.shields.io/badge/Node-20-brightgreen?style=flat-square)

---

## Overview

The **Kainos Delivery Excellence Framework (DEF)** is a delivery governance and assurance platform built for Kainos Delivery Managers, Sector Leaders, and account leadership. It provides a single, auditable, and actionable view of delivery health across client engagements — replacing fragmented spreadsheets, ad-hoc PowerPoint packs, and manual evidence collection with a structured, AI-augmented platform that drives accountability and earlier risk identification.

DEF assesses each project against **nine structured pillars** — from Staff Engagement and Delivery to Plan through to Commercial health and Social Value. Each pillar is scored 1–5 with a RAG status and confidence band, derived from a combination of structured monthly self-audits, integrated system metrics, and AI-synthesised signals. Scores aggregate into a portfolio-level view that Sector Leaders can interrogate in real time and use to generate monthly leadership-grade reports.

At its core, DEF also hosts a **RAIDD register** (Risks, Assumptions, Issues, Dependencies, Decisions) that is AI-augmented for triage, deduplication, and suggested mitigations using AWS Bedrock (Claude). All audit evidence, RAIDD entries, actions, and score history are versioned and retained to support compliance and audit requests with minimal manual overhead.

### Key Capabilities

- **Framework scoring** — nine-pillar DEF assessment with normalized 1–5 scores, RAG bands, and confidence indicators per project
- **RAIDD management** — AI-assisted classification, severity scoring, deduplication, mitigation suggestions, and action tracking
- **Monthly self-audit capture** — structured questionnaire aligned to pillar sub-dimensions; evidence uploaded and stored on S3
- **Sector leadership reporting** — consolidated portfolio heatmap, top-risk projects, action tracker, and executive summary generated asynchronously via AWS Step Functions
- **AI insights** — AWS Bedrock (Claude 3 Sonnet) for RAIDD triage, insight generation, and executive summary drafting via an in-app AI chat interface
- **Role-based access control** — Delivery Manager, Sector Leader, and Admin personas with scoped views and edit permissions

---

## The DEF Framework

Each project is assessed against nine pillars. Every pillar is scored on a **1–5 scale** (1 = Critical, 5 = Exemplary) with a RAG threshold (Red ≤ 2, Amber = 3, Green ≥ 4). Scores are calculated from sub-dimension metrics, self-audit answers, and integrated system data, and include a **confidence band** (Low / Medium / High) driven by data completeness and recency.

| Pillar | What It Measures |
|--------|-----------------|
| **1 · Staff Engagement & Morale** | Team wellbeing, morale, utilisation balance, attrition risk, and 1:1 / engagement activity |
| **2 · Delivery to Plan** | Schedule and cost variance, defect quality, feature delivery rate, DORA metrics, and sprint predictability |
| **3 · Compliance** | GDS Service Standard conformance, security posture (Cyber Essentials, pen test), WCAG accessibility, GDPR/DPIA, and audit-readiness |
| **4 · Best Practice** | CI/CD maturity, test automation coverage, code review policy, release controls, and SRE / operational runbooks |
| **5 · Account Management** | Client satisfaction and NPS signals, commercial health, relationship cadence, escalations, and contract SLA health |
| **6 · Value Add** | Outcomes realised against KPIs, innovations and efficiency gains, upsell opportunities identified, and time-to-value |
| **7 · Social Value** | Delivery against social value commitments (local employment, apprenticeships, carbon), reporting to procurement, and supply chain engagement |
| **8 · Risk Management** | Risk identification coverage, residual risk scoring (impact × likelihood), mitigation plans, risk velocity, and dependency mapping |
| **9 · Commercial** | Budget vs actual variance, margin performance and forecast, billing/invoicing health, forecast accuracy, and contractual exposure |

> Full pillar definitions, sub-dimensions, and scoring rules are documented in [`PROJECT_KICKSTART.md`](PROJECT_KICKSTART.md).

---

## Architecture

### Technology Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | React 18, TypeScript (strict), Vite 5, Tailwind CSS v3, Kainos Design System tokens |
| **Frontend hosting** | Amazon S3 (private) + Amazon CloudFront (CDN + WAF) |
| **API layer** | Amazon API Gateway HTTP API v2 |
| **Backend logic** | AWS Lambda — `def-api-handler` (Node 20, TypeScript/esbuild) |
| **Score calculation** | AWS Lambda — `def-score-engine` (stateless scoring service) |
| **AI augmentation** | AWS Lambda — `def-ai-proxy` → AWS Bedrock (Claude 3 Sonnet, `eu-west-2`) |
| **Async orchestration** | AWS Step Functions (leadership report generation) |
| **Operational data** | Amazon DynamoDB — single-table design, PAY_PER_REQUEST, KMS-encrypted |
| **Evidence store** | Amazon S3 (dedicated artifacts bucket, KMS-encrypted, versioning on) |
| **Authentication** | Amazon Cognito User Pool + OIDC App Client (PKCE flow, MFA required) |
| **Infrastructure as code** | AWS CDK v2 (TypeScript) — `DefStack` |
| **CI/CD** | GitHub Actions |
| **Observability** | CloudWatch Logs + Metrics + AWS X-Ray |
| **Region** | `eu-west-2` (London) — all data remains within the UK |

### High-Level Topology

```
Browser → AWS WAF → CloudFront
                        ├── Origin A: S3 (React SPA via OAC)
                        └── Origin B: /api/* → API Gateway → Lambda (def-api-handler)
                                                                  ├── DynamoDB (operational data)
                                                                  ├── Lambda (def-score-engine)
                                                                  ├── Lambda (def-ai-proxy) → Bedrock
                                                                  ├── Step Functions (report generation)
                                                                  └── S3 Artifacts (presigned URLs)
```

For the full architecture, including component diagrams, authentication model, security-in-depth, data flows, CDK stack details, and ADRs, see [`docs/architecture/ARCHITECTURE.md`](docs/architecture/ARCHITECTURE.md).

---

## Getting Started

### Prerequisites

- **Node.js 20** — use [`nvm`](https://github.com/nvm-sh/nvm): `nvm use 20` (`.nvmrc` pins the version)
- **AWS CLI** configured with credentials that have access to the target account and region (`eu-west-2`)
- **AWS CDK v2** installed globally: `npm install -g aws-cdk`

### Local Development

```bash
# Clone and install
git clone <repo-url>
cd kainos-def

# Activate pinned Node version
nvm use 20

# Install dependencies
npm install

# Start the development server
npm run dev
# App available at http://localhost:5174
```

> **Port note:** The dev server runs on `5174` (configured in `vite.config.ts`). If the port is already in use, Vite will auto-increment — check the terminal output.

### Demo Login

The Login page provides **one-click demo access** — no password is required. Simply click the role button to authenticate instantly with pre-seeded mock data.

| Role | What They Can See & Do |
|------|------------------------|
| **Delivery Manager** | View and edit their own projects, submit monthly self-audits, create and manage RAIDD entries, track actions on their projects |
| **Sector Leader** | Read-only view of all projects in the portfolio, generate sector leadership reports, create leadership-level actions, drill into RAIDD items across the portfolio |
| **Admin** | Full access — all Delivery Manager and Sector Leader capabilities plus user management, system configuration, pillar weighting, and scoring threshold configuration |

> **Production:** Authentication will use **Amazon Cognito** with MFA enforced for all interactive logins. See the authentication section of [`docs/architecture/ARCHITECTURE.md`](docs/architecture/ARCHITECTURE.md) for the full RBAC model.

---

## Available Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start local Vite development server on `http://localhost:5174` |
| `npm run build` | TypeScript compile (`tsc`) + Vite production build → `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | ESLint check — zero-warnings policy enforced |
| `npm run format` | Prettier — format all `src/` TypeScript and CSS files |
| `npm run format:check` | Prettier dry-run (used in CI) |
| `npm run test` | Run unit tests with Vitest (watch mode) |
| `npm run test:coverage` | Generate V8 coverage report (`coverage/`) |
| `npm run test:e2e` | Run Playwright E2E tests (requires dev server running) |
| `npm run test:e2e:ui` | Playwright interactive UI mode for test authoring |
| `npm run test:e2e:report` | Open the last Playwright HTML report |

---

## Project Structure

```
kainos-def/
├── src/
│   ├── App.tsx                    # Root router, auth guards, context providers
│   ├── index.css                  # Global styles and Kainos Design System tokens
│   ├── components/                # Reusable UI components
│   │   ├── layout/
│   │   │   ├── KainosHeader.tsx   # Kainos-branded navigation header
│   │   │   └── PageLayout.tsx     # Shell layout with header and main content
│   │   └── ui/
│   │       ├── AIPanel.tsx        # Inline AI suggestion / triage panel
│   │       ├── PillarCard.tsx     # DEF pillar summary card with RAG and score
│   │       ├── RAIDDItem.tsx      # RAIDD register row/card with status badge
│   │       ├── StatusBadge.tsx    # RAG and status badge component
│   │       └── TrendIndicator.tsx # Score trend arrow with delta display
│   ├── context/                   # React context providers
│   │   ├── AIContext.tsx          # AI chat and triage state
│   │   ├── AppConfigContext.tsx   # Global config: pillars, thresholds, branding
│   │   └── AuthContext.tsx        # Authentication state and demo login/logout
│   ├── data/
│   │   ├── demoUsers.ts           # Demo user definitions (DM, Sector Leader, Admin)
│   │   └── mockData.ts            # Seed data, types, and scoring logic for demo/wireframe
│   ├── hooks/
│   │   └── useApi.ts              # Custom hook for API service calls with loading/error state
│   ├── pages/                     # Page components (one per route)
│   │   ├── ActionTracker.tsx      # Leadership action tracking and closure
│   │   ├── Admin.tsx              # Admin panel — config, users, thresholds
│   │   ├── AIChat.tsx             # AI assistant chat interface (Bedrock)
│   │   ├── AuditCapture.tsx       # Monthly self-audit questionnaire and submission
│   │   ├── Login.tsx              # Demo login page with role quick-access
│   │   ├── PillarDetail.tsx       # Pillar drill-down: sub-dimensions, trend, evidence
│   │   ├── ProjectDetail.tsx      # Single project: all pillars, RAIDD, audit history
│   │   ├── ProjectIndex.tsx       # Portfolio view: all projects with RAG heatmap
│   │   ├── RAIDDManagement.tsx    # RAIDD register: create, triage, action, close
│   │   └── SectorReport.tsx       # Sector leadership consolidated report view
│   └── services/
│       └── api.ts                 # API service layer (switches mock ↔ real API via env flag)
├── infra/
│   ├── DEPLOY.md                  # Full deployment instructions
│   └── cdk/                       # AWS CDK infrastructure (TypeScript)
│       ├── bin/app.ts             # CDK app entry point
│       ├── lib/
│       │   ├── def-stack.ts       # Root stack — composes all constructs
│       │   ├── api.ts             # API Gateway + Lambda construct
│       │   ├── database.ts        # DynamoDB single-table construct
│       │   └── frontend.ts        # S3 + CloudFront + WAF construct
│       ├── functions/
│       │   └── api-handler/       # Lambda function handler (Node.js)
│       └── seed/                  # DynamoDB seed script and data
├── tests/
│   ├── unit/                      # Vitest unit tests
│   │   ├── components.test.tsx    # Component rendering tests
│   │   ├── mockData.test.ts       # Data integrity and type tests
│   │   └── scoring.test.ts        # DEF scoring logic tests
│   └── integration/               # Playwright E2E tests
│       ├── auth.e2e.ts            # Authentication flow tests
│       ├── audit.e2e.ts           # Audit capture flow tests
│       └── portfolio.e2e.ts       # Portfolio and project view tests
├── docs/
│   └── architecture/              # Architecture documentation and ADRs
├── context/                       # Project background and design system reference
├── PROJECT_KICKSTART.md           # Product vision, personas, pillar definitions, WoW
└── README.md                      # This file
```

---

## Infrastructure & Deployment

### AWS Infrastructure

The DEF infrastructure is defined as AWS CDK (TypeScript) and consists of a single **`DefStack`** that composes:

| Construct | AWS Resource | Purpose |
|-----------|-------------|---------|
| `FrontendConstruct` | S3 + CloudFront + WAF | Host and serve the React SPA globally |
| `ApiConstruct` | API Gateway v2 + Lambda (`def-api-handler`) | REST API routing and RBAC enforcement |
| `DatabaseConstruct` | DynamoDB (single-table) | Operational data store (projects, RAIDD, audits, scores) |

All resources are KMS-encrypted. The DynamoDB table and S3 artifact bucket use `RemovalPolicy.RETAIN` — they are **not** destroyed by `cdk destroy`.

> Full deployment instructions including IAM policy requirements, stack outputs, and seeding are in [`infra/DEPLOY.md`](infra/DEPLOY.md).

### Deploy to QA

```bash
# Install CDK dependencies
cd infra/cdk
npm ci

# Bootstrap the target account/region (first time only)
npx cdk bootstrap aws://{ACCOUNT_ID}/eu-west-2

# Synthesise and deploy
npx cdk synth DefStack
npx cdk deploy DefStack --context stage=qa
```

**Stack outputs after deploy:**

| Output | Description |
|--------|-------------|
| `DefFrontendUrl` | CloudFront URL (or custom domain) |
| `DefFrontendBucketName` | S3 bucket for frontend assets |
| `DefCFDistributionId` | CloudFront distribution ID |
| `DefApiUrl` | API Gateway invoke URL |
| `DefTableName` | DynamoDB table name |

### Seed DynamoDB

```bash
cd infra/cdk/seed
npm ci
node seed.js --table def-qa-table
```

### GitHub Actions CI/CD

Two workflows run automatically:

| Workflow | Trigger | Steps |
|----------|---------|-------|
| `ci.yml` | Every PR | ESLint, TypeScript type-check, Vitest unit tests |
| `deploy-qa.yml` | Push to `main` | Quality gate → CDK deploy → S3 sync → CloudFront invalidation → optional DynamoDB seed |

**Required GitHub Secrets:**

```
AWS_ACCESS_KEY_ID         IAM access key for the deploy user
AWS_SECRET_ACCESS_KEY     IAM secret key for the deploy user
CUSTOM_DOMAIN             (Optional) CloudFront custom domain
CERTIFICATE_ARN           (Optional) ACM certificate ARN (us-east-1)
SEED_DATABASE             Set to "true" to seed DynamoDB on next deploy
```

> A production deploy to `DefProdStack` requires a release tag (`v*`) and passes through a manual approval gate before deploying.

---

## Testing

### Unit Tests (Vitest)

```bash
# Run all unit tests in watch mode
npm run test

# Single run with coverage report
npm run test:coverage
```

The test suite covers:
- **`scoring.test.ts`** — DEF pillar scoring logic, sub-dimension weighting, RAG thresholds, and confidence band calculation
- **`components.test.tsx`** — React component rendering, prop variations, and accessibility attributes
- **`mockData.test.ts`** — Data integrity checks and TypeScript type conformance for all mock data

**Coverage requirements** (configured in [`vitest.config.ts`](vitest.config.ts)):

| Metric | Threshold |
|--------|-----------|
| Statements | 80% |
| Branches | 80% |
| Functions | 80% |
| Lines | 80% |

### E2E Tests (Playwright)

```bash
# Terminal 1 — start the dev server
npm run dev

# Terminal 2 — run E2E tests
npm run test:e2e

# Interactive UI mode (for test authoring)
npm run test:e2e:ui
```

The E2E suite covers:
- **`auth.e2e.ts`** — Demo login for all three roles, route guarding, session state
- **`audit.e2e.ts`** — Full monthly self-audit capture flow: form completion, validation, and submission
- **`portfolio.e2e.ts`** — Portfolio project index, project detail drill-down, pillar heatmap rendering

---

## Development Guidelines

### Branching Strategy

Trunk-based development — `main` is always releasable.

```
feature/<ticket>-short-description
fix/<ticket>-short-description
docs/<ticket>-short-description
chore/<ticket>-short-description
```

**Pull Request requirements:** passing CI (lint + type check + tests), at least one approving review, merge conflicts resolved, linked ticket reference.

### Commit Messages

[Conventional Commits](https://www.conventionalcommits.org/) format is required:

```
feat: add RAIDD severity auto-classification
fix: correct pillar score weighting for compliance sub-dimensions
docs: update deployment guide with bootstrap step
test: add scoring edge cases for boundary conditions
refactor: extract pillar score calculation into shared utility
```

### Code Style

- **ESLint + Prettier** — auto-formatted on save via [`.vscode/settings.json`](.vscode/settings.json); CI enforces zero ESLint warnings
- **TypeScript strict mode** — `strict: true` in [`tsconfig.json`](tsconfig.json); `any` types are not permitted
- **Functional components only** — no class components; hooks for all stateful logic
- **Component pattern** — props types defined inline or as named `interface`, co-located with the component file

### Data Layer

- **Mock data** — `src/data/mockData.ts` seeds all demo/wireframe data and contains core TypeScript type definitions
- **Real API** — `src/services/api.ts` is the API service layer; it switches between mock responses and live API calls based on the `VITE_USE_MOCK_API` environment variable (see [`.env.example`](.env.example))

### Definition of Done

A story is complete when:

- `npm run lint` exits with 0 warnings
- `tsc --noEmit` exits with 0 errors
- `npm run test -- --run` passes with no regressions
- Test coverage ≥ 80% across statements, branches, functions, and lines
- Code reviewed and approved by ≥ 1 peer
- Documentation updated (JSDoc, README, or `/docs` if behaviour changes)
- Deployed to Staging and smoke-tested

---

## Kainos Design System

DEF uses a set of Kainos brand colour tokens and CSS utilities, configured in [`tailwind.config.ts`](tailwind.config.ts) and defined in [`src/index.css`](src/index.css).

### Brand Colour Tokens

| Token | Hex | Usage |
|-------|-----|-------|
| **Navy** | `#1A1A2E` | Headers, primary surfaces, sidebar backgrounds |
| **Red** | `#E63946` | CTAs, primary accents, critical alerts |
| **Coral** | `#FF6B6B` | Secondary accents, hover states |
| **Light Grey** | `#F8F9FA` | Page backgrounds, card surfaces |

### RAG Colour System

| Status | Hex | Tailwind class |
|--------|-----|----------------|
| **Green** (score 4–5) | `#22c55e` | `.rag-green` |
| **Amber** (score 3) | `#f59e0b` | `.rag-amber` |
| **Red** (score 1–2) | `#ef4444` | `.rag-red` |

### CSS Utility Classes

| Class | Purpose |
|-------|---------|
| `.def-card` | Standard card surface with border, shadow, and padding |
| `.def-button` | Primary CTA button (Kainos Red) |
| `.def-button-secondary` | Secondary outlined button |
| `.def-table` | Styled data table with alternating row shading |
| `.rag-red` / `.rag-amber` / `.rag-green` | RAG background + text colour utilities |

> Full design system reference (typography, spacing, component variants, accessibility guidance): [`context/DesignSystem.md`](context/DesignSystem.md)

---

## Relationship to QI Dashboards

The DEF platform was built in parallel with the **UHN Nursing Excellence QI Dashboards** (`/Users/stephenwalker/QI Dashboards`) — a clinical-grade Quality Improvement dashboard built for University Hospitals Northamptonshire on the NHS Federated Data Platform.

DEF deliberately inherits the same architectural patterns, tooling choices, and engineering standards as the QI Dashboards project to maximise engineering familiarity and reuse:

- **Infrastructure** — identical CDK stack composition (S3 + CloudFront + API Gateway + Lambda + DynamoDB single-table design, `eu-west-2`)
- **Frontend toolchain** — React 18, Vite 5, TypeScript strict, Tailwind CSS, Vitest + Playwright
- **CI/CD** — same GitHub Actions pipeline structure (`ci.yml` + `deploy-qa.yml`)
- **Component patterns** — `PillarCard`, `StatusBadge`, `TrendIndicator`, and `PageLayout` are directly derived from the QI Dashboards component library, adapted for the Kainos brand
- **Ways of Working** — identical branching strategy, Conventional Commits, Definition of Done, and sprint ceremonies

This shared baseline means a developer familiar with one project can contribute to the other with minimal onboarding overhead.

---

## Roadmap (Phase 2)

The following capabilities are scoped for post-MVP delivery and tracked as deferred features in the product backlog:

- **AWS Cognito authentication** — replace demo auth with production-grade Cognito User Pool, MFA enforcement, and enterprise OIDC SSO
- **Financial system integrations** — automated margin, cost, and DSO data via CSV import and webhook connectors to SAP / Oracle / NetSuite
- **JIRA / GitHub DORA metrics integration** — automated ingestion of Deployment Frequency, Lead Time, MTTR, and Change Failure Rate from project tooling
- **AWS Bedrock AI (production)** — replace mock AI responses with live Claude 3 Sonnet calls for RAIDD triage, insight generation, and executive summary drafting
- **Palantir Foundry data platform integration** — governed data lineage, advanced analytics, and cross-portfolio aggregation using Foundry OSDK
- **Automated RAIDD ingestion** — opt-in extraction of RAIDD candidates from meeting notes, Slack/Teams messages, and JIRA comments via NLP
- **Mobile-responsive layout** — optimised views for tablet and mobile access (Sector Leader use case)
- **PDF report export** — generate and download Sector Leadership Reports as formatted PDFs
- **Notification and digest emails** — Slack/Teams/email notifications for action owners; weekly digest to Sector Leaders; escalation alerts for critical RAIDD items

---

## Contributing

1. **Fork** the repository and create a feature branch from `main` using the naming convention above
2. **Develop** your change with tests — TDD/BDD is encouraged for all new logic
3. **Ensure** `npm run lint`, `tsc --noEmit`, and `npm run test -- --run` all pass cleanly
4. **Open a PR** with a clear description linked to the relevant Jira ticket or GitHub issue
5. **Use Conventional Commits** for all commit messages
6. **Request a review** — at least one approving review is required before merge
7. **Do not commit** secrets or `.env` files — the CI pipeline checks against `.env.example`

Full ways of working, sprint ceremonies, and Definition of Done are documented in [`PROJECT_KICKSTART.md`](PROJECT_KICKSTART.md).

---

## Licence

© Kainos Group Ltd. Internal use only. Not for distribution.

---

*Generated: April 2026 · DEF v0.0.0 · AWS eu-west-2 (London)*
