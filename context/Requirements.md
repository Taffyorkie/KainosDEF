# DEF — Requirements Summary

Extracted from `PROJECT_KICKSTART.md`. This document summarises the key functional and non-functional requirements for the Kainos Delivery Excellence Framework MVP.

---

## MVP Scope (Phase 1)

| # | Requirement | Priority | Notes |
|---|-------------|----------|-------|
| 1 | Project index — register of all in-flight projects with metadata (owner, account, status) | Must | |
| 2 | DEF score engine for all 9 pillars — monthly self-audit input | Must | |
| 3 | RAIDD register (create/read/update/link to project) | Must | |
| 4 | AI-suggested RAIDD classification and severity (explainable) | Must | Demo mode in prototype |
| 5 | Monthly self-audit form (12–20 key questions) and basic scoring | Must | |
| 6 | Sector Leadership Report (in-app view) with top at-risk projects | Must | |
| 7 | Action tracker — track actions from RAIDD escalations with owners and due dates | Must | |
| 8 | Manual financial inputs and basic commercial snapshot | Must | Manual entry for MVP |
| 9 | Authentication + RBAC (DM, Sector Leader, Account Manager, PMO, Admin roles) | Must | Demo auth for prototype |
| 10 | CI/CD pipeline (lint + tests + staging deploy) | Must | GitHub Actions |

---

## Deferred (Post-MVP)

- Full finance/ERP integration (automated margin and DSO)
- Full DORA metric plumbing across all repos and environments
- JIRA/GitHub integration for automated delivery signals
- Automated RAIDD extraction from meeting notes/Slack
- Palantir Foundry integration for advanced analytics
- Advanced AI: closed-loop remediation suggestions (automated playbooks)
- SSO enterprise integrations beyond demo auth

---

## Functional Requirements by Feature Area

### 1. Project Index

- List all active projects with: name, client, sector, DM, AM, RAG status, overall DEF score
- Filter by RAG status (Red/Amber/Green)
- Navigate to single project detail
- Show count of open RAIDD items and Critical items per project

### 2. DEF Score Engine

- 9 pillars, each scored 1–5
- Score calculated from self-audit answers (manual, MVP) + future integrations (post-MVP)
- Confidence band: Low/Medium/High based on data completeness and recency
- RAG thresholds: Green ≥ 4, Amber = 3, Red ≤ 2
- Previous month score stored for trend comparison

### 3. RAIDD Register

- Types: Risk, Assumption, Issue, Dependency, Decision
- Fields: ID, Type, Title, Description, Impact (1–5), Likelihood (Risks only), Severity (computed), Owner, Status, Priority, Mitigations, Created/Updated dates, Next review date
- Status workflow: New → Triage → Active → Monitoring → Resolved / Accepted
- Priority: Low / Medium / High / Critical
- AI suggestions: classification, severity, owner lookup, mitigation suggestions
- Link RAIDD items to project pillars
- Escalation: Critical items appear in Sector Leadership Report

### 4. Monthly Self-Audit

- One form per project per month
- Sections aligned to all 9 pillars
- Question types: Yes/No, Likert 1–5, Numeric, Free text
- Answers mapped to sub-dimension scores which roll up into pillar scores
- Completion tracked — incomplete audits reduce score confidence
- Historical audits stored and displayed

### 5. Sector Leadership Report

- Executive summary (auto-generated, AI-editable)
- Top at-risk projects with key metrics and RAIDD highlights
- Pillar heatmap by sector (roll-up of pillar RAGs)
- Commercial snapshot (top margin/forecast concerns)
- Action tracker: overdue/at-risk actions with owners
- Export to PDF (post-MVP target)

### 6. Action Tracker

- Actions created from RAIDD items or manually
- Fields: title, owner, due date, status (Not Started/In Progress/At Risk/Closed), evidence links, closure notes
- Automatic escalation: overdue actions surface to Sector Leader
- Weekly digest to Sector Leaders (post-MVP: via email/Slack)

### 7. AI Assistant

- In-context help for RAIDD triage, mitigation suggestions, report drafting
- Demo mode (simulated responses from app data)
- Live modes: OpenAI GPT-4o, Anthropic Claude (with API key)
- Guardrails: option to restrict to app data only
- Chat history within session (not persisted)

### 8. Authentication & RBAC

| Role | Access |
|------|--------|
| Delivery Manager | Assigned projects: audits, RAIDD, project detail |
| Sector Leader | All projects: portfolio, sector report, actions |
| Account Manager | Assigned projects: commercial view |
| PMO / Portfolio Lead | All projects: governance overview |
| Admin | System config, all projects |

---

## Non-Functional Requirements

| Category | Requirement |
|----------|-------------|
| **Performance** | P95 page response < 2s for portfolio and project dashboards |
| **Availability** | 99.9% SLA in production |
| **Security** | OFFICIAL classification compliant, MFA, RBAC, audit logging |
| **Accessibility** | WCAG 2.1 AA throughout |
| **Scalability** | Support Kainos full portfolio (hundreds of projects, thousands of RAIDD items) |
| **Data protection** | GDPR compliant for any staff/PII data; data minimisation |
| **Observability** | CloudWatch logs + metrics, X-Ray tracing, alerts for pipeline failures |
| **Encryption** | KMS at rest, TLS 1.2+ in transit |

---

## Acceptance Criteria (Phase 1 Complete)

1. DM can log in, view their project's DEF scores, and complete a monthly self-audit
2. DM can create, view, and update RAIDD items for their project
3. Sector Leader can view portfolio roll-up and identify Red/Critical projects
4. AI assistant can provide RAIDD triage suggestions in demo mode
5. Sector Leadership Report is viewable in-app with correct portfolio data
6. CI pipeline passes (lint + typecheck + unit tests ≥ 80% coverage) on every PR
7. App deploys successfully to QA via CDK deploy + S3 sync
