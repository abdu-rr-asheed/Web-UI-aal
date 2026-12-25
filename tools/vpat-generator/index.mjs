#!/usr/bin/env node
/**
 * Generate the VPAT 2.5 / ACR for a release (DR-04, US-09).
 *
 *   node tools/vpat-generator/index.mjs 1.0.0
 *   node tools/vpat-generator/index.mjs 1.0.0 --strict
 *
 * `--strict` exits 1 unless every criterion has been evaluated. Use it in a
 * release workflow: publishing an incomplete conformance report into a
 * procurement process is the specific harm this tool is built to avoid.
 *
 * Without --strict it still generates, because an incomplete report is useful
 * INTERNALLY — it is the most legible view of how much expert review remains.
 * It simply says so, loudly, at the top.
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { parseAppendixB, validate } from '../wcag-checklist/checklist.mjs';
import { render, summarise, toRow } from './vpat.mjs';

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
const release = process.argv[2];
const strict = process.argv.includes('--strict');

if (!release) {
  console.error('Usage: index.mjs <release> [--strict]');
  process.exit(1);
}

const checklistPath = join(ROOT, 'reports', 'wcag-checklist', `${release}.json`);
if (!existsSync(checklistPath)) {
  console.error(`::error::${checklistPath} does not exist. Run: npm run wcag:scaffold ${release}`);
  process.exit(1);
}

const checklist = JSON.parse(readFileSync(checklistPath, 'utf8'));
const criteria = parseAppendixB(readFileSync(join(ROOT, 'PRD.md'), 'utf8'));

// A VPAT built on an invalid checklist would carry its errors into a
// procurement document, so the checklist is validated first, every time.
const { ok, problems } = validate(checklist, criteria);
if (!ok) {
  console.error('::error::the checklist is not valid; no report was generated.');
  for (const problem of problems) console.error(`::error::${problem}`);
  process.exit(1);
}

const rows = checklist.records.map(toRow);
const summary = summarise(rows);

const report = render({
  rows,
  summary,
  release,
  product: 'Angular Aria Library (AAL)',
  generated: new Date().toISOString().slice(0, 10),
});

const outDir = join(ROOT, 'reports', 'vpat');
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, `aal-${release}-acr.md`);
writeFileSync(outPath, report + '\n');

console.log(`Wrote ${outPath}`);
console.log(`  ${summary.evaluated}/${summary.total} criteria evaluated.`);
for (const [level, n] of Object.entries(summary.counts)) console.log(`  ${level}: ${n}`);

if (!summary.trustworthy) {
  console.log(
    `\n::warning::${summary.notEvaluated} criteria are Not Evaluated. This report is ` +
      `marked INCOMPLETE and must not be used for procurement.`,
  );
  if (strict) {
    console.error('::error::--strict: refusing to publish an incomplete conformance report.');
    process.exit(1);
  }
}
