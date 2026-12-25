/**
 * VPAT 2.5 / Accessibility Conformance Report generation (DR-04, US-09).
 *
 * Pure functions over an already-validated WCAG checklist, separate from the
 * file writing in index.mjs so the mapping rules can be tested.
 *
 * ## What a VPAT is, and the one way this tool can do harm
 *
 * A VPAT is a procurement document. Marcus in US-09 wants one so he can put
 * the library in front of a purchasing process — which means somebody will
 * rely on it without reading the code. That makes it the most consequential
 * artefact this repository produces and the one most worth refusing to
 * generate carelessly.
 *
 * So: **this tool cannot invent a conformance level.** Every row comes from a
 * human verdict in `reports/wcag-checklist/<release>.json`, and a criterion
 * nobody has assessed is reported as **"Not Evaluated"** rather than quietly
 * omitted or optimistically defaulted. A VPAT whose gaps are invisible is
 * worse than no VPAT, because it converts an absence of evidence into an
 * appearance of conformance.
 */

/** The four ITI conformance levels, verbatim from the VPAT 2.5 template. */
export const CONFORMANCE = {
  supports: 'Supports',
  'partially-supports': 'Partially Supports',
  'does-not-support': 'Does Not Support',
  'not-applicable': 'Not Applicable',
};

/** Our own fifth value. The template has no word for "nobody looked". */
export const NOT_EVALUATED = 'Not Evaluated';

/**
 * Map one checklist record to a VPAT row.
 *
 * `not-assessed` becomes **Not Evaluated** with an explicit remark, because
 * the ITI template offers no term for it and silence would read as a claim.
 */
export function toRow(record) {
  const evaluated = record.verdict && record.verdict !== 'not-assessed';

  return {
    sc: record.sc,
    title: record.title,
    level: record.level ?? 'AA',
    principle: record.principle,
    newInWcag22: !!record.newInWcag22,
    conformance: evaluated ? (CONFORMANCE[record.verdict] ?? NOT_EVALUATED) : NOT_EVALUATED,
    remarks: evaluated
      ? buildRemarks(record)
      : 'Not evaluated. No verdict has been recorded for this criterion.',
    evaluated,
  };
}

/** The "Remarks and Explanations" cell: what was checked, by whom, how. */
function buildRemarks(record) {
  const parts = [];
  if (record.notes?.trim()) parts.push(record.notes.trim());
  if (record.componentScope?.length) parts.push(`Scope: ${record.componentScope.join(', ')}.`);
  if (record.method) parts.push(`Method: ${record.method}.`);
  if (record.evidenceRef) parts.push(`Evidence: ${record.evidenceRef}.`);
  if (record.reviewer && record.date) parts.push(`Reviewed by ${record.reviewer}, ${record.date}.`);
  return parts.join(' ');
}

/** Group rows by POUR principle, preserving criterion order within each. */
export function byPrinciple(rows) {
  const order = ['Perceivable', 'Operable', 'Understandable', 'Robust'];
  const groups = new Map(order.map((p) => [p, []]));

  for (const row of rows) {
    if (!groups.has(row.principle)) groups.set(row.principle, []);
    groups.get(row.principle).push(row);
  }
  return [...groups].filter(([, rs]) => rs.length > 0);
}

/**
 * The honesty summary that goes at the top of the report.
 *
 * `trustworthy` is false whenever anything is unevaluated. It drives the
 * banner, and it is deliberately strict: a report covering 46 of 47 criteria
 * is still a report with a hole in it, and the reader is the one who gets to
 * decide whether that matters.
 */
export function summarise(rows) {
  const counts = {};
  for (const row of rows) counts[row.conformance] = (counts[row.conformance] ?? 0) + 1;

  const evaluated = rows.filter((r) => r.evaluated).length;

  return {
    total: rows.length,
    evaluated,
    notEvaluated: rows.length - evaluated,
    counts,
    trustworthy: rows.length > 0 && evaluated === rows.length,
  };
}

/** Render the report. Markdown, because it has to be read and diffed. */
export function render({ rows, summary, release, product, generated }) {
  const out = [];

  out.push(`# Accessibility Conformance Report — ${product}`);
  out.push('');
  out.push('**Based on VPAT® Version 2.5** · WCAG 2.2 Level AA');
  out.push(`**Release:** ${release} · **Generated:** ${generated}`);
  out.push('');

  if (!summary.trustworthy) {
    out.push('> ## ⚠ This report is INCOMPLETE and must not be used for procurement');
    out.push('>');
    out.push(
      `> **${summary.notEvaluated} of ${summary.total}** success criteria have not been evaluated.`,
    );
    out.push('>');
    out.push('> They are listed below as **Not Evaluated** rather than omitted, so the gaps are');
    out.push('> visible. A conformance report whose holes are invisible is worse than none:');
    out.push('> it converts an absence of evidence into an appearance of conformance.');
    out.push('>');
    out.push('> Evaluation is expert human review (PRD §13.2). No tool, including this one,');
    out.push('> can perform it or stand in for it.');
    out.push('');
  }

  out.push('## Summary');
  out.push('');
  out.push('| Conformance level | Criteria |');
  out.push('| --- | --- |');
  for (const level of [...Object.values(CONFORMANCE), NOT_EVALUATED]) {
    if (summary.counts[level]) out.push(`| ${level} | ${summary.counts[level]} |`);
  }
  out.push(`| **Total in scope** | **${summary.total}** |`);
  out.push('');

  out.push('### How to read this');
  out.push('');
  out.push('- **Supports** — the functionality meets the criterion without known defects.');
  out.push('- **Partially Supports** — some functionality does not meet it.');
  out.push('- **Does Not Support** — the majority of functionality does not meet it.');
  out.push('- **Not Applicable** — the criterion is not relevant to this product.');
  out.push(
    `- **${NOT_EVALUATED}** — *not an ITI term.* It means nobody has assessed this criterion yet.`,
  );
  out.push('');
  out.push('Scope is the component library only. An application built with it can still');
  out.push('fail criteria this report marks as supported — page structure, language,');
  out.push('and content are the consumer\u2019s responsibility.');
  out.push('');

  for (const [principle, group] of byPrinciple(rows)) {
    out.push(`## ${principle}`);
    out.push('');
    out.push('| Criterion | Level | Conformance | Remarks and Explanations |');
    out.push('| --- | --- | --- | --- |');
    for (const row of group) {
      const name = `${row.sc} ${row.title}${row.newInWcag22 ? ' *(new in 2.2)*' : ''}`;
      const mark = row.evaluated ? row.conformance : `**${row.conformance}**`;
      out.push(`| ${name} | ${row.level} | ${mark} | ${escape(row.remarks)} |`);
    }
    out.push('');
  }

  out.push('---');
  out.push('');
  out.push('## Provenance');
  out.push('');
  out.push(
    `Generated by \`tools/vpat-generator\` from \`reports/wcag-checklist/${release}.json\`.`,
  );
  out.push('Every verdict in that file carries a reviewer, a date, a method and an evidence');
  out.push('reference, enforced by `tools/wcag-checklist`. Nothing in this report is');
  out.push('inferred, defaulted or derived from automated testing alone — automated');
  out.push('tooling detects roughly 57% of real WCAG failures (PRD Figure 6), which is');
  out.push('why the remaining criteria require expert review and user testing.');
  out.push('');

  return out.join('\n');
}

const escape = (text) =>
  String(text ?? '')
    .replace(/\|/g, '\\|')
    .replace(/\n+/g, ' ');
