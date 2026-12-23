import { describe, it, expect } from 'vitest';
import {
  append,
  buildRecord,
  detectRegression,
  median,
  rejectReasons,
  summarise,
} from './trend.mjs';

const record = (overrides = {}) => ({
  date: '2026-12-24',
  commit: 'abc1234def',
  criticalCount: 0,
  seriousCount: 0,
  checksRun: 120,
  lighthouseMedian: 1,
  componentsCovered: 19,
  ...overrides,
});

describe('median — the Lighthouse figure the chart plots', () => {
  it('takes the middle of an odd-length set', () => {
    expect(median([0.9, 1, 0.95])).toBe(0.95);
  });

  it('averages the middle pair of an even-length set', () => {
    expect(median([0.9, 1])).toBe(0.95);
  });

  it('is null when nothing ran, rather than 0', () => {
    // 0 would plot as a catastrophic accessibility score; null plots as a gap,
    // which is what "Lighthouse did not run" actually means.
    expect(median([])).toBeNull();
  });

  it('ignores non-numbers rather than poisoning the result with NaN', () => {
    expect(median([1, undefined, 0.9, NaN])).toBe(0.95);
  });
});

describe('rejectReasons — a run that measured nothing is not a clean run', () => {
  it('accepts a real record', () => {
    expect(rejectReasons(record())).toEqual([]);
  });

  it('REJECTS zero checks, however clean it looks', () => {
    // The failure this exists for: a scan matching no elements reports zero
    // violations exactly like a clean scan. D-007, twice over.
    const reasons = rejectReasons(record({ checksRun: 0 }));
    expect(reasons).toHaveLength(1);
    expect(reasons[0]).toMatch(/zero violations means nothing/);
  });

  it('rejects zero components covered', () => {
    expect(rejectReasons(record({ componentsCovered: 0 }))[0]).toMatch(/no components/);
  });

  it('rejects a record with no date or commit', () => {
    expect(rejectReasons(record({ date: null }))[0]).toMatch(/no date/);
    expect(rejectReasons(record({ commit: '' }))[0]).toMatch(/no commit/);
  });
});

describe('append — the trend stays ordered and one row per night', () => {
  it('appends a valid record', () => {
    const result = append([], record());
    expect(result.appended).toBe(true);
    expect(result.trend).toHaveLength(1);
  });

  it('REFUSES to append a record that measured nothing', () => {
    const result = append([], record({ checksRun: 0 }));
    expect(result.appended).toBe(false);
    expect(result.trend).toEqual([]);
  });

  it('replaces a same-day record rather than adding a second', () => {
    // Two points for one night would weight the chart by how often CI was
    // retried, not by what was measured.
    const first = append([], record({ criticalCount: 3 })).trend;
    const second = append(first, record({ criticalCount: 0 })).trend;

    expect(second).toHaveLength(1);
    expect(second[0].criticalCount).toBe(0);
  });

  it('keeps the file sorted by date whatever order records arrive in', () => {
    let trend = append([], record({ date: '2026-12-24' })).trend;
    trend = append(trend, record({ date: '2026-12-22' })).trend;
    trend = append(trend, record({ date: '2026-12-23' })).trend;

    expect(trend.map((r) => r.date)).toEqual(['2026-12-22', '2026-12-23', '2026-12-24']);
  });
});

describe('detectRegression — compared against the previous night', () => {
  const yesterday = record({ date: '2026-12-23' });

  it('reports no regression on the first ever run', () => {
    const result = detectRegression([], record());
    expect(result.regressed).toBe(false);
    expect(result.baseline).toBeNull();
  });

  it('reports no regression when nothing got worse', () => {
    expect(detectRegression([yesterday], record()).regressed).toBe(false);
  });

  it('catches a rise in critical violations', () => {
    const result = detectRegression([yesterday], record({ criticalCount: 2 }));
    expect(result.regressed).toBe(true);
    expect(result.findings[0]).toMatch(/critical violations rose from 0 to 2/);
  });

  it('catches a rise in serious violations', () => {
    const result = detectRegression([yesterday], record({ seriousCount: 1 }));
    expect(result.findings[0]).toMatch(/serious violations rose/);
  });

  it('catches a DROP in components covered, even with violations at zero', () => {
    // The subtle one. Violations usually fall because coverage fell, and a
    // chart that only plots violations would show that as an improvement.
    const result = detectRegression([yesterday], record({ componentsCovered: 11 }));
    expect(result.regressed).toBe(true);
    expect(result.findings[0]).toMatch(/components covered fell from 19 to 11/);
  });

  it('catches checks run collapsing by more than a tenth', () => {
    const result = detectRegression([yesterday], record({ checksRun: 40 }));
    expect(result.findings[0]).toMatch(/matching less/);
  });

  it('tolerates small variation in checks run', () => {
    // Pages legitimately differ a little between runs; 10% is the threshold.
    expect(detectRegression([yesterday], record({ checksRun: 115 })).regressed).toBe(false);
  });

  it('catches a fall in the Lighthouse median', () => {
    const result = detectRegression([yesterday], record({ lighthouseMedian: 0.95 }));
    expect(result.findings[0]).toMatch(/Lighthouse accessibility median fell/);
  });

  it('ignores Lighthouse when either night did not run it', () => {
    const noLh = record({ date: '2026-12-23', lighthouseMedian: null });
    expect(detectRegression([noLh], record()).regressed).toBe(false);
    expect(detectRegression([yesterday], record({ lighthouseMedian: null })).regressed).toBe(false);
  });

  it('reports several findings at once', () => {
    const result = detectRegression(
      [yesterday],
      record({ criticalCount: 1, seriousCount: 2, componentsCovered: 3 }),
    );
    expect(result.findings).toHaveLength(3);
  });

  it('compares against the previous night, not the same night re-run', () => {
    const trend = [record({ date: '2026-12-22', criticalCount: 0 }), yesterday];
    const result = detectRegression(trend, record({ criticalCount: 1 }));
    expect(result.baseline.date).toBe('2026-12-23');
  });
});

describe('buildRecord', () => {
  it('carries checksRun so a clean run can be told from an empty one', () => {
    const r = buildRecord({
      date: '2026-12-24',
      commit: 'abc1234',
      axe: { critical: 0, serious: 1, checksRun: 33 },
      lighthouse: [1, 0.99],
      componentsCovered: 19,
    });
    expect(r.checksRun).toBe(33);
    expect(r.seriousCount).toBe(1);
    expect(r.lighthouseMedian).toBe(0.995);
  });

  it('defaults missing counts to zero, which rejectReasons will then catch', () => {
    const r = buildRecord({ date: '2026-12-24', commit: 'abc' });
    expect(r.checksRun).toBe(0);
    expect(rejectReasons(r).length).toBeGreaterThan(0);
  });
});

describe('summarise', () => {
  it('names the checks, not only the violations', () => {
    expect(summarise(record())).toBe(
      '2026-12-24 abc1234: 0 critical, 0 serious across 120 checks on 19 components (LH 1)',
    );
  });

  it('says so when Lighthouse did not run', () => {
    expect(summarise(record({ lighthouseMedian: null }))).toMatch(/no Lighthouse/);
  });
});
