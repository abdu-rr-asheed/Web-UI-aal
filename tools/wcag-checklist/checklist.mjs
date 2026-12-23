/**
 * The WCAG 2.2 AA conformance checklist: parse, scaffold, validate (DR-04, RQ2).
 *
 * `reports/wcag-checklist/<release>.json` is the direct input to the VPAT
 * generator and to RQ2 in PRD §13. It is the one artefact in this repository
 * that records a **human judgement** rather than a measurement, which makes it
 * the one most worth protecting from being quietly filled in.
 *
 * So the rules here are deliberately unhelpful in one specific way: nothing in
 * this file can produce a passing verdict. `scaffold()` emits every record as
 * `not-assessed`, and `validate()` refuses a `supports` verdict that has no
 * reviewer, no date and no evidence reference. A conformance claim that a
 * script could generate on its own would be worth nothing, and an examiner
 * would be right to say so.
 *
 * The SC list is parsed from PRD Appendix B rather than copied, so there is a
 * single origin for what "in scope" means — the same property the library
 * claims for its ARIA attributes.
 */

export const VERDICTS = ['supports', 'partially-supports', 'does-not-support', 'not-applicable'];
export const METHODS = ['automated', 'expert', 'user-testing'];

/** Verdicts that assert something and therefore require evidence. */
const CLAIMING_VERDICTS = ['supports', 'partially-supports'];

/** The placeholder a scaffolded record carries until a human replaces it. */
export const NOT_ASSESSED = 'not-assessed';

/**
 * Pull the in-scope success criteria out of PRD Appendix B.
 *
 * Parsing the PRD rather than hard-coding a list means a criterion cannot be
 * assessed here while being out of scope there, or vice versa. If Appendix B
 * is reworded past recognition this throws, which is correct: a silent empty
 * list would produce an empty checklist and a VPAT claiming nothing, and
 * nothing in CI would notice.
 */
export function parseAppendixB(prdText) {
  const start = prdText.indexOf('### Appendix B');
  if (start === -1) throw new Error('PRD Appendix B not found — the SC scope list has moved.');

  const section = prdText.slice(start, prdText.indexOf('### Appendix C', start));
  const criteria = [];

  for (const [principle, heading] of Object.entries({
    Perceivable: '**Perceivable**',
    Operable: '**Operable**',
    Understandable: '**Understandable**',
    Robust: '**Robust**',
  })) {
    const line = section.split('\n').find((l) => l.startsWith(heading));
    if (!line) throw new Error(`Appendix B has no ${principle} line.`);

    for (const entry of line.slice(line.indexOf('—') + 1).split('·')) {
      const text = entry.replaceAll('**', '').trim();
      // "1.3.1 Info and Relationships", or "3.1.1/3.1.2 Language".
      const match = /^([\d.]+(?:\/[\d.]+)?)\s+(.+)$/.exec(text);
      if (!match) continue;

      criteria.push({
        sc: match[1],
        title: match[2].trim(),
        principle,
        newInWcag22: entry.includes('**'),
      });
    }
  }

  if (criteria.length === 0) throw new Error('Appendix B parsed to zero criteria.');
  return criteria;
}

/**
 * Build an empty checklist for a release.
 *
 * Every record is `not-assessed` with no reviewer. This is not a limitation to
 * work around — it is the artefact's whole point. The scaffold says which
 * criteria must be judged; a person says what the judgement is.
 */
export function scaffold(criteria, release) {
  return {
    release,
    generated: new Date().toISOString().slice(0, 10),
    source: 'PRD.md Appendix B',
    records: criteria.map((c) => ({
      sc: c.sc,
      title: c.title,
      level: 'AA',
      principle: c.principle,
      newInWcag22: c.newInWcag22,
      componentScope: [],
      verdict: NOT_ASSESSED,
      method: null,
      evidenceRef: null,
      reviewer: null,
      date: null,
      notes: '',
    })),
  };
}

/**
 * Check a checklist against PRD §11.2's record shape and against Appendix B.
 *
 * Returns every problem rather than the first: a reviewer completing eighty
 * records should learn about all their mistakes in one pass, not eighty runs.
 */
export function validate(checklist, criteria) {
  const problems = [];
  const inScope = new Map(criteria.map((c) => [c.sc, c]));

  if (!checklist?.release) problems.push('no release identifier.');
  const records = checklist?.records;
  if (!Array.isArray(records)) return { ok: false, problems: [...problems, 'no records array.'] };

  const seen = new Set();
  for (const r of records) {
    const where = `SC ${r.sc ?? '(missing)'}`;

    if (!r.sc) {
      problems.push('a record has no `sc`.');
      continue;
    }
    if (!inScope.has(r.sc)) {
      problems.push(`${where}: not in PRD Appendix B, so it is out of component scope.`);
    }
    if (seen.has(r.sc)) problems.push(`${where}: appears more than once.`);
    seen.add(r.sc);

    if (r.verdict === NOT_ASSESSED) continue; // incomplete, not invalid

    if (!VERDICTS.includes(r.verdict)) {
      problems.push(`${where}: verdict "${r.verdict}" is not one of ${VERDICTS.join(', ')}.`);
      continue;
    }
    if (r.method !== null && !METHODS.includes(r.method)) {
      problems.push(`${where}: method "${r.method}" is not one of ${METHODS.join(', ')}.`);
    }

    // A claim needs someone who made it, when, and what they looked at.
    if (CLAIMING_VERDICTS.includes(r.verdict)) {
      for (const field of ['method', 'evidenceRef', 'reviewer', 'date']) {
        if (!r[field]) problems.push(`${where}: verdict "${r.verdict}" with no ${field}.`);
      }
    }

    // "does-not-support" is a finding, and a finding needs describing.
    if (r.verdict === 'does-not-support' && !r.notes?.trim()) {
      problems.push(`${where}: does-not-support with no notes saying what fails.`);
    }

    // "not-applicable" is the easiest verdict to reach for and the easiest to
    // get wrong, so it has to be argued rather than asserted.
    if (r.verdict === 'not-applicable' && !r.notes?.trim()) {
      problems.push(`${where}: not-applicable with no notes saying why it does not apply.`);
    }

    if (r.date && !/^\d{4}-\d{2}-\d{2}$/.test(r.date)) {
      problems.push(`${where}: date "${r.date}" is not YYYY-MM-DD.`);
    }
  }

  for (const sc of inScope.keys()) {
    if (!seen.has(sc)) problems.push(`SC ${sc}: in Appendix B but missing from the checklist.`);
  }

  return { ok: problems.length === 0, problems };
}

/** How far through the review this release is. */
export function completeness(checklist) {
  const records = checklist?.records ?? [];
  const assessed = records.filter((r) => r.verdict !== NOT_ASSESSED);

  const byVerdict = {};
  for (const v of VERDICTS) byVerdict[v] = assessed.filter((r) => r.verdict === v).length;

  return {
    total: records.length,
    assessed: assessed.length,
    remaining: records.length - assessed.length,
    byVerdict,
    complete: records.length > 0 && assessed.length === records.length,
  };
}
