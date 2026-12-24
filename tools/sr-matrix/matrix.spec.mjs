import { describe, it, expect } from 'vitest';
import {
  NOT_TESTED,
  PAIRINGS,
  UNIVERSAL_STEPS,
  completeness,
  parseKeyboardRows,
  parseScript,
  scaffold,
  toMarkdown,
  validate,
} from './matrix.mjs';

const DOC = `# Dialog

## Element and role

| Aspect | Specification |
| --- | --- |
| Element | A div |

## Keyboard interaction

| Key | APG result | Implemented by |
| --- | --- | --- |
| \`Tab\` | Moves to the next tabbable element. | CDK |
| \`Shift+Tab\` | Moves to the previous one. | CDK |
| \`Escape\` | Closes the dialog. | DismissService |

## States

| State | Attribute |
| --- | --- |
| Modality | aria-modal |
`;

const script = () => scaffold('dialog', parseKeyboardRows(DOC), '1.0.0');

/** Fill in one pairing completely, so only the field under test varies. */
const recorded = (stepOverrides = {}, pairingOverrides = {}) => {
  const s = script();
  const p = s.pairings[0];
  Object.assign(p, {
    tester: 'M R A Rasheed',
    date: '2026-12-24',
    atVersion: '2026.3',
    browserVersion: '147',
    ...pairingOverrides,
  });
  Object.assign(p.steps[0], {
    outcome: 'supports',
    announcement: 'Delete this account? dialog',
    notes: '',
    ...stepOverrides,
  });
  return s;
};

describe('parseKeyboardRows — steps come from the pattern doc, not from memory', () => {
  it('reads only the keyboard section', () => {
    const rows = parseKeyboardRows(DOC);
    expect(rows.map((r) => r.key)).toEqual(['Tab', 'Shift+Tab', 'Escape']);
  });

  it('keeps the expected result, which is what the tester checks against', () => {
    expect(parseKeyboardRows(DOC)[2].result).toBe('Closes the dialog.');
  });

  it('ignores the header and separator rows', () => {
    expect(parseKeyboardRows(DOC).some((r) => /^-+$/.test(r.key) || r.key === 'Key')).toBe(false);
  });

  it('tolerates a doc with no keyboard section rather than throwing', () => {
    // The docs were hand-written over five sprints and vary. A parser that
    // demanded one shape would return nothing for half the library, and a
    // script with no steps reads exactly like a component with no keyboard.
    expect(parseKeyboardRows('# Thing\n\nNo keyboard here.')).toEqual([]);
  });

  it('handles a doc with two keyboard sections, as Choice and Select have', () => {
    const two =
      DOC +
      '\n## Keyboard — multi-select\n\n| Key | Result |\n| --- | --- |\n| `Ctrl+A` | Selects all. |\n';
    expect(parseKeyboardRows(two).map((r) => r.key)).toContain('Ctrl+A');
  });
});

describe('scaffold — cannot produce a tested result', () => {
  it('covers the three pairings TR-09 names, plus JAWS as opportunistic', () => {
    const s = script();
    expect(s.pairings.filter((p) => p.required).map((p) => p.id)).toEqual([
      'nvda-firefox',
      'nvda-chrome',
      'voiceover-safari',
    ]);
    expect(s.pairings.find((p) => p.id === 'jaws-chrome').required).toBe(false);
  });

  it('gives every pairing the universal steps AND every APG row', () => {
    const steps = script().pairings[0].steps;
    expect(steps).toHaveLength(UNIVERSAL_STEPS.length + 3);
    expect(steps.filter((s) => s.kind === 'apg-row')).toHaveLength(3);
  });

  it('marks EVERY step not-tested, with no tester and no date', () => {
    const s = script();
    expect(s.pairings.every((p) => p.steps.every((st) => st.outcome === NOT_TESTED))).toBe(true);
    expect(s.pairings.every((p) => p.tester === null && p.date === null)).toBe(true);
  });

  it('records which pattern doc it came from', () => {
    expect(script().source).toBe('docs/patterns/dialog.md');
  });
});

describe('validate — a verdict nobody can check is not evidence', () => {
  it('accepts a fully recorded step', () => {
    expect(validate(recorded()).problems).toEqual([]);
  });

  it('accepts a wholly untested script — incomplete is not invalid', () => {
    expect(validate(script()).ok).toBe(true);
  });

  it('REFUSES an outcome with no record of what was announced', () => {
    const result = validate(recorded({ announcement: '   ' }));
    expect(result.ok).toBe(false);
    expect(result.problems[0]).toMatch(/what was announced/);
  });

  for (const field of ['tester', 'date', 'atVersion', 'browserVersion']) {
    it(`REFUSES results recorded with no ${field}`, () => {
      const result = validate(recorded({}, { [field]: null }));
      expect(result.problems.some((p) => p.includes(field))).toBe(true);
    });
  }

  it('refuses a non-ISO date', () => {
    expect(
      validate(recorded({}, { date: '24/12/2026' })).problems.some((p) => p.includes('YYYY-MM-DD')),
    ).toBe(true);
  });

  it('refuses an invented outcome', () => {
    expect(
      validate(recorded({ outcome: 'mostly ok' })).problems.some((p) => p.includes('mostly ok')),
    ).toBe(true);
  });

  it('refuses a failure with no note saying what is wrong', () => {
    const result = validate(recorded({ outcome: 'does-not-support', notes: '' }));
    expect(result.problems.some((p) => p.includes('what is wrong'))).toBe(true);
  });

  it('accepts a failure that describes itself', () => {
    const result = validate(
      recorded({ outcome: 'does-not-support', notes: 'Announced as "button", not "dialog".' }),
    );
    expect(result.problems).toEqual([]);
  });
});

describe('markdown round-trip — the file a tester fills in is the file we read', () => {
  it('survives generate then parse', () => {
    const s = script();
    const back = parseScript(toMarkdown(s), 'dialog', '1.0.0');

    expect(back.pairings).toHaveLength(PAIRINGS.length);
    expect(back.pairings[0].steps).toHaveLength(s.pairings[0].steps.length);
    expect(back.pairings[0].steps.every((st) => st.outcome === NOT_TESTED)).toBe(true);
  });

  it('carries filled-in provenance and announcements back', () => {
    const back = parseScript(toMarkdown(recorded()), 'dialog', '1.0.0');
    const p = back.pairings[0];

    expect(p.tester).toBe('M R A Rasheed');
    expect(p.date).toBe('2026-12-24');
    expect(p.atVersion).toBe('2026.3');
    expect(p.steps[0].outcome).toBe('supports');
    expect(p.steps[0].announcement).toBe('Delete this account? dialog');
  });

  it('a filled-in script still validates after a round trip', () => {
    expect(validate(parseScript(toMarkdown(recorded()), 'dialog', '1.0.0')).ok).toBe(true);
  });

  it('escapes a pipe in an APG result rather than breaking the table', () => {
    const piped = scaffold('x', [{ key: 'A', result: 'Does one | or the other.' }], '1.0.0');
    const back = parseScript(toMarkdown(piped), 'x', '1.0.0');
    expect(back.pairings[0].steps).toHaveLength(UNIVERSAL_STEPS.length + 1);
  });
});

describe('completeness — counts only the pairings TR-09 requires', () => {
  it('ignores the opportunistic JAWS pairing', () => {
    const s = script();
    const perPairing = s.pairings[0].steps.length;
    expect(completeness(s).steps).toBe(perPairing * 3);
  });

  it('reports a fresh script as entirely untested', () => {
    const c = completeness(script());
    expect(c.tested).toBe(0);
    expect(c.complete).toBe(false);
  });

  it('is not complete merely because validation passed', () => {
    // The trap: an untouched script is VALID — it claims nothing — so
    // "no problems" must never be read as "the testing is done".
    const s = script();
    expect(validate(s).ok).toBe(true);
    expect(completeness(s).complete).toBe(false);
  });

  it('counts recorded steps', () => {
    expect(completeness(recorded()).tested).toBe(1);
  });
});
