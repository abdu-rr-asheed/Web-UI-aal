#!/usr/bin/env node
/**
 * Publish the built `@aal/*` packages to npm with provenance (BR-03).
 *
 * Changesets cannot do this itself. `changeset publish` publishes from the
 * package directory, and an Angular library's package directory contains
 * TypeScript sources, not a distributable — ng-packagr builds that into dist/.
 * So Changesets owns versioning and the changelog, and this script owns the
 * publish, over the dist/ tree it is pointed at.
 *
 * Everything it refuses to do is in preflight.mjs, with the reasoning. This
 * file is the I/O around those rules: find the packages, run the checks, and
 * shell out to npm.
 *
 * Usage:
 *   node tools/release/publish.mjs            # publish
 *   node tools/release/publish.mjs --dry-run  # pack and validate, publish nothing
 *
 * Re-running is safe: a version already on the registry is skipped rather than
 * failing the job, so a release that fails after two of four packages can be
 * restarted without hand-editing anything.
 */

import { execFileSync, execSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { preflight } from './preflight.mjs';

/**
 * Run npm.
 *
 * Windows needs a shell, because npm is a .cmd shim and Node 24 refuses to
 * spawn one directly (EINVAL, from the CVE-2024-27980 mitigation). A shell
 * also re-splits the command on spaces, and this project's own checkout lives
 * under "C:\\Users\\Rasheed Rizvi" — so no argument may contain one. That is
 * why the package directory is passed as `cwd` rather than as a positional
 * argument: npm publishes the package rooted at its working directory, and
 * every argument here stays space-free on both platforms.
 *
 * All arguments are literals or values read from this repository's own
 * manifests; nothing from the environment reaches the command line.
 */
function npm(args, options) {
  if (process.platform === 'win32') return execSync(['npm', ...args].join(' '), options);
  return execFileSync('npm', args, options);
}

/** Walk up to the directory holding the root package.json. */
function findRoot(from) {
  let dir = resolve(from);
  for (;;) {
    if (existsSync(join(dir, 'package.json')) && existsSync(join(dir, 'angular.json'))) return dir;
    const parent = dirname(dir);
    if (parent === dir) throw new Error('could not find the workspace root from ' + from);
    dir = parent;
  }
}

const ROOT = findRoot(process.cwd());
const DRY_RUN = process.argv.includes('--dry-run');

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));

/**
 * Collect every library that is built and publishable.
 *
 * The dist location comes from each library's ng-package.json `dest` rather
 * than from a naming convention, so renaming an output directory cannot
 * silently drop a package out of the release.
 */
function collectPackages() {
  const libsDir = join(ROOT, 'libs');
  const packages = [];

  for (const name of readdirSync(libsDir).sort()) {
    const libDir = join(libsDir, name);
    const manifestPath = join(libDir, 'package.json');
    const ngPackagePath = join(libDir, 'ng-package.json');
    if (!existsSync(manifestPath) || !existsSync(ngPackagePath)) continue;

    const source = readJson(manifestPath);
    if (source.private === true) continue;

    const distDir = resolve(libDir, readJson(ngPackagePath).dest ?? '');
    if (!existsSync(join(distDir, 'package.json'))) {
      console.error(
        `::error::${source.name}: ${distDir} has no package.json. Run 'npm run build' first.`,
      );
      process.exit(1);
    }

    packages.push({
      name: source.name,
      source,
      dist: readJson(join(distDir, 'package.json')),
      distDir,
    });
  }

  return packages;
}

/** Does this exact version already exist on the registry? */
function alreadyPublished(name, version) {
  try {
    npm(['view', `${name}@${version}`, 'version'], { stdio: 'pipe' });
    return true;
  } catch {
    // `npm view` exits non-zero for both "no such version" and "no such
    // package". Either way there is nothing on the registry to collide with.
    return false;
  }
}

function publish(pkg) {
  const args = ['publish', '--provenance', '--access', 'public'];
  if (DRY_RUN) args.push('--dry-run');

  console.log(`\n→ npm publish ${pkg.name}@${pkg.dist.version}${DRY_RUN ? ' (dry run)' : ''}`);
  npm(args, { stdio: 'inherit', cwd: pkg.distDir });
}

function main() {
  const packages = collectPackages();

  const result = preflight(packages, {
    githubRepository: process.env.GITHUB_REPOSITORY,
    exists: (name, target) => {
      const pkg = packages.find((p) => p.name === name);
      return existsSync(resolve(pkg.distDir, target));
    },
  });

  if (!result.ok) {
    console.error('\nRelease preflight failed. Nothing has been published.\n');
    for (const problem of result.problems) console.error(`::error::${problem}`);
    process.exit(1);
  }

  const version = packages[0].source.version;
  console.log(`Release preflight passed for ${packages.length} packages at ${version}.`);
  if (DRY_RUN) console.log('Dry run: npm will pack and validate but publish nothing.\n');

  const published = [];
  const skipped = [];

  for (const pkg of packages) {
    if (!DRY_RUN && alreadyPublished(pkg.name, version)) {
      console.log(`\n· ${pkg.name}@${version} is already on the registry; skipping.`);
      skipped.push(pkg.name);
      continue;
    }
    publish(pkg);
    published.push(pkg.name);
  }

  console.log(`\n${DRY_RUN ? 'Validated' : 'Published'}: ${published.join(', ') || 'none'}`);
  if (skipped.length > 0) console.log(`Already on the registry: ${skipped.join(', ')}`);
}

main();
