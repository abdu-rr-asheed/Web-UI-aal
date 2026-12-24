#!/usr/bin/env node
/**
 * Measure and enforce per-entry-point bundle budgets (PRD NFR-02, TR-11).
 *
 *   npm run size            # measure and print
 *   npm run size -- --json  # machine-readable, for the dashboard
 *
 * Exits 1 when any budgeted entry point is over. The rules and the reasoning
 * live in budget.mjs; this is the measuring.
 *
 * Each FESM bundle is re-bundled by esbuild with `minify: true` and the shared
 * layers external, then gzipped at the default level — the closest cheap
 * approximation of what the entry point costs a consumer whose application
 * already has Angular and `@aal/a11y-core`.
 */

import { build } from 'esbuild';
import { gzipSync } from 'node:zlib';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { formatBytes, formatLine, report } from './budget.mjs';

function findRoot(from) {
  let dir = resolve(from);
  for (;;) {
    if (existsSync(join(dir, 'angular.json'))) return dir;
    const parent = dirname(dir);
    if (parent === dir) throw new Error('could not find the workspace root from ' + from);
    dir = parent;
  }
}

const ROOT = findRoot(process.cwd());
const AS_JSON = process.argv.includes('--json');

/**
 * Everything an application already has, or pays for once.
 *
 * `@aal/*` is external so a component is not charged for the core that
 * NFR-02 budgets separately — see budget.mjs.
 */
const EXTERNAL = ['@angular/*', '@aal/*', 'rxjs', 'rxjs/*', 'tslib'];

/** Every built FESM bundle, with the package and entry point it belongs to. */
function collectEntries() {
  const entries = [];

  for (const pkg of ['tokens', 'a11y-core', 'primitives', 'components']) {
    const fesm = join(ROOT, 'dist', pkg, 'fesm2022');
    if (!existsSync(fesm)) continue;

    const name = JSON.parse(readFileSync(join(ROOT, 'dist', pkg, 'package.json'), 'utf8')).name;

    for (const file of readdirSync(fesm).filter((f) => f.endsWith('.mjs'))) {
      // aal-components-table.mjs -> "table"; aal-components.mjs -> "index"
      const stem = file.replace(/\.mjs$/, '');
      const prefix = `aal-${pkg}`;
      const entry = stem === prefix ? 'index' : stem.slice(prefix.length + 1);

      entries.push({ package: name, entry, file: join(fesm, file) });
    }
  }

  return entries;
}

/** Minify one entry point with the shared layers external, then gzip it. */
async function measure(entry) {
  const result = await build({
    entryPoints: [entry.file],
    bundle: true,
    minify: true,
    format: 'esm',
    platform: 'browser',
    external: EXTERNAL,
    write: false,
    logLevel: 'silent',
    legalComments: 'none',
  });

  const code = result.outputFiles[0].contents;
  return { ...entry, minified: code.length, gzip: gzipSync(code).length };
}

async function main() {
  const found = collectEntries();
  if (found.length === 0) {
    console.error("::error::no built bundles under dist/. Run 'npm run build' first.");
    process.exit(1);
  }

  const measured = await Promise.all(found.map(measure));
  const result = report(measured);

  if (AS_JSON) {
    console.log(JSON.stringify(result, null, 2));
    process.exit(result.ok ? 0 : 1);
  }

  console.log(`Bundle budgets (NFR-02) — ${measured.length} entry points, minified + gzipped\n`);
  for (const entry of result.entries) console.log(formatLine(entry));

  console.log(`\n  total across all entry points: ${formatBytes(result.total)}`);
  console.log('  note: @aal/* and @angular/* are external, so each figure is what that');
  console.log('        entry point ADDS to an app that already has the core.\n');

  for (const entry of result.near) {
    console.log(
      `::warning::${entry.package}/${entry.entry} is at ${formatBytes(entry.gzip)} of ` +
        `${formatBytes(entry.limit)} — ${formatBytes(entry.headroom)} left.`,
    );
  }
  for (const entry of result.over) {
    console.error(
      `::error::${entry.package}/${entry.entry} is ${formatBytes(entry.gzip)}, over the ` +
        `${formatBytes(entry.limit)} budget by ${formatBytes(-entry.headroom)} (NFR-02).`,
    );
  }

  process.exit(result.ok ? 0 : 1);
}

main();
