/**
 * Unit tests for DEF mock data — validates structure, types and helper functions.
 * @module mockData.test
 */
import { describe, it, expect } from 'vitest';
import {
  MOCK_PROJECTS,
  DEF_PILLARS,
  ragFromScore,
  avgScore,
  getProject,
  getPortfolioSummary,
} from '../../src/data/mockData';

describe('DEF_PILLARS', () => {
  it('has exactly 9 pillars', () => {
    expect(DEF_PILLARS).toHaveLength(9);
  });

  it('all pillars have required fields', () => {
    DEF_PILLARS.forEach((pillar) => {
      expect(pillar.id).toBeTruthy();
      expect(pillar.name).toBeTruthy();
      expect(pillar.description).toBeTruthy();
      expect(pillar.icon).toBeTruthy();
      expect(typeof pillar.sortOrder).toBe('number');
    });
  });

  it('pillar IDs are unique', () => {
    const ids = DEF_PILLARS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('MOCK_PROJECTS', () => {
  it('has at least 5 projects', () => {
    expect(MOCK_PROJECTS.length).toBeGreaterThanOrEqual(5);
  });

  it('each project has the correct shape', () => {
    MOCK_PROJECTS.forEach((project) => {
      expect(project.id).toBeTruthy();
      expect(project.name).toBeTruthy();
      expect(project.client).toBeTruthy();
      expect(['active', 'at-risk', 'closed', 'paused']).toContain(project.status);
      expect(['red', 'amber', 'green']).toContain(project.ragStatus);
      expect(project.overallScore).toBeGreaterThanOrEqual(1);
      expect(project.overallScore).toBeLessThanOrEqual(5);
    });
  });

  it('each project has 9 pillar scores', () => {
    MOCK_PROJECTS.forEach((project) => {
      expect(project.pillarScores).toHaveLength(9);
    });
  });

  it('all pillar scores are in range 1–5', () => {
    MOCK_PROJECTS.forEach((project) => {
      project.pillarScores.forEach((ps) => {
        expect(ps.score).toBeGreaterThanOrEqual(1);
        expect(ps.score).toBeLessThanOrEqual(5);
        expect(ps.previousScore).toBeGreaterThanOrEqual(1);
        expect(ps.previousScore).toBeLessThanOrEqual(5);
      });
    });
  });

  it('each project has at least 1 RAIDD item', () => {
    MOCK_PROJECTS.forEach((project) => {
      expect(project.raiddItems.length).toBeGreaterThanOrEqual(1);
    });
  });

  it('each project has at least 1 audit response', () => {
    MOCK_PROJECTS.forEach((project) => {
      expect(project.auditHistory.length).toBeGreaterThanOrEqual(1);
    });
  });

  it('project IDs are unique', () => {
    const ids = MOCK_PROJECTS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('ragFromScore()', () => {
  it('returns red for scores 1 and 2', () => {
    expect(ragFromScore(1)).toBe('red');
    expect(ragFromScore(2)).toBe('red');
  });

  it('returns amber for score 3', () => {
    expect(ragFromScore(3)).toBe('amber');
  });

  it('returns green for scores 4 and 5', () => {
    expect(ragFromScore(4)).toBe('green');
    expect(ragFromScore(5)).toBe('green');
  });
});

describe('avgScore()', () => {
  it('returns 0 for empty array', () => {
    expect(avgScore([])).toBe(0);
  });

  it('calculates correct average', () => {
    const scores = [
      { score: 4, pillarId: 'a', pillarName: 'A', previousScore: 3, ragStatus: 'green' as const, confidence: 'High' as const, lastUpdated: '' },
      { score: 2, pillarId: 'b', pillarName: 'B', previousScore: 3, ragStatus: 'red'   as const, confidence: 'Low'  as const, lastUpdated: '' },
    ];
    expect(avgScore(scores)).toBe(3);
  });
});

describe('getProject()', () => {
  it('returns the correct project by ID', () => {
    const project = getProject('hmrc-mtd');
    expect(project).toBeDefined();
    expect(project?.name).toBe('HMRC MTD Platform');
  });

  it('returns undefined for unknown ID', () => {
    expect(getProject('does-not-exist')).toBeUndefined();
  });
});

describe('getPortfolioSummary()', () => {
  it('returns correct total count', () => {
    const summary = getPortfolioSummary();
    expect(summary.total).toBe(MOCK_PROJECTS.length);
  });

  it('red + amber + green = total', () => {
    const summary = getPortfolioSummary();
    expect(summary.red + summary.amber + summary.green).toBe(summary.total);
  });

  it('avgOverall is between 1 and 5', () => {
    const summary = getPortfolioSummary();
    expect(summary.avgOverall).toBeGreaterThanOrEqual(1);
    expect(summary.avgOverall).toBeLessThanOrEqual(5);
  });

  it('criticalRaidds is a non-negative integer', () => {
    const summary = getPortfolioSummary();
    expect(summary.criticalRaidds).toBeGreaterThanOrEqual(0);
    expect(Number.isInteger(summary.criticalRaidds)).toBe(true);
  });
});
