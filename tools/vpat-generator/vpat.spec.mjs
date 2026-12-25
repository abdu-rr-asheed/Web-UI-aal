import { describe, it, expect } from 'vitest';
import { CONFORMANCE, NOT_EVALUATED, byPrinciple, render, summarise, toRow } from './vpat.mjs';

const record = (overrides = {}) => ({
  sc: '1.3.1',
  title: 'Info and Relationships',
  level: 'AA',
  principle: 'Perceivable',
  newInWcag22: false,
  componentScope: ['button', 'dialog'],
  verdict: 'supports',
  method: 'expert',
  evidenceRef: 'docs/patterns/button.md',
  reviewer: 'M R A Rasheed',
  date: '2026-12-25',
  notes: '',
  ...overrides,
});

describe('toRow — a verdict becomes an ITI conformance level', () => {
  for (const [verdict, level] of Object.entries(CONFORMANCE)) {
    it(`maps "${verdict}" to "${level}"`, () => {
      expect(toRow(record({ verdict })).conformance).toBe(level);
    });
  }

  it('maps an UNASSESSED criterion to Not Evaluated, not to anything flattering', () => {
    // The whole point. The ITI template has no term for "nobody looked", and
    // defaulting to any of its four would be a claim nobody made.
    const row = toRow(record({ verdict: 'not-assessed', method: null, reviewer: null }));
    expect(row.conformance).toBe(NOT_EVALUATED);
    expect(row.evaluated).toBe(false);
    expect(row.remarks).toMatch(/Not evaluated/);
  });

  it('treats an unknown verdict as Not Evaluated rather than passing it through', () => {
    expect(toRow(record({ verdict: 'looks fine' })).conformance).toBe(NOT_EVALUATED);
  });

  it('builds remarks from the evidence the checklist carries', () => {
    const remarks = toRow(record({ notes: 'Verified with NVDA.' })).remarks;
    expect(remarks).toContain('Verified with NVDA.');
    expect(remarks).toContain('Scope: button, dialog.');
    expect(remarks).toContain('Method: expert.');
    expect(remarks).toContain('Evidence: docs/patterns/button.md.');
    expect(remarks).toContain('Reviewed by M R A Rasheed, 2026-12-25.');
  });

  it('marks criteria new in WCAG 2.2', () => {
    expect(toRow(record({ sc: '2.4.11', newInWcag22: true })).newInWcag22).toBe(true);
  });
});

describe('summarise — the honesty gate', () => {
  it('is NOT trustworthy while anything is unevaluated', () => {
    const rows = [record(), record({ sc: '1.4.3', verdict: 'not-assessed' })].map(toRow);
    const s = summarise(rows);
    expect(s.trustworthy).toBe(false);
    expect(s.notEvaluated).toBe(1);
  });

  it('is trustworthy only when every criterion has a verdict', () => {
    const rows = [record(), record({ sc: '1.4.3', verdict: 'not-applicable' })].map(toRow);
    expect(summarise(rows).trustworthy).toBe(true);
  });

  it('counts "does-not-support" as evaluated — a failure is still a finding', () => {
    const rows = [
      record({ verdict: 'does-not-support', notes: 'Select changes value while closed.' }),
    ].map(toRow);
    const s = summarise(rows);
    expect(s.trustworthy).toBe(true);
    expect(s.counts['Does Not Support']).toBe(1);
  });

  it('refuses to call an empty report trustworthy', () => {
    expect(summarise([]).trustworthy).toBe(false);
  });
});

describe('byPrinciple — POUR order', () => {
  it('orders the groups P, O, U, R regardless of input order', () => {
    const rows = [
      record({ sc: '4.1.2', principle: 'Robust' }),
      record({ sc: '1.3.1', principle: 'Perceivable' }),
      record({ sc: '3.3.1', principle: 'Understandable' }),
      record({ sc: '2.1.1', principle: 'Operable' }),
    ].map(toRow);

    expect(byPrinciple(rows).map(([p]) => p)).toEqual([
      'Perceivable',
      'Operable',
      'Understandable',
      'Robust',
    ]);
  });

  it('omits a principle with no criteria rather than printing an empty table', () => {
    const rows = [record()].map(toRow);
    expect(byPrinciple(rows).map(([p]) => p)).toEqual(['Perceivable']);
  });
});

describe('render — the document a procurement officer reads', () => {
  const build = (records) => {
    const rows = records.map(toRow);
    return render({
      rows,
      summary: summarise(rows),
      release: '1.0.0',
      product: 'Angular Aria Library (AAL)',
      generated: '2026-12-25',
    });
  };

  it('puts an unmissable warning at the top when anything is unevaluated', () => {
    const doc = build([record(), record({ sc: '1.4.3', verdict: 'not-assessed' })]);
    expect(doc).toMatch(/INCOMPLETE and must not be used for procurement/);
    expect(doc).toMatch(/1 of 2/);
  });

  it('omits the warning only when the report is complete', () => {
    const doc = build([record()]);
    expect(doc).not.toMatch(/INCOMPLETE/);
  });

  it('explains that Not Evaluated is not an ITI term', () => {
    // A reader who does not know the template must not mistake it for one.
    expect(build([record({ verdict: 'not-assessed' })])).toMatch(/not an ITI term/);
  });

  it('states the scope limit — the library, not an application built with it', () => {
    expect(build([record()])).toMatch(
      /can still\s*\n?fail criteria this report marks as supported/,
    );
  });

  it('names its own provenance, including the 57% automation ceiling', () => {
    const doc = build([record()]);
    expect(doc).toMatch(/reports\/wcag-checklist\/1\.0\.0\.json/);
    expect(doc).toMatch(/57%/);
  });

  it('escapes a pipe in remarks rather than breaking the table', () => {
    const doc = build([record({ notes: 'Fails in Firefox | passes in Chromium.' })]);
    const row = doc.split('\n').find((l) => l.includes('Fails in Firefox'));

    // Count UNESCAPED pipes: an escaped one is still the character `|`, so a
    // naive split sees it and reports a broken table that renders perfectly.
    expect(row.split(/(?<!\\)\|/).length - 1).toBe(5); // 4 columns -> 5 delimiters
    expect(row).toContain('\\|');
  });

  it('marks criteria new in 2.2 in the table', () => {
    expect(
      build([record({ sc: '2.5.8', title: 'Target Size (Minimum)', newInWcag22: true })]),
    ).toMatch(/new in 2\.2/);
  });
});
