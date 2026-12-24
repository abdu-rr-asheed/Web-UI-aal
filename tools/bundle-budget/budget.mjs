/**
 * Per-entry-point bundle budgets (PRD NFR-02, TR-11, §11.3).
 *
 * Pure functions over measured sizes, kept apart from the esbuild and gzip
 * work in index.mjs so the rules can be tested without a dist/ tree.
 *
 * ## What is measured, and why it is not the raw file
 *
 * ng-packagr ships FESM bundles **unminified**, because the consumer's own
 * bundler minifies. Gzipping those files directly would report a number three
 * or four times the real cost and the budget would be meaningless — so each
 * entry point is minified with esbuild first, then gzipped.
 *
 * ## What counts as "the component's size"
 *
 * NFR-02 budgets a styled component entry point at 6 KB **and** `@aal/a11y-core`
 * at 12 KB "shared once". Those two only make sense together if a component's
 * figure excludes the shared layers. So `@angular/*`, `@aal/*`, `rxjs` and
 * `tslib` are external when measuring: the number is what this entry point
 * adds to an application that already has the core, which is the number a
 * consumer deciding whether to import one more component actually cares about.
 *
 * Counting the core into every component would make each look ~12 KB heavier
 * and would punish a component for a dependency the application pays for once.
 */

/** PRD NFR-02. Bytes, not KB, so nothing rounds in the comparison's favour. */
export const BUDGETS = {
  'components/*': 6 * 1024,
  'a11y-core': 12 * 1024,
};

/**
 * Which budget applies to an entry point, or null when the PRD sets none.
 *
 * `@aal/primitives` and `@aal/tokens` have no stated budget. They are
 * measured and reported anyway — an unbudgeted layer growing without limit is
 * exactly how the budgeted ones end up blamed — but they cannot fail the gate,
 * because inventing a threshold here and calling it a requirement would be
 * worse than having none.
 */
export function budgetFor(entry) {
  if (entry.package === '@aal/a11y-core') return BUDGETS['a11y-core'];
  if (entry.package === '@aal/components') return BUDGETS['components/*'];
  return null;
}

/** One measured entry point, judged. */
export function assess(entry) {
  const limit = budgetFor(entry);
  if (limit === null) {
    return { ...entry, limit: null, status: 'unbudgeted', headroom: null };
  }

  const headroom = limit - entry.gzip;
  // 90% is a warning, not a pass-with-a-shrug: a component arriving at 5.5 KB
  // is one feature away from failing, and the person who adds that feature
  // should not be the first to find out.
  const status = headroom < 0 ? 'over' : entry.gzip > limit * 0.9 ? 'near' : 'ok';

  return { ...entry, limit, status, headroom };
}

/**
 * Judge every entry point.
 *
 * Fails on `over` only. `near` is surfaced loudly and does not block, because
 * a budget that fails at 90% is a 5.4 KB budget wearing a 6 KB label.
 */
export function report(entries) {
  const assessed = entries.map(assess).sort((a, b) => b.gzip - a.gzip);
  const over = assessed.filter((e) => e.status === 'over');
  const near = assessed.filter((e) => e.status === 'near');

  return {
    ok: over.length === 0,
    entries: assessed,
    over,
    near,
    total: assessed.reduce((sum, e) => sum + e.gzip, 0),
  };
}

/** Human-readable size. Always one decimal, so a column of them lines up. */
export function formatBytes(bytes) {
  return `${(bytes / 1024).toFixed(1)} KB`;
}

/** One line per entry point, widest first. */
export function formatLine(entry) {
  const name = `${entry.package}/${entry.entry}`.replace('/index', '');
  const limit = entry.limit === null ? '     —' : formatBytes(entry.limit).padStart(8);
  const mark = { over: 'OVER', near: 'near', ok: 'ok', unbudgeted: '-' }[entry.status];

  return `  ${mark.padEnd(5)} ${formatBytes(entry.gzip).padStart(8)} / ${limit}  ${name}`;
}
