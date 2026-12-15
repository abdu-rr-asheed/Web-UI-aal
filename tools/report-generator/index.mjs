#!/usr/bin/env node
/**
 * Audit dashboard generator (BR-02, PRD §12.2 job J10).
 *
 * Merges every machine-readable audit artefact into one summary and one static
 * page: axe (three engines), Pa11y, the contrast validator, and Lighthouse.
 *
 * ## Why this exists beyond "a nice page"
 *
 * BR-02 is a MUST, and it was unmet. Lighthouse wrote JSON and Pa11y wrote
 * JSON, but **nothing wrote axe output at all** — both the unit and E2E suites
 * ran axe, asserted on the result in memory and discarded it. The requirement
 * looked satisfied because axe was plainly running. What was missing was the
 * artefact, which is the half the requirement asks for.
 *
 * ## The rule this applies
 *
 * A missing source is a FAILURE, not an omission. Grading only what is present
 * is exactly how a pipeline reports success for a check that never ran, which
 * this project has now hit three times: the forced-colors project that matched
 * no test files (D-007), the reflow project that did the same, and the
 * coverage floors that are measured and never compared. The dashboard says
 * "unverified" where it has nothing to go on, and `--strict` makes that an
 * exit code.
 *
 * Usage:
 *   node tools/report-generator/index.mjs [--strict]
 */

import { readFileSync, existsSync, readdirSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  summariseAxe,
  summarisePa11y,
  summariseContrast,
  summariseLighthouse,
  verdict,
} from './collect.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const REPORTS = join(ROOT, 'reports');
const OUT = join(REPORTS, 'dashboard');
const STRICT = process.argv.includes('--strict');

const readJson = (file) => {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
};

const readDirJson = (dir) => {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => readJson(join(dir, f)))
    .filter(Boolean);
};

/** The newest contrast report, which is named after the commit that produced it. */
function latestContrast() {
  const dir = join(REPORTS, 'contrast');
  if (!existsSync(dir)) return null;

  const files = readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => ({ f, t: readJson(join(dir, f)) }))
    .filter((e) => e.t);

  if (files.length === 0) return null;
  // No timestamp in the payload, so fall back to directory order; CI writes
  // one per commit and only the current one is present there anyway.
  return files.at(-1).t;
}

// ---------------------------------------------------------------------------

const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );

function card(title, present, headline, detail) {
  const state = present ? '' : ' card--missing';
  const value = present ? headline : 'not produced';
  return `
      <section class="card${state}">
        <h2>${esc(title)}</h2>
        <p class="headline">${esc(value)}</p>
        <p class="detail">${detail}</p>
      </section>`;
}

function renderHtml(s) {
  const axeDetail = s.axe.present
    ? `${s.axe.checksRun} checks across ${s.axe.scans} scan(s) in ${Object.keys(s.axe.engines).length} engine(s)`
    : 'BR-02 requires machine-readable axe output per commit.';

  const rules = s.axe.topRules.length
    ? `<table><caption>Failing rules, by affected nodes</caption><thead><tr><th scope="col">Rule</th><th scope="col">Impact</th><th scope="col">Nodes</th></tr></thead><tbody>${s.axe.topRules
        .map(
          (r) =>
            `<tr><th scope="row">${esc(r.id)}</th><td>${esc(r.impact ?? '—')}</td><td>${r.nodes}</td></tr>`,
        )
        .join('')}</tbody></table>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>AAL accessibility audit — ${esc(s.commit ?? 'local')}</title>
<style>
  :root { color-scheme: light dark; }
  body { font-family: system-ui, sans-serif; line-height: 1.5; margin: 0 auto; max-width: 70rem; padding: 2rem 1rem; }
  h1 { margin-bottom: 0.25rem; }
  .verdict { padding: 1rem; border: 2px solid; border-radius: 0.5rem; font-weight: 700; }
  .pass { border-color: #1b5e20; }
  .fail { border-color: #b71c1c; }
  .grid { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); margin: 1.5rem 0; }
  .card { padding: 1rem; border: 1px solid; border-radius: 0.5rem; }
  .card--missing { border-style: dashed; }
  .headline { font-size: 1.75rem; font-weight: 700; margin: 0.25rem 0; }
  .detail { margin: 0; font-size: 0.875rem; }
  table { border-collapse: collapse; width: 100%; margin-top: 1rem; }
  caption { text-align: start; font-weight: 700; padding-block-end: 0.5rem; }
  th, td { border-bottom: 1px solid; padding: 0.5rem; text-align: start; }
</style>
</head>
<body>
  <h1>Accessibility audit</h1>
  <p>Generated ${esc(s.generatedAt)}${s.commit ? ` for commit ${esc(s.commit.slice(0, 7))}` : ''}.</p>

  <p class="verdict ${s.verdict.pass ? 'pass' : 'fail'}">
    ${s.verdict.pass ? 'PASS — every source reported and every threshold met (PRD §12.3).' : 'FAIL'}
    ${s.verdict.pass ? '' : `<br>${s.verdict.reasons.map((r) => esc(r)).join('<br>')}`}
  </p>

  <div class="grid">
${card('axe-core', s.axe.present, `${s.axe.blocking} blocking`, esc(axeDetail))}
${card('Pa11y (HTML_CodeSniffer)', s.pa11y.present, `${s.pa11y.errors} errors`, `Second engine, per ADR-0009, across ${s.pa11y.urls} URL(s).`)}
${card('Contrast (TR-07)', s.contrast.present, `${s.contrast.failures} failures`, `${s.contrast.passed}/${s.contrast.total} pairs across ${s.contrast.themes ?? '?'} themes.`)}
${card('Lighthouse', s.lighthouse.present, s.lighthouse.present ? `${s.lighthouse.min}` : '', 'Minimum accessibility score; §12.3 requires ≥ 0.98.')}
  </div>

  ${rules}

  <h2>How to read a missing source</h2>
  <p>
    A card marked <em>not produced</em> is a failure, not a gap. A tool that
    leaves no artefact cannot be audited, and grading only what is present is
    how a pipeline comes to report success for a check that never ran.
  </p>
</body>
</html>
`;
}

// ---------------------------------------------------------------------------
// Execution last, so every helper above is initialised. `esc` and `card` are
// const arrow functions in the temporal dead zone until this point, and
// calling renderHtml() earlier threw ReferenceError rather than producing a
// half-built page — the loud failure is the one worth keeping.

const summary = {
  generatedAt: new Date().toISOString(),
  commit: process.env.GITHUB_SHA ?? null,
  axe: summariseAxe(readDirJson(join(REPORTS, 'axe'))),
  pa11y: summarisePa11y(readJson(join(REPORTS, 'pa11y', 'results.json'))),
  contrast: summariseContrast(latestContrast()),
  lighthouse: summariseLighthouse(readJson(join(REPORTS, 'lighthouse', 'manifest.json'))),
};

summary.verdict = verdict(summary);

mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, 'summary.json'), JSON.stringify(summary, null, 2) + '\n');
writeFileSync(join(OUT, 'index.html'), renderHtml(summary));

const where = join('reports', 'dashboard');
if (summary.verdict.pass) {
  console.log(`report-generator: all sources present and within thresholds -> ${where}/`);
} else {
  console.log(`report-generator: ${summary.verdict.reasons.length} issue(s) -> ${where}/`);
  for (const r of summary.verdict.reasons) console.log(`  - ${r}`);
}

if (STRICT && !summary.verdict.pass) process.exit(1);
