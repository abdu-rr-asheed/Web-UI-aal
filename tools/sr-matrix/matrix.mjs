/**
 * Manual screen-reader test scripts, generated per component (TR-09, DR-03).
 *
 * TR-09 is a **MUST**: scripts shall exist per component for NVDA+Firefox,
 * NVDA+Chrome and VoiceOver+Safari, with dated recorded outcomes. None existed.
 * It is also the single requirement no amount of automation can satisfy — PRD
 * Figure 6 puts levels 0–3 at roughly 57% of real WCAG failures, and levels 4
 * and 5 are what the remainder needs.
 *
 * So this tool does the half a machine can do: it derives the steps from the
 * keyboard tables the pattern docs already carry, so the script covers every
 * APG interaction row rather than whatever the tester remembers to try, and it
 * leaves every outcome blank.
 *
 * ## Nothing here can produce a result
 *
 * Same rule as the WCAG checklist: `scaffold()` emits unrecorded rows, and a
 * recorded row is only valid with a tester, a date, the AT and browser
 * versions, **and the words the screen reader actually said**.
 *
 * That last field is the one that matters. "Pass" on its own is unfalsifiable
 * and unreviewable — a supervisor cannot check it, and neither can the person
 * who wrote it three weeks later. A transcript of the announcement can be
 * argued with, which is the point.
 */

/** PRD §6.6. The three pairings TR-09 names, in the order it names them. */
export const PAIRINGS = [
  { id: 'nvda-firefox', at: 'NVDA', browser: 'Firefox', platform: 'Windows 11', required: true },
  { id: 'nvda-chrome', at: 'NVDA', browser: 'Chrome', platform: 'Windows 11', required: true },
  { id: 'voiceover-safari', at: 'VoiceOver', browser: 'Safari', platform: 'macOS', required: true },
  { id: 'jaws-chrome', at: 'JAWS', browser: 'Chrome', platform: 'Windows 11', required: false },
];

export const OUTCOMES = ['supports', 'partially-supports', 'does-not-support'];
export const NOT_TESTED = 'not-tested';

/**
 * Pull the keyboard rows out of a pattern doc.
 *
 * Deliberately tolerant: the docs were written by hand over five sprints and
 * their keyboard tables differ in column count and heading wording. A parser
 * that demanded one shape would quietly return nothing for half the library,
 * and a script with no steps reads exactly like a component with no keyboard.
 *
 * Returns `{ key, result }` per row, skipping separators and headers.
 */
export function parseKeyboardRows(markdown) {
  const rows = [];
  let inKeyboardSection = false;

  for (const line of markdown.split('\n')) {
    if (line.startsWith('#')) {
      inKeyboardSection = /^#{2,3}\s+keyboard/i.test(line);
      continue;
    }
    if (!inKeyboardSection || !line.trim().startsWith('|')) continue;

    const cells = line
      .split('|')
      .slice(1, -1)
      .map((c) => c.trim());
    if (cells.length < 2) continue;
    if (/^-+$/.test(cells[0].replace(/[\s:]/g, ''))) continue; // separator
    if (/^key$/i.test(cells[0])) continue; // header

    const key = cells[0].replace(/`/g, '').trim();
    if (!key) continue;

    rows.push({ key, result: cells[1].replace(/\*\*/g, '').trim() });
  }

  return rows;
}

/** The checks every component gets, whatever its pattern. */
export const UNIVERSAL_STEPS = [
  {
    id: 'name',
    prompt: 'Move the virtual cursor onto the component. What is announced?',
    looking_for: 'Its role and its accessible name, in that order, with nothing extra.',
  },
  {
    id: 'state',
    prompt:
      'Change the component\u2019s state (select, expand, check, sort \u2014 whatever it does).',
    looking_for: 'The new state is announced WITHOUT the user having to move away and back.',
  },
  {
    id: 'focus-visible-to-at',
    prompt: 'Tab to the component from outside it.',
    looking_for: 'Focus lands where the visual focus ring is. The two must not disagree.',
  },
  {
    id: 'browse-mode',
    prompt:
      'Read through the component with the virtual cursor (NVDA browse mode / VoiceOver QuickNav), not Tab.',
    looking_for:
      'Every piece of information a sighted user gets is reachable, and nothing hidden is read.',
  },
];

/** One component's script, every outcome blank. */
export function scaffold(component, keyboardRows, release) {
  return {
    component,
    release,
    generated: new Date().toISOString().slice(0, 10),
    source: `docs/patterns/${component}.md`,
    pairings: PAIRINGS.map((p) => ({
      ...p,
      steps: [
        ...UNIVERSAL_STEPS.map((s) => ({ ...s, kind: 'universal' })),
        ...keyboardRows.map((r) => ({
          id: `key:${r.key}`,
          kind: 'apg-row',
          prompt: `Press ${r.key}.`,
          looking_for: r.result,
        })),
      ].map((step) => ({
        ...step,
        outcome: NOT_TESTED,
        announcement: '',
        notes: '',
      })),
      tester: null,
      date: null,
      atVersion: null,
      browserVersion: null,
    })),
  };
}

/**
 * Check a completed script.
 *
 * A row claiming an outcome has to carry what was heard. Everything else is
 * provenance: who, when, and on which versions — because AT behaviour changes
 * between releases, and an undated result cannot be reproduced or challenged.
 */
export function validate(script) {
  const problems = [];

  for (const pairing of script.pairings ?? []) {
    const recorded = (pairing.steps ?? []).filter((s) => s.outcome !== NOT_TESTED);
    if (recorded.length === 0) continue; // untested is incomplete, not invalid

    for (const field of ['tester', 'date', 'atVersion', 'browserVersion']) {
      if (!pairing[field]) {
        problems.push(`${script.component}/${pairing.id}: results recorded with no ${field}.`);
      }
    }
    if (pairing.date && !/^\d{4}-\d{2}-\d{2}$/.test(pairing.date)) {
      problems.push(`${script.component}/${pairing.id}: date "${pairing.date}" is not YYYY-MM-DD.`);
    }

    for (const step of recorded) {
      if (!OUTCOMES.includes(step.outcome)) {
        problems.push(
          `${script.component}/${pairing.id}/${step.id}: outcome "${step.outcome}" is not one of ${OUTCOMES.join(', ')}.`,
        );
        continue;
      }
      if (!step.announcement?.trim()) {
        problems.push(
          `${script.component}/${pairing.id}/${step.id}: outcome "${step.outcome}" with no record of what was announced. ` +
            `A verdict nobody can check is not evidence.`,
        );
      }
      if (step.outcome !== 'supports' && !step.notes?.trim()) {
        problems.push(
          `${script.component}/${pairing.id}/${step.id}: "${step.outcome}" with no notes saying what is wrong.`,
        );
      }
    }
  }

  return { ok: problems.length === 0, problems };
}

/** How much of a script is actually done. */
export function completeness(script) {
  const required = (script.pairings ?? []).filter((p) => p.required);
  const steps = required.flatMap((p) => p.steps ?? []);
  const tested = steps.filter((s) => s.outcome !== NOT_TESTED);

  return {
    requiredPairings: required.length,
    steps: steps.length,
    tested: tested.length,
    remaining: steps.length - tested.length,
    complete: steps.length > 0 && tested.length === steps.length,
  };
}

/** Escape a cell so a pipe in an APG result does not break the table. */
const cell = (text) =>
  String(text ?? '')
    .replace(/\|/g, '\\|')
    .replace(/\n+/g, ' ')
    .trim();

/**
 * Render one component's script as markdown.
 *
 * Markdown rather than JSON because a person fills this in, often beside a
 * machine running a screen reader, sometimes on paper. The table shape is
 * generated and therefore regular, so `parseScript` can read it back.
 */
export function toMarkdown(script) {
  const out = [];
  out.push(`# Screen-reader script — ${script.component}`);
  out.push('');
  out.push(`**Requirement:** TR-09 (MUST) · **Release:** ${script.release}`);
  out.push(
    `**Generated:** ${script.generated} from \`${script.source}\` — do not edit by hand above this line.`,
  );
  out.push('');
  out.push('---');
  out.push('');
  out.push('## Before you start');
  out.push('');
  out.push('- Run the docs app (`npm run start:docs`) or the playground, not Storybook —');
  out.push('  Storybook\u2019s own chrome sits in the accessibility tree and will be read out.');
  out.push(
    '- Record **what the screen reader actually said**, not whether you were happy with it.',
  );
  out.push('  A bare "pass" cannot be reviewed by your supervisor, or by you in three weeks.');
  out.push('- An outcome is one of `supports`, `partially-supports`, `does-not-support`.');
  out.push('  Anything other than `supports` needs a note saying what is wrong.');
  out.push('- Leave a row `not-tested` rather than guessing. An honest gap is a finding;');
  out.push('  a guess is a false claim in a dissertation.');
  out.push('');

  for (const pairing of script.pairings) {
    const label = `${pairing.at} + ${pairing.browser}`;
    out.push(`## ${label}${pairing.required ? '' : ' *(opportunistic — not required by TR-09)*'}`);
    out.push('');
    out.push(`Platform: ${pairing.platform}`);
    out.push('');
    out.push('| Field | Value |');
    out.push('| --- | --- |');
    out.push(`| Tester | ${pairing.tester ?? ''} |`);
    out.push(`| Date (YYYY-MM-DD) | ${pairing.date ?? ''} |`);
    out.push(`| ${pairing.at} version | ${pairing.atVersion ?? ''} |`);
    out.push(`| ${pairing.browser} version | ${pairing.browserVersion ?? ''} |`);
    out.push('');
    out.push('| # | Do this | Expected | Outcome | What was announced | Notes |');
    out.push('| --- | --- | --- | --- | --- | --- |');

    pairing.steps.forEach((step, i) => {
      out.push(
        `| ${i + 1} | ${cell(step.prompt)} | ${cell(step.looking_for)} | ${step.outcome} | ${cell(step.announcement)} | ${cell(step.notes)} |`,
      );
    });
    out.push('');
  }

  out.push('---');
  out.push('');
  out.push('## When every required pairing is complete');
  out.push('');
  out.push(`1. Tick the manual rows in \`docs/patterns/${script.component}.md\`, with the date.`);
  out.push('2. Record any `does-not-support` as a defect, not as a waiver —');
  out.push('   PRD §12.4 forbids waiving a critical or serious failure.');
  out.push('3. Feed the verdicts into `reports/wcag-checklist/<release>.json`,');
  out.push('   with `method: "expert"` and this file as the `evidenceRef`.');
  out.push('');

  return out.join('\n');
}

/** Split a markdown table row on unescaped pipes, and unescape the cells. */
function splitRow(line) {
  return line
    .split(/(?<!\\)\|/)
    .slice(1, -1)
    .map((c) => c.replace(/\\\|/g, '|').trim());
}

/** Read a filled-in script back, so completed work can be checked. */
export function parseScript(markdown, component, release) {
  const lines = markdown.split('\n');
  const pairings = [];
  let current = null;

  const byLabel = new Map(PAIRINGS.map((p) => [`${p.at} + ${p.browser}`, p]));

  for (const line of lines) {
    const heading = /^##\s+(.+?)(?:\s+\*\(.*)?$/.exec(line);
    if (heading && byLabel.has(heading[1].trim())) {
      current = {
        ...byLabel.get(heading[1].trim()),
        steps: [],
        tester: null,
        date: null,
        atVersion: null,
        browserVersion: null,
      };
      pairings.push(current);
      continue;
    }
    if (!current || !line.trim().startsWith('|')) continue;

    // Split on UNESCAPED pipes only, then unescape. Splitting on every pipe
    // gave a seven-cell row for any step whose expected result contained one,
    // and a row with the wrong cell count is silently dropped below — so a
    // step would vanish from the parsed script while looking fine in the file.
    const cells = splitRow(line);

    if (cells.length === 2) {
      const [field, value] = cells;
      if (/^tester$/i.test(field)) current.tester = value || null;
      else if (/^date/i.test(field)) current.date = value || null;
      else if (new RegExp(`^${current.at} version$`, 'i').test(field))
        current.atVersion = value || null;
      else if (new RegExp(`^${current.browser} version$`, 'i').test(field))
        current.browserVersion = value || null;
      continue;
    }

    if (cells.length === 6 && /^\d+$/.test(cells[0])) {
      current.steps.push({
        id: `step-${cells[0]}`,
        prompt: cells[1],
        looking_for: cells[2],
        outcome: cells[3] || NOT_TESTED,
        announcement: cells[4],
        notes: cells[5],
      });
    }
  }

  return { component, release, pairings };
}
