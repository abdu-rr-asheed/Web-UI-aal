import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, join } from 'node:path';
import {
  summariseAxe,
  summarisePa11y,
  summariseContrast,
  summariseLighthouse,
  verdict,
} from './collect.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

/**
 * Self-tests for the audit dashboard (BR-02).
 *
 * The same argument as `tools/lint-gate`: a reporting tool that cannot be
 * shown to report a failure is indistinguishable from one that reports
 * nothing, and the second is worthless as evidence. These assert the merge
 * rules — especially the one that decides a MISSING source is a failure.
 */

const axeRecord = (over = {}) => ({
  scanId: 'home',
  engine: 'chromium',
  url: 'http://localhost/',
  counts: {
    violations: 0,
    passes: 30,
    incomplete: 1,
    inapplicable: 10,
    critical: 0,
    serious: 0,
    moderate: 0,
    minor: 0,
    ...(over.counts ?? {}),
  },
  violations: over.violations ?? [],
  ...over,
});

const cleanSummary = () => ({
  axe: summariseAxe([axeRecord()]),
  pa11y: summarisePa11y({ total: 1, passes: 1, errors: 0, results: { 'http://x/': [] } }),
  contrast: summariseContrast({ summary: { checks: 120, passed: 120, failed: 0, errors: 0 } }),
  lighthouse: summariseLighthouse([{ summary: { accessibility: 1 } }]),
});

describe('summariseAxe', () => {
  it('reports how many checks RAN, not only how many failed', () => {
    // "0 violations" is identical whether 33 checks passed or none executed.
    // Three separate defects in this project were exactly that shape.
    const s = summariseAxe([axeRecord()]);
    expect(s.checksRun).toBe(31);
    expect(s.violations).toBe(0);
  });

  it('counts only critical and serious as blocking (PRD §12.3)', () => {
    const s = summariseAxe([
      axeRecord({ counts: { violations: 3, critical: 1, serious: 1, moderate: 1 } }),
    ]);
    expect(s.blocking).toBe(2);
    expect(s.violations).toBe(3);
  });

  it('aggregates per engine, so a single-engine failure is visible', () => {
    const s = summariseAxe([
      axeRecord({ engine: 'chromium' }),
      axeRecord({ engine: 'webkit', counts: { violations: 1, serious: 1 } }),
    ]);
    expect(Object.keys(s.engines).sort()).toEqual(['chromium', 'webkit']);
    expect(s.engines.webkit.blocking).toBe(1);
    expect(s.engines.chromium.blocking).toBe(0);
  });

  it('ranks failing rules by affected nodes', () => {
    const s = summariseAxe([
      axeRecord({
        counts: { violations: 2 },
        violations: [
          { id: 'color-contrast', impact: 'serious', help: 'x', nodeCount: 2 },
          { id: 'label', impact: 'critical', help: 'y', nodeCount: 9 },
        ],
      }),
    ]);
    expect(s.topRules.map((r) => r.id)).toEqual(['label', 'color-contrast']);
  });

  it('reports absence as absence, not as a clean result', () => {
    const s = summariseAxe([]);
    expect(s.present).toBe(false);
    expect(s.blocking).toBe(0);
  });
});

describe('summarisePa11y', () => {
  it('reads pa11y-ci shape: results keyed by URL, not a flat array', () => {
    // Confirmed against the committed report. A guess at this shape would
    // produce zeroes for every field, which reads exactly like clean.
    const s = summarisePa11y({
      total: 1,
      errors: 2,
      results: {
        'http://x/': [
          { type: 'error', code: 'WCAG2AA.Principle1.Guideline1_3.1_3_1.F68' },
          { type: 'error', code: 'WCAG2AA.Principle1.Guideline1_3.1_3_1.F68' },
          { type: 'warning', code: 'something' },
        ],
      },
    });

    expect(s.present).toBe(true);
    expect(s.errors).toBe(2);
    expect(s.urls).toBe(1);
    expect(s.byCode[0].count).toBe(2);
  });

  it('treats a missing report as absent', () => {
    expect(summarisePa11y(null).present).toBe(false);
    expect(summarisePa11y({}).present).toBe(false);
  });
});

describe('summariseContrast', () => {
  it('uses the tool summary block when present', () => {
    const s = summariseContrast({
      commit: 'abc1234',
      themes: ['light', 'dark', 'high-contrast'],
      summary: { checks: 120, passed: 120, failed: 0, errors: 0 },
      exemptions: [1, 2],
    });
    expect(s).toMatchObject({ total: 120, passed: 120, failures: 0, themes: 3, exemptions: 2 });
  });

  it('recounts from results when there is no summary, using `pass` not `passes`', () => {
    const s = summariseContrast({ results: [{ pass: true }, { pass: false }, { pass: true }] });
    expect(s.total).toBe(3);
    expect(s.passed).toBe(2);
    expect(s.failures).toBe(1);
  });
});

describe('summariseLighthouse', () => {
  it('reports the MINIMUM score across runs', () => {
    // One bad route must not be averaged away by three good ones.
    const s = summariseLighthouse([
      { summary: { accessibility: 1 } },
      { summary: { accessibility: 0.91 } },
    ]);
    expect(s.min).toBe(0.91);
    expect(s.runs).toBe(2);
  });

  it('treats an empty manifest as absent', () => {
    expect(summariseLighthouse([]).present).toBe(false);
    expect(summariseLighthouse(null).present).toBe(false);
  });
});

describe('verdict — a MISSING source is a FAILURE', () => {
  it('passes when every source is present and within threshold', () => {
    const v = verdict(cleanSummary());
    expect(v.reasons).toEqual([]);
    expect(v.pass).toBe(true);
  });

  it.each(['axe', 'pa11y', 'contrast', 'lighthouse'])(
    'fails when the %s report was never produced',
    (source) => {
      /**
       * The central rule of this file. Grading only what is present is exactly
       * how a pipeline reports success for a check that never ran — the
       * forced-colors project that matched no test files (D-007), the reflow
       * project that did the same, and the coverage floors that are measured
       * and never compared. Absence is not evidence of cleanliness.
       */
      const s = cleanSummary();
      s[source] = { present: false };

      const v = verdict(s);
      expect(v.pass).toBe(false);
      expect(v.reasons.join(' ')).toContain('no ');
    },
  );

  it('fails on a blocking axe violation', () => {
    const s = cleanSummary();
    s.axe = summariseAxe([axeRecord({ counts: { violations: 1, critical: 1 } })]);
    expect(verdict(s).pass).toBe(false);
  });

  it('fails below the Lighthouse threshold of 0.98', () => {
    const s = cleanSummary();
    s.lighthouse = summariseLighthouse([{ summary: { accessibility: 0.97 } }]);
    expect(verdict(s).pass).toBe(false);
  });

  it('passes exactly at the threshold', () => {
    // 0.98 is allowed; an off-by-one here would reject a conforming build.
    const s = cleanSummary();
    s.lighthouse = summariseLighthouse([{ summary: { accessibility: 0.98 } }]);
    expect(verdict(s).pass).toBe(true);
  });

  it('fails on any contrast failure (TR-07 allows zero)', () => {
    const s = cleanSummary();
    s.contrast = summariseContrast({ summary: { checks: 120, passed: 119, failed: 1 } });
    expect(verdict(s).pass).toBe(false);
  });
});

/**
 * Pinned against REAL captured tool output, committed as fixtures.
 *
 * The first version of these read straight from `reports/`, which is
 * gitignored — so they passed here and would have failed in CI with ENOENT.
 * That is the same shape as the lint-gate probe writing into an empty
 * directory git does not store (fixed in 91b3586) and, more broadly, the same
 * shape as every "green locally, red on Ubuntu" defect this project has hit.
 * A fixture that lives outside the repository is not a fixture.
 *
 * These are verbatim tool output, not hand-written approximations. Hand-written
 * ones would encode the shape I ASSUMED, and both the Pa11y and contrast
 * summarisers were wrong about that shape on the first attempt — Pa11y keys
 * its results by URL rather than returning an array, and contrast items carry
 * `pass`, not `passes`. Either guess would have produced a summary of zeroes,
 * which reads exactly like a clean build.
 */
const fixture = (name) =>
  JSON.parse(readFileSync(join(ROOT, 'tools', 'report-generator', 'fixtures', name), 'utf8'));

describe('against real captured tool output', () => {
  it('summarises real contrast-validator output', () => {
    const s = summariseContrast(fixture('contrast-real.json'));

    expect(s.present).toBe(true);
    expect(s.total).toBeGreaterThan(0);
    expect(s.passed + s.failures).toBe(s.total);
    expect(s.themes).toBeGreaterThan(0);
  });

  it('summarises real pa11y-ci output', () => {
    const s = summarisePa11y(fixture('pa11y-real.json'));

    expect(s.present).toBe(true);
    expect(s.urls).toBeGreaterThan(0);
  });

  it('summarises real axe output, and reports the checks that ran', () => {
    const s = summariseAxe([fixture('axe-real.json')]);

    expect(s.present).toBe(true);
    expect(s.scans).toBe(1);
    // The number that makes "0 violations" mean something.
    expect(s.checksRun).toBeGreaterThan(0);
  });
});
