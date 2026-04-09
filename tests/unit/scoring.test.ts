/**
 * Extended unit tests for DEF scoring logic, portfolio summary, pillar score retrieval,
 * mock data structural integrity, and demo-user constraints.
 *
 * Supplements the existing mockData.test.ts with deeper boundary coverage and
 * cross-cutting validation that is not already exercised there.
 *
 * @module scoring.test
 */
import { describe, it, expect } from 'vitest';
import {
  MOCK_PROJECTS,
  DEF_PILLARS,
  ragFromScore,
  avgScore,
  getProject,
  getPillarScore,
  getPortfolioSummary,
} from '../../src/data/mockData';
import { DEMO_USERS } from '../../src/data/demoUsers';
import type { UserRole } from '../../src/data/mockData';

// ─── ragFromScore() — boundary and exact-match behaviour ──────────────────────
//
// Actual implementation:
//   if (score <= 2) return 'red';
//   if (score === 3) return 'amber';
//   return 'green';
//
// NOTE: amber is only returned for the EXACT integer 3.
// Fractional values between 2 and 3 (exclusive) therefore resolve to 'green'.

describe('ragFromScore() — boundary values', () => {
  it('score 0 returns red', () => {
    expect(ragFromScore(0)).toBe('red');
  });

  it('score 1 returns red', () => {
    expect(ragFromScore(1)).toBe('red');
  });

  it('score 2 returns red (upper boundary of red range)', () => {
    expect(ragFromScore(2)).toBe('red');
  });

  it('score 3 returns amber (only exact integer triggers amber)', () => {
    expect(ragFromScore(3)).toBe('amber');
  });

  it('score 4 returns green', () => {
    expect(ragFromScore(4)).toBe('green');
  });

  it('score 5 returns green (maximum possible score)', () => {
    expect(ragFromScore(5)).toBe('green');
  });

  it('score 2.9 (fractional, > 2 but ≠ 3) returns green', () => {
    // The function uses === 3, so any non-exact value passes to the green branch
    expect(ragFromScore(2.9)).toBe('green');
  });

  it('score 3.1 (fractional, > 2 but ≠ 3) returns green', () => {
    expect(ragFromScore(3.1)).toBe('green');
  });

  it('score 4.5 returns green', () => {
    expect(ragFromScore(4.5)).toBe('green');
  });
});

// ─── getPortfolioSummary() — arithmetic accuracy ──────────────────────────────

describe('getPortfolioSummary() — arithmetic accuracy', () => {
  it('red count matches MOCK_PROJECTS filtered by ragStatus === red', () => {
    const summary = getPortfolioSummary();
    const expected = MOCK_PROJECTS.filter((p) => p.ragStatus === 'red').length;
    expect(summary.red).toBe(expected);
  });

  it('amber count matches MOCK_PROJECTS filtered by ragStatus === amber', () => {
    const summary = getPortfolioSummary();
    const expected = MOCK_PROJECTS.filter((p) => p.ragStatus === 'amber').length;
    expect(summary.amber).toBe(expected);
  });

  it('green count matches MOCK_PROJECTS filtered by ragStatus === green', () => {
    const summary = getPortfolioSummary();
    const expected = MOCK_PROJECTS.filter((p) => p.ragStatus === 'green').length;
    expect(summary.green).toBe(expected);
  });

  it('avgOverall equals Math.round(sum / total * 10) / 10', () => {
    const summary = getPortfolioSummary();
    const sum = MOCK_PROJECTS.reduce((acc, p) => acc + p.overallScore, 0);
    const expected = Math.round((sum / MOCK_PROJECTS.length) * 10) / 10;
    expect(summary.avgOverall).toBe(expected);
  });

  it('criticalRaidds counts only Critical priority items not Resolved or Accepted', () => {
    const summary = getPortfolioSummary();
    const expected = MOCK_PROJECTS
      .flatMap((p) => p.raiddItems)
      .filter(
        (r) =>
          r.priority === 'Critical' &&
          r.status !== 'Resolved' &&
          r.status !== 'Accepted',
      ).length;
    expect(summary.criticalRaidds).toBe(expected);
  });

  it('returned object has all required keys', () => {
    const summary = getPortfolioSummary();
    expect(summary).toHaveProperty('total');
    expect(summary).toHaveProperty('red');
    expect(summary).toHaveProperty('amber');
    expect(summary).toHaveProperty('green');
    expect(summary).toHaveProperty('avgOverall');
    expect(summary).toHaveProperty('criticalRaidds');
  });
});

// ─── getPillarScore() — valid / invalid lookups ───────────────────────────────

describe('getPillarScore()', () => {
  it('returns the pillar score object for a valid project + pillar ID', () => {
    const project = getProject('hmrc-mtd')!;
    const ps = getPillarScore(project, 'compliance');
    expect(ps).toBeDefined();
    expect(ps?.pillarId).toBe('compliance');
  });

  it('returns undefined for an unknown pillar ID', () => {
    const project = getProject('hmrc-mtd')!;
    expect(getPillarScore(project, 'does-not-exist')).toBeUndefined();
  });

  it('returns a score within 1–5 for every valid pillar', () => {
    const project = getProject('hmrc-mtd')!;
    DEF_PILLARS.forEach((pillar) => {
      const ps = getPillarScore(project, pillar.id);
      expect(ps).toBeDefined();
      expect(ps!.score).toBeGreaterThanOrEqual(1);
      expect(ps!.score).toBeLessThanOrEqual(5);
    });
  });

  it('returned pillar score has all required fields', () => {
    const project = getProject('hmrc-mtd')!;
    const ps = getPillarScore(project, 'delivery-to-plan')!;
    expect(ps.pillarId).toBe('delivery-to-plan');
    expect(ps.pillarName).toBeTruthy();
    expect(typeof ps.score).toBe('number');
    expect(typeof ps.previousScore).toBe('number');
    expect(['red', 'amber', 'green']).toContain(ps.ragStatus);
    expect(['Low', 'Medium', 'High']).toContain(ps.confidence);
  });

  it('pillar ragStatus is consistent with ragFromScore(pillarScore.score)', () => {
    const project = getProject('hmrc-mtd')!;
    DEF_PILLARS.forEach((pillar) => {
      const ps = getPillarScore(project, pillar.id)!;
      expect(ps.ragStatus).toBe(ragFromScore(ps.score));
    });
  });
});

// ─── avgScore() — edge cases and rounding ─────────────────────────────────────

describe('avgScore() — edge cases', () => {
  it('returns 0 for an empty array', () => {
    expect(avgScore([])).toBe(0);
  });

  it('returns the score itself for a single-element array', () => {
    const scores = [
      {
        pillarId: 'p1', pillarName: 'P1', score: 4.2,
        previousScore: 4.0, ragStatus: 'green' as const,
        confidence: 'High' as const, lastUpdated: '2026-04-01',
      },
    ];
    expect(avgScore(scores)).toBe(4.2);
  });

  it('rounds to one decimal place', () => {
    const scores = [
      { pillarId: 'a', pillarName: 'A', score: 4, previousScore: 4, ragStatus: 'green' as const, confidence: 'High' as const, lastUpdated: '' },
      { pillarId: 'b', pillarName: 'B', score: 4, previousScore: 4, ragStatus: 'green' as const, confidence: 'High' as const, lastUpdated: '' },
      { pillarId: 'c', pillarName: 'C', score: 3, previousScore: 3, ragStatus: 'amber' as const, confidence: 'Medium' as const, lastUpdated: '' },
    ];
    // (4 + 4 + 3) / 3 = 3.666... → rounded to 3.7
    expect(avgScore(scores)).toBe(3.7);
  });

  it('handles all 1s correctly', () => {
    const scores = Array.from({ length: 9 }, (_, i) => ({
      pillarId: `p${i}`, pillarName: `P${i}`, score: 1,
      previousScore: 1, ragStatus: 'red' as const,
      confidence: 'Low' as const, lastUpdated: '',
    }));
    expect(avgScore(scores)).toBe(1);
  });

  it('handles all 5s correctly', () => {
    const scores = Array.from({ length: 9 }, (_, i) => ({
      pillarId: `p${i}`, pillarName: `P${i}`, score: 5,
      previousScore: 5, ragStatus: 'green' as const,
      confidence: 'High' as const, lastUpdated: '',
    }));
    expect(avgScore(scores)).toBe(5);
  });
});

// ─── MOCK_PROJECTS structural integrity ───────────────────────────────────────

describe('MOCK_PROJECTS — structural integrity', () => {
  it('each project has exactly 9 pillar scores', () => {
    MOCK_PROJECTS.forEach((project) => {
      expect(project.pillarScores).toHaveLength(9);
    });
  });

  it('all pillar scores are between 1 and 5 inclusive', () => {
    MOCK_PROJECTS.forEach((project) => {
      project.pillarScores.forEach((ps) => {
        expect(ps.score).toBeGreaterThanOrEqual(1);
        expect(ps.score).toBeLessThanOrEqual(5);
      });
    });
  });

  it('all pillar previousScores are between 1 and 5 inclusive', () => {
    MOCK_PROJECTS.forEach((project) => {
      project.pillarScores.forEach((ps) => {
        expect(ps.previousScore).toBeGreaterThanOrEqual(1);
        expect(ps.previousScore).toBeLessThanOrEqual(5);
      });
    });
  });

  it('all pillar RAG statuses are one of: red, amber, green', () => {
    const valid = new Set(['red', 'amber', 'green']);
    MOCK_PROJECTS.forEach((project) => {
      project.pillarScores.forEach((ps) => {
        expect(valid.has(ps.ragStatus)).toBe(true);
      });
    });
  });

  it('all project-level RAG statuses are valid', () => {
    const valid = new Set(['red', 'amber', 'green']);
    MOCK_PROJECTS.forEach((project) => {
      expect(valid.has(project.ragStatus)).toBe(true);
    });
  });

  it('all RAIDD item types are valid', () => {
    const validTypes = new Set(['Risk', 'Assumption', 'Issue', 'Dependency', 'Decision']);
    MOCK_PROJECTS.forEach((project) => {
      project.raiddItems.forEach((item) => {
        expect(validTypes.has(item.type)).toBe(true);
      });
    });
  });

  it('all RAIDD statuses are valid', () => {
    const validStatuses = new Set(['New', 'Triage', 'Active', 'Monitoring', 'Resolved', 'Accepted']);
    MOCK_PROJECTS.forEach((project) => {
      project.raiddItems.forEach((item) => {
        expect(validStatuses.has(item.status)).toBe(true);
      });
    });
  });

  it('all RAIDD priorities are valid', () => {
    const validPriorities = new Set(['Low', 'Medium', 'High', 'Critical']);
    MOCK_PROJECTS.forEach((project) => {
      project.raiddItems.forEach((item) => {
        expect(validPriorities.has(item.priority)).toBe(true);
      });
    });
  });

  it('no project has a missing or empty deliveryManager', () => {
    MOCK_PROJECTS.forEach((project) => {
      expect(project.deliveryManager).toBeTruthy();
    });
  });

  it('overall project overallScore is close to avgScore of its pillar scores (within 0.5)', () => {
    MOCK_PROJECTS.forEach((project) => {
      const computed = avgScore(project.pillarScores);
      expect(Math.abs(project.overallScore - computed)).toBeLessThanOrEqual(0.5);
    });
  });

  it('all RAIDD impact scores are between 1 and 5', () => {
    MOCK_PROJECTS.forEach((project) => {
      project.raiddItems.forEach((item) => {
        expect(item.impactScore).toBeGreaterThanOrEqual(1);
        expect(item.impactScore).toBeLessThanOrEqual(5);
      });
    });
  });

  it('RAIDD likelihood scores (when present) are between 1 and 5', () => {
    MOCK_PROJECTS.forEach((project) => {
      project.raiddItems
        .filter((item) => item.likelihoodScore !== undefined)
        .forEach((item) => {
          expect(item.likelihoodScore!).toBeGreaterThanOrEqual(1);
          expect(item.likelihoodScore!).toBeLessThanOrEqual(5);
        });
    });
  });

  it('RAIDD severity (when present) equals impactScore * likelihoodScore', () => {
    MOCK_PROJECTS.forEach((project) => {
      project.raiddItems
        .filter((item) => item.severity !== undefined && item.likelihoodScore !== undefined)
        .forEach((item) => {
          expect(item.severity).toBe(item.impactScore * item.likelihoodScore!);
        });
    });
  });

  it('each pillar score has a pillarId that matches a known DEF_PILLARS entry', () => {
    const knownIds = new Set(DEF_PILLARS.map((p) => p.id));
    MOCK_PROJECTS.forEach((project) => {
      project.pillarScores.forEach((ps) => {
        expect(knownIds.has(ps.pillarId)).toBe(true);
      });
    });
  });

  it('pillar scores cover all 9 DEF pillars with no duplicates per project', () => {
    MOCK_PROJECTS.forEach((project) => {
      const ids = project.pillarScores.map((ps) => ps.pillarId);
      expect(new Set(ids).size).toBe(9);
    });
  });
});

// ─── DEMO_USERS — integrity ────────────────────────────────────────────────────

const VALID_ROLES: UserRole[] = [
  'delivery-manager',
  'sector-leader',
  'account-manager',
  'pmo',
  'admin',
];

describe('DEMO_USERS — integrity', () => {
  it('each user has a valid role', () => {
    const validRoleSet = new Set<string>(VALID_ROLES);
    DEMO_USERS.forEach((user) => {
      expect(validRoleSet.has(user.role)).toBe(true);
    });
  });

  it('all user IDs are unique', () => {
    const ids = DEMO_USERS.map((u) => u.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('at least one user exists for every role', () => {
    VALID_ROLES.forEach((role) => {
      const found = DEMO_USERS.some((u) => u.role === role);
      expect(found).toBe(true);
    });
  });

  it('every user has a non-empty name and email', () => {
    DEMO_USERS.forEach((user) => {
      expect(user.name.trim().length).toBeGreaterThan(0);
      expect(user.email.trim().length).toBeGreaterThan(0);
    });
  });

  it('all emails are valid Kainos addresses', () => {
    DEMO_USERS.forEach((user) => {
      expect(user.email).toMatch(/@kainos\.com$/i);
    });
  });

  it('all initials are exactly 2 characters', () => {
    DEMO_USERS.forEach((user) => {
      expect(user.initials).toHaveLength(2);
    });
  });

  it('every user has a defaultProjectId', () => {
    DEMO_USERS.forEach((user) => {
      expect(user.defaultProjectId).toBeTruthy();
    });
  });

  it('every user has a jobTitle', () => {
    DEMO_USERS.forEach((user) => {
      expect(user.jobTitle.trim().length).toBeGreaterThan(0);
    });
  });

  it('multiple delivery managers are registered', () => {
    const dms = DEMO_USERS.filter((u) => u.role === 'delivery-manager');
    expect(dms.length).toBeGreaterThanOrEqual(2);
  });

  it('at least one user has allowedProjectIds === all (broad access)', () => {
    const broadAccess = DEMO_USERS.filter((u) => u.allowedProjectIds === 'all');
    expect(broadAccess.length).toBeGreaterThanOrEqual(1);
  });
});
