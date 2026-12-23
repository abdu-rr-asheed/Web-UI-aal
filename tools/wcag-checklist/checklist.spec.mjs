import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { NOT_ASSESSED, completeness, parseAppendixB, scaffold, validate } from './checklist.mjs';

/** The real PRD, not a fixture: Appendix B moving is a thing these tests must catch. */
function findRoot(from) {
  let dir = resolve(from);
  for (;;) {
    try {
      readFileSync(join(dir, 'angular.json'));
      return dir;
    } catch {
      const parent = dirname(dir);
      if (parent === dir) throw new Error('workspace root not found');
      dir = parent;
    }
  }
}

const PRD = readFileSync(join(findRoot(process.cwd()), 'PRD.md'), 'utf8');
const CRITERIA = parseAppendixB(PRD);

const complete = (overrides = {}) => ({
  sc: '1.3.1',
  title: 'Info and Relationships',
  level: 'AA',
  principle: 'Perceivable',
  componentScope: ['button'],
  verdict: 'supports',
  method: 'expert',
  evidenceRef: 'docs/patterns/button.md',
  reviewer: 'M R A Rasheed',
  date: '2026-12-23',
  notes: '',
  ...overrides,
});

/** A checklist covering every in-scope SC, so only the record under test varies. */
const full = (records = []) => {
  const byScs = new Map(records.map((r) => [r.sc, r]));
  return {
    release: '1.0.0',
    records: CRITERIA.map((c) => byScs.get(c.sc) ?? { sc: c.sc, verdict: NOT_ASSESSED, notes: '' }),
  };
};

describe('parseAppendixB — the SC scope list has a single origin', () => {
  it('finds every criterion the PRD lists', () => {
    // Appendix B as of 2026-12-23: 14 + 19 + 12 + 2.
    expect(CRITERIA).toHaveLength(47);
  });

  it('covers all four POUR principles', () => {
    expect(new Set(CRITERIA.map((c) => c.principle))).toEqual(
      new Set(['Perceivable', 'Operable', 'Understandable', 'Robust']),
    );
  });

  it('parses a criterion number and a title', () => {
    const sc = CRITERIA.find((c) => c.sc === '1.4.3');
    expect(sc.title).toBe('Contrast (Minimum)');
    expect(sc.principle).toBe('Perceivable');
  });

  it('keeps the combined language criterion as the PRD writes it', () => {
    expect(CRITERIA.find((c) => c.sc === '3.1.1/3.1.2')?.title).toBe('Language');
  });

  it('marks the criteria new in WCAG 2.2', () => {
    const newOnes = CRITERIA.filter((c) => c.newInWcag22).map((c) => c.sc);
    expect(newOnes).toContain('2.4.11');
    expect(newOnes).toContain('2.5.7');
    expect(newOnes).toContain('2.5.8');
    expect(newOnes).toContain('3.2.6');
    expect(newOnes).toContain('3.3.7');
    expect(newOnes).toContain('3.3.8');
    expect(newOnes).not.toContain('1.3.1');
  });

  it('excludes SC 4.1.1 Parsing, removed in WCAG 2.2', () => {
    expect(CRITERIA.map((c) => c.sc)).not.toContain('4.1.1');
  });

  it('throws rather than returning nothing when Appendix B is gone', () => {
    expect(() => parseAppendixB('# A PRD with no appendices')).toThrow(/Appendix B/);
  });
});

describe('scaffold — cannot produce a conformance claim', () => {
  const sheet = scaffold(CRITERIA, '1.0.0');

  it('emits one record per in-scope criterion', () => {
    expect(sheet.records).toHaveLength(CRITERIA.length);
  });

  it('marks EVERY record not-assessed', () => {
    expect(sheet.records.every((r) => r.verdict === NOT_ASSESSED)).toBe(true);
  });

  it('names no reviewer and no date', () => {
    expect(sheet.records.every((r) => r.reviewer === null && r.date === null)).toBe(true);
  });

  it('records where the scope list came from', () => {
    expect(sheet.source).toBe('PRD.md Appendix B');
  });
});

describe('validate — a claim needs someone who made it', () => {
  it('accepts a complete, evidenced record', () => {
    expect(validate(full([complete()]), CRITERIA).problems).toEqual([]);
  });

  it('accepts a wholly unassessed scaffold — incomplete is not invalid', () => {
    expect(validate(scaffold(CRITERIA, '1.0.0'), CRITERIA).ok).toBe(true);
  });

  for (const field of ['method', 'evidenceRef', 'reviewer', 'date']) {
    it(`REFUSES "supports" with no ${field}`, () => {
      const result = validate(full([complete({ [field]: null })]), CRITERIA);
      expect(result.ok).toBe(false);
      expect(result.problems.some((p) => p.includes(field))).toBe(true);
    });
  }

  it('REFUSES "partially-supports" with no evidence either', () => {
    const result = validate(
      full([complete({ verdict: 'partially-supports', evidenceRef: null })]),
      CRITERIA,
    );
    expect(result.problems.some((p) => p.includes('evidenceRef'))).toBe(true);
  });

  it('REFUSES "does-not-support" with no notes — a finding must be described', () => {
    const result = validate(full([complete({ verdict: 'does-not-support', notes: '' })]), CRITERIA);
    expect(result.problems.some((p) => p.includes('what fails'))).toBe(true);
  });

  it('REFUSES "not-applicable" asserted without argument', () => {
    const result = validate(full([complete({ verdict: 'not-applicable', notes: '  ' })]), CRITERIA);
    expect(result.problems.some((p) => p.includes('does not apply'))).toBe(true);
  });

  it('accepts "does-not-support" when it says what fails', () => {
    const result = validate(
      full([
        complete({ verdict: 'does-not-support', notes: 'Select changes value while closed.' }),
      ]),
      CRITERIA,
    );
    expect(result.problems).toEqual([]);
  });

  it('rejects an invented verdict', () => {
    const result = validate(full([complete({ verdict: 'mostly-fine' })]), CRITERIA);
    expect(result.problems.some((p) => p.includes('mostly-fine'))).toBe(true);
  });

  it('rejects an invented method', () => {
    const result = validate(full([complete({ method: 'vibes' })]), CRITERIA);
    expect(result.problems.some((p) => p.includes('vibes'))).toBe(true);
  });

  it('rejects a criterion outside Appendix B', () => {
    const sheet = full();
    sheet.records.push(complete({ sc: '1.4.6' })); // AAA, out of scope
    const result = validate(sheet, CRITERIA);
    expect(result.problems.some((p) => p.includes('1.4.6'))).toBe(true);
  });

  it('rejects a duplicated criterion', () => {
    const sheet = full();
    sheet.records.push(complete({ sc: '1.3.1' }));
    expect(validate(sheet, CRITERIA).problems.some((p) => p.includes('more than once'))).toBe(true);
  });

  it('reports every criterion missing from the checklist', () => {
    const result = validate({ release: '1.0.0', records: [complete()] }, CRITERIA);
    expect(result.problems.filter((p) => p.includes('missing from the checklist'))).toHaveLength(
      CRITERIA.length - 1,
    );
  });

  it('rejects a non-ISO date', () => {
    const result = validate(full([complete({ date: '23/12/2026' })]), CRITERIA);
    expect(result.problems.some((p) => p.includes('YYYY-MM-DD'))).toBe(true);
  });

  it('refuses a checklist with no release', () => {
    expect(validate({ records: [] }, CRITERIA).problems.some((p) => p.includes('release'))).toBe(
      true,
    );
  });

  it('refuses a checklist with no records array', () => {
    expect(validate({ release: '1.0.0' }, CRITERIA).ok).toBe(false);
  });
});

describe('completeness — how much of the review is actually done', () => {
  it('reports a fresh scaffold as entirely unassessed', () => {
    const c = completeness(scaffold(CRITERIA, '1.0.0'));
    expect(c.assessed).toBe(0);
    expect(c.remaining).toBe(CRITERIA.length);
    expect(c.complete).toBe(false);
  });

  it('counts verdicts once some are filled in', () => {
    const c = completeness(
      full([complete(), complete({ sc: '1.4.3', verdict: 'does-not-support', notes: 'x' })]),
    );
    expect(c.assessed).toBe(2);
    expect(c.byVerdict.supports).toBe(1);
    expect(c.byVerdict['does-not-support']).toBe(1);
    expect(c.complete).toBe(false);
  });

  it('is not complete merely because nothing is wrong', () => {
    // The trap this guards: validate() passes a wholly unassessed scaffold,
    // so "no problems" must never be read as "review done".
    const sheet = scaffold(CRITERIA, '1.0.0');
    expect(validate(sheet, CRITERIA).ok).toBe(true);
    expect(completeness(sheet).complete).toBe(false);
  });
});
