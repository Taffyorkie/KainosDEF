# DEF — Background & Context

## What is the Kainos Delivery Excellence Framework (DEF)?

The **Delivery Excellence Framework (DEF)** is an internal Kainos platform designed to enable Delivery Managers (DMs) and Kainos leadership to consistently assess, govern and improve delivery outcomes across client engagements. It replaces fragmented spreadsheets, ad-hoc PowerPoint reporting and manual audit evidence with a single, auditable and actionable platform.

## Why does it exist?

Kainos operates primarily in the UK public sector — government digital services, health and social care, and regulated industries. Client engagements are complex, long-running and subject to rigorous scrutiny from procurement bodies, government departments and the public. Delivery Managers currently face:

- **Fragmented reporting**: Data sits across JIRA, SharePoint, email, spreadsheets and ERP/finance systems with no single view.
- **Inconsistent assessment quality**: Different DMs assess risk and health at different levels of rigour.
- **Late identification of risk**: Issues surface at steering committees or client escalations rather than being caught proactively.
- **Administrative overhead**: Compiling leadership packs takes hours per month per project.
- **Audit burden**: Responding to compliance and procurement audits requires manual evidence trawling.

## Who uses DEF?

| Persona | Role in DEF |
|---------|-------------|
| **Delivery Manager** | Primary author — monthly self-audits, RAIDD entries, project status |
| **Sector Leader** | Portfolio oversight — roll-up view, escalations, actions |
| **Account Manager** | Commercial health — margin, forecast, client satisfaction |
| **PMO / Portfolio Lead** | Governance — cross-portfolio evidence, audit completeness |
| **Admin** | System configuration — pillars, users, thresholds |

## The 9 DEF Pillars

Each project is scored 1–5 across 9 pillars:

1. **Staff Engagement & Morale** — team wellbeing, retention risk, engagement activities
2. **Delivery to Plan** — schedule, budget and scope predictability
3. **Compliance** — GDS, GDPR, Cyber Essentials, WCAG, security standards
4. **Best Practice** — CI/CD, test automation, code review, product management
5. **Account Management** — client relationship, NPS, commercial health
6. **Value Add** — innovation, outcomes realised, time-to-value
7. **Social Value** — commitments to apprenticeships, local employment, carbon
8. **Risk Management** — RAIDD register quality, mitigation coverage, risk velocity
9. **Commercial** — margin, budget variance, DSO, forecast accuracy

**RAG thresholds:** 1–2 = Red, 3 = Amber, 4–5 = Green

## The RAIDD Register

DEF embeds a **RAIDD register** (Risks, Assumptions, Issues, Dependencies, Decisions) at project level. The register is:

- AI-augmented: NLP suggests classification, deduplication and mitigations
- Action-linked: each RAIDD item can spawn tracked actions with owners and due dates
- Escalation-aware: Critical items automatically surface in the Sector Leadership Report

## Technology context

DEF is built on the same engineering baseline as the **UHN EAF QI Dashboards** project to maximise pattern reuse and engineering familiarity:

- React 18 + TypeScript + Vite + Tailwind CSS (Kainos Design System)
- AWS CDK (TypeScript) — S3 + CloudFront SPA, Lambda + API Gateway, DynamoDB
- GitHub Actions CI/CD
- AWS Bedrock (Claude 3 Sonnet) for AI augmentation (production roadmap)

## Ways of Working

- 2-week sprints with Sprint Planning, Show & Tell, and Retrospective
- Trunk-based development, short-lived feature branches, Conventional Commits
- PRs require passing CI and one approving review
- Definition of Done: builds, lints, tests ≥ 80% coverage, deployed to staging and smoke-tested
- Primary backlog: JIRA (preferred) or GitHub Issues
