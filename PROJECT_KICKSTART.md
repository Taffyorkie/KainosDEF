# Kainos Delivery Excellence Framework (DEF) — PROJECT_KICKSTART

Document purpose: Establish the operational baseline, governance, product definition, scope, and acceptance criteria required to take the Kainos Delivery Excellence Framework (DEF) from concept to a working Minimum Viable Product (MVP). This file is the single source of truth for Product, Delivery and Architecture teams while the project moves into design and build.

Owners:
- Product Kickstarter (primary): Delivery Excellence Product Lead
- Product Owner: TBC (Kainos Delivery / Commercial Sponsor)
- Tech Lead: TBC

Date: 2026-04-09

---

## 1. Product Vision & Problem Statement

Vision
: "Enable Delivery Managers and Kainos leadership to consistently assess, govern and improve delivery outcomes across client engagements through a single, auditable, and actionable platform — the Delivery Excellence Framework (DEF)."

Problem Statement
: Kainos operates in a highly regulated, highly scrutinised public sector space. Delivery Managers (DMs) and Sector Leaders currently rely on fragmented spreadsheets, disparate PMIS/ERP systems, ad-hoc PowerPoint reporting and manual audit evidence to prove compliance, assess risk and demonstrate delivery health. This creates administrative overhead, inconsistent assessment quality, late identification of risk, and frustrated leadership who lack a single authoritative view.

DEF solves this by:
- consolidating project data (manual and system-integrated) into a single authoritative view;
- providing a structured, replicable framework to assess delivery health across defined pillars;
- embedding a RAIDD register that is AI-augmented for triage, deduplication and suggested mitigations;
- producing leadership-grade consolidated reports and an action-tracking mechanism to drive closure and accountability.

Business outcomes (why Kainos cares)
- Faster identification and resolution of delivery risk;
- Improved evidence for compliance and audit requests;
- Reduced DM administrative burden and better focus on remediation;
- Better account management and commercial outcomes through earlier identification of opportunity and issues.

---

## 2. Target Users & Personas

Primary user: Delivery Manager (DM)
Secondary: Sector Leader, Account Manager, Programme / Portfolio Lead

Persona 1 — Delivery Manager (Primary)
- Role: Lead day-to-day delivery for one or more client projects. Owns project health data and acts as primary author for monthly self-audits and RAIDD entries.
- Goals: Keep the project delivered to plan, reduce risks, maintain client satisfaction, pass compliance audits with minimal overhead.
- Pain points: Fragmented reporting, manual evidence collection, low visibility of aggregated portfolio risk, difficulty proving compliance to auditors.
- Success: Single place to update project status; auto-suggested mitigations for identified risks; reduction in time spent compiling leadership reports.

Persona 2 — Sector Leader
- Role: Oversees multiple projects across a sector, needs a roll-up view of portfolio health, exceptions and actions.
- Goals: Rapid oversight; prioritise escalations; identify common issues to drive organisational improvement.
- Pain points: Late signals, inconsistent data quality between projects, lack of traceability from issue -> action -> closure.
- Success: Dashboard with top risk projects, ability to drill into RAIDD items, track action closure rates and trend lines.

Persona 3 — Account Manager
- Role: Commercial owner of the account; interested in revenue, margin, opportunity and relationship health.
- Goals: Protect margin, spot upsell opportunities, maintain client satisfaction.
- Pain points: Finance and delivery data live in separate systems; slow visibility of commercial exposure.
- Success: Weekly snapshot of margin, forecast variance and healthy account relationships.

Persona 4 — Programme / Portfolio Lead / PMO
- Role: Aggregates governance across numerous projects, ensures standards and DoD are met, prepares reports for Executive Steering.
- Goals: Consistent application of standards, evidence trail for audits, timely escalations.
- Pain points: Manual consolidation across many artifacts, varying levels of rigour across project teams.
- Success: Lower manual effort to aggregate evidence, automated completeness checks, and faster audit responses.

---

## 3. The Kainos Delivery Excellence Framework (DEF) — Pillars (Detailed)

High level: Each pillar is scored to provide an at-a-glance RAG and a normalized 1–5 score. Scores are calculated from a mix of objective metrics, structured self-audit answers, RAIDD-derived analytics and external integrations.

Scoring summary (global rules)
- Scale: 1 (Critical/Very poor) — 5 (Exemplary)
- RAG: 1–2 = Red, 3 = Amber, 4–5 = Green
- Each pillar is composed of sub-dimensions weighted per pillar. The weighting is configurable but initial default is equal-weight per sub-dimension.
- Audit confidence: every score includes a confidence band (Low / Medium / High) driven by data completeness (manual vs integrated sources) and recency.

Pillar 1 — Staff Engagement & Morale
- Definition: Measures team wellbeing, retention risk, workload balance and engagement activities that influence delivery stability.
- Sub-dimensions (examples):
  1. Team engagement score (monthly pulse / anonymised survey)
  2. Attrition / retention risk (rolling 3–6 month view)
  3. Overtime / utilisation indicators (sustained > X% utilisation)
  4. Training / upskilling uptake
  5. Reported wellbeing flags (DM-entered qualitative notes)
  6. 1:1 frequency and management interventions
- Scoring: Numeric + confidence. Example: Engagement pulse average 1–5, Attrition rate thresholds mapped to a 1–5 score. Overall pillar score = weighted average.
- Data sources: HRIS (headcount/attrition), people analytics, anonymised survey results, timesheets, DM-entered events, staff retention dashboards.
- Best practices / references: CIPD / DDaT people practice, GDS guidance on team maturity, Agile team health checks.

Pillar 2 — Delivery to Plan
- Definition: Predictability and execution quality against agreed schedule, budget, and scope. Includes engineering & delivery performance metrics.
- Sub-dimensions:
  1. Schedule variance (forecast vs baseline)
  2. Cost variance (forecast vs actual)
  3. Quality (defect escape rate, severity counts)
  4. Feature delivery rate / progress against roadmap
  5. DORA metrics (Deployment Frequency; Lead Time for Changes; MTTR; Change Failure Rate)
  6. Sprint predictability / scope creep
- Scoring: Mix of normalized quantitative metrics (e.g., % variance mapped to 1–5) plus qualitative DM input where quantitative data missing.
- Data sources: JIRA/PMIS, GitHub/GitLab (commits/releases), CI/CD logs, test frameworks, timesheets, release notes, financial forecasts.
- Best practices / references: DORA, GDS Service Standard (performance measures), Agile delivery metrics.

Pillar 3 — Compliance
- Definition: Conformance to required standards, regulations and contractual obligations (GDS Service Standard, Cyber Essentials, ISO 27001, GDPR, WCAG, government security classification).
- Sub-dimensions:
  1. Service Standard mapping (does service meet required gates?)
  2. Security posture (vulnerabilities, penetration test results, Cyber Essentials status)
  3. Data protection and DPIAs
  4. Accessibility (WCAG compliance status)
  5. Contractual obligations and evidence capture
  6. Audit-readiness (evidence completeness)
- Scoring: Checklist pass rates, severity weighting for failed items. Example: % of mandatory controls met -> mapped to 1–5.
- Data sources: Security scan reports, audit evidence repository, compliance checklists (DM-entered), SAST/DAST tooling, accessibility audits.
- Best practices / references: GDS Service Standard, NCSC guidance, ISO 27001, WCAG 2.1 AA, Data Protection Act / GDPR.

Pillar 4 — Best Practice
- Definition: The degree to which recognised engineering, product and delivery practices are consistently followed.
- Sub-dimensions:
  1. CI/CD maturity and automation coverage
  2. Test automation & code coverage
  3. Code review and trunk policies
  4. Release & change management controls
  5. Product management / user research evidence
  6. Operational runbooks and SRE practices
- Scoring: Objective signals where possible (pipeline success rates, coverage %, PR lead times) and qualitative review for adoption of product practices.
- Data sources: Repositories, CI/CD metrics, code coverage tools, DM documentation, user research repositories.
- Best practices / references: DORA, TDD/BDD, ITIL 4 (where operational processes exist), APM Body of Knowledge, SAFe/LeSS guidelines as applicable.

Pillar 5 — Account Management
- Definition: Strength of client relationship, commercial health and opportunity development.
- Sub-dimensions:
  1. Client satisfaction / NPS signals
  2. Commercial status (margin, forecasted revenue, pipeline)
  3. Relationship cadence (regular account reviews)
  4. Escalations and remediation progress
  5. Contract health (extensions, variations, SLAs)
- Scoring: Mix of CRM data (quantitative) and DM/Account Manager qualitative assessments.
- Data sources: CRM (Salesforce/Lex), finance system, account plans, client feedback surveys.
- Best practices / references: Account management frameworks, product-led delivery insights, customer success models.

Pillar 6 — Value Add
- Definition: Demonstrated incremental value and innovation beyond contractual obligations (time saved, user impact, measurable outcomes).
- Sub-dimensions:
  1. Outcomes realised (measured KPI improvement)
  2. Innovations / efficiency gains
  3. Upsell / additional scope identified
  4. Case studies / client testimonials
  5. Time-to-value (how quickly benefits delivered)
- Scoring: Outcome-driven scoring combined with commercial signals.
- Data sources: Analytics, client feedback, finance, post-implementation reviews.
- Best practices / references: Outcome-driven product design (GDS outcome-focused guidance), OKR frameworks.

Pillar 7 — Social Value
- Definition: Delivery against social value commitments made in bids and contracts (local employment, apprenticeships, social outcomes, carbon commitments).
- Sub-dimensions:
  1. Social value commitments logged and tracked
  2. Delivery of measurable social outcomes
  3. Reporting to procurement (compliance)
  4. Community / supply chain engagement
- Scoring: % of commitments delivered and evidence completeness.
- Data sources: Contract commitments, HR records (apprenticeships), procurement systems, third-party reporting tools.
- Best practices / references: UK Social Value Model, Social Value Portal, ISO 20400 sustainable procurement.

Pillar 8 — Risk Management
- Definition: The proactive identification, scoring and mitigation of delivery-level risk — tied back to owners and actions.
- Sub-dimensions:
  1. Risk identification coverage (are key areas assessed?)
  2. Residual risk scoring (impact x likelihood)
  3. Mitigation plans and ownership
  4. Risk velocity and trend (increasing / decreasing)
  5. Dependency mapping and critical path exposure
- Scoring: Standardized risk scoring model (1–5 for impact and likelihood; severity = impact * likelihood) with RAG thresholds.
- Data sources: RAIDD register (primary), JIRA issues, project logs, stakeholder inputs.
- Best practices / references: ISO 31000, AXELOS risk management guidance, APM.

Pillar 9 — Commercial
- Definition: Financial performance of the project and commercial exposure.
- Sub-dimensions:
  1. Budget vs actual (variance)
  2. Margin performance and forecast
  3. Billing / invoicing health and DSO
  4. Forecast accuracy
  5. Contractual risk (penalties/SLAs)
- Scoring: Quantitative thresholds mapped to 1–5; flags for margin erosion or critical cash exposure.
- Data sources: Finance/ERP systems (SAP/Oracle/NetSuite), timesheets, account plans, forecasts.
- Best practices / references: Standard commercial controls, project accounting practice, CFO / PMO reporting templates.

---

## 4. RAIDD Tool Specification (AI-augmented)

Purpose: capture Risks, Assumptions, Issues, Dependencies and Decisions in a single traceable record linked to project artifacts and actions.

Core fields
- ID (auto)
- Type: Risk | Assumption | Issue | Dependency | Decision
- Title
- Description (rich text + attachments)
- Impact (Qualitative description)
- Impact score (1–5)
- Likelihood score (1–5) — for Risks
- Severity (computed)
- Owner (person/org)
- Status: New / Triage / Active / Monitoring / Resolved / Accepted
- Priority (Low/Medium/High/Critical)
- Mitigations / actions (linked action items)
- Linked projects/artifacts (JIRA issues, commits, documents)
- Created by / dates / last updated
- Review cadence / next review date

Workflow
1. Create (DM or automated ingestion)
2. AI Triage: NLP analysis to suggest classification, severity, dedupe against existing RAIDD items, and suggest owners/mitigations.
3. Owner triage: owner confirms or adjusts severity and mitigation plan.
4. Action assignment: create actions linked to mitigation with owners and due dates.
5. Monitor/Close: periodic review until closed; automatic reminders and escalation if overdue.

AI augmentation features
- Auto-classification: identify whether an entry is Risk/Issue/Decision etc.
- Deduplication and similarity search using semantic embeddings.
- Suggested mitigations and owner lookup (based on historical patterns and playbooks).
- Auto-summarise long threads into short executive notes for Sector Leadership Report.
- Extract RAIDD candidates from meeting notes, Slack/Teams, and JIRA comments (opt-in integrations).

Security & governance
- RAIDD entries are auditable. All changes are versioned. Sensitive PII must be redacted and follows DPA/GDPR policy.

Acceptance criteria (MVP)
- Create/read/update RAIDD items
- AI-suggested classification and severity (explainable suggestions)
- Link RAIDD items to projects and create actions
- Escalation for Critical items to Sector Leader

---

## 5. Sector Leadership Report Specification

Purpose: a leadership-ready consolidated view of portfolio health, exceptions and actions produced monthly (with ad-hoc triggers for critical events).

Core contents
- Executive summary (one paragraph): overall portfolio RAG, number of Red projects, top escalation items.
- Top 10 at-risk projects with key metrics and recommended actions.
- Pillar heatmap by sector (roll-up of pillar RAGs)
- RAIDD highlights: Critical risks & unresolved decisions
- Commercial snapshot: top margin/forecast concerns
- Actions dashboard: overdue/at-risk actions with owners and due dates
- Trend charts: score trends (90/180 days), DORA trends, issue resolution times

Triggers for escalation (ad-hoc report generation)
- Any project with a critical RAIDD severity (e.g., severity >= 16 on 1–25 scale)
- Commercial breach: projected margin < contract floor, or cost overrun > X%
- Compliance failure: failed mandatory control or failed security/audit gate

Action tracking
- All actions surfaced in the leadership report must be tracked as first-class entities with:
  - owner
  - due date
  - status (Not started, In progress, At risk, Closed)
  - links to evidence
- Automatic notifications: Slack/Teams/email to owners + weekly digest to Sector Leaders
- Escalation policy: actions overdue by N working days escalate to Sector Leader; critical actions escalate immediately.

---

## 6. Monthly Project Self-Audit Specification

Purpose: structured monthly questionnaire that Delivery Managers complete to refresh pillar scores and capture evidence.

Structure & scoring
- Sections aligned to pillars. Each question maps to a sub-dimension.
- Question types: Yes/No, Multiple choice, Numeric entry, Free text, Evidence upload.
- Each answer maps to a 1–5 score and an evidence confidence flag. The section score is calculated as weighted average.
- Completion threshold: a project self-audit is required monthly. Incomplete audits decrease the confidence for pillar scores.

Example questions (short list)
- Staff Engagement: "Has the team completed the monthly pulse survey this month?" (Y/N). "Is there a current retention risk flagged?" (Y/N + text)
- Delivery to Plan: "Are we forecasting to deliver the agreed scope for the next milestone within schedule?" (Likert 1–5). "Number of Sev1/Sev2 defects in the last month?" (numeric)
- Compliance: "Has an accessibility audit been completed for the last release?" (Y/N). "Are all critical security vulnerabilities remediated?" (Y/N)
- RAIDD: "Are there any new critical risks since the last audit?" (Y/N + link to RAIDD)

How audit feeds into DEF scores
- Answers map to sub-dimension scores which then roll up into pillar scores. Where integrated data exists (e.g., pipeline metrics), audit answers are reconciled with system data.
- The system stores historical audits to show trend and to support audit evidence requests.

---

## 7. Data Architecture Overview (High level)

Data categories
- Manually entered: Self-audit answers, DM/owner comments, RAIDD free-text entries, manual financial adjustments.
- System-integrated: JIRA/PMIS data (issues, sprints), GitHub/GitLab (commits/releases), CI/CD (builds/deploys), finance/ERP (costs, margins), HRIS (headcount/attrition), CRM (account data).
- AI-derived: semantic clusters and suggested mitigations from RAIDD NLP, sentiment from free text, anomaly detection on metrics.

Ingestion & storage
- Ingest connectors (batch and streaming) for system-integrated sources into a raw landing area (S3). ETL/Lambda functions normalise data into canonical schemas.
- Operational store: DynamoDB for real-time lookup (project index, RAIDD items, actions).
- Analytical store: Redshift/Glue or Palantir Foundry (future) for aggregated analytics and leadership reports.
- Artifacts/evidence: S3 with strict access controls and audit logs.

Processing & transformation
- AWS Lambda + Step Functions for orchestration of ingestion and score calculation.
- Score engine implemented in a stateless service (Lambda or container) that computes normalized pillar scores and confidence bands.

Security & governance
- Encryption at rest (KMS) and in transit (TLS). RBAC and fine-grained IAM policies. Audit logging (CloudTrail). Data residency: UK data centres where required.
- Data retention policies: project data kept for contractual period + 6 years (default); RAIDD and audit artifacts retention policy to be defined in collaboration with legal/commercial.

Privacy
- Minimise PII capture; where PII is present, ensure lawful basis and retention rules under GDPR. Use anonymisation/pseudonymisation for staff surveys.

---

## 8. MVP Scope (Minimum Viable Product)

Core must-haves (MVP — deliver immediate value)
1. Project index: register of all in-flight projects with metadata (owner, account, status)
2. DEF score engine for a subset of pillars (Delivery to Plan, Risk Management, Compliance, RAIDD and Staff Engagement basic)
3. Basic RAIDD register (create/read/update/link to project) with AI-suggested classification (explainable) and action creation
4. Monthly Self-Audit form (12–20 key questions covering the pillars above) and basic scoring
5. Sector Leadership Report (monthly PDF/email and in-app view) with top 10 at-risk projects and action tracker
6. Manual financial inputs and basic commercial snapshot (manual entry for MVP)
7. Authentication + basic RBAC (DM, Sector Leader, Account Manager roles)
8. Basic CI/CD + unit tests + linting + staging deployment

Deferred (post-MVP)
- Full finance/ERP integration (automated margin and DSO)
- Full DORA metric plumbing across all repos and environments
- Automated extraction from meeting notes/Slack for RAIDD ingestion (opt-in)
- Palantir Foundry integration and advanced analytics
- Advanced AI features: closed-loop remediation suggestions (automated playbooks)
- SSO enterprise integrations beyond basic authentication

---

## 9. Non-Functional Requirements (NFRs)

Performance & availability
- Target: 95th percentile page response < 2s for common dashboards. SLA: 99.9% availability for the service in production.

Security & compliance
- Meet contract & data classification requirements (e.g., OFFICIAL / OFFICIAL-SENSITIVE where applicable). Follow NCSC guidance and ensure penetration testing before PROD.
- Encryption at rest (KMS) and in transit (TLS 1.2+). MFA for all interactive logins. Role-based access control with least privilege.
- Audit logging for user activity and data changes. Retention policies per legal requirements.

Accessibility
- WCAG 2.1 AA compliance as default requirement. Kainos Design System to be used for components and spacing.

Scalability
- System must scale to support the full Kainos delivery portfolio (hundreds of projects) and thousands of RAIDD items. Use serverless or autoscaled compute.

Observability
- Centralised logs (CloudWatch), metrics (Prometheus or CloudWatch Metrics) and distributed tracing (X-Ray). Alerts for pipeline failures and data ingestion issues.

Data protection
- GDPR compliance and DPIA for data processing that involves staff or citizen personal data. Data minimisation principle.

---

## 10. Technology Stack Assumptions

- Front-end: React (Vite + TypeScript) + Tailwind CSS + Kainos Design System
- Back-end: AWS Lambda (Node/Python) for API and score engine
- Infrastructure: AWS CDK for IaC; hosting via S3 + CloudFront
- Storage: DynamoDB for operational store, S3 for artifacts; Redshift / Foundry for analytics (future)
- Auth: Cognito or OIDC enterprise SSO with RBAC
- CI/CD: GitHub Actions (or CodePipeline) — pipelines to run lint/test and deploy to staging
- Observability: CloudWatch + X-Ray, optional Prometheus/Grafana for metrics
- Database patterns & infra match the QI Dashboards baseline (see repo) to speed onboarding

Future: enable Palantir Foundry integration for advanced analytics and governed lineage when funding & procurement allow.

---

## 11. Success Metrics (KPIs)

Adoption & Usage
- % of active Delivery Managers using the platform monthly (target: 70% in first 6 months)
- % of projects onboarded within 90 days (target: 80%)

Quality & Risk
- Median time from RAIDD creation to assigned owner < 48 hours
- % of Critical Risks resolved or on an active mitigation plan within 30 days

Operational efficiency
- Reduction in hours spent by DMs preparing leadership packs (baseline to be measured) — target 50% reduction for templated reporting work

Delivery outcomes
- Improvement in Delivery-to-Plan predictability (reduce schedule variance by X%)

Business outcomes
- Increase in early-identified upsell opportunities (tracked as pipeline value)

Data quality
- Self-audit completion rate per project per month > 85%

---

## Ways of Working (WoW), Branching Strategy & Engineering Standards

Ceremonies
- Sprint cadence: 2-week sprints (default) with Sprint Planning, Show & Tell / Demo and Retrospective each sprint.
- Weekly squad sync (30 mins) for blockers and prioritisation.
- Monthly Leadership Review to review Sector Leadership Report.

Definition of Done (DoD)
- Code builds and lints cleanly
- Unit tests meet >= 80% coverage for new code (or agreed scope)
- Code reviewed and approved by at least one peer
- Documentation updated (README, API contract)
- Deployed to Staging and smoke-tested

Branching strategy
- Trunk-based development: main/trunk branch is always releasable.
- Feature branches short-lived: naming convention feature/<ticket>-short-desc or fix/<ticket>-short-desc
- PR requirements: passing CI, at least one approving review, resolve merge conflicts, linked ticket.

Commit messaging
- Conventional Commits (feat:, fix:, docs:, chore:, refactor:, test:)

Testing expectations
- TDD/BDD encouraged for new features. Unit tests for logic and integration tests for end-to-end flows.

Tooling & Integrations
- Primary backlog: Jira (preferred) or GitHub Issues if Jira isn’t available. Link PRs to Jira tickets.
- CI/CD: GitHub Actions pipelines to run lint/test and deploy. Deploy to Staging on merge to main; deploy to Prod via release workflow with manual approval.
- Notifications: Slack channel for deployments and critical RAIDD escalations.

---

## Operational Checklist & Next Steps (Phase 3 — Repo Initialization)

Pre-build
1. Confirm Product Owner and Tech Lead
2. Confirm backlog location (Jira project key / GitHub Project)
3. Confirm SSO / Auth provider and environment accounts

Repo & infra bootstrap (commands to run after approval)
- Initialise git repo (if not present)
- Create .gitignore, README, /src, /docs, /tests, /infra scaffolding (follow QI Dashboards baseline)
- Create CI baseline (.github/workflows/ci.yml) which runs lint + unit tests on PR

Acceptance for Phase 3
- MVP feature set (see section 8) scoped to a single sector with 10–20 pilot projects

---

## Risks, Dependencies & Blockers (Day 0)

- Data access to HR/Finance/CRM: procurement and legal approvals may be required to integrate systems.
- Enterprise SSO and org-wide integration timelines can block user onboarding.
- AI augmentation requires careful review for bias and explainability; privacy controls must be in place.

---

## Appendix A — Example Monthly Audit Questions (abbreviated)

- Delivery to Plan: "On a scale of 1–5, how confident are you that the next major milestone will ship on time?" (1–5)
- Compliance: "Have all High/Medium security findings from the last scan been triaged and appropriately mitigated?" (Y/N + list)
- Staff Engagement: "Has a team pulse survey been completed this month?" (Y/N). "Any retention risks?" (free text)
- RAIDD: "List any new Dependencies which, if not mitigated, will cause >2 week delay." (free text + link)

---

## Appendix B — Glossary

- DM: Delivery Manager
- RAIDD: Risks, Assumptions, Issues, Dependencies, Decisions
- RAG: Red / Amber / Green
- DORA: DevOps Research and Assessment (key engineering performance metrics)

---

This PROJECT_KICKSTART document is intentionally prescriptive but configurable. The objective of the Kickstarter phase is to confirm scope, owners, data access, and confirm the MVP pilot sector and projects so the Architect and implementation teams can begin design and build.

Generated by: Product Kickstarter — Kainos DEF

