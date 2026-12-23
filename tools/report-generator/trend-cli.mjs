#!/usr/bin/env node
/**
 * Append one nightly run to the conformance trend (BR-05).
 *
 *   node tools/report-generator/trend-cli.mjs --commit <sha> [--date YYYY-MM-DD]
 *
 * Reads whatever the nightly audit produced under `reports/`, builds one
 * record, and appends it. Exits 1 when the record is rejected or a regression
 * is found, so the workflow can open an issue — the job is non-blocking by
 * design (PRD §12.1), so a non-zero exit here alerts rather than gates.
 *
 * The rules live in trend.mjs with the reasoning; this is the I/O.
 */

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { append, buildRecord, detectRegression, summarise } from './trend.mjs';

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
const REPORTS = join(ROOT, 'reports');
const TREND_FILE = join(REPORTS, 'conformance-trend.json');

const arg = (name, fallback = null) => {
  const i = process.argv.indexOf(`--${name}`);
  return i === -1 ? fallback : process.argv[i + 1];
};

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const listJson = (dir) =>
  existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')) : [];

/** Totals across every axe scan the night produced. */
function readAxe() {
  const dir = join(REPORTS, 'axe');
  const totals = { critical: 0, serious: 0, checksRun: 0, scans: 0 };

  for (const name of listJson(dir)) {
    const scan = readJson(join(dir, name));
    const c = scan.counts ?? {};
    totals.critical += c.critical ?? 0;
    totals.serious += c.serious ?? 0;
    totals.checksRun += (c.passes ?? 0) + (c.violations ?? 0) + (c.incomplete ?? 0);
    totals.scans += 1;
  }
  return totals;
}

/** Every Lighthouse accessibility score from this run. */
function readLighthouse() {
  const dir = join(REPORTS, 'lighthouse');
  const scores = [];

  for (const name of listJson(dir)) {
    if (name === 'manifest.json') continue;
    try {
      const score = readJson(join(dir, name))?.categories?.accessibility?.score;
      if (typeof score === 'number') scores.push(score);
    } catch {
      // A malformed report is not a score. Counting it as 0 would plot a
      // catastrophic accessibility result for what is actually a broken file.
    }
  }
  return scores;
}

/** Components with a pattern spec — the set a conformance claim can cover. */
function countComponents() {
  const dir = join(ROOT, 'docs', 'patterns');
  if (!existsSync(dir)) return 0;
  return readdirSync(dir).filter((f) => f.endsWith('.md') && f !== 'README.md').length;
}

function main() {
  const commit = arg('commit');
  if (!commit) {
    console.error('::error::--commit is required.');
    process.exit(1);
  }

  const record = buildRecord({
    date: arg('date', new Date().toISOString().slice(0, 10)),
    commit,
    axe: readAxe(),
    lighthouse: readLighthouse(),
    componentsCovered: countComponents(),
  });

  console.log(summarise(record));

  const trend = existsSync(TREND_FILE) ? readJson(TREND_FILE) : [];
  const { appended, reasons, trend: next } = append(trend, record);

  if (!appended) {
    for (const reason of reasons) console.error(`::error::not appended: ${reason}`);
    process.exit(1);
  }

  mkdirSync(REPORTS, { recursive: true });
  writeFileSync(TREND_FILE, JSON.stringify(next, null, 2) + '\n');
  console.log(`Appended to ${TREND_FILE} (${next.length} records).`);

  const { regressed, findings, baseline } = detectRegression(trend, record);
  if (!regressed) {
    console.log(
      baseline ? `No regression against ${baseline.date}.` : 'First record; no baseline.',
    );
    return;
  }

  console.error(`::error::Conformance regression against ${baseline.date}:`);
  for (const finding of findings) console.error(`::error::  ${finding}`);
  process.exit(1);
}

main();
