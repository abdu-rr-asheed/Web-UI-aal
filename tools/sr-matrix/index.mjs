#!/usr/bin/env node
/**
 * Generate or check the manual screen-reader scripts (TR-09, DR-03).
 *
 *   node tools/sr-matrix/index.mjs generate [release]
 *   node tools/sr-matrix/index.mjs check
 *
 * `generate` will not overwrite a script that has any result recorded in it.
 * These files hold the only evidence in this repository that a human cannot
 * reproduce by re-running something, and regenerating one would destroy it
 * silently.
 */

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import {
  NOT_TESTED,
  completeness,
  parseKeyboardRows,
  parseScript,
  scaffold,
  toMarkdown,
  validate,
} from './matrix.mjs';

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
const PATTERNS = join(ROOT, 'docs', 'patterns');
const SCRIPTS = join(ROOT, 'docs', 'sr-scripts');

const components = () =>
  readdirSync(PATTERNS)
    .filter((f) => f.endsWith('.md') && f !== 'README.md')
    .map((f) => basename(f, '.md'))
    .sort();

const hasResults = (markdown, component, release) =>
  parseScript(markdown, component, release).pairings.some((p) =>
    p.steps.some((s) => s.outcome && s.outcome !== NOT_TESTED),
  );

function generate(release) {
  mkdirSync(SCRIPTS, { recursive: true });
  let written = 0;
  let kept = 0;

  for (const component of components()) {
    const target = join(SCRIPTS, `${component}.md`);

    if (existsSync(target) && hasResults(readFileSync(target, 'utf8'), component, release)) {
      console.log(`· ${component}: has recorded results, left alone.`);
      kept += 1;
      continue;
    }

    const rows = parseKeyboardRows(readFileSync(join(PATTERNS, `${component}.md`), 'utf8'));
    if (rows.length === 0) {
      console.log(`::warning::${component}: no keyboard rows found in its pattern doc.`);
    }

    writeFileSync(target, toMarkdown(scaffold(component, rows, release)) + '\n');
    console.log(`✓ ${component}: ${rows.length} APG rows + 4 universal steps, per pairing.`);
    written += 1;
  }

  console.log(`\nWrote ${written} script(s) to docs/sr-scripts/; kept ${kept} with results.`);
  console.log('Every outcome is "not-tested". Filling them in is the part no tool can do.');
}

function check() {
  if (!existsSync(SCRIPTS)) {
    console.error('::error::docs/sr-scripts/ does not exist. Run: generate <release>');
    process.exit(1);
  }

  let failed = false;
  let totalSteps = 0;
  let totalTested = 0;

  for (const file of readdirSync(SCRIPTS).filter((f) => f.endsWith('.md'))) {
    const component = basename(file, '.md');
    const script = parseScript(readFileSync(join(SCRIPTS, file), 'utf8'), component, '');
    const { ok, problems } = validate(script);
    const stats = completeness(script);

    totalSteps += stats.steps;
    totalTested += stats.tested;

    console.log(
      `${component}: ${stats.tested}/${stats.steps} steps across ${stats.requiredPairings} required pairings`,
    );
    for (const problem of problems) console.error(`::error::${problem}`);
    if (!ok) failed = true;
  }

  const pct = totalSteps === 0 ? 0 : Math.round((totalTested / totalSteps) * 100);
  console.log(`\nTR-09 overall: ${totalTested}/${totalSteps} steps recorded (${pct}%).`);
  if (totalTested === 0) {
    console.log('No manual verification has been performed yet. That is a finding, not an error.');
  }

  process.exit(failed ? 1 : 0);
}

const [command, release] = process.argv.slice(2);
if (command === 'generate') generate(release ?? '1.0.0');
else if (command === 'check') check();
else {
  console.error('Usage: index.mjs generate [release] | check');
  process.exit(1);
}
