/**
 * The longitudinal conformance trend (BR-05, PRD §11.2).
 *
 * `reports/conformance-trend.json` is append-only: one record per nightly run,
 * driving the chart that answers "did conformance hold over time, or did we
 * measure it once on a good day?" RQ1 is a claim about every commit, and a
 * single green run is not evidence for it.
 *
 * Pure functions over parsed JSON, like collect.mjs next door, so the append
 * and regression rules can be tested without a filesystem or a schedule.
 *
 * Two rules carry the weight:
 *
 *   1. **A run that measured nothing is not a clean run.** Zero violations
 *      from zero checks looks identical in a chart to zero violations from
 *      four hundred. `checksRun` travels with every record and a record
 *      claiming zero checks is rejected rather than appended. This repository
 *      has already shipped that exact mistake twice (D-007, and axe running
 *      without ever writing an artefact).
 *
 *   2. **Regression is measured against the last SUCCESSFUL record**, not the
 *      previous one. Otherwise one broken night resets the baseline and the
 *      morning after a regression looks like an improvement.
 */

/** A nightly record, as stored. */
export function buildRecord({ date, commit, axe, lighthouse, componentsCovered }) {
  return {
    date,
    commit,
    criticalCount: axe?.critical ?? 0,
    seriousCount: axe?.serious ?? 0,
    checksRun: axe?.checksRun ?? 0,
    lighthouseMedian: median(lighthouse ?? []),
    componentsCovered: componentsCovered ?? 0,
  };
}

/** Median accessibility score, or null when nothing ran. */
export function median(scores) {
  const values = scores
    .filter((n) => typeof n === 'number' && !Number.isNaN(n))
    .sort((a, b) => a - b);
  if (values.length === 0) return null;

  const mid = Math.floor(values.length / 2);
  return values.length % 2 === 0 ? (values[mid - 1] + values[mid]) / 2 : values[mid];
}

/**
 * Reject a record that cannot support a conformance claim.
 *
 * Returns the reasons, so the caller can report them rather than appending a
 * row that will later be read as evidence.
 */
export function rejectReasons(record) {
  const reasons = [];
  if (!record.date) reasons.push('no date.');
  if (!record.commit) reasons.push('no commit.');
  if (!record.checksRun) {
    reasons.push(
      'zero checks ran, so zero violations means nothing. A scan that matched ' +
        'no elements reports clean exactly like a clean scan.',
    );
  }
  if (record.componentsCovered === 0) reasons.push('no components covered.');
  return reasons;
}

/**
 * Append, keeping the file ordered by date and free of same-day duplicates.
 *
 * A re-run on the same date replaces that day's record rather than adding a
 * second: two points for one night would weight the chart by how often CI was
 * retried.
 */
export function append(trend, record) {
  const reasons = rejectReasons(record);
  if (reasons.length > 0) return { appended: false, reasons, trend };

  const kept = trend.filter((r) => r.date !== record.date);
  return {
    appended: true,
    reasons: [],
    trend: [...kept, record].sort((a, b) => a.date.localeCompare(b.date)),
  };
}

/**
 * Compare against the last successful record.
 *
 * "Successful" means a record that passed `rejectReasons` — which, since
 * nothing else is ever appended, is every stored record. Stated explicitly
 * anyway: if that ever stops being true, this comparison is the thing that
 * silently starts lying.
 */
export function detectRegression(trend, record) {
  const previous = trend.filter((r) => r.date !== record.date).at(-1);
  if (!previous) return { regressed: false, findings: [], baseline: null };

  const findings = [];

  if (record.criticalCount > previous.criticalCount) {
    findings.push(
      `critical violations rose from ${previous.criticalCount} to ${record.criticalCount}.`,
    );
  }
  if (record.seriousCount > previous.seriousCount) {
    findings.push(
      `serious violations rose from ${previous.seriousCount} to ${record.seriousCount}.`,
    );
  }

  // A drop in coverage is a regression even when violations fall, because
  // violations usually fall BECAUSE coverage dropped.
  if (record.componentsCovered < previous.componentsCovered) {
    findings.push(
      `components covered fell from ${previous.componentsCovered} to ${record.componentsCovered}.`,
    );
  }
  if (previous.checksRun > 0 && record.checksRun < previous.checksRun * 0.9) {
    findings.push(
      `checks run fell from ${previous.checksRun} to ${record.checksRun} — more than 10%, so ` +
        `the scan is probably matching less rather than the page getting simpler.`,
    );
  }

  const both = (a, b) => typeof a === 'number' && typeof b === 'number';
  if (both(record.lighthouseMedian, previous.lighthouseMedian)) {
    if (record.lighthouseMedian < previous.lighthouseMedian - 0.01) {
      findings.push(
        `Lighthouse accessibility median fell from ${previous.lighthouseMedian} to ${record.lighthouseMedian}.`,
      );
    }
  }

  return { regressed: findings.length > 0, findings, baseline: previous };
}

/** One-line summary for the issue title and the job summary. */
export function summarise(record) {
  const lh = record.lighthouseMedian === null ? 'no Lighthouse' : `LH ${record.lighthouseMedian}`;
  return (
    `${record.date} ${record.commit.slice(0, 7)}: ` +
    `${record.criticalCount} critical, ${record.seriousCount} serious ` +
    `across ${record.checksRun} checks on ${record.componentsCovered} components (${lh})`
  );
}
