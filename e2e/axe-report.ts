import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import type { AxeResults } from 'axe-core';

/**
 * Walk up from the working directory to the nearest package.json.
 *
 * NOT `import.meta.url`: Playwright transpiles spec files and their imports to
 * CommonJS, where `import.meta` is a syntax error — the suite failed to load
 * at all rather than failing a test, which is at least loud. Resolving from
 * cwd alone would break if the runner were ever invoked from a subdirectory,
 * so this anchors on the workspace root itself.
 */
function findRoot(from: string): string {
  let dir = resolve(from);
  for (;;) {
    if (existsSync(join(dir, 'package.json'))) return dir;
    const parent = dirname(dir);
    if (parent === dir) return resolve(from);
    dir = parent;
  }
}

const OUT_DIR = join(findRoot(process.cwd()), 'reports', 'axe');

/** One scan, reduced to what a report needs. Full node detail is kept too. */
export interface AxeRecord {
  readonly scanId: string;
  readonly engine: string;
  readonly url: string;
  readonly timestamp: string;
  readonly ruleTags: readonly string[];
  readonly counts: {
    readonly violations: number;
    readonly passes: number;
    readonly incomplete: number;
    readonly inapplicable: number;
    readonly critical: number;
    readonly serious: number;
    readonly moderate: number;
    readonly minor: number;
  };
  readonly violations: readonly {
    readonly id: string;
    readonly impact: string | null;
    readonly help: string;
    readonly helpUrl: string;
    readonly tags: readonly string[];
    readonly nodeCount: number;
    readonly targets: readonly string[];
  }[];
}

const countImpact = (results: AxeResults, impact: string): number =>
  results.violations.filter((v) => v.impact === impact).length;

/**
 * Persist an axe scan as machine-readable JSON (BR-02).
 *
 * BR-02 is a MUST — "machine-readable axe-core and Lighthouse reports SHALL be
 * produced per commit and retained as CI artefacts" — and until this existed
 * **nothing wrote axe output anywhere**. Both the unit suite and the E2E suite
 * ran axe and asserted on the result in memory, then discarded it. The
 * requirement looked satisfied because axe was plainly running; what was
 * missing was the artefact, which is the half the requirement actually asks
 * for. The same shape as D-007 and the empty Playwright projects: a check that
 * executes but leaves no evidence is not an auditable check.
 *
 * Written per engine and per scan rather than merged here, because a scan that
 * fails is exactly the one whose detail is wanted, and a merge step that runs
 * after a failing test would not run at all. `tools/report-generator` merges
 * them afterwards.
 *
 * Deliberately records `passes` and `incomplete` as well as violations. A
 * report showing "0 violations" is meaningless without the number of checks
 * that ran — the contrast suite already learned this, where a rule that
 * silently matched nothing reported a clean pass.
 */
export function recordAxeScan(
  scanId: string,
  engine: string,
  url: string,
  ruleTags: readonly string[],
  results: AxeResults,
): AxeRecord {
  const record: AxeRecord = {
    scanId,
    engine,
    url,
    timestamp: new Date().toISOString(),
    ruleTags: [...ruleTags],
    counts: {
      violations: results.violations.length,
      passes: results.passes.length,
      incomplete: results.incomplete.length,
      inapplicable: results.inapplicable.length,
      critical: countImpact(results, 'critical'),
      serious: countImpact(results, 'serious'),
      moderate: countImpact(results, 'moderate'),
      minor: countImpact(results, 'minor'),
    },
    violations: results.violations.map((v) => ({
      id: v.id,
      impact: v.impact ?? null,
      help: v.help,
      helpUrl: v.helpUrl,
      tags: v.tags,
      nodeCount: v.nodes.length,
      targets: v.nodes.flatMap((n) => n.target.map(String)).slice(0, 20),
    })),
  };

  mkdirSync(OUT_DIR, { recursive: true });
  const safe = `${engine}-${scanId}`.replace(/[^a-z0-9-]+/gi, '-').toLowerCase();
  writeFileSync(join(OUT_DIR, `${safe}.json`), JSON.stringify(record, null, 2) + '\n');

  return record;
}
