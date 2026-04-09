/**
 * DEF mock data — projects, pillar scores, RAIDD items, audit responses, demo users.
 * This file is the single source of truth for all prototype data.
 * @module mockData
 */

// ─── Types ─────────────────────────────────────────────────────────────────────

export type RagStatus = 'red' | 'amber' | 'green';
export type UserRole = 'delivery-manager' | 'sector-leader' | 'account-manager' | 'pmo' | 'admin';
export type RaiddType = 'Risk' | 'Assumption' | 'Issue' | 'Dependency' | 'Decision';
export type RaiddStatus = 'New' | 'Triage' | 'Active' | 'Monitoring' | 'Resolved' | 'Accepted';
export type RaiddPriority = 'Low' | 'Medium' | 'High' | 'Critical';
export type ActionStatus = 'Not Started' | 'In Progress' | 'At Risk' | 'Closed';

export interface PillarScore {
  pillarId: string;
  pillarName: string;
  score: number;          // 1–5
  previousScore: number;  // 1–5 (last month)
  ragStatus: RagStatus;
  confidence: 'Low' | 'Medium' | 'High';
  lastUpdated: string;
}

export interface RAIDDItem {
  id: string;
  projectId: string;
  type: RaiddType;
  title: string;
  description: string;
  impactScore: number;      // 1–5
  likelihoodScore?: number; // 1–5 (Risks only)
  severity?: number;        // computed: impact * likelihood
  owner: string;
  status: RaiddStatus;
  priority: RaiddPriority;
  mitigations: string;
  createdAt: string;
  updatedAt: string;
  nextReviewDate: string;
  aiSuggestion?: string;
}

export interface AuditQuestion {
  id: string;
  pillarId: string;
  text: string;
  type: 'yes-no' | 'likert' | 'numeric' | 'text';
  answer?: string | number | boolean;
}

export interface AuditResponse {
  month: string;          // 'YYYY-MM'
  completedAt: string;
  completedBy: string;
  questions: AuditQuestion[];
  overallNotes: string;
}

export interface DEFProject {
  id: string;
  name: string;
  client: string;
  sector: string;
  accountManager: string;
  deliveryManager: string;
  status: 'active' | 'at-risk' | 'closed' | 'paused';
  ragStatus: RagStatus;
  overallScore: number;   // 1–5, average of pillar scores
  startDate: string;
  contractEndDate: string;
  description: string;
  pillarScores: PillarScore[];
  raiddItems: RAIDDItem[];
  auditHistory: AuditResponse[];
}

// ─── Pillar definitions ─────────────────────────────────────────────────────────

export interface Pillar {
  id: string;
  name: string;
  description: string;
  icon: string;
  sortOrder: number;
}

export const DEF_PILLARS: Pillar[] = [
  { id: 'staff-engagement',    name: 'Staff Engagement & Morale',  description: 'Team wellbeing, retention risk, workload balance and engagement activities',           icon: '👥', sortOrder: 0 },
  { id: 'delivery-to-plan',    name: 'Delivery to Plan',            description: 'Predictability and execution quality against agreed schedule, budget and scope',        icon: '📅', sortOrder: 1 },
  { id: 'compliance',          name: 'Compliance',                  description: 'Conformance to required standards, regulations and contractual obligations',             icon: '🔒', sortOrder: 2 },
  { id: 'best-practice',       name: 'Best Practice',               description: 'Degree to which recognised engineering, product and delivery practices are followed',    icon: '⭐', sortOrder: 3 },
  { id: 'account-management',  name: 'Account Management',          description: 'Strength of client relationship, commercial health and opportunity development',         icon: '🤝', sortOrder: 4 },
  { id: 'value-add',           name: 'Value Add',                   description: 'Demonstrated incremental value and innovation beyond contractual obligations',           icon: '💡', sortOrder: 5 },
  { id: 'social-value',        name: 'Social Value',                description: 'Delivery against social value commitments made in bids and contracts',                  icon: '🌱', sortOrder: 6 },
  { id: 'risk-management',     name: 'Risk Management',             description: 'Proactive identification, scoring and mitigation of delivery-level risk',               icon: '⚠️', sortOrder: 7 },
  { id: 'commercial',          name: 'Commercial',                  description: 'Financial performance of the project and commercial exposure',                           icon: '💰', sortOrder: 8 },
];

// ─── Helpers ────────────────────────────────────────────────────────────────────

export function ragFromScore(score: number): RagStatus {
  if (score <= 2) return 'red';
  if (score === 3) return 'amber';
  return 'green';
}

export function avgScore(scores: PillarScore[]): number {
  if (scores.length === 0) return 0;
  return Math.round((scores.reduce((s, p) => s + p.score, 0) / scores.length) * 10) / 10;
}

// ─── Helper to build a pillar score set ─────────────────────────────────────────

function makePillarScores(overrides: Partial<Record<string, number>>): PillarScore[] {
  return DEF_PILLARS.map((p) => {
    const score = overrides[p.id] ?? 3;
    const prev  = Math.max(1, Math.min(5, score + (Math.random() > 0.5 ? 0.2 : -0.3)));
    return {
      pillarId:      p.id,
      pillarName:    p.name,
      score,
      previousScore: Math.round(prev * 10) / 10,
      ragStatus:     ragFromScore(score),
      confidence:    score >= 4 ? 'High' : score === 3 ? 'Medium' : 'Low',
      lastUpdated:   '2026-04-01',
    };
  });
}

// ─── RAIDD factory ──────────────────────────────────────────────────────────────

let raiddCounter = 1;
function makeRaidd(
  projectId: string,
  partial: Partial<RAIDDItem> & Pick<RAIDDItem, 'type' | 'title' | 'owner'>
): RAIDDItem {
  const id            = `raidd-${String(raiddCounter++).padStart(3, '0')}`;
  const impactScore   = partial.impactScore   ?? 3;
  const likelihoodScore = partial.likelihoodScore ?? (partial.type === 'Risk' ? 3 : undefined);
  const severity      = likelihoodScore ? impactScore * likelihoodScore : undefined;
  return {
    id,
    projectId,
    type:          partial.type,
    title:         partial.title,
    description:   partial.description  ?? 'No description provided.',
    impactScore,
    likelihoodScore,
    severity,
    owner:         partial.owner,
    status:        partial.status       ?? 'Active',
    priority:      partial.priority     ?? 'Medium',
    mitigations:   partial.mitigations  ?? 'Under review.',
    createdAt:     partial.createdAt    ?? '2026-02-15T10:00:00Z',
    updatedAt:     partial.updatedAt    ?? '2026-04-01T09:00:00Z',
    nextReviewDate: partial.nextReviewDate ?? '2026-05-01',
    aiSuggestion:  partial.aiSuggestion,
  };
}

// ─── Projects ───────────────────────────────────────────────────────────────────

export const MOCK_PROJECTS: DEFProject[] = [

  // ── 1. HMRC MTD Platform ───────────────────────────────────────────────────
  {
    id:              'hmrc-mtd',
    name:            'HMRC MTD Platform',
    client:          'HMRC',
    sector:          'Government / Tax',
    accountManager:  'Sarah Collins',
    deliveryManager: 'Tom Bradley',
    status:          'active',
    ragStatus:       'amber',
    overallScore:    3.2,
    startDate:       '2024-04-01',
    contractEndDate: '2026-03-31',
    description:     'Making Tax Digital platform modernisation — self-assessment and VAT filing services for HMRC.',
    pillarScores: makePillarScores({
      'staff-engagement':   3, 'delivery-to-plan': 3, 'compliance': 4,
      'best-practice':      3, 'account-management': 3, 'value-add': 3,
      'social-value':       3, 'risk-management': 3,   'commercial': 3,
    }),
    raiddItems: [
      makeRaidd('hmrc-mtd', {
        type: 'Risk', title: 'Key developer at risk of leaving mid-sprint',
        description: 'Senior TypeScript developer has received a competing offer. Departure would create a 6-week knowledge gap during critical API integration phase.',
        impactScore: 4, likelihoodScore: 3, owner: 'Tom Bradley',
        priority: 'High', status: 'Active',
        mitigations: 'Retention conversation initiated. Pair-programming sessions underway to spread knowledge. Job description drafted for contingency hire.',
        aiSuggestion: 'Consider issuing a retention bonus and immediately pairing with a junior for knowledge transfer. Escalate to account manager if not resolved in 2 weeks.',
      }),
      makeRaidd('hmrc-mtd', {
        type: 'Issue', title: 'API rate limit from HMRC test environment causing CI failures',
        description: 'HMRC\'s sandbox environment throttles requests at 100/min, causing intermittent CI test failures.',
        impactScore: 3, owner: 'Tom Bradley',
        priority: 'Medium', status: 'Active',
        mitigations: 'Raised with HMRC TAM. Implementing request caching in test suite. Staggering test runs.',
      }),
      makeRaidd('hmrc-mtd', {
        type: 'Dependency', title: 'HMRC Identity service upgrade dependency',
        description: 'Planned HMRC Identity platform upgrade in Q3 may require rework of our OAuth2 integration.',
        impactScore: 4, owner: 'Sarah Collins',
        priority: 'High', status: 'Monitoring',
        mitigations: 'Attending HMRC upgrade pre-notification sessions. Tracking via HMRC developer community.',
      }),
      makeRaidd('hmrc-mtd', {
        type: 'Decision', title: 'Adopted BFF (Backend-for-Frontend) pattern for mobile API',
        description: 'Decision to implement a dedicated BFF layer to simplify mobile client API contracts.',
        impactScore: 3, owner: 'Tom Bradley',
        priority: 'Medium', status: 'Accepted',
        mitigations: 'Architecture decision record written and approved.',
      }),
    ],
    auditHistory: [
      {
        month: '2026-03', completedAt: '2026-03-28T14:00:00Z', completedBy: 'Tom Bradley',
        overallNotes: 'Generally on track. API rate limit issue impacting test confidence.',
        questions: [
          { id: 'q1', pillarId: 'delivery-to-plan', text: 'Are we forecasting to deliver the agreed scope for the next milestone within schedule?', type: 'likert', answer: 3 },
          { id: 'q2', pillarId: 'compliance',       text: 'Have all High/Medium security findings been triaged and mitigated?', type: 'yes-no', answer: true },
          { id: 'q3', pillarId: 'staff-engagement', text: 'Has the team completed the monthly pulse survey?', type: 'yes-no', answer: true },
          { id: 'q4', pillarId: 'risk-management',  text: 'Are there any new critical risks since the last audit?', type: 'yes-no', answer: false },
        ],
      },
    ],
  },

  // ── 2. DWP Universal Credit Digital ───────────────────────────────────────
  {
    id:              'dwp-uc',
    name:            'DWP Universal Credit Digital',
    client:          'DWP',
    sector:          'Government / Benefits',
    accountManager:  'James Reid',
    deliveryManager: 'Claire Morton',
    status:          'active',
    ragStatus:       'green',
    overallScore:    4.1,
    startDate:       '2023-10-01',
    contractEndDate: '2025-09-30',
    description:     'Universal Credit digital service enhancements — claim journey improvements and agent tooling for DWP.',
    pillarScores: makePillarScores({
      'staff-engagement':   4, 'delivery-to-plan': 5, 'compliance': 4,
      'best-practice':      4, 'account-management': 4, 'value-add': 4,
      'social-value':       4, 'risk-management': 4,   'commercial': 4,
    }),
    raiddItems: [
      makeRaidd('dwp-uc', {
        type: 'Risk', title: 'Contract extension uncertainty beyond Sep 2025',
        description: 'DWP procurement has not confirmed contract renewal. Team may need to wind down from August.',
        impactScore: 5, likelihoodScore: 2, owner: 'James Reid',
        priority: 'High', status: 'Monitoring',
        mitigations: 'Account Manager in active renewal discussions. Preparing commercial proposal. Tracking DWP budget announcements.',
        aiSuggestion: 'Escalate to Sector Leader. Prepare transition plan if renewal not confirmed by 30 June.',
      }),
      makeRaidd('dwp-uc', {
        type: 'Assumption', title: 'GDS spend controls approval within 4-week SLA',
        description: 'Assuming GDS will approve spend control request within standard SLA for the enhanced digital journey.',
        impactScore: 3, owner: 'Claire Morton',
        priority: 'Medium', status: 'Active',
        mitigations: 'Submission prepared and reviewed. Submission scheduled for 14 April.',
      }),
      makeRaidd('dwp-uc', {
        type: 'Decision', title: 'Use GOV.UK Frontend v4 as design system base',
        description: 'Decision to adopt GOV.UK Frontend v4 for all new components in the agent tooling.',
        impactScore: 2, owner: 'Claire Morton',
        priority: 'Low', status: 'Accepted',
        mitigations: 'Agreed with DWP design authority. ADR-003 written.',
      }),
    ],
    auditHistory: [
      {
        month: '2026-03', completedAt: '2026-03-25T09:30:00Z', completedBy: 'Claire Morton',
        overallNotes: 'Excellent sprint. 18/18 story points delivered. Zero Sev1/2 defects.',
        questions: [
          { id: 'q1', pillarId: 'delivery-to-plan', text: 'Are we forecasting to deliver the agreed scope for the next milestone within schedule?', type: 'likert', answer: 5 },
          { id: 'q2', pillarId: 'compliance',       text: 'Have all High/Medium security findings been triaged and mitigated?', type: 'yes-no', answer: true },
          { id: 'q3', pillarId: 'staff-engagement', text: 'Has the team completed the monthly pulse survey?', type: 'yes-no', answer: true },
          { id: 'q4', pillarId: 'risk-management',  text: 'Are there any new critical risks since the last audit?', type: 'yes-no', answer: false },
        ],
      },
      {
        month: '2026-02', completedAt: '2026-02-26T11:00:00Z', completedBy: 'Claire Morton',
        overallNotes: 'On track. One amber risk around contract extension flagged.',
        questions: [
          { id: 'q1', pillarId: 'delivery-to-plan', text: 'Are we forecasting to deliver the agreed scope for the next milestone within schedule?', type: 'likert', answer: 4 },
          { id: 'q2', pillarId: 'compliance',       text: 'Have all High/Medium security findings been triaged and mitigated?', type: 'yes-no', answer: true },
          { id: 'q3', pillarId: 'staff-engagement', text: 'Has the team completed the monthly pulse survey?', type: 'yes-no', answer: true },
          { id: 'q4', pillarId: 'risk-management',  text: 'Are there any new critical risks since the last audit?', type: 'yes-no', answer: false },
        ],
      },
    ],
  },

  // ── 3. MOJ Case Management ─────────────────────────────────────────────────
  {
    id:              'moj-cms',
    name:            'MOJ Case Management',
    client:          'Ministry of Justice',
    sector:          'Government / Justice',
    accountManager:  'Rachel Thompson',
    deliveryManager: 'Marcus Webb',
    status:          'at-risk',
    ragStatus:       'red',
    overallScore:    2.3,
    startDate:       '2025-01-15',
    contractEndDate: '2026-12-31',
    description:     'Modernisation of MOJ legacy case management system — court scheduling and case tracking.',
    pillarScores: makePillarScores({
      'staff-engagement':   2, 'delivery-to-plan': 2, 'compliance': 3,
      'best-practice':      2, 'account-management': 2, 'value-add': 2,
      'social-value':       3, 'risk-management': 2,   'commercial': 2,
    }),
    raiddItems: [
      makeRaidd('moj-cms', {
        type: 'Issue', title: 'Schedule slippage — 6 weeks behind baseline',
        description: 'Discovery phase ran 4 weeks over due to unclear requirements from MOJ policy team. Development now 6 weeks behind original baseline.',
        impactScore: 5, owner: 'Marcus Webb',
        priority: 'Critical', status: 'Active',
        mitigations: 'Replanning session held. Scope triaging with MOJ to identify MVP scope reduction. Fortnightly steering committee established.',
        aiSuggestion: 'Recommend formal change request to MOJ for revised milestone dates. Escalate to Sector Leader and account manager immediately.',
      }),
      makeRaidd('moj-cms', {
        type: 'Risk', title: 'MOJ stakeholder engagement low — requirements risk',
        description: 'Key policy SMEs from MOJ courts team attending fewer than 50% of planned workshops.',
        impactScore: 4, likelihoodScore: 4, owner: 'Rachel Thompson',
        priority: 'Critical', status: 'Active',
        mitigations: 'Escalated to MOJ SRO. Requesting dedicated BAU relief for SMEs. Exploring async requirements capture.',
        aiSuggestion: 'Consider requiring MOJ SRO sign-off on requirements before development proceeds to prevent further scope drift.',
      }),
      makeRaidd('moj-cms', {
        type: 'Risk', title: 'Legacy data migration complexity underestimated',
        description: 'Initial estimate of 2 weeks for data migration from legacy system is insufficient. Schema is more complex than documented.',
        impactScore: 4, likelihoodScore: 4, owner: 'Marcus Webb',
        priority: 'High', status: 'Active',
        mitigations: 'Data architecture spike underway. Revised estimate expected by 25 April.',
      }),
      makeRaidd('moj-cms', {
        type: 'Dependency', title: 'MOJ IT Security review approval',
        description: 'MOJ IT Security must approve infrastructure design before production deployment. Process typically takes 8 weeks.',
        impactScore: 4, owner: 'Marcus Webb',
        priority: 'High', status: 'Monitoring',
        mitigations: 'Submission prepared. Submitted 3 April. Tracking weekly.',
      }),
      makeRaidd('moj-cms', {
        type: 'Issue', title: 'Team morale low following schedule pressure',
        description: 'Two team members have raised concerns about sustained overtime. One has requested a move to a different project.',
        impactScore: 4, owner: 'Marcus Webb',
        priority: 'High', status: 'Active',
        mitigations: 'One-to-ones held. Overtime policy reinforced. Workload review underway. HR informed of retention risk.',
        aiSuggestion: 'Consider requesting additional resource to relieve pressure. Discuss with People team about support options.',
      }),
    ],
    auditHistory: [
      {
        month: '2026-03', completedAt: '2026-03-30T16:00:00Z', completedBy: 'Marcus Webb',
        overallNotes: 'Difficult month. Schedule slippage confirmed. Team under pressure.',
        questions: [
          { id: 'q1', pillarId: 'delivery-to-plan', text: 'Are we forecasting to deliver the agreed scope for the next milestone within schedule?', type: 'likert', answer: 1 },
          { id: 'q2', pillarId: 'compliance',       text: 'Have all High/Medium security findings been triaged and mitigated?', type: 'yes-no', answer: true },
          { id: 'q3', pillarId: 'staff-engagement', text: 'Has the team completed the monthly pulse survey?', type: 'yes-no', answer: false },
          { id: 'q4', pillarId: 'risk-management',  text: 'Are there any new critical risks since the last audit?', type: 'yes-no', answer: true },
        ],
      },
    ],
  },

  // ── 4. NHS Digital Workforce ───────────────────────────────────────────────
  {
    id:              'nhs-workforce',
    name:            'NHS Digital Workforce',
    client:          'NHS England',
    sector:          'Health / Workforce',
    accountManager:  'Priya Sharma',
    deliveryManager: 'Ben Carter',
    status:          'active',
    ragStatus:       'green',
    overallScore:    4.4,
    startDate:       '2024-09-01',
    contractEndDate: '2026-08-31',
    description:     'Workforce planning and rostering system for NHS trusts — digital transformation of staff scheduling.',
    pillarScores: makePillarScores({
      'staff-engagement':   5, 'delivery-to-plan': 4, 'compliance': 5,
      'best-practice':      4, 'account-management': 5, 'value-add': 4,
      'social-value':       4, 'risk-management': 4,   'commercial': 4,
    }),
    raiddItems: [
      makeRaidd('nhs-workforce', {
        type: 'Risk', title: 'NHS England IG sign-off process may delay UAT',
        description: 'Information Governance review of data processing agreement is on the critical path for User Acceptance Testing.',
        impactScore: 3, likelihoodScore: 2, owner: 'Ben Carter',
        priority: 'Medium', status: 'Monitoring',
        mitigations: 'IG review submitted 1 April. Following up weekly. Parallel testing environment configured to enable partial UAT.',
      }),
      makeRaidd('nhs-workforce', {
        type: 'Decision', title: 'Single tenancy model selected for NHS trust deployments',
        description: 'Each NHS trust will have a dedicated deployment rather than multi-tenancy, to meet IG requirements.',
        impactScore: 3, owner: 'Priya Sharma',
        priority: 'Medium', status: 'Accepted',
        mitigations: 'Architecture decision record ADR-002 approved by NHS England CTO.',
      }),
      makeRaidd('nhs-workforce', {
        type: 'Assumption', title: 'NHS trust IT teams will support local LDAP integration',
        description: 'Assuming NHS trust IT teams have capacity to configure LDAP/Active Directory integration without Kainos resource.',
        impactScore: 3, owner: 'Ben Carter',
        priority: 'Medium', status: 'Active',
        mitigations: 'Integration guide published. Trust IT contacts confirmed for 3 of 5 pilot trusts.',
      }),
    ],
    auditHistory: [
      {
        month: '2026-03', completedAt: '2026-03-26T10:00:00Z', completedBy: 'Ben Carter',
        overallNotes: 'Strong month. 3 new trusts onboarded. NHS England very satisfied.',
        questions: [
          { id: 'q1', pillarId: 'delivery-to-plan', text: 'Are we forecasting to deliver the agreed scope for the next milestone within schedule?', type: 'likert', answer: 5 },
          { id: 'q2', pillarId: 'compliance',       text: 'Have all High/Medium security findings been triaged and mitigated?', type: 'yes-no', answer: true },
          { id: 'q3', pillarId: 'staff-engagement', text: 'Has the team completed the monthly pulse survey?', type: 'yes-no', answer: true },
          { id: 'q4', pillarId: 'risk-management',  text: 'Are there any new critical risks since the last audit?', type: 'yes-no', answer: false },
        ],
      },
    ],
  },

  // ── 5. DVLA Vehicle Services ───────────────────────────────────────────────
  {
    id:              'dvla-vehicle',
    name:            'DVLA Vehicle Services',
    client:          'DVLA',
    sector:          'Government / Transport',
    accountManager:  'Oliver Grant',
    deliveryManager: 'Emma Walsh',
    status:          'active',
    ragStatus:       'amber',
    overallScore:    3.0,
    startDate:       '2025-03-01',
    contractEndDate: '2027-02-28',
    description:     'Digital transformation of DVLA vehicle registration and licensing services.',
    pillarScores: makePillarScores({
      'staff-engagement':   3, 'delivery-to-plan': 3, 'compliance': 3,
      'best-practice':      3, 'account-management': 3, 'value-add': 3,
      'social-value':       3, 'risk-management': 3,   'commercial': 3,
    }),
    raiddItems: [
      makeRaidd('dvla-vehicle', {
        type: 'Issue', title: 'DVLA test environment unavailable 3 days per week',
        description: 'DVLA shared test environment has scheduled downtime Monday/Wednesday/Friday mornings for maintenance. Impacting developer productivity.',
        impactScore: 3, owner: 'Emma Walsh',
        priority: 'Medium', status: 'Active',
        mitigations: 'Negotiating dedicated QA environment allocation. Team shifting testing to afternoons as interim.',
      }),
      makeRaidd('dvla-vehicle', {
        type: 'Risk', title: 'WCAG 2.1 AA compliance gap in vehicle search journey',
        description: 'Accessibility audit identified 4 Medium-severity WCAG 2.1 AA failures in the vehicle search component.',
        impactScore: 4, likelihoodScore: 3, owner: 'Emma Walsh',
        priority: 'High', status: 'Active',
        mitigations: 'Remediation sprint planned for April. Accessibility specialist engaged. Fixes estimated 8 story points.',
        aiSuggestion: 'WCAG failures must be resolved before public beta. Recommend prioritising over new features this sprint.',
      }),
      makeRaidd('dvla-vehicle', {
        type: 'Dependency', title: 'DVLA mainframe API wrapper — third party delivery',
        description: 'Backend API wrapper for DVLA mainframe is being built by a third-party supplier and is on critical path.',
        impactScore: 4, owner: 'Oliver Grant',
        priority: 'High', status: 'Monitoring',
        mitigations: 'Weekly progress call with third-party supplier. DVLA TAM copied on all communications.',
      }),
    ],
    auditHistory: [
      {
        month: '2026-03', completedAt: '2026-03-31T11:00:00Z', completedBy: 'Emma Walsh',
        overallNotes: 'Mixed month. Accessibility gap identified is the key concern.',
        questions: [
          { id: 'q1', pillarId: 'delivery-to-plan', text: 'Are we forecasting to deliver the agreed scope for the next milestone within schedule?', type: 'likert', answer: 3 },
          { id: 'q2', pillarId: 'compliance',       text: 'Have all High/Medium security findings been triaged and mitigated?', type: 'yes-no', answer: false },
          { id: 'q3', pillarId: 'staff-engagement', text: 'Has the team completed the monthly pulse survey?', type: 'yes-no', answer: true },
          { id: 'q4', pillarId: 'risk-management',  text: 'Are there any new critical risks since the last audit?', type: 'yes-no', answer: true },
        ],
      },
    ],
  },

  // ── 6. Home Office Border Systems ─────────────────────────────────────────
  {
    id:              'ho-border',
    name:            'Home Office Border Systems',
    client:          'Home Office',
    sector:          'Government / Border Security',
    accountManager:  'Daniel Hughes',
    deliveryManager: 'Natasha Cole',
    status:          'active',
    ragStatus:       'green',
    overallScore:    4.0,
    startDate:       '2024-06-01',
    contractEndDate: '2026-05-31',
    description:     'Modernisation of border crossing digital services — eGates and pre-clearance systems.',
    pillarScores: makePillarScores({
      'staff-engagement':   4, 'delivery-to-plan': 4, 'compliance': 5,
      'best-practice':      4, 'account-management': 4, 'value-add': 3,
      'social-value':       3, 'risk-management': 4,   'commercial': 4,
    }),
    raiddItems: [
      makeRaidd('ho-border', {
        type: 'Risk', title: 'SC clearance processing delays for new starters',
        description: 'Security Clearance (SC) for two new team members has been in progress for 11 weeks (SLA 8 weeks). Impacting capacity.',
        impactScore: 3, likelihoodScore: 3, owner: 'Natasha Cole',
        priority: 'Medium', status: 'Active',
        mitigations: 'Chasing via Home Office personnel security team. Temporary access via escorted visit in place.',
      }),
      makeRaidd('ho-border', {
        type: 'Decision', title: 'Adopted zero-trust network architecture for eGates connectivity',
        description: 'Decision to implement zero-trust networking for all eGate communications to meet OFFICIAL-SENSITIVE security requirements.',
        impactScore: 4, owner: 'Natasha Cole',
        priority: 'High', status: 'Accepted',
        mitigations: 'Architecture aligned with NCSC guidance. Security review approved.',
      }),
      makeRaidd('ho-border', {
        type: 'Assumption', title: 'Home Office to provide production-equivalent test data',
        description: 'Assuming Home Office will provide realistic (anonymised) passenger data for performance testing.',
        impactScore: 4, owner: 'Daniel Hughes',
        priority: 'Medium', status: 'Monitoring',
        mitigations: 'Data provision agreed in contract. DPIA submitted. Awaiting legal sign-off.',
      }),
    ],
    auditHistory: [
      {
        month: '2026-03', completedAt: '2026-03-27T13:00:00Z', completedBy: 'Natasha Cole',
        overallNotes: 'Solid delivery month. SC delay remains open. Client very satisfied.',
        questions: [
          { id: 'q1', pillarId: 'delivery-to-plan', text: 'Are we forecasting to deliver the agreed scope for the next milestone within schedule?', type: 'likert', answer: 4 },
          { id: 'q2', pillarId: 'compliance',       text: 'Have all High/Medium security findings been triaged and mitigated?', type: 'yes-no', answer: true },
          { id: 'q3', pillarId: 'staff-engagement', text: 'Has the team completed the monthly pulse survey?', type: 'yes-no', answer: true },
          { id: 'q4', pillarId: 'risk-management',  text: 'Are there any new critical risks since the last audit?', type: 'yes-no', answer: false },
        ],
      },
    ],
  },

  // ── 7. Companies House Digital Services ───────────────────────────────────
  {
    id:              'ch-digital',
    name:            'Companies House Digital Services',
    client:          'Companies House',
    sector:          'Government / Corporate Registry',
    accountManager:  'Lucy Brennan',
    deliveryManager: 'Amir Patel',
    status:          'active',
    ragStatus:       'green',
    overallScore:    4.2,
    startDate:       '2024-11-01',
    contractEndDate: '2026-10-31',
    description:     'Companies House digital transformation — company filing, search and verification services.',
    pillarScores: makePillarScores({
      'staff-engagement':   4, 'delivery-to-plan': 4, 'compliance': 5,
      'best-practice':      5, 'account-management': 4, 'value-add': 4,
      'social-value':       3, 'risk-management': 4,   'commercial': 4,
    }),
    raiddItems: [
      makeRaidd('ch-digital', {
        type: 'Risk', title: 'Economic Crime Transparency Act compliance deadline',
        description: 'New regulatory requirement from ECTA may require changes to identity verification flow before 1 July 2026.',
        impactScore: 4, likelihoodScore: 3, owner: 'Amir Patel',
        priority: 'High', status: 'Active',
        mitigations: 'Legal analysis underway. Impact assessment due 30 April. Provisional sprint capacity reserved.',
        aiSuggestion: 'Suggest scheduling a prioritisation workshop with Companies House product team to assess impact and agree scope.',
      }),
      makeRaidd('ch-digital', {
        type: 'Issue', title: 'Search performance below SLA at peak load',
        description: 'Company search API returning 3.2s p95 at peak load against 2.0s SLA. Triggered by indexing lag.',
        impactScore: 3, owner: 'Amir Patel',
        priority: 'Medium', status: 'Active',
        mitigations: 'ElasticSearch tuning sprint underway. Caching layer investigation in progress.',
      }),
      makeRaidd('ch-digital', {
        type: 'Assumption', title: 'Companies House to lead user research recruitment',
        description: 'Assuming CH will recruit research participants via their existing user panel for Round 3 research.',
        impactScore: 2, owner: 'Lucy Brennan',
        priority: 'Low', status: 'Monitoring',
        mitigations: 'Confirmed in project kick-off. Research schedule shared with CH communications team.',
      }),
    ],
    auditHistory: [
      {
        month: '2026-03', completedAt: '2026-03-29T10:30:00Z', completedBy: 'Amir Patel',
        overallNotes: 'Good month overall. ECTA compliance risk is the main concern for Q2.',
        questions: [
          { id: 'q1', pillarId: 'delivery-to-plan', text: 'Are we forecasting to deliver the agreed scope for the next milestone within schedule?', type: 'likert', answer: 4 },
          { id: 'q2', pillarId: 'compliance',       text: 'Have all High/Medium security findings been triaged and mitigated?', type: 'yes-no', answer: true },
          { id: 'q3', pillarId: 'staff-engagement', text: 'Has the team completed the monthly pulse survey?', type: 'yes-no', answer: true },
          { id: 'q4', pillarId: 'risk-management',  text: 'Are there any new critical risks since the last audit?', type: 'yes-no', answer: true },
        ],
      },
    ],
  },

  // ── 8. Ofgem Energy Market Services ──────────────────────────────────────
  {
    id:              'ofgem-ems',
    name:            'Ofgem Energy Market Services',
    client:          'Ofgem',
    sector:          'Government / Regulation',
    accountManager:  'Fiona McMahon',
    deliveryManager: 'Chris Okafor',
    status:          'active',
    ragStatus:       'amber',
    overallScore:    3.3,
    startDate:       '2025-06-01',
    contractEndDate: '2027-05-31',
    description:     'Energy market data platform modernisation for Ofgem — supplier reporting and compliance monitoring.',
    pillarScores: makePillarScores({
      'staff-engagement':   3, 'delivery-to-plan': 4, 'compliance': 3,
      'best-practice':      3, 'account-management': 3, 'value-add': 4,
      'social-value':       4, 'risk-management': 3,   'commercial': 2,
    }),
    raiddItems: [
      makeRaidd('ofgem-ems', {
        type: 'Risk', title: 'Commercial margin below target — T&M overrun risk',
        description: 'Project is tracking 8% below target margin due to underestimated data complexity in discovery.',
        impactScore: 4, likelihoodScore: 3, owner: 'Fiona McMahon',
        priority: 'High', status: 'Active',
        mitigations: 'Change request prepared for additional discovery scope. Commercial review scheduled 15 April.',
        aiSuggestion: 'Escalate to Commercial Director. Review original estimates against actuals. Consider fixed-price proposal for Alpha phase.',
      }),
      makeRaidd('ofgem-ems', {
        type: 'Issue', title: 'Data quality issues in supplier reporting ingestion',
        description: 'Energy supplier CSV uploads failing validation at 23% rate due to inconsistent formatting.',
        impactScore: 3, owner: 'Chris Okafor',
        priority: 'Medium', status: 'Active',
        mitigations: 'Data quality rules documented. Validation error messages improved. Supplier guidance updated.',
      }),
      makeRaidd('ofgem-ems', {
        type: 'Dependency', title: 'Market data API from National Grid ESO',
        description: 'Real-time market data required from National Grid ESO API, which is currently in private beta.',
        impactScore: 4, owner: 'Chris Okafor',
        priority: 'High', status: 'Monitoring',
        mitigations: 'Beta access application submitted. Mock API implemented for development. Ofgem TAM tracking ESO timeline.',
      }),
    ],
    auditHistory: [
      {
        month: '2026-03', completedAt: '2026-03-28T15:00:00Z', completedBy: 'Chris Okafor',
        overallNotes: 'Delivery on track but margin concern is significant. Commercial review needed.',
        questions: [
          { id: 'q1', pillarId: 'delivery-to-plan', text: 'Are we forecasting to deliver the agreed scope for the next milestone within schedule?', type: 'likert', answer: 4 },
          { id: 'q2', pillarId: 'compliance',       text: 'Have all High/Medium security findings been triaged and mitigated?', type: 'yes-no', answer: true },
          { id: 'q3', pillarId: 'staff-engagement', text: 'Has the team completed the monthly pulse survey?', type: 'yes-no', answer: false },
          { id: 'q4', pillarId: 'risk-management',  text: 'Are there any new critical risks since the last audit?', type: 'yes-no', answer: true },
        ],
      },
    ],
  },
];

// ─── Convenience getters ────────────────────────────────────────────────────────

export function getProject(id: string): DEFProject | undefined {
  return MOCK_PROJECTS.find((p) => p.id === id);
}

export function getPillarScore(project: DEFProject, pillarId: string): PillarScore | undefined {
  return project.pillarScores.find((s) => s.pillarId === pillarId);
}

export function getProjectRaiddItems(projectId: string): RAIDDItem[] {
  const project = getProject(projectId);
  return project?.raiddItems ?? [];
}

export function getPortfolioSummary() {
  const total = MOCK_PROJECTS.length;
  const red    = MOCK_PROJECTS.filter((p) => p.ragStatus === 'red').length;
  const amber  = MOCK_PROJECTS.filter((p) => p.ragStatus === 'amber').length;
  const green  = MOCK_PROJECTS.filter((p) => p.ragStatus === 'green').length;
  const avgOverall = Math.round(
    (MOCK_PROJECTS.reduce((s, p) => s + p.overallScore, 0) / total) * 10
  ) / 10;
  const criticalRaidds = MOCK_PROJECTS.flatMap((p) => p.raiddItems).filter(
    (r) => r.priority === 'Critical' && r.status !== 'Resolved' && r.status !== 'Accepted'
  ).length;
  return { total, red, amber, green, avgOverall, criticalRaidds };
}
