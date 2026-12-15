/**
 * Gather every machine-readable audit artefact into one shape (BR-02).
 *
 * Pure functions over already-parsed JSON, kept separate from index.mjs so the
 * merging rules can be unit-tested without a filesystem. The rules matter more
 * than they look: this file decides what "the build is accessible" means when
 * four tools disagree, and a dashboard that quietly drops a source is worse
 * than no dashboard — it is D-007 again, one layer up.
 */

/** Impacts that block a merge (PRD §12.3). Moderate and minor are reported. */
export const BLOCKING_IMPACTS = ['critical', 'serious'];

/**
 * Summarise axe records.
 *
 * Reports `checksRun` alongside violations, deliberately. "0 violations" is
 * meaningless without the number of checks that produced it: a scan that
 * matched nothing reports zero exactly like a clean scan, and that is the
 * failure mode this project has now hit three times (D-007, the empty
 * Playwright projects, the unenforced coverage floors).
 */
export function summariseAxe(records) {
  const engines = {};
  let blocking = 0;
  let violations = 0;
  let checksRun = 0;

  for (const r of records) {
    const c = r.counts ?? {};
    const engineBlocking = (c.critical ?? 0) + (c.serious ?? 0);

    blocking += engineBlocking;
    violations += c.violations ?? 0;
    checksRun += (c.passes ?? 0) + (c.violations ?? 0) + (c.incomplete ?? 0);

    engines[r.engine] ??= { scans: 0, violations: 0, blocking: 0, checksRun: 0 };
    engines[r.engine].scans += 1;
    engines[r.engine].violations += c.violations ?? 0;
    engines[r.engine].blocking += engineBlocking;
    engines[r.engine].checksRun += (c.passes ?? 0) + (c.violations ?? 0) + (c.incomplete ?? 0);
  }

  return {
    present: records.length > 0,
    scans: records.length,
    violations,
    blocking,
    checksRun,
    engines,
    topRules: topRules(records),
  };
}

/** The rules actually failing, most nodes first — what to fix next. */
function topRules(records) {
  const byRule = new Map();

  for (const r of records) {
    for (const v of r.violations ?? []) {
      const existing = byRule.get(v.id) ?? { id: v.id, impact: v.impact, help: v.help, nodes: 0 };
      existing.nodes += v.nodeCount ?? 0;
      byRule.set(v.id, existing);
    }
  }

  return [...byRule.values()].sort((a, b) => b.nodes - a.nodes).slice(0, 10);
}

/**
 * Pa11y runs HTML_CodeSniffer — a different engine from axe (ADR-0009), and
 * the only one so far to catch a defect axe does not implement at all: the
 * invalid `autocomplete` on a custom element, fixed in c4eb768.
 *
 * pa11y-ci emits `{ total, passes, errors, results: { [url]: Issue[] } }`,
 * not a flat array. Shape confirmed against the committed report rather than
 * assumed — the keys differ enough that a guess would have produced a summary
 * reading zero for every field, which is indistinguishable from clean.
 */
export function summarisePa11y(report) {
  if (!report || typeof report !== 'object' || !report.results) {
    return { present: false, errors: 0, urls: 0, byCode: [] };
  }

  const issues = Object.values(report.results).flat();
  const errors = issues.filter((i) => i.type === 'error');
  const byCode = new Map();

  for (const e of errors) {
    const key = e.code ?? 'unknown';
    byCode.set(key, (byCode.get(key) ?? 0) + 1);
  }

  return {
    present: true,
    urls: Object.keys(report.results).length,
    // Prefer the tool's own count; fall back to counting issues ourselves.
    errors: typeof report.errors === 'number' ? report.errors : errors.length,
    byCode: [...byCode.entries()]
      .map(([code, count]) => ({ code, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10),
  };
}

/**
 * The contrast validator's own output (TR-07).
 *
 * Reads the tool's `summary` block where present, and recounts from `results`
 * otherwise — each item carries `pass`, not `passes`. Both the shape and the
 * key name were confirmed against a committed report; guessing either would
 * have yielded a summary of zeroes, which reads exactly like a clean run.
 */
export function summariseContrast(report) {
  if (!report) return { present: false };

  const results = Array.isArray(report.results) ? report.results : [];
  const summary = report.summary ?? {};

  return {
    present: true,
    commit: report.commit ?? null,
    themes: Array.isArray(report.themes) ? report.themes.length : null,
    total: summary.checks ?? results.length,
    passed: summary.passed ?? results.filter((r) => r.pass === true).length,
    failures: summary.failed ?? results.filter((r) => r.pass === false).length,
    errors: summary.errors ?? 0,
    exemptions: Array.isArray(report.exemptions) ? report.exemptions.length : 0,
  };
}

/** Lighthouse accessibility category, from an LHCI filesystem manifest. */
export function summariseLighthouse(manifest) {
  if (!Array.isArray(manifest) || manifest.length === 0) return { present: false };

  const scores = manifest
    .map((m) => m.summary?.accessibility)
    .filter((s) => typeof s === 'number');

  if (scores.length === 0) return { present: false };

  return {
    present: true,
    runs: scores.length,
    min: Math.min(...scores),
    scores,
  };
}

/**
 * Whether the audit as a whole passes PRD §12.3.
 *
 * A MISSING source fails. That is the central decision in this file: the
 * obvious alternative — ignore what is absent and grade what is present — is
 * precisely how a pipeline reports success for a check that never ran. If axe
 * produced no artefact, the honest verdict is that the build is unverified,
 * not that it is clean.
 */
export function verdict(summary) {
  const reasons = [];

  if (!summary.axe.present) reasons.push('no axe report was produced');
  else if (summary.axe.blocking > 0)
    reasons.push(`${summary.axe.blocking} blocking axe violation(s) — §12.3 allows zero`);

  if (!summary.pa11y.present) reasons.push('no Pa11y report was produced');
  else if (summary.pa11y.errors > 0) reasons.push(`${summary.pa11y.errors} Pa11y error(s)`);

  if (!summary.contrast.present) reasons.push('no contrast report was produced');
  else if (summary.contrast.failures > 0)
    reasons.push(`${summary.contrast.failures} contrast failure(s) — TR-07 allows zero`);

  if (!summary.lighthouse.present) reasons.push('no Lighthouse report was produced');
  else if (summary.lighthouse.min < 0.98)
    reasons.push(`Lighthouse accessibility ${summary.lighthouse.min} is below 0.98`);

  return { pass: reasons.length === 0, reasons };
}
