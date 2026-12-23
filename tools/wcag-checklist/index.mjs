#!/usr/bin/env node
/**
 * Scaffold or validate a WCAG 2.2 AA conformance checklist (DR-04, RQ2).
 *
 *   node tools/wcag-checklist/index.mjs scaffold 1.0.0
 *   node tools/wcag-checklist/index.mjs validate
 *   node tools/wcag-checklist/index.mjs validate --strict   # also require it complete
 *
 * The rules live in checklist.mjs, with the reasoning. This is the I/O.
 *
 * `scaffold` will not overwrite an existing file. The checklist holds a
 * human's judgements; regenerating it would silently discard the only artefact
 * in this repository that cannot be reproduced by running something again.
 */

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { completeness, parseAppendixB, scaffold, validate } from './checklist.mjs';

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
const DIR = join(ROOT, 'reports', 'wcag-checklist');
const criteria = parseAppendixB(readFileSync(join(ROOT, 'PRD.md'), 'utf8'));

const [command, ...rest] = process.argv.slice(2);
const strict = rest.includes('--strict');

function doScaffold(release) {
  if (!release) {
    console.error('Usage: scaffold <release>   e.g. scaffold 1.0.0');
    process.exit(1);
  }

  const file = join(DIR, `${release}.json`);
  if (existsSync(file)) {
    console.error(
      `::error::${file} already exists. It holds review verdicts that cannot be regenerated; ` +
        `delete it deliberately if you really mean to start over.`,
    );
    process.exit(1);
  }

  mkdirSync(DIR, { recursive: true });
  writeFileSync(file, JSON.stringify(scaffold(criteria, release), null, 2) + '\n');

  console.log(`Wrote ${criteria.length} unassessed criteria to ${file}.`);
  console.log('Every verdict is "not-assessed". Filling them in is expert review, not tooling.');
}

function doValidate() {
  if (!existsSync(DIR)) {
    console.error(`::error::${DIR} does not exist. Run: scaffold <release>`);
    process.exit(1);
  }

  const files = readdirSync(DIR).filter((f) => f.endsWith('.json'));
  if (files.length === 0) {
    console.error(`::error::no checklists in ${DIR}.`);
    process.exit(1);
  }

  let failed = false;

  for (const name of files) {
    const checklist = JSON.parse(readFileSync(join(DIR, name), 'utf8'));
    const { ok, problems } = validate(checklist, criteria);
    const stats = completeness(checklist);

    const verdicts = Object.entries(stats.byVerdict)
      .filter(([, n]) => n > 0)
      .map(([v, n]) => `${n} ${v}`)
      .join(', ');

    console.log(
      `${name}: ${stats.assessed}/${stats.total} assessed` + (verdicts ? ` (${verdicts})` : ''),
    );

    for (const problem of problems) console.error(`::error::${name}: ${problem}`);
    if (!ok) failed = true;

    // Deliberately separate from validity. A scaffold with nothing filled in is
    // VALID — it claims nothing — but it is not a conformance review, and
    // "validation passed" must never be read as "the review is done".
    if (strict && !stats.complete) {
      console.error(`::error::${name}: ${stats.remaining} criteria still unassessed.`);
      failed = true;
    }
  }

  process.exit(failed ? 1 : 0);
}

if (command === 'scaffold') doScaffold(rest[0]);
else if (command === 'validate') doValidate();
else {
  console.error('Usage: index.mjs scaffold <release> | validate [--strict]');
  process.exit(1);
}
