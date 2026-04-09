/**
 * DEF demo users — Kainos delivery team personas across all roles.
 * All users share the password: Password1
 * Used on the Login page as role example pre-fills.
 * @module demoUsers
 */
import type { UserRole } from './mockData';

export const DEMO_PASSWORD = 'Password1';

export interface DemoUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  jobTitle: string;
  initials: string;
  sector?: string;
  /** Projects this user can access — 'all' for Sector Leaders, PMO, Admin */
  allowedProjectIds: string[] | 'all';
  defaultProjectId: string;
}

export const DEMO_USERS: DemoUser[] = [
  // ── Delivery Managers ──────────────────────────────────────────────────────
  {
    id: 'dm001', name: 'Tom Bradley',   email: 'tom.bradley@kainos.com',
    role: 'delivery-manager', jobTitle: 'Delivery Manager', initials: 'TB',
    sector: 'Government / Tax',
    allowedProjectIds: ['hmrc-mtd'],
    defaultProjectId: 'hmrc-mtd',
  },
  {
    id: 'dm002', name: 'Claire Morton',  email: 'claire.morton@kainos.com',
    role: 'delivery-manager', jobTitle: 'Delivery Manager', initials: 'CM',
    sector: 'Government / Benefits',
    allowedProjectIds: ['dwp-uc'],
    defaultProjectId: 'dwp-uc',
  },
  {
    id: 'dm003', name: 'Marcus Webb',    email: 'marcus.webb@kainos.com',
    role: 'delivery-manager', jobTitle: 'Senior Delivery Manager', initials: 'MW',
    sector: 'Government / Justice',
    allowedProjectIds: ['moj-cms'],
    defaultProjectId: 'moj-cms',
  },
  {
    id: 'dm004', name: 'Ben Carter',     email: 'ben.carter@kainos.com',
    role: 'delivery-manager', jobTitle: 'Delivery Manager', initials: 'BC',
    sector: 'Health / Workforce',
    allowedProjectIds: ['nhs-workforce'],
    defaultProjectId: 'nhs-workforce',
  },
  {
    id: 'dm005', name: 'Emma Walsh',     email: 'emma.walsh@kainos.com',
    role: 'delivery-manager', jobTitle: 'Delivery Manager', initials: 'EW',
    sector: 'Government / Transport',
    allowedProjectIds: ['dvla-vehicle'],
    defaultProjectId: 'dvla-vehicle',
  },
  {
    id: 'dm006', name: 'Natasha Cole',   email: 'natasha.cole@kainos.com',
    role: 'delivery-manager', jobTitle: 'Delivery Manager', initials: 'NC',
    sector: 'Government / Border Security',
    allowedProjectIds: ['ho-border'],
    defaultProjectId: 'ho-border',
  },
  {
    id: 'dm007', name: 'Amir Patel',     email: 'amir.patel@kainos.com',
    role: 'delivery-manager', jobTitle: 'Lead Delivery Manager', initials: 'AP',
    sector: 'Government / Corporate Registry',
    allowedProjectIds: ['ch-digital'],
    defaultProjectId: 'ch-digital',
  },
  {
    id: 'dm008', name: 'Chris Okafor',   email: 'chris.okafor@kainos.com',
    role: 'delivery-manager', jobTitle: 'Delivery Manager', initials: 'CO',
    sector: 'Government / Regulation',
    allowedProjectIds: ['ofgem-ems'],
    defaultProjectId: 'ofgem-ems',
  },

  // ── Sector Leaders ────────────────────────────────────────────────────────
  {
    id: 'sl001', name: 'Dr Helen Fraser', email: 'helen.fraser@kainos.com',
    role: 'sector-leader', jobTitle: 'Government Sector Leader', initials: 'HF',
    sector: 'Government',
    allowedProjectIds: 'all',
    defaultProjectId: 'hmrc-mtd',
  },
  {
    id: 'sl002', name: 'Patrick O\'Sullivan', email: 'patrick.osullivan@kainos.com',
    role: 'sector-leader', jobTitle: 'Health Sector Leader', initials: 'PO',
    sector: 'Health',
    allowedProjectIds: ['nhs-workforce'],
    defaultProjectId: 'nhs-workforce',
  },

  // ── Account Managers ──────────────────────────────────────────────────────
  {
    id: 'am001', name: 'Sarah Collins',  email: 'sarah.collins@kainos.com',
    role: 'account-manager', jobTitle: 'Account Manager', initials: 'SC',
    allowedProjectIds: ['hmrc-mtd'],
    defaultProjectId: 'hmrc-mtd',
  },
  {
    id: 'am002', name: 'James Reid',     email: 'james.reid@kainos.com',
    role: 'account-manager', jobTitle: 'Senior Account Manager', initials: 'JR',
    allowedProjectIds: ['dwp-uc'],
    defaultProjectId: 'dwp-uc',
  },
  {
    id: 'am003', name: 'Rachel Thompson',email: 'rachel.thompson@kainos.com',
    role: 'account-manager', jobTitle: 'Account Manager', initials: 'RT',
    allowedProjectIds: ['moj-cms'],
    defaultProjectId: 'moj-cms',
  },

  // ── PMO / Portfolio Lead ──────────────────────────────────────────────────
  {
    id: 'pmo001', name: 'Victoria Lane',  email: 'victoria.lane@kainos.com',
    role: 'pmo', jobTitle: 'Portfolio Lead', initials: 'VL',
    allowedProjectIds: 'all',
    defaultProjectId: 'hmrc-mtd',
  },

  // ── Admin ─────────────────────────────────────────────────────────────────
  {
    id: 'adm001', name: 'System Admin',   email: 'admin@kainos.com',
    role: 'admin', jobTitle: 'Platform Administrator', initials: 'SA',
    allowedProjectIds: 'all',
    defaultProjectId: 'hmrc-mtd',
  },
];

/** Representative user per role for the Login quick-select */
export const ROLE_EXAMPLES: Record<UserRole, { userId: string; description: string }> = {
  'delivery-manager': {
    userId: 'dm001',
    description: 'Access to assigned projects. Self-audit, RAIDD management, pillar scores.',
  },
  'sector-leader': {
    userId: 'sl001',
    description: 'Portfolio roll-up view. All projects, sector report, action tracker, escalations.',
  },
  'account-manager': {
    userId: 'am001',
    description: 'Commercial snapshot, account health, RAIDD escalation view.',
  },
  'pmo': {
    userId: 'pmo001',
    description: 'Cross-portfolio governance view, audit completeness, evidence trail.',
  },
  'admin': {
    userId: 'adm001',
    description: 'System configuration, user management, pillar settings.',
  },
};

export function getUserByEmail(email: string): DemoUser | undefined {
  return DEMO_USERS.find((u) => u.email.toLowerCase() === email.toLowerCase());
}
